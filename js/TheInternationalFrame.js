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


document.querySelectorAll('.btn-download[download]').forEach(button => {
    button.addEventListener('click', function (e) {
        if (this.href.includes('.pdf')) {
            console.log('downloading PDF ...');
        }
    });
});
