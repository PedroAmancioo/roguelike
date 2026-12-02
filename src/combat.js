export class CombatSystem {
    constructor(player, enemy) {
        this.player = {
            ...player,
            x: 2,
            y: 4,
            selectedAbility: 0
        };
        this.enemy = {
            ...enemy,
            x: 7,
            y: 4
        };

        this.gridWidth = 10;
        this.gridHeight = 7;
        this.cellSize = 64;

        this.turn = 'player'; // 'player' ou 'enemy'
        this.selectedCell = null;
        this.validMoves = [];
        this.validTargets = [];
        this.state = 'selecting'; // 'selecting', 'moving', 'targeting', 'animating'
        this.message = 'Seu turno! Selecione uma ação.';
    }

    handleClick(canvasX, canvasY, renderer) {
        const result = {
            log: null,
            logType: 'combat',
            updateStats: false,
            combatEnd: false,
            victory: false
        };

        // Calcula offset do grid no canvas
        const gridPixelWidth = this.gridWidth * this.cellSize;
        const gridPixelHeight = this.gridHeight * this.cellSize;
        const offsetX = (800 - gridPixelWidth) / 2;
        const offsetY = 50;

        // Clique na área de habilidades
        const abilityY = gridPixelHeight + offsetY + 20;
        if (canvasY >= abilityY && canvasY < abilityY + 80) {
            const abilityX = offsetX;
            const abilityWidth = 180;

            for (let i = 0; i < this.player.abilities.length; i++) {
                const ability = this.player.abilities[i];
                const ax = abilityX + i * (abilityWidth + 10);

                if (canvasX >= ax && canvasX < ax + abilityWidth) {
                    if (ability.currentCooldown === 0) {
                        this.player.selectedAbility = i;
                        this.calculateValidTargets();
                        this.message = `${ability.name} selecionado. Escolha um alvo.`;
                    }
                    return result;
                }
            }
        }

        // Clique no grid
        const gridX = Math.floor((canvasX - offsetX) / this.cellSize);
        const gridY = Math.floor((canvasY - offsetY) / this.cellSize);

        if (gridX >= 0 && gridX < this.gridWidth && gridY >= 0 && gridY < this.gridHeight) {
            if (this.turn === 'player' && this.state === 'selecting') {
                // Verifica se clicou no inimigo para atacar
                const ability = this.player.abilities[this.player.selectedAbility];
                this.calculateValidTargets();

                if (this.validTargets.some(t => t.x === gridX && t.y === gridY)) {
                    // Ataca
                    const attackResult = this.playerAttack();
                    result.log = attackResult.log;
                    result.updateStats = true;

                    if (this.enemy.hp <= 0) {
                        result.combatEnd = true;
                        result.victory = true;
                    } else {
                        // Turno do inimigo
                        this.turn = 'enemy';
                        setTimeout(() => {
                            const enemyResult = this.enemyTurn();
                            if (enemyResult.log) {
                                renderer.game.ui.addLog(enemyResult.log, 'combat');
                                renderer.game.ui.updateStats(this.player, renderer.game.state.floor);
                            }

                            if (this.player.hp <= 0) {
                                renderer.game.endCombat(false);
                            } else {
                                this.turn = 'player';
                                this.decreaseCooldowns();
                                this.message = 'Seu turno!';
                            }
                        }, 1000);
                    }
                }
            }
        }

        return result;
    }

    calculateValidTargets() {
        this.validTargets = [];
        const ability = this.player.abilities[this.player.selectedAbility];

        const dist = Math.abs(this.enemy.x - this.player.x) + Math.abs(this.enemy.y - this.player.y);

        if (dist <= ability.range) {
            this.validTargets.push({ x: this.enemy.x, y: this.enemy.y });
        }
    }

    playerAttack() {
        const ability = this.player.abilities[this.player.selectedAbility];

        const baseDamage = this.player.attack * ability.damage;
        const damage = Math.max(1, Math.floor(baseDamage - this.enemy.defense * 0.5));

        this.enemy.hp = Math.max(0, this.enemy.hp - damage);

        // Cooldown
        if (ability.cooldown) {
            ability.currentCooldown = ability.cooldown;
        }

        return {
            log: `${ability.name}! Causou ${damage} de dano. ${this.enemy.name}: ${this.enemy.hp}/${this.enemy.maxHp} HP`
        };
    }

    enemyTurn() {
        // IA simples: ataca o player se estiver no alcance, senão se move
        const dist = Math.abs(this.enemy.x - this.player.x) + Math.abs(this.enemy.y - this.player.y);

        if (dist <= 1) {
            // Ataca
            const baseDamage = this.enemy.attack;
            const damage = Math.max(1, Math.floor(baseDamage - this.player.defense * 0.5));

            this.player.hp = Math.max(0, this.player.hp - damage);

            return {
                log: `${this.enemy.name} atacou! Você recebeu ${damage} de dano.`
            };
        } else {
            // Move em direção ao player
            if (Math.abs(this.enemy.x - this.player.x) > Math.abs(this.enemy.y - this.player.y)) {
                this.enemy.x += this.enemy.x < this.player.x ? 1 : -1;
            } else {
                this.enemy.y += this.enemy.y < this.player.y ? 1 : -1;
            }

            return {
                log: `${this.enemy.name} se aproxima...`
            };
        }
    }

    decreaseCooldowns() {
        for (const ability of this.player.abilities) {
            if (ability.currentCooldown > 0) {
                ability.currentCooldown--;
            }
        }
    }
}
