/**
 * cloud/assets/preview-gen.js
 *
 * Client-side generation of the ~50KB optimized preview (images) and
 * poster-frame thumbnail (videos), entirely in the browser via
 * Canvas — mirrors the pattern already proven in upload_image.php's
 * existing client-side WebP compression step, extended with a
 * quality-search loop to reliably land near PZC_PREVIEW_TARGET_BYTES
 * rather than a single fixed quality guess.
 *
 * PHP never touches image/video bytes for this — the browser does all
 * the work and uploads both the original and the generated preview as
 * two separate presigned-URL uploads (see cloud.js).
 */
window.PZCPreview = (function () {
    'use strict';

    const TARGET_BYTES = window.PZC_PREVIEW_TARGET_BYTES || 50 * 1024;
    const TARGET_WIDTH = window.PZC_PREVIEW_TARGET_WIDTH || 500;

    /**
     * Generates a ~50KB JPEG preview Blob from an image File, via
     * Canvas resize + quality search. Returns null if the file isn't
     * a browser-decodable image (caller treats null as "no preview
     * possible," never a fatal upload error — the original still
     * uploads regardless).
     */
    async function generateImagePreview(file) {
        try {
            const bitmap = await createImageBitmap(file);
            const scale = Math.min(1, TARGET_WIDTH / Math.max(bitmap.width, bitmap.height));
            const targetWidth = Math.round(bitmap.width * scale);
            const targetHeight = Math.round(bitmap.height * scale);

            const canvas = document.createElement('canvas');
            canvas.width = targetWidth;
            canvas.height = targetHeight;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(bitmap, 0, 0, targetWidth, targetHeight);
            bitmap.close();

            return await compressToTargetSize(canvas, TARGET_BYTES);
        } catch (e) {
            console.warn('Preview generation failed for', file.name, e);
            return null;
        }
    }

    /**
     * Generates a poster-frame JPEG from a video File by seeking to
     * roughly the 1-second mark (or the midpoint for very short clips)
     * and drawing that frame to canvas. Same compression target as
     * image previews, since the grid displays both the same way.
     */
    function generateVideoPoster(file) {
        return new Promise((resolve) => {
            const video = document.createElement('video');
            video.preload = 'metadata';
            video.muted = true;
            video.playsInline = true;

            const objectUrl = URL.createObjectURL(file);
            video.src = objectUrl;

            const cleanup = () => URL.revokeObjectURL(objectUrl);

            video.addEventListener('loadedmetadata', () => {
                const seekTime = Math.min(1, video.duration / 2);
                video.currentTime = seekTime;
            });

            video.addEventListener('seeked', async () => {
                try {
                    const canvas = document.createElement('canvas');
                    const scale = Math.min(1, TARGET_WIDTH / Math.max(video.videoWidth, video.videoHeight));
                    canvas.width = Math.round(video.videoWidth * scale);
                    canvas.height = Math.round(video.videoHeight * scale);
                    const ctx = canvas.getContext('2d');
                    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

                    const blob = await compressToTargetSize(canvas, TARGET_BYTES);
                    cleanup();
                    resolve(blob);
                } catch (e) {
                    console.warn('Poster generation failed for', file.name, e);
                    cleanup();
                    resolve(null);
                }
            });

            video.addEventListener('error', () => {
                cleanup();
                resolve(null);
            });

            // Absolute safety timeout — some video files/codecs never
            // fire 'seeked' reliably in every browser; never hang the
            // whole upload flow waiting on one poster frame.
            setTimeout(() => { cleanup(); resolve(null); }, 8000);
        });
    }

    /**
     * Quality-search compression: starts at quality 0.8, steps down
     * until under targetBytes or a quality floor is reached. Mirrors
     * the same iterative idea as Transfer's server-side GD fallback,
     * done here via Canvas.toBlob's quality parameter instead of GD.
     */
    function compressToTargetSize(canvas, targetBytes) {
        return new Promise((resolve) => {
            let quality = 0.8;

            function tryCompress() {
                canvas.toBlob((blob) => {
                    if (!blob) { resolve(null); return; }
                    if (blob.size <= targetBytes || quality <= 0.2) {
                        resolve(blob);
                    } else {
                        quality -= 0.15;
                        tryCompress();
                    }
                }, 'image/jpeg', quality);
            }
            tryCompress();
        });
    }

    return { generateImagePreview, generateVideoPoster };
})();
