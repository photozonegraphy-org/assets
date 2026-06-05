// Complete working footer.js
(function() {
    'use strict';
    
    // Wait for DOM to be ready
    function initFooter() {
        // Check if footer already exists
        if (document.querySelector('footer')) {
            console.log('Footer already exists');
            return;
        }
        
        // Create footer element
        const footer = document.createElement('footer');
        footer.style.cssText = `
            background: linear-gradient(135deg, #0a0a0a 0%, #1a1a2e 100%);
            color: #e0e0e0;
            padding: 60px 0 30px;
            margin-top: 80px;
            position: relative;
            overflow: hidden;
        `;
        
        // Add top border gradient
        const topBorder = document.createElement('div');
        topBorder.style.cssText = `
            position: absolute;
            top: 0;
            left: 0;
            right: 0;
            height: 3px;
            background: linear-gradient(90deg, #ff6b6b, #4ecdc4, #45b7d1, #96c93d);
        `;
        footer.appendChild(topBorder);
        
        // Create inner container
        const container = document.createElement('div');
        container.className = 'wrap';
        container.style.cssText = 'max-width: 1200px; margin: 0 auto; padding: 0 20px;';
        
        // Footer grid
        const grid = document.createElement('div');
        grid.style.cssText = 'display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 40px; margin-bottom: 50px;';
        
        // Brand Column
        const brandCol = document.createElement('div');
        brandCol.innerHTML = `
            <div style="display: flex; align-items: center; gap: 12px; margin-bottom: 20px;">
                <div style="width: 45px; height: 45px; background: linear-gradient(135deg, #ff6b6b, #4ecdc4); border-radius: 12px; display: flex; align-items: center; justify-content: center; font-size: 24px; color: white;">
                    <i class="fa-solid fa-camera-retro"></i>
                </div>
                <div style="font-size: 22px; font-weight: 700; background: linear-gradient(135deg, #fff, #4ecdc4); -webkit-background-clip: text; background-clip: text; color: transparent;">PhotoZone Graphy</div>
            </div>
            <p style="color: #aaa; line-height: 1.6; margin-bottom: 20px; font-size: 14px;">An international photography platform inspiring young photographers through creative contests, global collaboration, and artistic recognition</p>
            <div style="display: flex; gap: 15px;">
                <a href="https://www.facebook.com/profile.php?id=61571419907842" style="width: 38px; height: 38px; background: rgba(255,255,255,0.1); border-radius: 50%; display: flex; align-items: center; justify-content: center; color: #e0e0e0; transition: all 0.3s ease; text-decoration: none;" target="_blank"><i class="fab fa-facebook-f"></i></a>
                <a href="https://www.instagram.com/photozonegraphy" style="width: 38px; height: 38px; background: rgba(255,255,255,0.1); border-radius: 50%; display: flex; align-items: center; justify-content: center; color: #e0e0e0; transition: all 0.3s ease; text-decoration: none;" target="_blank"><i class="fab fa-instagram"></i></a>
                <a href="https://www.youtube.com/@PhotoZoneGraphy" style="width: 38px; height: 38px; background: rgba(255,255,255,0.1); border-radius: 50%; display: flex; align-items: center; justify-content: center; color: #e0e0e0; transition: all 0.3s ease; text-decoration: none;" target="_blank"><i class="fab fa-youtube"></i></a>
                <a href="https://www.linkedin.com/company/photozonegraphy" style="width: 38px; height: 38px; background: rgba(255,255,255,0.1); border-radius: 50%; display: flex; align-items: center; justify-content: center; color: #e0e0e0; transition: all 0.3s ease; text-decoration: none;" target="_blank"><i class="fab fa-linkedin-in"></i></a>
            </div>
        `;
        grid.appendChild(brandCol);
        
        // Quick Links Column
        const quickLinksCol = document.createElement('div');
        quickLinksCol.innerHTML = `
            <div style="font-size: 18px; font-weight: 700; margin-bottom: 20px; color: white; position: relative; padding-bottom: 10px;">
                Quick Links
                <div style="position: absolute; bottom: 0; left: 0; width: 40px; height: 2px; background: linear-gradient(90deg, #ff6b6b, #4ecdc4);"></div>
            </div>
            <div style="display: flex; flex-direction: column; gap: 12px;">
                <a href="/about" style="color: #aaa; text-decoration: none; font-size: 14px; transition: all 0.3s ease;"><i class="fa-solid fa-chevron-right" style="font-size: 10px; margin-right: 8px;"></i> About Us</a>
                <a href="/contests" style="color: #aaa; text-decoration: none; font-size: 14px; transition: all 0.3s ease;"><i class="fa-solid fa-chevron-right" style="font-size: 10px; margin-right: 8px;"></i> Photography Contests</a>
                <a href="/gallery" style="color: #aaa; text-decoration: none; font-size: 14px; transition: all 0.3s ease;"><i class="fa-solid fa-chevron-right" style="font-size: 10px; margin-right: 8px;"></i> Gallery</a>
                <a href="/Team" style="color: #aaa; text-decoration: none; font-size: 14px; transition: all 0.3s ease;"><i class="fa-solid fa-chevron-right" style="font-size: 10px; margin-right: 8px;"></i> International Jury</a>
                <a href="/certificates/claim" style="color: #aaa; text-decoration: none; font-size: 14px; transition: all 0.3s ease;"><i class="fa-solid fa-chevron-right" style="font-size: 10px; margin-right: 8px;"></i> Claim Certificates</a>
                <a href="/certificates/verify" style="color: #aaa; text-decoration: none; font-size: 14px; transition: all 0.3s ease;"><i class="fa-solid fa-chevron-right" style="font-size: 10px; margin-right: 8px;"></i> Verify Certificates</a>
                <a href="/contact" style="color: #aaa; text-decoration: none; font-size: 14px; transition: all 0.3s ease;"><i class="fa-solid fa-chevron-right" style="font-size: 10px; margin-right: 8px;"></i> Contact</a>
            </div>
        `;
        grid.appendChild(quickLinksCol);
        
        // Platform Column
        const platformCol = document.createElement('div');
        platformCol.innerHTML = `
            <div style="font-size: 18px; font-weight: 700; margin-bottom: 20px; color: white; position: relative; padding-bottom: 10px;">
                Platform
                <div style="position: absolute; bottom: 0; left: 0; width: 40px; height: 2px; background: linear-gradient(90deg, #ff6b6b, #4ecdc4);"></div>
            </div>
            <div style="display: flex; flex-direction: column; gap: 12px;">
                <a href="/auth/signup" style="color: #aaa; text-decoration: none; font-size: 14px; transition: all 0.3s ease;"><i class="fa-solid fa-chevron-right" style="font-size: 10px; margin-right: 8px;"></i> Join Free</a>
                <a href="/upload_image" style="color: #aaa; text-decoration: none; font-size: 14px; transition: all 0.3s ease;"><i class="fa-solid fa-chevron-right" style="font-size: 10px; margin-right: 8px;"></i> Submit Photo</a>
                <a href="/archives" style="color: #aaa; text-decoration: none; font-size: 14px; transition: all 0.3s ease;"><i class="fa-solid fa-chevron-right" style="font-size: 10px; margin-right: 8px;"></i> Archives</a>
                <a href="/Team" style="color: #aaa; text-decoration: none; font-size: 14px; transition: all 0.3s ease;"><i class="fa-solid fa-chevron-right" style="font-size: 10px; margin-right: 8px;"></i> Jury Panel</a>
                <a href="/legal/privacy-policy" style="color: #aaa; text-decoration: none; font-size: 14px; transition: all 0.3s ease;"><i class="fa-solid fa-chevron-right" style="font-size: 10px; margin-right: 8px;"></i> Privacy Policy</a>
                <a href="/legal/terms" style="color: #aaa; text-decoration: none; font-size: 14px; transition: all 0.3s ease;"><i class="fa-solid fa-chevron-right" style="font-size: 10px; margin-right: 8px;"></i> Terms of Use</a>
            </div>
        `;
        grid.appendChild(platformCol);
        
        // Contact Column
        const contactCol = document.createElement('div');
        contactCol.innerHTML = `
            <div style="font-size: 18px; font-weight: 700; margin-bottom: 20px; color: white; position: relative; padding-bottom: 10px;">
                Contact
                <div style="position: absolute; bottom: 0; left: 0; width: 40px; height: 2px; background: linear-gradient(90deg, #ff6b6b, #4ecdc4);"></div>
            </div>
            <div style="display: flex; flex-direction: column; gap: 15px;">
                <div style="display: flex; gap: 12px; align-items: flex-start;">
                    <div style="width: 35px; height: 35px; background: rgba(78,205,196,0.1); border-radius: 8px; display: flex; align-items: center; justify-content: center; color: #4ecdc4;"><i class="fa-solid fa-envelope"></i></div>
                    <div style="flex: 1;"><strong style="display: block; color: white; margin-bottom: 3px;">Email</strong>info@photozonegraphy.com</div>
                </div>
                <div style="display: flex; gap: 12px; align-items: flex-start;">
                    <div style="width: 35px; height: 35px; background: rgba(78,205,196,0.1); border-radius: 8px; display: flex; align-items: center; justify-content: center; color: #4ecdc4;"><i class="fa-solid fa-phone"></i></div>
                    <div style="flex: 1;"><strong style="display: block; color: white; margin-bottom: 3px;">Phone</strong>+880 15772 56859</div>
                </div>
                <div style="display: flex; gap: 12px; align-items: flex-start;">
                    <div style="width: 35px; height: 35px; background: rgba(78,205,196,0.1); border-radius: 8px; display: flex; align-items: center; justify-content: center; color: #4ecdc4;"><i class="fa-solid fa-location-dot"></i></div>
                    <div style="flex: 1;"><strong style="display: block; color: white; margin-bottom: 3px;">Location</strong>Sylhet, Bangladesh</div>
                </div>
            </div>
        `;
        grid.appendChild(contactCol);
        
        container.appendChild(grid);
        
        // Bottom section
        const bottom = document.createElement('div');
        bottom.style.cssText = 'border-top: 1px solid rgba(255,255,255,0.1); padding-top: 30px; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 20px;';
        bottom.innerHTML = `
            <div style="font-size: 13px; color: #888;">
                <i class="fa-regular fa-copyright" style="font-size: .7rem;"></i>
                2026 <strong style="color: #4ecdc4;">PhotoZone Graphy</strong> — Inspiring Creativity Across Borders
            </div>
            <div style="background: rgba(78,205,196,0.1); padding: 5px 12px; border-radius: 20px; font-size: 12px; color: #4ecdc4;">
                <i class="fa-solid fa-flag" style="font-size: .65rem;"></i> Hosted from Bangladesh
            </div>
            <div style="display: flex; gap: 20px;">
                <a href="/legal/privacy-policy" style="color: #888; text-decoration: none; font-size: 12px;">Privacy</a>
                <a href="/legal/terms" style="color: #888; text-decoration: none; font-size: 12px;">Terms</a>
                <a href="/legal/privacy-policy" style="color: #888; text-decoration: none; font-size: 12px;">Cookies</a>
            </div>
        `;
        container.appendChild(bottom);
        
        footer.appendChild(container);
        
        // Add hover effects
        const style = document.createElement('style');
        style.textContent = `
            footer a:hover {
                color: #4ecdc4 !important;
                transform: translateX(5px);
                display: inline-block;
            }
            footer .fab, footer .fa-solid, footer .fa-regular {
                transition: all 0.3s ease;
            }
            footer a:hover .fab, footer a:hover .fa-solid {
                transform: scale(1.1);
            }
        `;
        document.head.appendChild(style);
        
        // Append footer to body
        document.body.appendChild(footer);
        console.log('Footer injected successfully!');
    }
    
    // Run when DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initFooter);
    } else {
        initFooter();
    }
})();
