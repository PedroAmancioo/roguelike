export class Renderer {
    constructor(ctx, width, height) {
        this.ctx = ctx;
        this.width = width;
        this.height = height;
        this.game = null; // Será setado depois
    }

    renderExploration(world, player) {
        const tileSize = 24; // Aumentado de 16 para 24 (50% maior)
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
        const cellSize = 48; // Reduzido de 64 para 48 para caber melhor
        const gridWidth = combat.gridWidth;
        const gridHeight = combat.gridHeight;

        const gridPixelWidth = gridWidth * cellSize;
        const gridPixelHeight = gridHeight * cellSize;

        // Centraliza o grid (mais pra cima)
        const offsetX = (this.width - gridPixelWidth) / 2;
        const offsetY = 30;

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

                // Destaque para movimentos válidos (tiles verdes)
                if (combat.phase === 'SELECTING_MOVE') {
                    const isValidMove = combat.validMoves.some(m => m.x === x && m.y === y);
                    if (isValidMove) {
                        this.ctx.fillStyle = 'rgba(81, 207, 102, 0.4)';
                        this.ctx.fillRect(screenX, screenY, cellSize, cellSize);
                    }
                }

                // Grid lines
                this.ctx.strokeStyle = '#1a1a1a';
                this.ctx.strokeRect(screenX, screenY, cellSize, cellSize);
            }
        }

        // Armazena offsets para cálculos de clique
        this.combatGridOffset = { x: offsetX, y: offsetY, cellSize };

        // Player
        const playerX = offsetX + combat.playerGridPos.x * cellSize;
        const playerY = offsetY + combat.playerGridPos.y * cellSize;
        this.drawCombatPlayer(playerX, playerY, cellSize);

        // Enemy
        const enemyX = offsetX + combat.enemyGridPos.x * cellSize;
        const enemyY = offsetY + combat.enemyGridPos.y * cellSize;
        this.drawCombatEnemy(enemyX, enemyY, cellSize, combat.enemy);

        // HP Bars
        this.drawCombatHPBar(playerX + cellSize/2, playerY - 10, combat.player.hp, combat.player.maxHp, '#4dabf7');
        this.drawCombatHPBar(enemyX + cellSize/2, enemyY - 10, combat.enemy.hp, combat.enemy.maxHp, '#ff6b6b');

        // Message
        this.ctx.fillStyle = '#fff';
        this.ctx.font = 'bold 16px Courier New';
        this.ctx.textAlign = 'center';
        this.ctx.fillText(combat.message, this.width / 2, 30);

        // Action buttons (estilo Yomi Hustle)
        this.drawActionButtons(combat, offsetX, offsetY + gridPixelHeight + 20);

        this.ctx.textAlign = 'left';
    }

    // Converte clique em posição do grid
    getGridPositionFromClick(canvasX, canvasY, combat) {
        if (!this.combatGridOffset) return null;

        const { x: offsetX, y: offsetY, cellSize } = this.combatGridOffset;

        const gridX = Math.floor((canvasX - offsetX) / cellSize);
        const gridY = Math.floor((canvasY - offsetY) / cellSize);

        if (gridX >= 0 && gridX < combat.gridWidth && gridY >= 0 && gridY < combat.gridHeight) {
            return { x: gridX, y: gridY };
        }

        return null;
    }

    drawActionButtons(combat, x, y) {
        const buttonWidth = 125;
        const buttonHeight = 45;
        const gap = 8;
        const buttonsPerRow = 3;

        const actions = [
            { type: 'attack', label: 'ATACAR', color: '#c92a2a', data: { abilityIndex: 0 } },
            { type: 'ability', label: 'GOLPE FORTE', color: '#862e9c', data: { abilityIndex: 1 },
              cooldown: combat.player.abilities[1].currentCooldown },
            { type: 'ability', label: 'FIREBALL', color: '#d9480f', data: { abilityIndex: 2 },
              cooldown: combat.player.abilities[2].currentCooldown },
            { type: 'move', label: 'MOVER', color: '#1864ab', data: {} },
            { type: 'defend', label: 'DEFENDER', color: '#2b8a3e', data: {} },
            { type: 'flee', label: 'FUGIR', color: '#495057', data: {} }
        ];

        // Armazena botões para hit-testing
        this.combatButtons = [];

        for (let i = 0; i < actions.length; i++) {
            const row = Math.floor(i / buttonsPerRow);
            const col = i % buttonsPerRow;

            const bx = x + col * (buttonWidth + gap);
            const by = y + row * (buttonHeight + gap);

            const action = actions[i];
            const isDisabled = action.cooldown > 0;

            // Background
            this.ctx.fillStyle = isDisabled ? '#1a1a1a' : action.color;
            this.ctx.fillRect(bx, by, buttonWidth, buttonHeight);

            // Border
            this.ctx.strokeStyle = isDisabled ? '#333' : '#fff';
            this.ctx.lineWidth = 2;
            this.ctx.strokeRect(bx, by, buttonWidth, buttonHeight);

            // Label
            this.ctx.fillStyle = isDisabled ? '#666' : '#fff';
            this.ctx.font = 'bold 12px Courier New';
            this.ctx.textAlign = 'center';
            this.ctx.fillText(action.label, bx + buttonWidth/2, by + buttonHeight/2 + 5);

            // Cooldown
            if (isDisabled && action.cooldown) {
                this.ctx.font = 'bold 18px Courier New';
                this.ctx.fillText(action.cooldown.toString(), bx + buttonWidth/2, by + buttonHeight/2 - 8);
            }

            // Armazena para hit-testing
            if (!isDisabled) {
                this.combatButtons.push({
                    x: bx,
                    y: by,
                    width: buttonWidth,
                    height: buttonHeight,
                    action: action
                });
            }
        }

        this.ctx.textAlign = 'left';
    }

    getCombatActionFromClick(canvasX, canvasY, combat) {
        if (!this.combatButtons) return null;

        for (const button of this.combatButtons) {
            if (canvasX >= button.x && canvasX < button.x + button.width &&
                canvasY >= button.y && canvasY < button.y + button.height) {
                return {
                    type: button.action.type,
                    data: button.action.data
                };
            }
        }

        return null;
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

    renderGameOver() {
        // Background escuro
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.9)';
        this.ctx.fillRect(0, 0, this.width, this.height);

        // Título "GAME OVER"
        this.ctx.fillStyle = '#ff6b6b';
        this.ctx.font = 'bold 60px Courier New';
        this.ctx.textAlign = 'center';
        this.ctx.fillText('GAME OVER', this.width / 2, this.height / 2 - 50);

        // Instruções
        this.ctx.fillStyle = '#fff';
        this.ctx.font = '20px Courier New';
        this.ctx.fillText('Pressione ENTER ou clique para reiniciar', this.width / 2, this.height / 2 + 50);

        this.ctx.textAlign = 'left';
    }
}
