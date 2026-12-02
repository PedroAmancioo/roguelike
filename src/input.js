export class Input {
    constructor() {
        this.keys = {};
        this.onMove = null;
        this.onClick = null;
        this.onKey = null;

        this.setupKeyboard();
        this.setupMouse();
    }

    setupKeyboard() {
        window.addEventListener('keydown', (e) => {
            this.keys[e.key] = true;

            // Callback genérico para teclas
            if (this.onKey) {
                this.onKey(e.key);
            }

            if (this.onMove) {
                let dx = 0, dy = 0;

                if (e.key === 'w' || e.key === 'W' || e.key === 'ArrowUp') {
                    dy = -1;
                } else if (e.key === 's' || e.key === 'S' || e.key === 'ArrowDown') {
                    dy = 1;
                } else if (e.key === 'a' || e.key === 'A' || e.key === 'ArrowLeft') {
                    dx = -1;
                } else if (e.key === 'd' || e.key === 'D' || e.key === 'ArrowRight') {
                    dx = 1;
                }

                if (dx !== 0 || dy !== 0) {
                    this.onMove(dx, dy);
                    e.preventDefault();
                }
            }
        });

        window.addEventListener('keyup', (e) => {
            this.keys[e.key] = false;
        });
    }

    setupMouse() {
        const canvas = document.getElementById('gameCanvas');

        canvas.addEventListener('click', (e) => {
            if (this.onClick) {
                const rect = canvas.getBoundingClientRect();
                const x = e.clientX - rect.left;
                const y = e.clientY - rect.top;
                this.onClick(x, y);
            }
        });
    }
}
