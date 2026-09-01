const celebrateBtn = document.getElementById("celebrateBtn");

        function celebrate() {
            const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
            if (reduced) return;

            const count = 34;
            for (let i = 0; i < count; i++) {
                const piece = document.createElement("span");
                piece.className = "confetti";
                piece.style.left = Math.random() * 100 + "vw";
                piece.style.setProperty("--x", (Math.random() * 220 - 110) + "px");
                piece.style.setProperty("--r", (Math.random() * 720 - 360) + "deg");
                piece.style.animationDelay = (Math.random() * .28) + "s";
                piece.style.background = ["#5851ec", "#0a0a0a", "#b3401f", "#0a8a4a", "#cfcfd4"][i % 5];
                piece.style.transform = `rotate(${Math.random() * 30}deg)`;
                document.body.appendChild(piece);
                setTimeout(() => piece.remove(), 2400);
            }
        }

        celebrateBtn.addEventListener("click", celebrate);
