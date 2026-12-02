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

        this.mode = 'exploration'; // 'exploration' ou 'combat'
        this.lastTime = 0;

        this.init();
    }

    init() {
        // Gera o primeiro piso
        this.world = new World(1);
        this.state.player.x = this.world.startX;
        this.state.player.y = this.world.startY;

        // Setup input handlers
        this.input.onMove = (dx, dy) => {
            if (this.mode === 'exploration') {
                this.handleExplorationMove(dx, dy);
            }
        };

        this.input.onClick = (x, y) => {
            if (this.mode === 'combat') {
                this.handleCombatClick(x, y);
            }
        };

        this.ui.addLog('Bem-vindo ao OmniRoute!', 'info');
        this.ui.addLog('Explore a dungeon e derrote os inimigos.', 'info');

        // Start game loop
        requestAnimationFrame((time) => this.gameLoop(time));
    }

    handleExplorationMove(dx, dy) {
        const newX = this.state.player.x + dx;
        const newY = this.state.player.y + dy;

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

        // Verifica inimigo
        const enemy = this.world.enemies.find(e => e.x === x && e.y === y && e.alive);
        if (enemy) {
            this.startCombat(enemy);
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
        for (const enemy of this.world.enemies) {
            if (!enemy.alive) continue;

            // Verifica se player está no campo de visão do inimigo
            const dist = Math.abs(enemy.x - this.state.player.x) + Math.abs(enemy.y - this.state.player.y);

            if (dist <= enemy.aggroRange && this.world.hasLineOfSight(enemy.x, enemy.y, this.state.player.x, this.state.player.y)) {
                // Move em direção ao player
                const dx = Math.sign(this.state.player.x - enemy.x);
                const dy = Math.sign(this.state.player.y - enemy.y);

                // Tenta mover horizontal ou vertical
                if (Math.abs(dx) > Math.abs(dy) && this.world.isWalkable(enemy.x + dx, enemy.y)) {
                    enemy.x += dx;
                } else if (this.world.isWalkable(enemy.x, enemy.y + dy)) {
                    enemy.y += dy;
                }

                // Se chegou no player, inicia combate
                if (enemy.x === this.state.player.x && enemy.y === this.state.player.y) {
                    this.startCombat(enemy);
                }
            } else if (Math.random() < 0.3) {
                // Movimento aleatório
                const dirs = [[0, 1], [0, -1], [1, 0], [-1, 0]];
                const [dx, dy] = dirs[Math.floor(Math.random() * dirs.length)];
                if (this.world.isWalkable(enemy.x + dx, enemy.y + dy)) {
                    enemy.x += dx;
                    enemy.y += dy;
                }
            }
        }
    }

    startCombat(enemy) {
        this.mode = 'combat';
        this.combat = new CombatSystem(this.state.player, enemy);
        this.ui.addLog(`Combate iniciado contra ${enemy.name}!`, 'combat');
    }

    handleCombatClick(canvasX, canvasY) {
        if (!this.combat) return;

        const result = this.combat.handleClick(canvasX, canvasY, this.renderer);

        if (result.log) {
            this.ui.addLog(result.log, result.logType || 'combat');
        }

        if (result.updateStats) {
            this.ui.updateStats(this.state.player, this.state.floor);
        }

        if (result.combatEnd) {
            this.endCombat(result.victory);
        }
    }

    endCombat(victory) {
        if (victory) {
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

            // Remove inimigo do mundo
            this.combat.enemy.alive = false;

        } else {
            this.ui.addLog('Você foi derrotado... Game Over!', 'combat');
            // TODO: implementar game over screen
            setTimeout(() => {
                location.reload();
            }, 2000);
        }

        this.ui.updateStats(this.state.player, this.state.floor);
        this.mode = 'exploration';
        this.combat = null;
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
        }

        requestAnimationFrame((time) => this.gameLoop(time));
    }
}

// Start game when page loads
window.addEventListener('load', () => {
    new Game();
});
