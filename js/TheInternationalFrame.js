    // Smooth scrolling for anchor links
            document.querySelectorAll('a[href^="#"]').forEach(anchor => {
                anchor.addEventListener('click', function (e) {
                    e.preventDefault();

                    const targetId = this.getAttribute('href');
                    if (targetId === '#') return;

                    const targetElement = document.querySelector(targetId);
                    if (targetElement) {
                        window.scrollTo({
                            top: targetElement.offsetTop - 80,
                            behavior: 'smooth'
                        });
                    }
                });
            });


            // Download interaction – small alert to simulate (but real download works)
            document.querySelectorAll('.btn-download[download]').forEach(button => {
                button.addEventListener('click', function (e) {
                    // In a real scenario, the download attribute will work.
                    // we keep that, but also show a subtle feedback.
                    // prevent double alert if you want? we'll just notify once.
                    if (this.href.includes('.pdf')) {
                        // optional: comment out if you don't want any popup.
                        // we'll keep it minimal, just a tiny toast-like message (not intrusive)
                        console.log('downloading PDF ...');
                    }
                });
            });
