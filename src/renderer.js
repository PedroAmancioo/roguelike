export class Renderer {
    constructor(ctx, width, height) {
        this.ctx = ctx;
        this.width = width;
        this.height = height;
        this.game = null; // Será setado depois
    }

    renderExploration(world, player) {
        const tileSize = 16;
        const viewWidth = Math.floor(this.width / tileSize);
        const viewHeight = Math.floor(this.height / tileSize);

        // Camera centralizada no player
        const cameraX = player.x - Math.floor(viewWidth / 2);
        const cameraY = player.y - Math.floor(viewHeight / 2);

        // Render tiles
        for (let vy = 0; vy < viewHeight; vy++) {
            for (let vx = 0; vx < viewWidth; vx++) {
                const wx = cameraX + vx;
                const wy = cameraY + vy;

                if (wx < 0 || wx >= world.width || wy < 0 || wy >= world.height) {
                    continue;
                }

                const screenX = vx * tileSize;
                const screenY = vy * tileSize;

                if (world.visible[wy][wx]) {
                    // Visível agora
                    this.drawTile(screenX, screenY, tileSize, world.tiles[wy][wx], 1.0);

                    // Items
                    const item = world.items.find(i => i.x === wx && i.y === wy);
                    if (item) {
                        this.drawItem(screenX, screenY, tileSize, item);
                    }

                    // Enemies
                    const enemy = world.enemies.find(e => e.x === wx && e.y === wy && e.alive);
                    if (enemy) {
                        this.drawEnemy(screenX, screenY, tileSize, enemy);
                    }

                } else if (world.explored[wy][wx]) {
                    // Já explorado mas não visível
                    this.drawTile(screenX, screenY, tileSize, world.tiles[wy][wx], 0.3);
                }
            }
        }

        // Render player
        const playerScreenX = (player.x - cameraX) * tileSize;
        const playerScreenY = (player.y - cameraY) * tileSize;
        this.drawPlayer(playerScreenX, playerScreenY, tileSize);
    }

    drawTile(x, y, size, type, alpha) {
        this.ctx.globalAlpha = alpha;

        if (type === 0) {
            // Parede
            this.ctx.fillStyle = '#4a4a4a';
            this.ctx.fillRect(x, y, size, size);

            // Detalhe
            this.ctx.fillStyle = '#3a3a3a';
            this.ctx.fillRect(x + 2, y + 2, size - 4, size - 4);

        } else if (type === 1) {
            // Chão
            this.ctx.fillStyle = '#2a2a2a';
            this.ctx.fillRect(x, y, size, size);

            // Textura
            this.ctx.fillStyle = '#323232';
            if ((x + y) % 32 < 16) {
                this.ctx.fillRect(x + size/2, y, size/2, size/2);
                this.ctx.fillRect(x, y + size/2, size/2, size/2);
            }

        } else if (type === 2) {
            // Escada
            this.ctx.fillStyle = '#2a2a2a';
            this.ctx.fillRect(x, y, size, size);

            this.ctx.fillStyle = '#8b7355';
            for (let i = 0; i < 4; i++) {
                this.ctx.fillRect(x + 2, y + 2 + i * 3, size - 4, 2);
            }
        }

        this.ctx.globalAlpha = 1.0;
    }

    drawPlayer(x, y, size) {
        // Corpo (azul)
        this.ctx.fillStyle = '#4dabf7';
        this.ctx.fillRect(x + 4, y + 4, size - 8, size - 8);

        // Contorno
        this.ctx.strokeStyle = '#1971c2';
        this.ctx.lineWidth = 1;
        this.ctx.strokeRect(x + 4, y + 4, size - 8, size - 8);

        // Olhos
        this.ctx.fillStyle = '#fff';
        this.ctx.fillRect(x + 5, y + 6, 2, 2);
        this.ctx.fillRect(x + size - 7, y + 6, 2, 2);

        // Detalhe (escudo)
        this.ctx.fillStyle = '#ffd43b';
        this.ctx.fillRect(x + size - 10, y + size - 7, 3, 3);
    }

    drawEnemy(x, y, size, enemy) {
        let color, secondColor;

        if (enemy.sprite === 'goblin') {
            color = '#51cf66';
            secondColor = '#2f9e44';
        } else if (enemy.sprite === 'orc') {
            color = '#ff6b6b';
            secondColor = '#c92a2a';
        } else if (enemy.sprite === 'skeleton') {
            color = '#e9ecef';
            secondColor = '#adb5bd';
        } else {
            color = '#ff6b6b';
            secondColor = '#c92a2a';
        }

        // Corpo
        this.ctx.fillStyle = color;
        this.ctx.fillRect(x + 4, y + 4, size - 8, size - 8);

        // Contorno
        this.ctx.strokeStyle = secondColor;
        this.ctx.lineWidth = 1;
        this.ctx.strokeRect(x + 4, y + 4, size - 8, size - 8);

        // Olhos vermelhos
        this.ctx.fillStyle = '#fa5252';
        this.ctx.fillRect(x + 5, y + 6, 2, 2);
        this.ctx.fillRect(x + size - 7, y + 6, 2, 2);

        // HP bar mini
        const hpPercent = enemy.hp / enemy.maxHp;
        this.ctx.fillStyle = '#000';
        this.ctx.fillRect(x + 2, y + size - 3, size - 4, 2);
        this.ctx.fillStyle = '#fa5252';
        this.ctx.fillRect(x + 2, y + size - 3, (size - 4) * hpPercent, 2);
    }

    drawItem(x, y, size, item) {
        if (item.type === 'health') {
            // Poção vermelha
            this.ctx.fillStyle = '#ff6b6b';
            this.ctx.fillRect(x + 6, y + 8, 4, 6);
            this.ctx.fillStyle = '#fa5252';
            this.ctx.fillRect(x + 6, y + 8, 4, 2);

        } else if (item.type === 'gold') {
            // Moeda dourada
            this.ctx.fillStyle = '#ffd43b';
            this.ctx.beginPath();
            this.ctx.arc(x + size/2, y + size/2, 3, 0, Math.PI * 2);
            this.ctx.fill();

            this.ctx.fillStyle = '#fab005';
            this.ctx.fillRect(x + size/2 - 1, y + size/2 - 1, 2, 2);
        }
    }

    renderCombat(combat) {
        const cellSize = combat.cellSize;
        const gridWidth = combat.gridWidth;
        const gridHeight = combat.gridHeight;

        const gridPixelWidth = gridWidth * cellSize;
        const gridPixelHeight = gridHeight * cellSize;

        // Centraliza o grid
        const offsetX = (this.width - gridPixelWidth) / 2;
        const offsetY = 50;

        // Background
        this.ctx.fillStyle = '#1a1a1a';
        this.ctx.fillRect(0, 0, this.width, this.height);

        // Grid
        for (let y = 0; y < gridHeight; y++) {
            for (let x = 0; x < gridWidth; x++) {
                const screenX = offsetX + x * cellSize;
                const screenY = offsetY + y * cellSize;

                // Célula base
                const isEven = (x + y) % 2 === 0;
                this.ctx.fillStyle = isEven ? '#2a2a2a' : '#252525';
                this.ctx.fillRect(screenX, screenY, cellSize, cellSize);

                // Destaque para alvos válidos
                const isValidTarget = combat.validTargets.some(t => t.x === x && t.y === y);
                if (isValidTarget) {
                    this.ctx.fillStyle = 'rgba(255, 107, 107, 0.3)';
                    this.ctx.fillRect(screenX, screenY, cellSize, cellSize);
                }

                // Grid lines
                this.ctx.strokeStyle = '#1a1a1a';
                this.ctx.strokeRect(screenX, screenY, cellSize, cellSize);
            }
        }

        // Player
        const playerX = offsetX + combat.player.x * cellSize;
        const playerY = offsetY + combat.player.y * cellSize;
        this.drawCombatPlayer(playerX, playerY, cellSize);

        // Enemy
        const enemyX = offsetX + combat.enemy.x * cellSize;
        const enemyY = offsetY + combat.enemy.y * cellSize;
        this.drawCombatEnemy(enemyX, enemyY, cellSize, combat.enemy);

        // HP Bars
        this.drawCombatHPBar(playerX + cellSize/2, playerY - 10, combat.player.hp, combat.player.maxHp, '#4dabf7');
        this.drawCombatHPBar(enemyX + cellSize/2, enemyY - 10, combat.enemy.hp, combat.enemy.maxHp, '#ff6b6b');

        // Abilities UI
        this.drawAbilitiesUI(combat, offsetX, offsetY + gridPixelHeight + 20);

        // Message
        this.ctx.fillStyle = '#fff';
        this.ctx.font = 'bold 16px Courier New';
        this.ctx.textAlign = 'center';
        this.ctx.fillText(combat.message, this.width / 2, 30);

        // Turn indicator
        const turnText = combat.turn === 'player' ? 'SEU TURNO' : 'TURNO DO INIMIGO';
        const turnColor = combat.turn === 'player' ? '#51cf66' : '#ff6b6b';
        this.ctx.fillStyle = turnColor;
        this.ctx.font = 'bold 14px Courier New';
        this.ctx.fillText(turnText, this.width / 2, offsetY + gridPixelHeight + 10);

        this.ctx.textAlign = 'left';
    }

    drawCombatPlayer(x, y, size) {
        const spriteSize = size * 0.6;
        const offset = (size - spriteSize) / 2;

        // Sombra
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
        this.ctx.beginPath();
        this.ctx.ellipse(x + size/2, y + size - 5, spriteSize/2, spriteSize/4, 0, 0, Math.PI * 2);
        this.ctx.fill();

        // Corpo principal
        this.ctx.fillStyle = '#4dabf7';
        this.ctx.fillRect(x + offset + spriteSize/4, y + offset + spriteSize/3, spriteSize/2, spriteSize * 2/3);

        // Cabeça
        this.ctx.fillStyle = '#ffd8a8';
        this.ctx.fillRect(x + offset + spriteSize/3, y + offset, spriteSize/3, spriteSize/3);

        // Olhos
        this.ctx.fillStyle = '#000';
        this.ctx.fillRect(x + offset + spriteSize/3 + 3, y + offset + 5, 3, 3);
        this.ctx.fillRect(x + offset + spriteSize/3 + 10, y + offset + 5, 3, 3);

        // Escudo
        this.ctx.fillStyle = '#ffd43b';
        this.ctx.fillRect(x + offset, y + offset + spriteSize/2, spriteSize/4, spriteSize/3);

        // Espada
        this.ctx.fillStyle = '#868e96';
        this.ctx.fillRect(x + offset + spriteSize * 3/4, y + offset + spriteSize/3, spriteSize/8, spriteSize/2);
        this.ctx.fillStyle = '#5c7cfa';
        this.ctx.fillRect(x + offset + spriteSize * 3/4 - 2, y + offset + spriteSize/3 - 3, spriteSize/8 + 4, 3);
    }

    drawCombatEnemy(x, y, size, enemy) {
        const spriteSize = size * 0.6;
        const offset = (size - spriteSize) / 2;

        // Sombra
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
        this.ctx.beginPath();
        this.ctx.ellipse(x + size/2, y + size - 5, spriteSize/2, spriteSize/4, 0, 0, Math.PI * 2);
        this.ctx.fill();

        let bodyColor, detailColor;

        if (enemy.sprite === 'goblin') {
            bodyColor = '#51cf66';
            detailColor = '#2f9e44';
        } else if (enemy.sprite === 'orc') {
            bodyColor = '#ff6b6b';
            detailColor = '#c92a2a';
        } else if (enemy.sprite === 'skeleton') {
            bodyColor = '#e9ecef';
            detailColor = '#adb5bd';
        } else {
            bodyColor = '#ff6b6b';
            detailColor = '#c92a2a';
        }

        // Corpo
        this.ctx.fillStyle = bodyColor;
        this.ctx.fillRect(x + offset + spriteSize/4, y + offset + spriteSize/3, spriteSize/2, spriteSize * 2/3);

        // Cabeça
        this.ctx.fillRect(x + offset + spriteSize/3, y + offset, spriteSize/3, spriteSize/3);

        // Olhos vermelhos
        this.ctx.fillStyle = '#fa5252';
        this.ctx.fillRect(x + offset + spriteSize/3 + 3, y + offset + 5, 3, 3);
        this.ctx.fillRect(x + offset + spriteSize/3 + 10, y + offset + 5, 3, 3);

        // Detalhe (arma)
        this.ctx.fillStyle = detailColor;
        this.ctx.fillRect(x + offset + spriteSize * 3/4, y + offset + spriteSize/3, spriteSize/8, spriteSize/2);

        // Nome
        this.ctx.fillStyle = '#fff';
        this.ctx.font = '12px Courier New';
        this.ctx.textAlign = 'center';
        this.ctx.fillText(enemy.name, x + size/2, y + size + 15);
        this.ctx.textAlign = 'left';
    }

    drawCombatHPBar(x, y, hp, maxHp, color) {
        const width = 80;
        const height = 8;

        // Background
        this.ctx.fillStyle = '#000';
        this.ctx.fillRect(x - width/2 - 1, y - 1, width + 2, height + 2);

        // Bar
        this.ctx.fillStyle = '#2a2a2a';
        this.ctx.fillRect(x - width/2, y, width, height);

        // Fill
        const fillWidth = (hp / maxHp) * width;
        this.ctx.fillStyle = color;
        this.ctx.fillRect(x - width/2, y, fillWidth, height);

        // Text
        this.ctx.fillStyle = '#fff';
        this.ctx.font = '10px Courier New';
        this.ctx.textAlign = 'center';
        this.ctx.fillText(`${hp}/${maxHp}`, x, y + height - 1);
        this.ctx.textAlign = 'left';
    }

    drawAbilitiesUI(combat, x, y) {
        const abilityWidth = 180;
        const abilityHeight = 70;
        const gap = 10;

        for (let i = 0; i < combat.player.abilities.length; i++) {
            const ability = combat.player.abilities[i];
            const ax = x + i * (abilityWidth + gap);
            const isSelected = combat.player.selectedAbility === i;
            const isOnCooldown = ability.currentCooldown > 0;

            // Background
            if (isSelected && !isOnCooldown) {
                this.ctx.fillStyle = '#495057';
                this.ctx.fillRect(ax - 2, y - 2, abilityWidth + 4, abilityHeight + 4);
            }

            this.ctx.fillStyle = isOnCooldown ? '#1a1a1a' : '#2a2a2a';
            this.ctx.fillRect(ax, y, abilityWidth, abilityHeight);

            this.ctx.strokeStyle = isSelected ? '#4dabf7' : '#444';
            this.ctx.lineWidth = 2;
            this.ctx.strokeRect(ax, y, abilityWidth, abilityHeight);

            // Icon area
            this.ctx.fillStyle = isOnCooldown ? '#111' : '#1a1a1a';
            this.ctx.fillRect(ax + 5, y + 5, 40, 40);

            // Icon (simplified ability visualization)
            if (!isOnCooldown) {
                if (ability.type === 'melee') {
                    this.ctx.fillStyle = '#868e96';
                    this.ctx.fillRect(ax + 15, y + 15, 20, 5);
                    this.ctx.fillRect(ax + 15, y + 10, 5, 10);
                } else if (ability.type === 'ranged') {
                    this.ctx.fillStyle = '#ff922b';
                    this.ctx.beginPath();
                    this.ctx.arc(ax + 25, y + 25, 8, 0, Math.PI * 2);
                    this.ctx.fill();
                }
            }

            // Cooldown overlay
            if (isOnCooldown) {
                this.ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
                this.ctx.fillRect(ax + 5, y + 5, 40, 40);

                this.ctx.fillStyle = '#fff';
                this.ctx.font = 'bold 20px Courier New';
                this.ctx.textAlign = 'center';
                this.ctx.fillText(ability.currentCooldown.toString(), ax + 25, y + 32);
                this.ctx.textAlign = 'left';
            }

            // Text
            this.ctx.fillStyle = isOnCooldown ? '#666' : '#fff';
            this.ctx.font = 'bold 12px Courier New';
            this.ctx.fillText(ability.name, ax + 50, y + 15);

            this.ctx.font = '10px Courier New';
            this.ctx.fillStyle = isOnCooldown ? '#444' : '#aaa';
            this.ctx.fillText(`Dano: ${(ability.damage * 100).toFixed(0)}%`, ax + 50, y + 30);
            this.ctx.fillText(`Alcance: ${ability.range}`, ax + 50, y + 42);

            if (ability.cooldown) {
                this.ctx.fillText(`CD: ${ability.cooldown}`, ax + 50, y + 54);
            }
        }
    }
}
