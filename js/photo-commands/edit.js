(function (root) {
    'use strict';
    function plan({ s, has, issue, result, looksRequested, hasMeta, hasBG, launch, selection, date, match, recipe }) {
        const options = {};
        const formats = [...new Set(s.match(/\b(?:jpeg|webp|png)\b/g))];
        if (formats.length > 1) return issue('Choose one output format per pass.');
        if (formats.length) options.format = formats[0];
        if (hasBG) { options.cutout = has(/\bportrait\b/) ? 'modnet' : 'u2netp'; if (!options.format) options.format = 'png'; }
        if (has(/\b(?:modal|server)\b/)) {
            if (has(/\b(?:local|locally|offline|device|without|no|avoid|private)\b/)) return issue('Choose either local processing or a server tool.');
            if (!hasBG && !has(/\bcompress\b/)) return issue('Cloud Tools supports compression and background removal.');
            options.remote = hasBG ? 'bg-remover' : 'image-compressor';
        }
        if (has(/\b(?:instagram|insta) (?:story|stories)\b/)) { options.cropRatio = [9, 16]; options.width = 1080; }
        else if (has(/\b(?:instagram|insta)\b/)) { options.cropRatio = [4, 5]; options.width = 1080; }
        const aspect = s.match(/(?:crop|ratio|square)[^\d]{0,25}(\d+)\s*[:/]\s*(\d+)/);
        if (aspect) { if (+aspect[1] < 1 || +aspect[2] < 1 || +aspect[1] > 100 || +aspect[2] > 100) return issue('Use a crop ratio like 4:5.'); options.cropRatio = [+aspect[1], +aspect[2]]; }
        if (has(/\bsquare\b/)) options.cropRatio = [1, 1];
        if (has(/\bcrop\b/) && !options.cropRatio) return issue('Choose a crop, for example “crop square” or “crop 4:5”.');
        const angle = s.match(/rotate(?: it| photos| by)? (90|180|270)\b/);
        if (angle) options.rotation = has(/\b(?:left|counterclockwise)\b/) ? 360 - Number(angle[1]) : Number(angle[1]);
        else if (has(/\brotate\b/)) return issue('Rotate by 90, 180 or 270 degrees?');
        if (has(/\bflip\b/)) options[has(/\bvertical(?:ly)?\b/) ? 'flipY' : 'flipX'] = true;
        if (looksRequested.length > 1) return issue('Choose one colour treatment.');
        if (looksRequested.length) options.look = looksRequested[0];
        if (has(/\bsharpen\b/)) options.sharpness = 2;
        const box = s.match(/\b(\d+)×(\d+)\b/);
        const edge = s.match(/\b(\d+)\s*px\b/);
        const size = s.match(/\b(?:resize|width|height)(?: (?:to|these|all|photos|it|the|at|of|is|my|this))* (\d+)(?![\d.:×]|\s*(?:kb|mb|am|pm)\b)/);
        if (box) { options.width = +box[1]; options.height = +box[2]; }
        else if (edge || size) options[has(/\bheight\b|\btall\b/) ? 'height' : 'width'] = +(edge || size)[1];
        for (const k of ['width', 'height']) if (k in options && (options[k] < 1 || options[k] > 16384)) return issue('Use a dimension between 1 and 16,384 pixels.');
        if (has(/\bresize\b/) && !options.width && !options.height && !has(/\b(kb|mb)\b/)) return issue('What width? Try “resize to 1600px”.');
        if (has(/\b(?:quality|compress)\b/)) {
            const q = s.match(/quality (?:of |at )?(\d+)|(\d+)%? quality/);
            if (q) { options.quality = +(q[1] || q[2]); if (options.quality < 1 || options.quality > 100 || formats[0] === 'png') return issue('Quality applies to JPEG or WebP, from 1 to 100.'); }
        }
        if (has(/\bquality\b/) && !options.quality) return issue('Set quality between 1 and 100.');
        const targets = Array.from(s.matchAll(/(\d+(?:\.\d+)?)\s*(kb|mb)\b/g));
        if (targets.length > 1 || has(/-\s*\d/)) return issue('Choose one positive size target.');
        if (targets.length) {
            options.unit = targets[0][2] === 'mb' ? 1000000 : 1000; options.target = Math.floor(+targets[0][1] * options.unit);
            if (options.target < 1 || options.target > 256000000) return issue('Choose a size up to 256 MB.');
        }
        const pct = s.match(/(\d+(?:\.\d+)?)\s*%/);
        if (pct && !has(/\bquality\b/)) {
            if (!has(/\bcompress\b/) || options.target || +pct[1] >= 100 || +pct[1] <= 0) return issue('Try “compress to 50%” or “quality 85”.');
            options.percent = has(/\bby\s+\d/) ? 100 - Number(pct[1]) : Number(pct[1]);
        }
        if (has(/\bcompress\b/)) { options.compress = true; options.quality ??= 82; }
        if (options.quality && !options.format && !options.compress) options.format = 'webp';
        if (hasMeta) options.strip = true;
        if (has(/\b(?:shrink dimensions|allow smaller dimensions)\b/)) options.shrink = true;
        if (has(/\bconvert\b/) && !options.format) return issue('Choose WebP, JPEG or PNG.');
        if (has(/\b(?:without resizing|same resolution|keep resolution|without changing resolution)\b/) && (options.width || options.height || options.cropRatio)) return issue('Should I resize the photo or keep its resolution?');
        if (options.remote === 'bg-remover' && (options.percent || options.target)) return issue('Use local background removal for size targets.');
        if (options.remote === 'image-compressor' && (options.percent || options.target || options.format && options.format !== 'jpeg' || options.quality < 40 || options.quality > 95)) return issue('Server compression uses JPEG quality 40–95. Use local compression for a size target.');
        if (!Object.keys(options).length && !launch) return null;
        // A full match is reversible. Partial custom edits keep source format and dimensions.
        if (options.width && options.format && options.quality) {
            const id = match(options); if (id) return result('edit', { id, options: recipe(id), selection, date, launch, fromOriginal: has(/\boriginal\b/) });
        }
        return result(Object.keys(options).length ? 'edit' : launch, { options, selection, date, launch, fromOriginal: has(/\boriginal\b/) });
    }
    if (typeof module !== 'undefined' && module.exports) module.exports = plan; else root.PZEditPlan = plan;
})(globalThis);
