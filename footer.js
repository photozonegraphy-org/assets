// footer-component.js
// Complete Footer Component with HTML, CSS, and JavaScript

(function() {
    // Footer HTML Template
    const footerHTML = `
        <footer>
            <div class="wrap">
                <div class="ft-grid">
                    <div>
                        <div class="ft-brand-row">
                            <div class="ft-brand-icon"><i class="fa-solid fa-camera-retro"></i></div>
                            <div class="ft-brand-name">PhotoZone Graphy</div>
                        </div>
                        <p class="ft-brand-desc">An international photography platform inspiring young
                            photographers through creative contests, global collaboration, and artistic recognition
                        </p>
                        <div class="ft-socials">
                            <a href="https://www.facebook.com/profile.php?id=61571419907842" class="ft-social"
                                title="Facebook"><i class="fab fa-facebook-f"></i></a>
                            <a href="https://www.instagram.com/photozonegraphy" class="ft-social" title="Instagram"><i
                                    class="fab fa-instagram"></i></a>
                            <a href="https://www.youtube.com/@PhotoZoneGraphy" class="ft-social" title="YouTube"><i
                                    class="fab fa-youtube"></i></a>
                            <a href="https://www.linkedin.com/company/photozonegraphy" class="ft-social" title="LinkedIn"><i
                                    class="fab fa-linkedin-in"></i></a>
                        </div>
                    </div>

                    <div>
                        <div class="ft-col-title">Quick Links</div>
                        <div class="ft-links">
                            <a href="/about"><i class="fa-solid fa-chevron-right"></i> About Us</a>
                            <a href="/contests"><i class="fa-solid fa-chevron-right"></i> Photography Contests</a>
                            <a href="/gallery"><i class="fa-solid fa-chevron-right"></i> Gallery</a>
                            <a href="/Team"><i class="fa-solid fa-chevron-right"></i> International Jury</a>
                            <a href="/certificates/claim"><i class="fa-solid fa-chevron-right"></i> Claim Certificates</a>
                            <a href="/certificates/verify"><i class="fa-solid fa-chevron-right"></i> Verify Certificates</a>
                            <a href="/contact"><i class="fa-solid fa-chevron-right"></i> Contact</a>
                        </div>
                    </div>

                    <div>
                        <div class="ft-col-title">Platform</div>
                        <div class="ft-links">
                            <a href="/auth/signup"><i class="fa-solid fa-chevron-right"></i> Join Free</a>
                            <a href="/upload_image"><i class="fa-solid fa-chevron-right"></i> Submit Photo</a>
                            <a href="/archives"><i class="fa-solid fa-chevron-right"></i> Archives</a>
                            <a href="/Team"><i class="fa-solid fa-chevron-right"></i> Jury Panel</a>
                            <a href="/legal/privacy-policy"><i class="fa-solid fa-chevron-right"></i> Privacy Policy</a>
                            <a href="/legal/terms"><i class="fa-solid fa-chevron-right"></i> Terms of Use</a>
                        </div>
                    </div>

                    <div>
                        <div class="ft-col-title">Contact</div>
                        <div class="ft-contacts">
                            <div class="ft-contact">
                                <div class="ft-c-icon"><i class="fa-solid fa-envelope"></i></div>
                                <div class="ft-c-text"><strong>Email</strong>info@photozonegraphy.com</div>
                            </div>
                            <div class="ft-contact">
                                <div class="ft-c-icon"><i class="fa-solid fa-phone"></i></div>
                                <div class="ft-c-text"><strong>Phone</strong>+880 15772 56859</div>
                            </div>
                            <div class="ft-contact">
                                <div class="ft-c-icon"><i class="fa-solid fa-location-dot"></i></div>
                                <div class="ft-c-text"><strong>Location</strong>Sylhet, Bangladesh</div>
                            </div>
                        </div>
                    </div>
                </div>

                <div class="ft-bottom">
                    <div class="ft-copy">
                        <i class="fa-regular fa-copyright" style="font-size:.7rem"></i>
                        2026 <strong>PhotoZone Graphy</strong> — Inspiring Creativity Across Borders
                    </div>
                    <div class="ft-badge">
                        <i class="fa-solid fa-flag" style="font-size:.65rem"></i> Hosted from Bangladesh
                    </div>
                    <div class="ft-legal">
                        <a href="/legal/privacy-policy">Privacy</a>
                        <a href="/legal/terms">Terms</a>
                        <a href="/legal/privacy-policy">Cookies</a>
                    </div>
                </div>
            </div>
        </footer>
    `;

    // Footer CSS Styles
    const footerStyles = `
        <style id="footer-styles">
            footer {
                background: linear-gradient(135deg, #0a0a0a 0%, #1a1a2e 100%);
                color: #e0e0e0;
                padding: 60px 0 30px;
                margin-top: 80px;
                position: relative;
                overflow: hidden;
            }
            
            footer::before {
                content: '';
                position: absolute;
                top: 0;
                left: 0;
                right: 0;
                height: 3px;
                background: linear-gradient(90deg, #ff6b6b, #4ecdc4, #45b7d1, #96c93d);
            }
            
            .ft-grid {
                display: grid;
                grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
                gap: 40px;
                margin-bottom: 50px;
            }
            
            .ft-brand-row {
                display: flex;
                align-items: center;
                gap: 12px;
                margin-bottom: 20px;
            }
            
            .ft-brand-icon {
                width: 45px;
                height: 45px;
                background: linear-gradient(135deg, #ff6b6b, #4ecdc4);
                border-radius: 12px;
                display: flex;
                align-items: center;
                justify-content: center;
                font-size: 24px;
                color: white;
            }
            
            .ft-brand-name {
                font-size: 22px;
                font-weight: 700;
                background: linear-gradient(135deg, #fff, #4ecdc4);
                -webkit-background-clip: text;
                background-clip: text;
                color: transparent;
            }
            
            .ft-brand-desc {
                color: #aaa;
                line-height: 1.6;
                margin-bottom: 20px;
                font-size: 14px;
            }
            
            .ft-socials {
                display: flex;
                gap: 15px;
            }
            
            .ft-social {
                width: 38px;
                height: 38px;
                background: rgba(255,255,255,0.1);
                border-radius: 50%;
                display: flex;
                align-items: center;
                justify-content: center;
                color: #e0e0e0;
                transition: all 0.3s ease;
                text-decoration: none;
            }
            
            .ft-social:hover {
                background: linear-gradient(135deg, #ff6b6b, #4ecdc4);
                transform: translateY(-3px);
                color: white;
            }
            
            .ft-col-title {
                font-size: 18px;
                font-weight: 700;
                margin-bottom: 20px;
                color: white;
                position: relative;
                padding-bottom: 10px;
            }
            
            .ft-col-title::after {
                content: '';
                position: absolute;
                bottom: 0;
                left: 0;
                width: 40px;
                height: 2px;
                background: linear-gradient(90deg, #ff6b6b, #4ecdc4);
            }
            
            .ft-links {
                display: flex;
                flex-direction: column;
                gap: 12px;
            }
            
            .ft-links a {
                color: #aaa;
                text-decoration: none;
                font-size: 14px;
                transition: all 0.3s ease;
                display: inline-flex;
                align-items: center;
                gap: 8px;
            }
            
            .ft-links a i {
                font-size: 10px;
                transition: transform 0.3s ease;
            }
            
            .ft-links a:hover {
                color: #4ecdc4;
                transform: translateX(5px);
            }
            
            .ft-links a:hover i {
                transform: translateX(3px);
            }
            
            .ft-contacts {
                display: flex;
                flex-direction: column;
                gap: 15px;
            }
            
            .ft-contact {
                display: flex;
                gap: 12px;
                align-items: flex-start;
            }
            
            .ft-c-icon {
                width: 35px;
                height: 35px;
                background: rgba(78,205,196,0.1);
                border-radius: 8px;
                display: flex;
                align-items: center;
                justify-content: center;
                color: #4ecdc4;
                font-size: 16px;
            }
            
            .ft-c-text {
                flex: 1;
                font-size: 13px;
                color: #aaa;
                line-height: 1.5;
            }
            
            .ft-c-text strong {
                display: block;
                color: white;
                margin-bottom: 3px;
                font-size: 12px;
            }
            
            .ft-bottom {
                border-top: 1px solid rgba(255,255,255,0.1);
                padding-top: 30px;
                display: flex;
                justify-content: space-between;
                align-items: center;
                flex-wrap: wrap;
                gap: 20px;
            }
            
            .ft-copy {
                font-size: 13px;
                color: #888;
            }
            
            .ft-copy strong {
                color: #4ecdc4;
            }
            
            .ft-badge {
                background: rgba(78,205,196,0.1);
                padding: 5px 12px;
                border-radius: 20px;
                font-size: 12px;
                color: #4ecdc4;
            }
            
            .ft-legal {
                display: flex;
                gap: 20px;
            }
            
            .ft-legal a {
                color: #888;
                text-decoration: none;
                font-size: 12px;
                transition: color 0.3s ease;
            }
            
            .ft-legal a:hover {
                color: #4ecdc4;
            }
            
            @media (max-width: 768px) {
                .ft-grid {
                    grid-template-columns: 1fr;
                    gap: 30px;
                }
                
                .ft-bottom {
                    flex-direction: column;
                    text-align: center;
                }
                
                .ft-legal {
                    justify-content: center;
                }
            }
        </style>
    `;

    // Footer JavaScript functionality
    const footerScript = `
        <script id="footer-script">
            (function() {
                // Update footer copyright year automatically
                const updateCopyright = () => {
                    const copyrightElement = document.querySelector('.ft-copy');
                    if (copyrightElement) {
                        const currentYear = new Date().getFullYear();
                        const yearMatch = copyrightElement.innerHTML.match(/(\\d{4})/);
                        if (yearMatch && yearMatch[0] !== currentYear.toString()) {
                            copyrightElement.innerHTML = copyrightElement.innerHTML.replace(yearMatch[0], currentYear);
                        }
                    }
                };
                
                // Add active link highlighting based on current page
                const highlightCurrentLink = () => {
                    const currentPath = window.location.pathname;
                    const links = document.querySelectorAll('.ft-links a, .ft-legal a');
                    
                    links.forEach(link => {
                        const linkPath = link.getAttribute('href');
                        if (linkPath && linkPath !== '/' && currentPath.includes(linkPath)) {
                            link.style.color = '#4ecdc4';
                            link.style.fontWeight = '600';
                        }
                    });
                };
                
                // Track footer link clicks for analytics
                const trackFooterClicks = () => {
                    const links = document.querySelectorAll('footer a');
                    links.forEach(link => {
                        link.addEventListener('click', function(e) {
                            if (typeof gtag !== 'undefined') {
                                gtag('event', 'footer_click', {
                                    'link_url': this.getAttribute('href'),
                                    'link_text': this.innerText.trim()
                                });
                            }
                        });
                    });
                };
                
                // Initialize footer functionality
                if (document.readyState === 'loading') {
                    document.addEventListener('DOMContentLoaded', () => {
                        updateCopyright();
                        highlightCurrentLink();
                        trackFooterClicks();
                    });
                } else {
                    updateCopyright();
                    highlightCurrentLink();
                    trackFooterClicks();
                }
            })();
        </script>
    `;

    // Function to inject footer into the page
    function injectFooter() {
        // Check if footer already exists
        if (document.querySelector('footer')) {
            console.log('Footer already exists, skipping injection');
            return;
        }
        
        // Inject CSS styles if not already present
        if (!document.getElementById('footer-styles')) {
            document.head.insertAdjacentHTML('beforeend', footerStyles);
        }
        
        // Inject footer HTML
        document.body.insertAdjacentHTML('beforeend', footerHTML);
        
        // Inject footer JavaScript
        if (!document.getElementById('footer-script')) {
            document.body.insertAdjacentHTML('beforeend', footerScript);
        }
        
        console.log('Footer component loaded successfully');
    }
    
    // Auto-inject when DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', injectFooter);
    } else {
        injectFooter();
    }
})();