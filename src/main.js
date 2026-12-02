import { Renderer } from './renderer.js';
import { Input } from './input.js';
import { World } from './world.js';
import { GameState } from './gameState.js';
import { CombatSystem } from './combat.js';
import { UI } from './ui.js';

class Game {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');

        this.renderer = new Renderer(this.ctx, this.canvas.width, this.canvas.height);
        this.renderer.game = this; // Conecta o renderer ao game
        this.input = new Input();
        this.ui = new UI();
        this.state = new GameState();
        this.world = null;
        this.combat = null;

        this.mode = 'exploration'; // 'exploration', 'combat', 'gameover'
        this.inCombat = false; // Flag para prevenir múltiplos combates
        this.lastTime = 0;

        this.init();
    }

    init() {
        // Gera o primeiro piso
        this.world = new World(1);
        this.state.player.x = this.world.startX;
        this.state.player.y = this.world.startY;

        // Setup input handlers para exploração
        this.input.onMove = (dx, dy) => {
            if (this.mode === 'exploration') {
                this.handleExplorationMove(dx, dy);
            }
        };

        // Setup input handlers para combate
        this.input.onNavigate = (direction) => {
            if (this.mode === 'combat' && this.combat) {
                this.combat.navigateCommand(direction);
            }
        };

        this.input.onConfirm = () => {
            if (this.mode === 'combat' && this.combat) {
                this.handleCombatConfirm();
            }
        };

        this.input.onCancel = () => {
            if (this.mode === 'combat' && this.combat) {
                this.combat.cancelCommand();
            }
        };

        this.input.onClick = (x, y) => {
            if (this.mode === 'combat') {
                this.handleCombatClick(x, y);
            } else if (this.mode === 'gameover') {
                this.restartGame();
            }
        };

        this.input.onKey = (key) => {
            if (this.mode === 'gameover' && key === 'Enter') {
                this.restartGame();
            }
        };

        this.ui.addLog('Bem-vindo ao OmniRoute!', 'info');
        this.ui.addLog('Explore a dungeon e derrote os inimigos.', 'info');
        this.ui.updateStats(this.state.player, this.state.floor);

        // Start game loop
        requestAnimationFrame((time) => this.gameLoop(time));
    }

    handleExplorationMove(dx, dy) {
        const newX = this.state.player.x + dx;
        const newY = this.state.player.y + dy;

        // Verifica se tem inimigo no tile (bump combat)
        const enemy = this.world.enemies.find(e => e.x === newX && e.y === newY && e.alive);
        if (enemy) {
            this.startCombat(enemy);
            return;
        }

        // Verifica colisão com paredes
        if (this.world.isWalkable(newX, newY)) {
            this.state.player.x = newX;
            this.state.player.y = newY;

            // Verifica interações
            this.checkInteractions(newX, newY);

            // Atualiza FOV
            this.world.updateFOV(this.state.player.x, this.state.player.y);

            // Movimenta inimigos
            this.updateEnemies();
        }
    }

    checkInteractions(x, y) {
        // Verifica escada
        if (x === this.world.exitX && y === this.world.exitY) {
            this.descendFloor();
            return;
        }

        // Verifica item
        const itemIndex = this.world.items.findIndex(item => item.x === x && item.y === y);
        if (itemIndex !== -1) {
            const item = this.world.items[itemIndex];
            this.collectItem(item);
            this.world.items.splice(itemIndex, 1);
            return;
        }
    }

    collectItem(item) {
        if (item.type === 'health') {
            const healed = Math.min(20, this.state.player.maxHp - this.state.player.hp);
            this.state.player.hp += healed;
            this.ui.addLog(`Coletou poção de vida! +${healed} HP`, 'success');
        } else if (item.type === 'gold') {
            this.state.player.gold += item.value;
            this.ui.addLog(`Coletou ${item.value} ouro!`, 'success');
        }
        this.ui.updateStats(this.state.player, this.state.floor);
    }

    updateEnemies() {
        // Previne múltiplos combates simultâneos
        if (this.inCombat) return;

        for (const enemy of this.world.enemies) {
            if (!enemy.alive) continue;

            // Verifica se player está no campo de visão do inimigo
            const dist = Math.abs(enemy.x - this.state.player.x) + Math.abs(enemy.y - this.state.player.y);

            if (dist <= enemy.aggroRange && this.world.hasLineOfSight(enemy.x, enemy.y, this.state.player.x, this.state.player.y)) {
                // Move em direção ao player
                const dx = Math.sign(this.state.player.x - enemy.x);
                const dy = Math.sign(this.state.player.y - enemy.y);

                let moved = false;

                // Tenta mover horizontal ou vertical
                if (Math.abs(dx) > Math.abs(dy)) {
                    const newX = enemy.x + dx;
                    if (newX === this.state.player.x && enemy.y === this.state.player.y) {
                        // Bump no player - inicia combate
                        this.startCombat(enemy);
                        break; // Importante: sai do loop após iniciar combate
                    } else if (this.world.isWalkable(newX, enemy.y)) {
                        enemy.x = newX;
                        moved = true;
                    }
                }

                if (!moved) {
                    const newY = enemy.y + dy;
                    if (enemy.x === this.state.player.x && newY === this.state.player.y) {
                        // Bump no player - inicia combate
                        this.startCombat(enemy);
                        break; // Importante: sai do loop após iniciar combate
                    } else if (this.world.isWalkable(enemy.x, newY)) {
                        enemy.y = newY;
                    }
                }
            } else if (Math.random() < 0.3) {
                // Movimento aleatório
                const dirs = [[0, 1], [0, -1], [1, 0], [-1, 0]];
                const [dx, dy] = dirs[Math.floor(Math.random() * dirs.length)];
                const newX = enemy.x + dx;
                const newY = enemy.y + dy;

                if (this.world.isWalkable(newX, newY)) {
                    enemy.x = newX;
                    enemy.y = newY;
                }
            }
        }
    }

    startCombat(enemy) {
        this.mode = 'combat';
        this.inCombat = true;
        this.combat = new CombatSystem(this.state.player, enemy);
        this.ui.addLog(`Combate iniciado contra ${enemy.name}!`, 'combat');
    }

    handleCombatConfirm() {
        const result = this.combat.confirmCommand();

        if (result?.readyToExecute) {
            // Executa as ações após confirmar
            setTimeout(() => {
                this.executeCombatActions();
            }, 300);
        }
    }

    handleCombatClick(canvasX, canvasY) {
        if (!this.combat) return;

        // Verifica clique nos comandos ou habilidades
        const selection = this.renderer.getCombatSelectionFromClick(canvasX, canvasY, this.combat);

        if (selection) {
            if (selection.type === 'command') {
                this.combat.selectedCommand = selection.index;
                this.handleCombatConfirm();
            } else if (selection.type === 'ability') {
                this.combat.selectedAbility = selection.index;
                this.handleCombatConfirm();
            }
        }
    }

    executeCombatActions() {
        const result = this.combat.executeActions();

        if (!result) return;

        // Processa eventos
        for (const event of result.events) {
            switch (event.type) {
                case 'message':
                    this.ui.addLog(event.text, 'combat');
                    break;

                case 'damage':
                    this.ui.addLog(event.text || `Dano: ${event.amount}`, 'combat');
                    break;

                case 'victory':
                    this.endCombat(true);
                    break;

                case 'defeat':
                    this.endCombat(false);
                    break;

                case 'fled':
                    this.ui.addLog('Você fugiu do combate!', 'info');
                    this.endCombat(null); // null = fuga
                    break;

                case 'new_turn':
                    // Continua o combate
                    break;
            }
        }

        // Atualiza stats
        this.ui.updateStats(this.state.player, this.state.floor);
    }

    endCombat(victory) {
        if (victory === true) {
            const xpGain = this.combat.enemy.xpReward;
            const goldGain = this.combat.enemy.goldReward;

            this.state.player.xp += xpGain;
            this.state.player.gold += goldGain;

            this.ui.addLog(`Vitória! +${xpGain} XP, +${goldGain} ouro`, 'success');

            // Level up
            while (this.state.player.xp >= this.state.player.xpToNext) {
                this.state.player.xp -= this.state.player.xpToNext;
                this.state.player.level++;
                this.state.player.maxHp += 10;
                this.state.player.hp = this.state.player.maxHp;
                this.state.player.attack += 2;
                this.state.player.defense += 1;
                this.state.player.xpToNext = Math.floor(this.state.player.xpToNext * 1.5);

                this.ui.addLog(`LEVEL UP! Agora você é level ${this.state.player.level}!`, 'success');
            }

            // Remove inimigo do mundo (referência correta agora)
            this.combat.enemy.alive = false;

        } else if (victory === false) {
            // Game Over
            this.showGameOver();
            return;
        }
        // Se victory === null, foi fuga (inimigo continua vivo)

        this.ui.updateStats(this.state.player, this.state.floor);
        this.mode = 'exploration';
        this.inCombat = false;
        this.combat = null;
    }

    showGameOver() {
        this.mode = 'gameover';
        this.ui.addLog('Você foi derrotado... Game Over!', 'combat');
    }

    restartGame() {
        // Reinicia o jogo
        this.state = new GameState();
        this.world = new World(1);
        this.state.player.x = this.world.startX;
        this.state.player.y = this.world.startY;
        this.mode = 'exploration';
        this.inCombat = false;
        this.combat = null;

        this.ui.addLog('Novo jogo iniciado!', 'info');
        this.ui.updateStats(this.state.player, this.state.floor);
    }

    descendFloor() {
        this.state.floor++;
        this.world = new World(this.state.floor);
        this.state.player.x = this.world.startX;
        this.state.player.y = this.world.startY;

        // Cura parcial
        this.state.player.hp = Math.min(this.state.player.hp + 20, this.state.player.maxHp);

        this.ui.addLog(`Desceu para o piso ${this.state.floor}!`, 'info');
        this.ui.updateStats(this.state.player, this.state.floor);
    }

    gameLoop(currentTime) {
        const deltaTime = (currentTime - this.lastTime) / 1000;
        this.lastTime = currentTime;

        // Clear
        this.ctx.fillStyle = '#000';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        // Render baseado no modo
        if (this.mode === 'exploration') {
            this.renderer.renderExploration(this.world, this.state.player);
        } else if (this.mode === 'combat') {
            this.renderer.renderCombat(this.combat);
        } else if (this.mode === 'gameover') {
            this.renderer.renderGameOver();
        }

        requestAnimationFrame((time) => this.gameLoop(time));
    }
}

// Start game when page loads
window.addEventListener('load', () => {
    new Game();
});
