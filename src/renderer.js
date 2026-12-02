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
        // Background gradient
        const gradient = this.ctx.createLinearGradient(0, 0, 0, this.height);
        gradient.addColorStop(0, '#1a1a2e');
        gradient.addColorStop(1, '#0f0f1e');
        this.ctx.fillStyle = gradient;
        this.ctx.fillRect(0, 0, this.width, this.height);

        // Área de batalha (vista lateral)
        const battleAreaHeight = 350;

        // Desenha inimigo (lado direito, maior)
        this.drawBattleEnemy(600, 150, 128, combat.enemy);

        // Desenha jogador (lado esquerdo, menor)
        this.drawBattlePlayer(150, 180, 96, combat.player);

        // Caixa de mensagem/status no topo
        this.drawMessageBox(combat.message, 50, 20);

        // Menu de comandos na parte inferior
        if (combat.inAbilityMenu) {
            this.drawAbilityMenu(combat);
        } else {
            this.drawCommandMenu(combat);
        }

        // Instruções
        this.ctx.fillStyle = '#888';
        this.ctx.font = '11px Courier New';
        this.ctx.textAlign = 'center';
        this.ctx.fillText('↑↓ ou WS: Navegar | Enter/Espaço: Confirmar | ESC ou X: Voltar', this.width / 2, this.height - 10);
        this.ctx.textAlign = 'left';
    }

    drawMessageBox(message, x, y) {
        const width = this.width - 100;
        const height = 60;

        // Fundo da caixa
        this.ctx.fillStyle = '#2a2a2a';
        this.ctx.fillRect(x, y, width, height);

        // Borda
        this.ctx.strokeStyle = '#4dabf7';
        this.ctx.lineWidth = 3;
        this.ctx.strokeRect(x, y, width, height);

        // Texto
        this.ctx.fillStyle = '#fff';
        this.ctx.font = '16px Courier New';
        this.ctx.textAlign = 'left';

        // Word wrap simples
        const maxWidth = width - 40;
        const words = message.split(' ');
        let line = '';
        let yOffset = y + 30;

        for (let word of words) {
            const testLine = line + word + ' ';
            const metrics = this.ctx.measureText(testLine);
            if (metrics.width > maxWidth && line !== '') {
                this.ctx.fillText(line, x + 20, yOffset);
                line = word + ' ';
                yOffset += 20;
            } else {
                line = testLine;
            }
        }
        this.ctx.fillText(line, x + 20, yOffset);
    }

    drawCommandMenu(combat) {
        const menuX = 50;
        const menuY = 440;
        const commandWidth = 180;
        const commandHeight = 60;
        const gap = 10;

        // Armazena para hit-testing
        this.combatCommands = [];

        for (let i = 0; i < combat.commands.length; i++) {
            const command = combat.commands[i];
            const col = i % 2;
            const row = Math.floor(i / 2);

            const x = menuX + col * (commandWidth + gap);
            const y = menuY + row * (commandHeight + gap);

            const isSelected = combat.selectedCommand === i;

            // Fundo
            this.ctx.fillStyle = isSelected ? '#4dabf7' : '#2a2a2a';
            this.ctx.fillRect(x, y, commandWidth, commandHeight);

            // Borda
            this.ctx.strokeStyle = isSelected ? '#fff' : '#444';
            this.ctx.lineWidth = 2;
            this.ctx.strokeRect(x, y, commandWidth, commandHeight);

            // Cursor
            if (isSelected) {
                this.ctx.fillStyle = '#fff';
                this.ctx.font = 'bold 16px Courier New';
                this.ctx.fillText('▶', x + 10, y + 30);
            }

            // Label
            this.ctx.fillStyle = isSelected ? '#000' : '#fff';
            this.ctx.font = 'bold 16px Courier New';
            this.ctx.fillText(command.label, x + 30, y + 30);

            // Description
            this.ctx.fillStyle = isSelected ? '#222' : '#888';
            this.ctx.font = '12px Courier New';
            this.ctx.fillText(command.description, x + 30, y + 48);

            // Armazena para clique
            this.combatCommands.push({ x, y, width: commandWidth, height: commandHeight, index: i });
        }
    }

    drawAbilityMenu(combat) {
        const menuX = 50;
        const menuY = 420;
        const menuWidth = 700;
        const menuHeight = 160;

        // Fundo do menu
        this.ctx.fillStyle = '#2a2a2a';
        this.ctx.fillRect(menuX, menuY, menuWidth, menuHeight);

        // Borda
        this.ctx.strokeStyle = '#4dabf7';
        this.ctx.lineWidth = 3;
        this.ctx.strokeRect(menuX, menuY, menuWidth, menuHeight);

        // Título
        this.ctx.fillStyle = '#4dabf7';
        this.ctx.font = 'bold 14px Courier New';
        this.ctx.fillText('MAGIAS E HABILIDADES', menuX + 20, menuY + 25);

        // Armazena para hit-testing
        this.combatAbilities = [];

        // Lista de habilidades
        const abilityHeight = 35;
        const startY = menuY + 45;

        for (let i = 0; i < combat.player.abilities.length; i++) {
            const ability = combat.player.abilities[i];
            const y = startY + i * abilityHeight;
            const isSelected = combat.selectedAbility === i;
            const isOnCooldown = ability.currentCooldown > 0;

            // Background da linha
            if (isSelected) {
                this.ctx.fillStyle = 'rgba(77, 171, 247, 0.3)';
                this.ctx.fillRect(menuX + 15, y - 20, menuWidth - 30, abilityHeight - 5);
            }

            // Cursor
            if (isSelected) {
                this.ctx.fillStyle = '#fff';
                this.ctx.font = 'bold 16px Courier New';
                this.ctx.fillText('▶', menuX + 20, y);
            }

            // Nome da habilidade
            this.ctx.fillStyle = isOnCooldown ? '#666' : '#fff';
            this.ctx.font = isSelected ? 'bold 14px Courier New' : '14px Courier New';
            this.ctx.fillText(ability.name, menuX + 45, y);

            // Stats
            this.ctx.font = '12px Courier New';
            this.ctx.fillStyle = isOnCooldown ? '#444' : '#aaa';

            const statsText = `Dano: ${(ability.damage * 100).toFixed(0)}% | Alcance: ${ability.range}`;
            this.ctx.fillText(statsText, menuX + 230, y);

            // Cooldown
            if (ability.cooldown) {
                const cdText = isOnCooldown ? `Recarga: ${ability.currentCooldown}` : `CD: ${ability.cooldown}`;
                this.ctx.fillStyle = isOnCooldown ? '#ff6b6b' : '#888';
                this.ctx.fillText(cdText, menuX + 450, y);
            }

            // Descrição
            this.ctx.fillStyle = isOnCooldown ? '#333' : '#777';
            this.ctx.font = '11px Courier New';
            this.ctx.fillText(ability.description, menuX + 45, y + 12);

            // Armazena para clique
            this.combatAbilities.push({
                x: menuX + 15,
                y: y - 20,
                width: menuWidth - 30,
                height: abilityHeight - 5,
                index: i
            });
        }
    }

    drawBattlePlayer(x, y, size, player) {
        const spriteSize = size;

        // Sombra
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
        this.ctx.beginPath();
        this.ctx.ellipse(x + spriteSize/2, y + spriteSize + 10, spriteSize/2, spriteSize/6, 0, 0, Math.PI * 2);
        this.ctx.fill();

        // Corpo principal
        this.ctx.fillStyle = '#4dabf7';
        this.ctx.fillRect(x + spriteSize/4, y + spriteSize/3, spriteSize/2, spriteSize * 2/3);

        // Cabeça
        this.ctx.fillStyle = '#ffd8a8';
        this.ctx.fillRect(x + spriteSize/3, y, spriteSize/3, spriteSize/3);

        // Olhos
        this.ctx.fillStyle = '#000';
        this.ctx.fillRect(x + spriteSize/3 + 5, y + 8, 4, 4);
        this.ctx.fillRect(x + spriteSize/3 + 16, y + 8, 4, 4);

        // Escudo
        this.ctx.fillStyle = '#ffd43b';
        this.ctx.fillRect(x, y + spriteSize/2, spriteSize/4, spriteSize/3);

        // Espada
        this.ctx.fillStyle = '#868e96';
        this.ctx.fillRect(x + spriteSize * 3/4, y + spriteSize/3, spriteSize/8, spriteSize/2);
        this.ctx.fillStyle = '#5c7cfa';
        this.ctx.fillRect(x + spriteSize * 3/4 - 3, y + spriteSize/3 - 5, spriteSize/8 + 6, 5);

        // HP Bar
        this.drawBattleHPBar(x + spriteSize/2, y - 20, player.hp, player.maxHp, '#4dabf7', 'HERÓI');
    }

    drawBattleEnemy(x, y, size, enemy) {
        const spriteSize = size;

        // Sombra
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
        this.ctx.beginPath();
        this.ctx.ellipse(x + spriteSize/2, y + spriteSize + 10, spriteSize/2, spriteSize/6, 0, 0, Math.PI * 2);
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
        this.ctx.fillRect(x + spriteSize/4, y + spriteSize/3, spriteSize/2, spriteSize * 2/3);

        // Cabeça
        this.ctx.fillRect(x + spriteSize/3, y, spriteSize/3, spriteSize/3);

        // Olhos vermelhos (maiores)
        this.ctx.fillStyle = '#fa5252';
        this.ctx.fillRect(x + spriteSize/3 + 5, y + 10, 6, 6);
        this.ctx.fillRect(x + spriteSize/3 + 20, y + 10, 6, 6);

        // Detalhe (arma)
        this.ctx.fillStyle = detailColor;
        this.ctx.fillRect(x + spriteSize * 3/4, y + spriteSize/3, spriteSize/8, spriteSize/2);

        // HP Bar
        this.drawBattleHPBar(x + spriteSize/2, y - 20, enemy.hp, enemy.maxHp, '#ff6b6b', enemy.name);
    }

    drawBattleHPBar(x, y, hp, maxHp, color, label) {
        const width = 120;
        const height = 12;

        // Label
        this.ctx.fillStyle = '#fff';
        this.ctx.font = 'bold 12px Courier New';
        this.ctx.textAlign = 'center';
        this.ctx.fillText(label, x, y - 10);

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
        this.ctx.fillText(`${hp}/${maxHp}`, x, y + height - 2);
        this.ctx.textAlign = 'left';
    }

    getCombatSelectionFromClick(canvasX, canvasY, combat) {
        // Verifica clique em comandos
        if (this.combatCommands && !combat.inAbilityMenu) {
            for (const cmd of this.combatCommands) {
                if (canvasX >= cmd.x && canvasX < cmd.x + cmd.width &&
                    canvasY >= cmd.y && canvasY < cmd.y + cmd.height) {
                    return { type: 'command', index: cmd.index };
                }
            }
        }

        // Verifica clique em habilidades
        if (this.combatAbilities && combat.inAbilityMenu) {
            for (const ability of this.combatAbilities) {
                if (canvasX >= ability.x && canvasX < ability.x + ability.width &&
                    canvasY >= ability.y && canvasY < ability.y + ability.height) {
                    return { type: 'ability', index: ability.index };
                }
            }
        }

        return null;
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
