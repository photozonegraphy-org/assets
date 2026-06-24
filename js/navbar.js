(function () {
    'use strict';
    const navData = [
        {
            title: "Gallery", subLinks: [
                { label: "Curated Gallery", href: "/curated_gallery", icon: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"13\" height=\"13\" fill=\"currentColor\" style=\"flex-shrink:0;vertical-align:middle\"><path d=\"M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z\"/></svg>", micon: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"14\" height=\"14\" fill=\"currentColor\" style=\"flex-shrink:0;vertical-align:middle;margin-right:9px;opacity:0.45\"><path d=\"M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z\"/></svg>" },
                { label: "General Gallery", href: "/gallery", icon: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"13\" height=\"13\" fill=\"currentColor\" style=\"flex-shrink:0;vertical-align:middle\"><path d=\"M22 16V4c0-1.1-.9-2-2-2H8c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2zm-11-4l2.03 2.71L16 11l4 5H8l3-4zM2 6v14c0 1.1.9 2 2 2h14v-2H4V6H2z\"/></svg>", micon: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"14\" height=\"14\" fill=\"currentColor\" style=\"flex-shrink:0;vertical-align:middle;margin-right:9px;opacity:0.45\"><path d=\"M22 16V4c0-1.1-.9-2-2-2H8c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2zm-11-4l2.03 2.71L16 11l4 5H8l3-4zM2 6v14c0 1.1.9 2 2 2h14v-2H4V6H2z\"/></svg>" },
                { label: "Initial Gallery", href: "/Gallery", icon: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"13\" height=\"13\" fill=\"currentColor\" style=\"flex-shrink:0;vertical-align:middle\"><path d=\"M4 6H2v14c0 1.1.9 2 2 2h14v-2H4V6zm16-4H8c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm-8 12.5v-9l6 4.5-6 4.5z\"/></svg>", micon: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"14\" height=\"14\" fill=\"currentColor\" style=\"flex-shrink:0;vertical-align:middle;margin-right:9px;opacity:0.45\"><path d=\"M4 6H2v14c0 1.1.9 2 2 2h14v-2H4V6zm16-4H8c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm-8 12.5v-9l6 4.5-6 4.5z\"/></svg>" },
                { label: "Upload Image", href: "/upload_image", icon: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"13\" height=\"13\" fill=\"currentColor\" style=\"flex-shrink:0;vertical-align:middle\"><path d=\"M9 16h6v-6h4l-7-7-7 7h4zm-4 2h14v2H5z\"/></svg>", micon: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"14\" height=\"14\" fill=\"currentColor\" style=\"flex-shrink:0;vertical-align:middle;margin-right:9px;opacity:0.45\"><path d=\"M9 16h6v-6h4l-7-7-7 7h4zm-4 2h14v2H5z\"/></svg>" }
            ]
        },
        {
            title: "Contests", subLinks: [
                { label: "View Contests", href: "/contests", icon: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"13\" height=\"13\" fill=\"currentColor\" style=\"flex-shrink:0;vertical-align:middle\"><path d=\"M19 5h-2V3H7v2H5c-1.1 0-2 .9-2 2v1c0 2.55 1.92 4.63 4.39 4.94.63 1.5 1.98 2.63 3.61 2.96V19H7v2h10v-2h-4v-3.1c1.63-.33 2.98-1.46 3.61-2.96C19.08 12.63 21 10.55 21 8V7c0-1.1-.9-2-2-2zM5 8V7h2v3.82C5.84 10.4 5 9.3 5 8zm14 0c0 1.3-.84 2.4-2 2.82V7h2v1z\"/></svg>", micon: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"14\" height=\"14\" fill=\"currentColor\" style=\"flex-shrink:0;vertical-align:middle;margin-right:9px;opacity:0.45\"><path d=\"M19 5h-2V3H7v2H5c-1.1 0-2 .9-2 2v1c0 2.55 1.92 4.63 4.39 4.94.63 1.5 1.98 2.63 3.61 2.96V19H7v2h10v-2h-4v-3.1c1.63-.33 2.98-1.46 3.61-2.96C19.08 12.63 21 10.55 21 8V7c0-1.1-.9-2-2-2zM5 8V7h2v3.82C5.84 10.4 5 9.3 5 8zm14 0c0 1.3-.84 2.4-2 2.82V7h2v1z\"/></svg>" },
                { label: "View Archives", href: "/archives", icon: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"13\" height=\"13\" fill=\"currentColor\" style=\"flex-shrink:0;vertical-align:middle\"><path d=\"M20.54 5.23l-1.39-1.68C18.88 3.21 18.47 3 18 3H6c-.47 0-.88.21-1.16.55L3.46 5.23C3.17 5.57 3 6.02 3 6.5V19c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V6.5c0-.48-.17-.93-.46-1.27zM12 17.5L6.5 12H10v-2h4v2h3.5L12 17.5zM5.12 5l.81-1h12l.94 1H5.12z\"/></svg>", micon: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"14\" height=\"14\" fill=\"currentColor\" style=\"flex-shrink:0;vertical-align:middle;margin-right:9px;opacity:0.45\"><path d=\"M20.54 5.23l-1.39-1.68C18.88 3.21 18.47 3 18 3H6c-.47 0-.88.21-1.16.55L3.46 5.23C3.17 5.57 3 6.02 3 6.5V19c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V6.5c0-.48-.17-.93-.46-1.27zM12 17.5L6.5 12H10v-2h4v2h3.5L12 17.5zM5.12 5l.81-1h12l.94 1H5.12z\"/></svg>" }
            ]
        },
        {
            title: "Search", subLinks: [
                { label: "Search Profile", href: "/search", icon: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"13\" height=\"13\" fill=\"currentColor\" style=\"flex-shrink:0;vertical-align:middle\"><path d=\"M12 12c2.7 0 4.8-2.1 4.8-4.8S14.7 2.4 12 2.4 7.2 4.5 7.2 7.2 9.3 12 12 12zm0 2.4c-3.2 0-9.6 1.6-9.6 4.8v2.4h19.2v-2.4c0-3.2-6.4-4.8-9.6-4.8z\"/></svg>", micon: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"14\" height=\"14\" fill=\"currentColor\" style=\"flex-shrink:0;vertical-align:middle;margin-right:9px;opacity:0.45\"><path d=\"M12 12c2.7 0 4.8-2.1 4.8-4.8S14.7 2.4 12 2.4 7.2 4.5 7.2 7.2 9.3 12 12 12zm0 2.4c-3.2 0-9.6 1.6-9.6 4.8v2.4h19.2v-2.4c0-3.2-6.4-4.8-9.6-4.8z\"/></svg>" },
                { label: "Jury Panel", href: "/Team", icon: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"13\" height=\"13\" fill=\"currentColor\" style=\"flex-shrink:0;vertical-align:middle\"><path d=\"M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z\"/></svg>", micon: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"14\" height=\"14\" fill=\"currentColor\" style=\"flex-shrink:0;vertical-align:middle;margin-right:9px;opacity:0.45\"><path d=\"M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z\"/></svg>" }
            ]
        },
        {
            title: "Certificates", subLinks: [
                { label: "Claim", href: "/certificates/claim", icon: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"13\" height=\"13\" fill=\"currentColor\" style=\"flex-shrink:0;vertical-align:middle\"><path d=\"M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm-2 16l-4-4 1.41-1.41L10 14.17l6.59-6.59L18 9l-8 8z\"/></svg>", micon: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"14\" height=\"14\" fill=\"currentColor\" style=\"flex-shrink:0;vertical-align:middle;margin-right:9px;opacity:0.45\"><path d=\"M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm-2 16l-4-4 1.41-1.41L10 14.17l6.59-6.59L18 9l-8 8z\"/></svg>" },
                { label: "Verify", href: "/certificates/verify", icon: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"13\" height=\"13\" fill=\"currentColor\" style=\"flex-shrink:0;vertical-align:middle\"><path d=\"M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z\"/></svg>", micon: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"14\" height=\"14\" fill=\"currentColor\" style=\"flex-shrink:0;vertical-align:middle;margin-right:9px;opacity:0.45\"><path d=\"M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z\"/></svg>" },
                { label: "Merit List", href: "/404", icon: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"13\" height=\"13\" fill=\"currentColor\" style=\"flex-shrink:0;vertical-align:middle\"><path d=\"M3 13h2v-2H3v2zm0 4h2v-2H3v2zm0-8h2V7H3v2zm4 4h14v-2H7v2zm0 4h14v-2H7v2zM7 7v2h14V7H7z\"/></svg>", micon: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"14\" height=\"14\" fill=\"currentColor\" style=\"flex-shrink:0;vertical-align:middle;margin-right:9px;opacity:0.45\"><path d=\"M3 13h2v-2H3v2zm0 4h2v-2H3v2zm0-8h2V7H3v2zm4 4h14v-2H7v2zm0 4h14v-2H7v2zM7 7v2h14V7H7z\"/></svg>" }
            ]
        },
        {
            title: "Tools", subLinks: [
                { label: "PDF to Image", href: "/tools/converter/pdf2img", icon: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"13\" height=\"13\" fill=\"currentColor\" style=\"flex-shrink:0;vertical-align:middle\"><path d=\"M20 2H8c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm-8.5 7.5c0 .83-.67 1.5-1.5 1.5H9v2H7.5V7H10c.83 0 1.5.67 1.5 1.5v1zm5 2c0 .83-.67 1.5-1.5 1.5h-2.5V7H15c.83 0 1.5.67 1.5 1.5v3zm4-3H19v1h1.5V11H19v2h-1.5V7h3v1.5zM9 9.5h1v-1H9v1zM4 6H2v14c0 1.1.9 2 2 2h14v-2H4V6zm10 5.5h1v-3h-1v3z\"/></svg>", micon: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"14\" height=\"14\" fill=\"currentColor\" style=\"flex-shrink:0;vertical-align:middle;margin-right:9px;opacity:0.45\"><path d=\"M20 2H8c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm-8.5 7.5c0 .83-.67 1.5-1.5 1.5H9v2H7.5V7H10c.83 0 1.5.67 1.5 1.5v1zm5 2c0 .83-.67 1.5-1.5 1.5h-2.5V7H15c.83 0 1.5.67 1.5 1.5v3zm4-3H19v1h1.5V11H19v2h-1.5V7h3v1.5zM9 9.5h1v-1H9v1zM4 6H2v14c0 1.1.9 2 2 2h14v-2H4V6zm10 5.5h1v-3h-1v3z\"/></svg>" },
                { label: "Image to PDF", href: "/tools/converter/img2pdf", icon: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"13\" height=\"13\" fill=\"currentColor\" style=\"flex-shrink:0;vertical-align:middle\"><path d=\"M14 2H6c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V8l-6-6zm4 18H6V4h7v5h5v11zm-4.5-4.5l-2.5 3.01L9 16l-3 4h12l-3.5-4.5z\"/></svg>", micon: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"14\" height=\"14\" fill=\"currentColor\" style=\"flex-shrink:0;vertical-align:middle;margin-right:9px;opacity:0.45\"><path d=\"M14 2H6c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V8l-6-6zm4 18H6V4h7v5h5v11zm-4.5-4.5l-2.5 3.01L9 16l-3 4h12l-3.5-4.5z\"/></svg>" },
                { label: "Image Compressor", href: "/tools/imagecompressor", icon: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"13\" height=\"13\" fill=\"currentColor\" style=\"flex-shrink:0;vertical-align:middle\"><path d=\"M14 2H6c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V8l-6-6zm4 18H6V4h7v5h5v11zm-4.5-4.5l-2.5 3.01L9 16l-3 4h12l-3.5-4.5z\"/></svg>", micon: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"14\" height=\"14\" fill=\"currentColor\" style=\"flex-shrink:0;vertical-align:middle;margin-right:9px;opacity:0.45\"><path d=\"M14 2H6c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V8l-6-6zm4 18H6V4h7v5h5v11zm-4.5-4.5l-2.5 3.01L9 16l-3 4h12l-3.5-4.5z\"/></svg>" },
                { label: "AI Background Remover", href: "/tools/bg-remover", icon: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"13\" height=\"13\" fill=\"currentColor\" style=\"flex-shrink:0;vertical-align:middle\"><path d=\"M17.66 7.93L12 2.27 6.34 7.93c-3.12 3.12-3.12 8.19 0 11.31C7.9 20.8 9.95 21.58 12 21.58c2.05 0 4.1-.78 5.66-2.34 3.12-3.12 3.12-8.19 0-11.31zM12 19.59c-1.6 0-3.11-.62-4.24-1.76L12 6.44l4.24 11.39A5.986 5.986 0 0 1 12 19.59z\"/></svg>", micon: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"14\" height=\"14\" fill=\"currentColor\" style=\"flex-shrink:0;vertical-align:middle;margin-right:9px;opacity:0.45\"><path d=\"M17.66 7.93L12 2.27 6.34 7.93c-3.12 3.12-3.12 8.19 0 11.31C7.9 20.8 9.95 21.58 12 21.58c2.05 0 4.1-.78 5.66-2.34 3.12-3.12 3.12-8.19 0-11.31zM12 19.59c-1.6 0-3.11-.62-4.24-1.76L12 6.44l4.24 11.39A5.986 5.986 0 0 1 12 19.59z\"/></svg>" },
                { label: "QR Code Generator", href: "/tools/qr-generator", icon: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"13\" height=\"13\" fill=\"currentColor\" style=\"flex-shrink:0;vertical-align:middle\"><path d=\"M3 11h8V3H3v8zm2-6h4v4H5V5zm8-2v8h8V3h-8zm6 6h-4V5h4v4zM3 21h8v-8H3v8zm2-6h4v4H5v-4zm13 0h-2v2h2v-2zm0-4h-2v2h2v-2zm-4 0h-2v2h2v-2zm0 4h-2v2h2v-2zm4 4h-2v-2h-2v4h4v-2zm-8 0h2v-4h-2v4z\"/></svg>", micon: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"14\" height=\"14\" fill=\"currentColor\" style=\"flex-shrink:0;vertical-align:middle;margin-right:9px;opacity:0.45\"><path d=\"M3 11h8V3H3v8zm2-6h4v4H5V5zm8-2v8h8V3h-8zm6 6h-4V5h4v4zM3 21h8v-8H3v8zm2-6h4v4H5v-4zm13 0h-2v2h2v-2zm0-4h-2v2h2v-2zm-4 0h-2v2h2v-2zm0 4h-2v2h2v-2zm4 4h-2v-2h-2v4h4v-2zm-8 0h2v-4h-2v4z\"/></svg>" },
                { label: "EXIF Extractor", href: "/tools/exif-extractor", icon: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"13\" height=\"13\" fill=\"currentColor\" style=\"flex-shrink:0;vertical-align:middle\"><path d=\"M3 11h8V3H3v8zm2-6h4v4H5V5zm8-2v8h8V3h-8zm6 6h-4V5h4v4zM3 21h8v-8H3v8zm2-6h4v4H5v-4zm13 0h-2v2h2v-2zm0-4h-2v2h2v-2zm-4 0h-2v2h2v-2zm0 4h-2v2h2v-2zm4 4h-2v-2h-2v4h4v-2zm-8 0h2v-4h-2v4z\"/></svg>", micon: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"14\" height=\"14\" fill=\"currentColor\" style=\"flex-shrink:0;vertical-align:middle;margin-right:9px;opacity:0.45\"><path d=\"M3 11h8V3H3v8zm2-6h4v4H5V5zm8-2v8h8V3h-8zm6 6h-4V5h4v4zM3 21h8v-8H3v8zm2-6h4v4H5v-4zm13 0h-2v2h2v-2zm0-4h-2v2h2v-2zm-4 0h-2v2h2v-2zm0 4h-2v2h2v-2zm4 4h-2v-2h-2v4h4v-2zm-8 0h2v-4h-2v4z\"/></svg>" }

            ]
        },
        {
            title: "About", subLinks: [
                { label: "Our Story", href: "/about", icon: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"13\" height=\"13\" fill=\"currentColor\" style=\"flex-shrink:0;vertical-align:middle\"><path d=\"M21 5c-1.11-.35-2.33-.5-3.5-.5-1.95 0-4.05.4-5.5 1.5-1.45-1.1-3.55-1.5-5.5-1.5S2.45 4.9 1 6v14.65c0 .25.25.5.5.5.1 0 .15-.05.25-.05C3.1 20.45 5.05 20 6.5 20c1.95 0 4.05.4 5.5 1.5 1.35-.85 3.8-1.5 5.5-1.5 1.65 0 3.35.3 4.75 1.05.1.05.15.05.25.05.25 0 .5-.25.5-.5V6c-.6-.45-1.25-.75-2-1zm0 13.5c-1.1-.35-2.3-.5-3.5-.5-1.7 0-4.15.65-5.5 1.5V8c1.35-.85 3.8-1.5 5.5-1.5 1.2 0 2.4.15 3.5.5v11.5z\"/></svg>", micon: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"14\" height=\"14\" fill=\"currentColor\" style=\"flex-shrink:0;vertical-align:middle;margin-right:9px;opacity:0.45\"><path d=\"M21 5c-1.11-.35-2.33-.5-3.5-.5-1.95 0-4.05.4-5.5 1.5-1.45-1.1-3.55-1.5-5.5-1.5S2.45 4.9 1 6v14.65c0 .25.25.5.5.5.1 0 .15-.05.25-.05C3.1 20.45 5.05 20 6.5 20c1.95 0 4.05.4 5.5 1.5 1.35-.85 3.8-1.5 5.5-1.5 1.65 0 3.35.3 4.75 1.05.1.05.15.05.25.05.25 0 .5-.25.5-.5V6c-.6-.45-1.25-.75-2-1zm0 13.5c-1.1-.35-2.3-.5-3.5-.5-1.7 0-4.15.65-5.5 1.5V8c1.35-.85 3.8-1.5 5.5-1.5 1.2 0 2.4.15 3.5.5v11.5z\"/></svg>" },
                { label: "Our Team", href: "/Team", icon: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"13\" height=\"13\" fill=\"currentColor\" style=\"flex-shrink:0;vertical-align:middle\"><path d=\"M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z\"/></svg>", micon: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"14\" height=\"14\" fill=\"currentColor\" style=\"flex-shrink:0;vertical-align:middle;margin-right:9px;opacity:0.45\"><path d=\"M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z\"/></svg>" },
                { label: "Contact", href: "/contact", icon: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"13\" height=\"13\" fill=\"currentColor\" style=\"flex-shrink:0;vertical-align:middle\"><path d=\"M20 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z\"/></svg>", micon: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"14\" height=\"14\" fill=\"currentColor\" style=\"flex-shrink:0;vertical-align:middle;margin-right:9px;opacity:0.45\"><path d=\"M20 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z\"/></svg>" },
                { label: "Terms & Conditions", href: "/legal/terms", icon: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"13\" height=\"13\" fill=\"currentColor\" style=\"flex-shrink:0;vertical-align:middle\"><path d=\"M20 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z\"/></svg>", micon: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"14\" height=\"14\" fill=\"currentColor\" style=\"flex-shrink:0;vertical-align:middle;margin-right:9px;opacity:0.45\"><path d=\"M20 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z\"/></svg>" },
                { label: "Privacy Policy", href: "/legal/privacy-policy", icon: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"13\" height=\"13\" fill=\"currentColor\" style=\"flex-shrink:0;vertical-align:middle\"><path d=\"M20 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z\"/></svg>", micon: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" width=\"14\" height=\"14\" fill=\"currentColor\" style=\"flex-shrink:0;vertical-align:middle;margin-right:9px;opacity:0.45\"><path d=\"M20 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z\"/></svg>" }

            ]
        }
    ];

    const profileData = [
        { label: "My Profile", icon: "fa-user-plus", href: "/profile/" },
        { label: "My Analytics", icon: "fa-file-lines", href: "/analytics/" },
        { label: "Search Profile", icon: "fa-shield-halved", href: "/search" },
        { label: "Sign Up", icon: "fa-user-plus", href: "/auth/signup" },
        { label: "Log In", icon: "fa-right-to-bracket", href: "/auth/login" },

    ];

    const logos = {
        light: "https://img.photozonegraphy.com/assets/dark_logo.png",
        dark: "https://img.photozonegraphy.com/assets/light_logo.png"
    };

    const profileIcons = {
        "fa-user-plus": `<svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><path d="M15 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm-9-2V7H4v3H1v2h3v3h2v-3h3v-2H6zm9 4c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg>`,
        "fa-right-to-bracket": `<svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><path d="M11 7L9.6 8.4l2.6 2.6H2v2h10.2l-2.6 2.6L11 17l5-5-5-5zm9 12h-8v2h8c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2h-8v2h8v14z"/></svg>`,
        "fa-file-lines": `<svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><path d="M14 2H6c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z"/></svg>`,
        "fa-shield-halved": `<svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm0 2.18l7 3.12V11c0 4.52-3.08 8.74-7 9.93V3.18z"/></svg>`,
    };

    // ─── Resource hints ───────────────────────────────────────────────────────
    const addResourceHints = () => {
        const frag = document.createDocumentFragment();

        const dnsPrefetch = document.createElement('link');
        dnsPrefetch.rel = 'dns-prefetch';
        dnsPrefetch.href = 'https://img.photozonegraphy.com';
        frag.appendChild(dnsPrefetch);

        const preconnect = document.createElement('link');
        preconnect.rel = 'preconnect';
        preconnect.href = 'https://img.photozonegraphy.com';
        preconnect.crossOrigin = 'anonymous';
        frag.appendChild(preconnect);

        [logos.light, logos.dark].forEach(logoUrl => {
            const preload = document.createElement('link');
            preload.rel = 'preload';
            preload.as = 'image';
            preload.href = logoUrl;
            preload.fetchPriority = 'high';
            frag.appendChild(preload);
        });

        document.head.appendChild(frag);
    };

    const css = `
        :root {
            --pz-h: 64px;
            --pz-ease: cubic-bezier(0.22, 1, 0.36, 1);
            --pz-fast: 0.18s ease;
            --pz-smooth: 0.32s var(--pz-ease);
            --pz-nav-alpha: 0.18;
            --pz-nav-blur: 10px;
        }

        .pz-header.pz-behind {
            z-index: 0 !important;
            backdrop-filter: none !important;
            -webkit-backdrop-filter: none !important;
        }

        .pz-header {
            position: fixed;
            top: 0; left: 0; width: 100%;
            z-index: 100;
            height: var(--pz-h);
            transition:
                background var(--pz-smooth),
                border-color var(--pz-smooth),
                backdrop-filter var(--pz-smooth),
                box-shadow var(--pz-smooth);
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif;
            border-bottom: 1px solid transparent;
            will-change: background, border-color;
        }

        .pz-header.pz-scrolled {
            --pz-nav-blur: 14px;
        }
        .pz-header.pz-scrolled.theme-light {
            box-shadow: 0 2px 20px rgba(0, 0, 0, 0.32);
        }
        .pz-header.pz-scrolled.theme-dark {
            box-shadow: 0 2px 20px rgba(0, 0, 0, 0.36);
        }

        .pz-header.theme-light {
            background: rgba(255,255,255,var(--pz-nav-alpha)) !important;
            backdrop-filter: blur(var(--pz-nav-blur));
            -webkit-backdrop-filter: blur(var(--pz-nav-blur));
            border-bottom-color: rgba(0,0,0,0.06) !important;
        }
        .pz-header.theme-dark {
            background: rgba(0,0,0,var(--pz-nav-alpha)) !important;
            backdrop-filter: blur(var(--pz-nav-blur));
            -webkit-backdrop-filter: blur(var(--pz-nav-blur));
            border-bottom-color: rgba(255,255,255,0.06) !important;
        }

        .pz-nav-container {
            width: 100%;
            height: var(--pz-h);
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding: 0 clamp(16px, 4vw, 52px);
            position: relative;
        }

        .pz-logo {
            display: flex;
            align-items: center;
            text-decoration: none;
            flex-shrink: 0;
            contain: layout style;
        }
        .pz-logo-wrap {
            position: relative;
            display: flex;
            align-items: center;
            min-width: 120px;
        }
        .pz-logo-img {
            height: 28px;
            width: auto;
            display: block;
            transition: opacity 0.28s ease;
            content-visibility: auto;
            contain-intrinsic-size: 28px auto;
        }
        .pz-logo-img.pz-logo-dark {
            position: absolute;
            left: 0;
            top: 50%;
            transform: translateY(-50%);
        }
        .pz-header.theme-light .pz-logo-img.pz-logo-light { opacity: 1; }
        .pz-header.theme-light .pz-logo-img.pz-logo-dark  { opacity: 0; }
        .pz-header.theme-dark  .pz-logo-img.pz-logo-light { opacity: 0; }
        .pz-header.theme-dark  .pz-logo-img.pz-logo-dark  { opacity: 1; }
        .pz-nav-main {
            display: flex;
            align-items: center;
            gap: 0.25rem;
            height: var(--pz-h);
            position: relative;
        }
        .pz-nav-item { display: flex; align-items: center; height: var(--pz-h); }

        .pz-main-link {
            text-decoration: none;
            font-size: 0.8rem;
            font-weight: 600;
            letter-spacing: 0.08em;
            text-transform: uppercase;
            padding: 0 1rem;
            height: 100%;
            display: flex;
            align-items: center;
            cursor: pointer;
            white-space: nowrap;
            transition: color var(--pz-fast);
            position: relative;
        }
        .pz-main-link::after {
            content: '';
            position: absolute;
            bottom: 14px; left: 50%;
            width: 0; height: 2px;
            border-radius: 2px;
            transform: translateX(-50%);
            transition: width var(--pz-smooth);
        }
        .pz-header.theme-light .pz-main-link { color: #111; }
        .pz-header.theme-light .pz-main-link::after { background: #111; }
        .pz-header.theme-light .pz-main-link:hover { color: #000; }
        .pz-header.theme-dark  .pz-main-link { color: rgba(255,255,255,0.88); }
        .pz-header.theme-dark  .pz-main-link::after { background: #fff; }
        .pz-header.theme-dark  .pz-main-link:hover { color: #fff; }
        .pz-nav-item:hover .pz-main-link::after { width: 20px; }
        .pz-mega-panel {
            position: absolute;
            top: calc(var(--pz-h) + 6px);
            right: 0;
            left: auto;
            display: flex;
            gap: 0;
            width: max-content;
            background: rgba(255, 255, 255, 0.92);
            backdrop-filter: blur(24px) saturate(1.6);
            -webkit-backdrop-filter: blur(24px) saturate(1.6);
            border: 1px solid rgba(0, 0, 0, 0.13);
            border-radius: 14px;
            box-shadow:
                0 4px 6px rgba(0, 0, 0, 0.28),
                0 12px 28px rgba(0, 0, 0, 0.43),
                0 32px 64px rgba(0,0,0,0.10),
                0 2px 4px rgba(0,0,0,0.06);
            opacity: 0;
            visibility: hidden;
            pointer-events: none;
            transform: translateY(-10px) scale(0.995);
            transform-origin: top right;
            transition:
                opacity var(--pz-smooth),
                transform var(--pz-smooth),
                visibility var(--pz-smooth);
        }
        .pz-mega-panel::before {
            content: '';
            position: absolute;
            top: -12px; left: 0;
            width: 100%; height: 16px;
        }
        .pz-nav-main:hover .pz-mega-panel,
        .pz-mega-panel:hover {
            opacity: 1;
            visibility: visible;
            pointer-events: auto;
            transform: translateY(0) scale(1);
        }

        .pz-mega-col {
            padding: 1.4rem 1.5rem;
            min-width: 0;
            width: max-content;
            border-right: 1px solid rgba(0,0,0,0.055);
        }
        .pz-mega-col:last-child { border-right: none; }
        .pz-mega-col-title {
            font-size: 0.68rem;
            font-weight: 700;
            letter-spacing: 0.12em;
            text-transform: uppercase;
            color: #b0b0b0;
            margin-bottom: 0.9rem;
            padding-bottom: 0.6rem;
            border-bottom: 1px solid rgba(0,0,0,0.06);
        }
        .pz-mega-link {
            display: flex;
            align-items: center;
            gap: 9px;
            padding: 0.42rem 0.55rem;
            text-decoration: none;
            border-radius: 7px;
            transition: background var(--pz-fast), transform 0.2s var(--pz-ease);
            margin-bottom: 1px;
        }
        .pz-mega-link:hover {
            background: rgba(0,0,0,0.04);
            transform: translateX(3px);
        }
        .pz-mega-link svg { color: #999; transition: color var(--pz-fast); }
        .pz-mega-link:hover svg { color: #111; }
        .pz-mega-label {
            font-size: 0.84rem;
            font-weight: 500;
            color: #222;
            white-space: nowrap;
        }
        .pz-mega-link:hover .pz-mega-label { color: #000; }
        .pz-profile-item {
            display: flex;
            align-items: center;
            margin-left: 0.5rem;
            flex-shrink: 0;
        }
        .pz-profile-btn {
            width: 34px; height: 34px;
            border-radius: 50%;
            border: 1.5px solid rgba(0,0,0,0.22);
            background: rgba(0,0,0,0.05);
            display: flex;
            align-items: center;
            justify-content: center;
            cursor: pointer;
            padding: 0;
            flex-shrink: 0;
            transition:
                background var(--pz-fast),
                border-color var(--pz-fast),
                box-shadow var(--pz-fast),
                transform 0.2s var(--pz-ease);
            color: #000000;
        }
        .pz-profile-btn svg { display: block; pointer-events: none; }
        .pz-profile-btn:hover {
            transform: scale(1.1);
            box-shadow: 0 0 0 3px rgba(0,0,0,0.08);
            background: rgba(0,0,0,0.09);
        }
        .pz-header.theme-dark .pz-profile-btn {
            border-color: rgba(255,255,255,0.3);
            background: rgba(255,255,255,0.1);
            color: #fff;
        }
        .pz-header.theme-dark .pz-profile-btn:hover {
            background: rgba(255,255,255,0.18);
            border-color: rgba(255,255,255,0.5);
            box-shadow: 0 0 0 3px rgba(255,255,255,0.1);
        }

        .pz-hamburger {
            display: none;
            flex-direction: column;
            justify-content: center;
            gap: 5px;
            background: none;
            border: none;
            cursor: pointer;
            padding: 8px;
            flex-shrink: 0;
        }
        .pz-hamburger span {
            display: block;
            height: 1.5px;
            border-radius: 2px;
            transition: transform var(--pz-smooth), opacity 0.2s ease, width var(--pz-smooth);
        }
        .pz-hamburger span:nth-child(1) { width: 22px; }
        .pz-hamburger span:nth-child(2) { width: 16px; }
        .pz-hamburger span:nth-child(3) { width: 22px; }
        .pz-header.theme-light .pz-hamburger span { background: #111; }
        .pz-header.theme-dark  .pz-hamburger span { background: #fff; }
        .pz-hamburger.pz-active span:nth-child(1) { transform: translateY(6.5px) rotate(45deg); width: 22px; }
        .pz-hamburger.pz-active span:nth-child(2) { opacity: 0; width: 0; }
        .pz-hamburger.pz-active span:nth-child(3) { transform: translateY(-6.5px) rotate(-45deg); width: 22px; }
        .pz-mobile-overlay,
        .pz-mobile-drawer { display: none; }

        @media (max-width: 991px) {
            .pz-hamburger { display: flex; }
            .pz-nav-main  { display: none; }
            .pz-profile-item { display: none; }

            .pz-mobile-overlay {
                display: block;
                position: fixed; inset: 0;
                background: rgba(0,0,0,0.55);
                backdrop-filter: blur(6px);
                -webkit-backdrop-filter: blur(6px);
                z-index: 999998;
                opacity: 0;
                pointer-events: none;
                transition: opacity 0.32s ease;
            }
            .pz-mobile-overlay.pz-active { opacity: 1; pointer-events: auto; }

            .pz-mobile-drawer {
                display: flex;
                position: fixed;
                top: 0; right: -100%;
                width: min(300px, 84vw);
                height: 100dvh;
                background: #111;
                z-index: 999999;
                transition: right 0.4s var(--pz-ease);
                flex-direction: column;
                box-shadow: -20px 0 60px rgba(0,0,0,0.5);
            }
            .pz-mobile-drawer.pz-active { right: 0; }

            .pz-mob-header {
                display: flex;
                align-items: center;
                justify-content: space-between;
                padding: 0 1.5rem;
                height: 64px;
                flex-shrink: 0;
                border-bottom: 1px solid rgba(255,255,255,0.07);
            }
            .pz-mob-header img { height: 24px; width: auto; }
            .pz-mob-close {
                width: 34px; height: 34px;
                border-radius: 8px;
                background: rgba(255,255,255,0.08);
                border: none;
                cursor: pointer;
                display: flex;
                align-items: center;
                justify-content: center;
                color: #fff;
                transition: background var(--pz-fast);
            }
            .pz-mob-close:hover { background: rgba(255,255,255,0.15); }

            .pz-mob-nav { flex: 1; overflow-y: auto; padding: 1rem 0; }
            .pz-mob-nav::-webkit-scrollbar { width: 3px; }
            .pz-mob-nav::-webkit-scrollbar-track { background: transparent; }
            .pz-mob-nav::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.1); border-radius: 2px; }

            .pz-mobile-section { margin: 0 0.75rem 0.25rem; border-radius: 12px; overflow: hidden; }
            .pz-mobile-section-title {
                display: flex;
                align-items: center;
                justify-content: space-between;
                padding: 0.85rem 1rem;
                font-size: 0.72rem;
                font-weight: 700;
                letter-spacing: 0.1em;
                text-transform: uppercase;
                color: rgba(255,255,255,0.5);
                cursor: pointer;
                user-select: none;
                transition: color var(--pz-fast), background var(--pz-fast);
                border-radius: 10px;
            }
            .pz-mobile-section-title:hover { color: #fff; background: rgba(255,255,255,0.05); }
            .pz-mobile-section.pz-open .pz-mobile-section-title { color: #fff; }

            .pz-mobile-chevron {
                width: 18px; height: 18px;
                display: flex;
                align-items: center;
                justify-content: center;
                transition: transform 0.28s var(--pz-ease);
                flex-shrink: 0;
            }
            .pz-mobile-section.pz-open .pz-mobile-chevron { transform: rotate(180deg); }

            .pz-mobile-links {
                max-height: 0;
                overflow: hidden;
                transition: max-height 0.35s var(--pz-ease);
            }
            .pz-mobile-section.pz-open .pz-mobile-links { max-height: 500px; }

            .pz-mobile-link {
                display: flex;
                align-items: center;
                gap: 10px;
                padding: 0.7rem 1rem 0.7rem 1.2rem;
                margin: 1px 0.5rem;
                font-size: 0.88rem;
                font-weight: 400;
                color: rgba(255,255,255,0.45);
                text-decoration: none;
                border-radius: 8px;
                transition: color var(--pz-fast), background var(--pz-fast);
                white-space: nowrap;
            }
            .pz-mobile-link svg { opacity: 0.5; flex-shrink: 0; transition: opacity var(--pz-fast); }
            .pz-mobile-link:hover { color: #fff; background: rgba(255,255,255,0.06); }
            .pz-mobile-link:hover svg { opacity: 1; }

            .pz-mob-footer {
                flex-shrink: 0;
                padding: 1rem 1.5rem;
                border-top: 1px solid rgba(255,255,255,0.07);
                display: flex;
                align-items: center;
                gap: 4px;
            }
            .pz-mob-footer-label {
                font-size: 0.65rem;
                font-weight: 600;
                letter-spacing: 0.1em;
                text-transform: uppercase;
                color: rgba(255,255,255,0.25);
                margin-right: auto;
            }
            .pz-mob-social {
                display: flex;
                align-items: center;
                justify-content: center;
                width: 36px; height: 36px;
                border-radius: 9px;
                background: rgba(255,255,255,0.06);
                color: rgba(255,255,255,0.45);
                text-decoration: none;
                transition: background var(--pz-fast), color var(--pz-fast);
            }
            .pz-mob-social:hover { background: rgba(255,255,255,0.14); color: #fff; }
            .pz-mob-social svg { display: block; }
        }
    `;

    const profileCol = `
        <div class="pz-mega-col pz-profile-col">
            <div class="pz-mega-col-title">Account</div>
            ${profileData.map(item => `
                <a href="${item.href}" class="pz-mega-link">
                    ${profileIcons[item.icon] || ''}
                    <span class="pz-mega-label">${item.label}</span>
                </a>
            `).join('')}
        </div>
    `;

    const megaCols = navData.map(item => `
        <div class="pz-mega-col">
            <div class="pz-mega-col-title">${item.title}</div>
            ${item.subLinks.map(sub => `
                <a href="${sub.href}" class="pz-mega-link">
                    ${sub.icon}
                    <span class="pz-mega-label">${sub.label}</span>
                </a>
            `).join('')}
        </div>
    `).join('');

    const desktopNavHTML = navData.map(item => `
        <div class="pz-nav-item">
            <a href="#" class="pz-main-link">${item.title}</a>
        </div>
    `).join('')
        + `<div class="pz-nav-item pz-profile-item"><button class="pz-profile-btn" aria-label="Account"><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M12 12c2.7 0 4.8-2.1 4.8-4.8S14.7 2.4 12 2.4 7.2 4.5 7.2 7.2 9.3 12 12 12zm0 2.4c-3.2 0-9.6 1.6-9.6 4.8v1.2h19.2v-1.2c0-3.2-6.4-4.8-9.6-4.8z"/></svg></button></div>`
        + `<div class="pz-mega-panel">${megaCols}${profileCol}</div>`;

    const mobSections = navData.map(item => `
        <div class="pz-mobile-section">
            <div class="pz-mobile-section-title">
                <span>${item.title}</span>
                <span class="pz-mobile-chevron"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg></span>
            </div>
            <div class="pz-mobile-links">
                ${item.subLinks.map(sub => `<a href="${sub.href}" class="pz-mobile-link">${sub.micon}${sub.label}</a>`).join('')}
            </div>
        </div>
    `).join('');

    const mobProfileSection = `
        <div class="pz-mobile-section">
            <div class="pz-mobile-section-title">
                <span>Account</span>
                <span class="pz-mobile-chevron"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg></span>
            </div>
            <div class="pz-mobile-links">
                ${profileData.map(item => `
                    <a href="${item.href}" class="pz-mobile-link">
                        ${profileIcons[item.icon] || ''}
                        ${item.label}
                    </a>
                `).join('')}
            </div>
        </div>
    `;

    const mobileDrawerHTML = `
        <div class="pz-mob-header">
            <img src="${logos.dark}" alt="PhotoZone Graphy" />
            <button class="pz-mob-close" id="pzMobClose" aria-label="Close menu"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>
        </div>
        <div class="pz-mob-nav">
            ${mobSections}${mobProfileSection}
        </div>
        <div class="pz-mob-footer">
            <span class="pz-mob-footer-label">Follow</span>
            <a href="https://github.com/photozonegraphy-org" target="_blank" rel="noopener" class="pz-mob-social" aria-label="GitHub"><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12c0 4.42 2.87 8.17 6.84 9.49.5.09.68-.22.68-.48v-1.7c-2.78.6-3.37-1.34-3.37-1.34-.45-1.16-1.11-1.47-1.11-1.47-.91-.62.07-.61.07-.61 1 .07 1.53 1.03 1.53 1.03.89 1.52 2.34 1.08 2.91.83.09-.65.35-1.08.63-1.33-2.22-.25-4.56-1.11-4.56-4.95 0-1.09.39-1.98 1.03-2.68-.1-.25-.45-1.27.1-2.64 0 0 .84-.27 2.75 1.02A9.56 9.56 0 0 1 12 6.8c.85 0 1.71.11 2.51.34 1.91-1.29 2.75-1.02 2.75-1.02.55 1.37.2 2.39.1 2.64.64.7 1.03 1.59 1.03 2.68 0 3.85-2.34 4.7-4.57 4.95.36.31.68.92.68 1.85v2.74c0 .27.18.58.69.48A10.01 10.01 0 0 0 22 12c0-5.52-4.48-10-10-10z"/></svg></a>
            <a href="https://instagram.com/photozonegraphy" target="_blank" rel="noopener" class="pz-mob-social" aria-label="Instagram"><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 1 0 0 12.324 6.162 6.162 0 0 0 0-12.324zM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.406-11.845a1.44 1.44 0 1 0 0 2.881 1.44 1.44 0 0 0 0-2.881z"/></svg></a>
            <a href="https://www.facebook.com/photozonegraphy" target="_blank" rel="noopener" class="pz-mob-social" aria-label="Facebook"><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M24 12.073C24 5.405 18.627 0 12 0S0 5.405 0 12.073C0 18.1 4.388 23.094 10.125 24v-8.437H7.078v-3.49h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.49h-2.796V24C19.612 23.094 24 18.1 24 12.073z"/></svg></a>
            <a href="https://www.linkedin.com/company/photozonegraphy" target="_blank" rel="noopener" class="pz-mob-social" aria-label="LinkedIn"><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/></svg></a>
        </div>
    `;

    const headerHTML = `
        <div class="pz-nav-container">
            <a href="/" class="pz-logo">
                <div class="pz-logo-wrap">
                    <img src="${logos.light}"
                         alt="PhotoZone Graphy"
                         class="pz-logo-img pz-logo-light"
                         fetchpriority="high"
                         loading="eager"
                         decoding="async" />
                    <img src="${logos.dark}"
                         alt="PhotoZone Graphy"
                         class="pz-logo-img pz-logo-dark"
                         fetchpriority="high"
                         loading="eager"
                         decoding="async" />
                </div>
            </a>
            <nav class="pz-nav-main" aria-label="Main navigation">
                ${desktopNavHTML}
            </nav>
            <button class="pz-hamburger" aria-label="Toggle menu" aria-expanded="false">
                <span></span><span></span><span></span>
            </button>
        </div>
    `;

    const getLuminance = (r, g, b) => {
        const toLinear = v => {
            v /= 255;
            return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
        };
        return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
    };

    const parseColor = colorStr => {
        if (!colorStr || colorStr === 'transparent' || colorStr === 'rgba(0, 0, 0, 0)') return null;
        const m = colorStr.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
        if (!m) return null;
        const alpha = m[4] !== undefined ? parseFloat(m[4]) : 1;
        if (alpha < 0.05) return null;
        return { r: +m[1], g: +m[2], b: +m[3], a: alpha };
    };

    const compositeOnWhite = layers => {
        let r = 255, g = 255, b = 255;
        for (const c of layers) {
            const a = c.a;
            r = c.r * a + r * (1 - a);
            g = c.g * a + g * (1 - a);
            b = c.b * a + b * (1 - a);
        }
        return { r, g, b };
    };

    const initNavbar = () => {
        addResourceHints();
        const style = document.createElement('style');
        style.textContent = css;
        document.head.appendChild(style);
        const header = document.createElement('header');
        header.className = 'pz-header theme-light';
        header.innerHTML = headerHTML;
        document.body.prepend(header);
        const spacer = document.createElement('div');
        spacer.style.cssText = 'height:64px;display:block;';
        document.body.insertBefore(spacer, header.nextSibling);
        const overlay = document.createElement('div');
        overlay.className = 'pz-mobile-overlay';
        document.body.appendChild(overlay);
        const drawer = document.createElement('div');
        drawer.className = 'pz-mobile-drawer';
        drawer.innerHTML = mobileDrawerHTML;
        document.body.appendChild(drawer);
        window.pzNavHide = () => header.classList.add('pz-behind');
        window.pzNavShow = () => header.classList.remove('pz-behind');
        const modalObserver = new MutationObserver(() => {
            const modalOpen = document.querySelector(
                '.modal.open, .modal[style*="flex"], .lightbox.open, [data-modal="open"], .fancybox-active'
            );
            header.classList.toggle('pz-behind', !!modalOpen);
        });
        modalObserver.observe(document.body, {
            attributes: true,
            subtree: true,
            attributeFilter: ['class', 'style']
        });
        let currentTheme = 'light';
        const NAV_H = 64;

        const detectTheme = () => {
            const sampleY = window.scrollY + NAV_H * 0.5;
            const viewportW = window.innerWidth;
            const layers = [];

            const testEl = el => {
                if (el === header || header.contains(el)) return;
                if (el === spacer || el === overlay || el === drawer) return;
                const rect = el.getBoundingClientRect();
                const absTop = rect.top + window.scrollY;
                const absBottom = rect.bottom + window.scrollY;
                if (absTop > sampleY || absBottom < sampleY) return;
                if (rect.width < viewportW * 0.4) return;
                const bg = getComputedStyle(el).backgroundColor;
                const parsed = parseColor(bg);
                if (parsed) layers.push(parsed);
            };

            const bodyChildren = document.body.children;
            for (let i = 0; i < bodyChildren.length; i++) {
                const child = bodyChildren[i];
                testEl(child);
                const grandChildren = child.children;
                for (let j = 0; j < grandChildren.length; j++) {
                    testEl(grandChildren[j]);
                }
            }

            if (layers.length === 0) {
                const all = document.body.querySelectorAll('*');
                for (const el of all) testEl(el);
            }

            let lum;
            if (layers.length === 0) {
                const bodyBg = parseColor(getComputedStyle(document.body).backgroundColor);
                lum = bodyBg ? getLuminance(bodyBg.r, bodyBg.g, bodyBg.b) : 1;
            } else {
                const blended = compositeOnWhite(layers);
                lum = getLuminance(blended.r, blended.g, blended.b);
            }

            const newTheme = lum > 0.35 ? 'light' : 'dark';
            if (newTheme !== currentTheme) {
                currentTheme = newTheme;
                header.classList.remove('theme-light', 'theme-dark');
                header.classList.add(`theme-${newTheme}`);
            }
        };

        let rafPending = false;
        const onScroll = () => {
            if (rafPending) return;
            rafPending = true;
            requestAnimationFrame(() => {
                detectTheme();
                header.classList.toggle('pz-scrolled', window.scrollY > 10);
                rafPending = false;
            });
        };

        window.addEventListener('scroll', onScroll, { passive: true });
        detectTheme(); // initial call
        window.addEventListener('load', detectTheme);

        const hamburger = header.querySelector('.pz-hamburger');

        const tawkHide = () => { try { window.Tawk_API && window.Tawk_API.hideWidget(); } catch (e) { } };
        const tawkShow = () => { try { window.Tawk_API && window.Tawk_API.showWidget(); } catch (e) { } };

        const closeMobile = () => {
            hamburger.classList.remove('pz-active');
            hamburger.setAttribute('aria-expanded', 'false');
            overlay.classList.remove('pz-active');
            drawer.classList.remove('pz-active');
            document.body.style.overflow = '';
            tawkShow();
        };

        hamburger.addEventListener('click', () => {
            const isOpen = drawer.classList.contains('pz-active');
            if (isOpen) {
                closeMobile();
            } else {
                hamburger.classList.add('pz-active');
                hamburger.setAttribute('aria-expanded', 'true');
                overlay.classList.add('pz-active');
                drawer.classList.add('pz-active');
                document.body.style.overflow = 'hidden';
                tawkHide();
            }
        });

        overlay.addEventListener('click', closeMobile);

        const mobCloseBtn = drawer.querySelector('#pzMobClose');
        if (mobCloseBtn) mobCloseBtn.addEventListener('click', closeMobile);
        const mobileSections = drawer.querySelectorAll('.pz-mobile-section');
        mobileSections.forEach(section => {
            const title = section.querySelector('.pz-mobile-section-title');
            title.addEventListener('click', () => {
                const wasOpen = section.classList.contains('pz-open');
                mobileSections.forEach(s => s.classList.remove('pz-open'));
                if (!wasOpen) section.classList.add('pz-open');
            });
        });

        drawer.querySelectorAll('.pz-mobile-link').forEach(link => {
            link.addEventListener('click', closeMobile);
        });

        window.addEventListener('resize', () => {
            if (window.innerWidth >= 992) closeMobile();
        }, { passive: true });
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initNavbar);
    } else {
        initNavbar();
    }

})();
