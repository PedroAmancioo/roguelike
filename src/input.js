export class Input {
    constructor() {
        this.keys = {};
        this.onMove = null;
        this.onClick = null;
        this.onKey = null;
        this.onNavigate = null; // Para navegação em menus
        this.onConfirm = null;  // Para confirmar seleção
        this.onCancel = null;   // Para cancelar/voltar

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

            // Navegação em menus (setas cima/baixo)
            if (this.onNavigate) {
                if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
                    this.onNavigate(-1);
                    e.preventDefault();
                } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
                    this.onNavigate(1);
                    e.preventDefault();
                }
            }

            // Confirmar (Enter ou Espaço)
            if (this.onConfirm) {
                if (e.key === 'Enter' || e.key === ' ') {
                    this.onConfirm();
                    e.preventDefault();
                }
            }

            // Cancelar (Esc ou X)
            if (this.onCancel) {
                if (e.key === 'Escape' || e.key === 'x' || e.key === 'X') {
                    this.onCancel();
                    e.preventDefault();
                }
            }

            // Movimento na exploração (WASD)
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
