export class CombatSystem {
    constructor(playerRef, enemyRef) {
        // Trabalha com referências diretas, não cópias
        this.player = playerRef;
        this.enemy = enemyRef;

        // Posições no grid tático
        this.playerGridPos = { x: 2, y: 4 };
        this.enemyGridPos = { x: 7, y: 4 };

        this.gridWidth = 10;
        this.gridHeight = 7;
        this.cellSize = 64;

        // Estados do combate
        this.phase = 'PLAYER_CHOOSING'; // 'PLAYER_CHOOSING', 'SELECTING_MOVE', 'EXECUTING', 'ENDED'
        this.playerAction = null; // {type: 'attack'/'move'/'ability'/'defend'/'flee', data: ...}
        this.enemyAction = null;

        this.message = 'Escolha sua ação!';
        this.selectedAbilityIndex = 0;
        this.playerIsDefending = false;
        this.enemyIsDefending = false;

        // Validação de ações
        this.validMoves = [];
        this.validTargets = [];
        this.pendingActionType = null; // Para armazenar tipo de ação enquanto seleciona direção
    }

    // Escolhe ação do jogador
    chooseAction(actionType, actionData = {}) {
        if (this.phase !== 'PLAYER_CHOOSING') return null;

        switch (actionType) {
            case 'attack':
                this.playerAction = { type: 'attack', abilityIndex: 0 };
                this.message = 'Ataque selecionado!';
                break;

            case 'ability':
                const ability = this.player.abilities[actionData.abilityIndex];
                if (ability.currentCooldown > 0) {
                    this.message = 'Habilidade em cooldown!';
                    return null;
                }
                this.playerAction = { type: 'ability', abilityIndex: actionData.abilityIndex };
                this.message = `${ability.name} selecionado!`;
                break;

            case 'move':
                // Entra no modo de seleção de movimento
                this.phase = 'SELECTING_MOVE';
                this.validMoves = this.getValidMoves();
                this.message = 'Clique em um tile adjacente para mover!';
                return { selectingMove: true };

            case 'move_to':
                // Move para a posição escolhida
                if (actionData.direction) {
                    this.playerAction = { type: 'move', direction: actionData.direction };
                    this.message = 'Movimento selecionado!';
                    this.phase = 'PLAYER_CHOOSING';
                }
                break;

            case 'defend':
                this.playerAction = { type: 'defend' };
                this.message = 'Defesa preparada!';
                break;

            case 'flee':
                this.playerAction = { type: 'flee' };
                this.message = 'Tentando fugir...';
                break;
        }

        // Se ação foi escolhida, IA escolhe também
        if (this.playerAction) {
            this.chooseEnemyAction();
            return { readyToExecute: true };
        }

        return null;
    }

    // IA simples escolhe ação do inimigo
    chooseEnemyAction() {
        const dist = Math.abs(this.enemyGridPos.x - this.playerGridPos.x) +
                     Math.abs(this.enemyGridPos.y - this.playerGridPos.y);

        // 70% ataca se perto, 30% defende
        if (dist <= 1) {
            if (Math.random() < 0.7) {
                this.enemyAction = { type: 'attack' };
            } else {
                this.enemyAction = { type: 'defend' };
            }
        } else {
            // Tenta se aproximar
            if (Math.random() < 0.8) {
                const dx = Math.sign(this.playerGridPos.x - this.enemyGridPos.x);
                const dy = Math.sign(this.playerGridPos.y - this.enemyGridPos.y);

                // Escolhe mover horizontal ou vertical
                if (Math.abs(dx) > Math.abs(dy)) {
                    this.enemyAction = { type: 'move', direction: { x: dx, y: 0 } };
                } else {
                    this.enemyAction = { type: 'move', direction: { x: 0, y: dy } };
                }
            } else {
                this.enemyAction = { type: 'defend' };
            }
        }
    }

    // Executa ambas as ações simultaneamente (ordem por speed)
    executeActions() {
        if (!this.playerAction || !this.enemyAction) return null;

        this.phase = 'EXECUTING';
        const events = [];

        // Determina ordem de execução por speed
        const playerSpeed = this.player.speed || 10;
        const enemySpeed = this.enemy.speed || 8;

        const actionsInOrder = playerSpeed >= enemySpeed
            ? [
                { actor: 'player', action: this.playerAction, pos: this.playerGridPos, isDefending: false },
                { actor: 'enemy', action: this.enemyAction, pos: this.enemyGridPos, isDefending: false }
              ]
            : [
                { actor: 'enemy', action: this.enemyAction, pos: this.enemyGridPos, isDefending: false },
                { actor: 'player', action: this.playerAction, pos: this.playerGridPos, isDefending: false }
              ];

        // Reseta estados de defesa
        this.playerIsDefending = false;
        this.enemyIsDefending = false;

        // Executa ações na ordem
        for (const { actor, action, pos } of actionsInOrder) {
            const result = this.executeAction(actor, action, pos);
            events.push(...result.events);

            // Verifica se alguém morreu
            if (this.player.hp <= 0) {
                events.push({ type: 'defeat' });
                this.phase = 'ENDED';
                break;
            }
            if (this.enemy.hp <= 0) {
                events.push({ type: 'victory' });
                this.phase = 'ENDED';
                break;
            }
        }

        // Diminui cooldowns
        if (this.phase !== 'ENDED') {
            this.decreaseCooldowns();
            this.phase = 'PLAYER_CHOOSING';
            this.playerAction = null;
            this.enemyAction = null;
            events.push({ type: 'new_turn' });
        }

        return { events, ended: this.phase === 'ENDED' };
    }

    executeAction(actor, action, gridPos) {
        const events = [];
        const isPlayer = actor === 'player';
        const attacker = isPlayer ? this.player : this.enemy;
        const defender = isPlayer ? this.enemy : this.player;
        const attackerPos = isPlayer ? this.playerGridPos : this.enemyGridPos;
        const defenderPos = isPlayer ? this.enemyGridPos : this.playerGridPos;
        const actorName = isPlayer ? 'Você' : this.enemy.name;

        switch (action.type) {
            case 'attack':
            case 'ability': {
                const abilityIndex = action.abilityIndex || 0;
                const ability = attacker.abilities?.[abilityIndex] || { damage: 1.0, range: 1, name: 'Ataque' };

                // Verifica alcance
                const dist = Math.abs(attackerPos.x - defenderPos.x) + Math.abs(attackerPos.y - defenderPos.y);

                if (dist <= ability.range) {
                    // Calcula dano
                    const baseDamage = attacker.attack * ability.damage;
                    let damage = Math.max(1, Math.floor(baseDamage - defender.defense * 0.5));

                    // Aplica defesa se ativo
                    const defenderIsDefending = isPlayer ? this.enemyIsDefending : this.playerIsDefending;
                    if (defenderIsDefending) {
                        damage = Math.floor(damage * 0.5);
                        events.push({
                            type: 'message',
                            text: `${isPlayer ? this.enemy.name : 'Você'} defendeu e reduziu o dano!`
                        });
                    }

                    defender.hp = Math.max(0, defender.hp - damage);

                    events.push({
                        type: 'damage',
                        target: isPlayer ? 'enemy' : 'player',
                        amount: damage,
                        abilityName: ability.name
                    });

                    events.push({
                        type: 'message',
                        text: `${actorName} usou ${ability.name}! ${damage} de dano!`
                    });

                    // Cooldown
                    if (ability.cooldown) {
                        ability.currentCooldown = ability.cooldown;
                    }
                } else {
                    events.push({
                        type: 'message',
                        text: `${actorName} errou! Alvo fora de alcance.`
                    });
                }
                break;
            }

            case 'move': {
                const newX = attackerPos.x + action.direction.x;
                const newY = attackerPos.y + action.direction.y;

                // Verifica limites
                if (newX >= 0 && newX < this.gridWidth && newY >= 0 && newY < this.gridHeight) {
                    attackerPos.x = newX;
                    attackerPos.y = newY;
                    events.push({
                        type: 'message',
                        text: `${actorName} se moveu.`
                    });
                }
                break;
            }

            case 'defend':
                if (isPlayer) {
                    this.playerIsDefending = true;
                } else {
                    this.enemyIsDefending = true;
                }
                events.push({
                    type: 'message',
                    text: `${actorName} está defendendo!`
                });
                break;

            case 'flee': {
                // Apenas jogador pode fugir
                if (isPlayer) {
                    const playerSpeed = this.player.speed || 10;
                    const enemySpeed = this.enemy.speed || 8;
                    const fleeChance = Math.min(0.8, Math.max(0.2, (playerSpeed / enemySpeed) * 0.4));

                    if (Math.random() < fleeChance) {
                        events.push({ type: 'fled' });
                        this.phase = 'ENDED';
                    } else {
                        events.push({
                            type: 'message',
                            text: 'Não conseguiu fugir!'
                        });
                    }
                }
                break;
            }
        }

        return { events };
    }

    decreaseCooldowns() {
        for (const ability of this.player.abilities) {
            if (ability.currentCooldown > 0) {
                ability.currentCooldown--;
            }
        }
    }

    // Clique no grid para escolher movimento
    handleGridClick(gridX, gridY) {
        if (this.phase === 'SELECTING_MOVE') {
            // Verifica se é um movimento válido
            const validMove = this.validMoves.find(m => m.x === gridX && m.y === gridY);
            if (validMove) {
                return this.chooseAction('move_to', { direction: validMove.direction });
            } else {
                this.message = 'Movimento inválido! Clique em um tile adjacente.';
                return null;
            }
        }
        return null;
    }

    // Cancela seleção de movimento
    cancelSelection() {
        if (this.phase === 'SELECTING_MOVE') {
            this.phase = 'PLAYER_CHOOSING';
            this.validMoves = [];
            this.message = 'Escolha sua ação!';
            return true;
        }
        return false;
    }

    // Calcula tiles válidos para mover
    getValidMoves() {
        const moves = [];
        const dirs = [
            { x: 1, y: 0 }, { x: -1, y: 0 },
            { x: 0, y: 1 }, { x: 0, y: -1 }
        ];

        for (const dir of dirs) {
            const newX = this.playerGridPos.x + dir.x;
            const newY = this.playerGridPos.y + dir.y;

            if (newX >= 0 && newX < this.gridWidth &&
                newY >= 0 && newY < this.gridHeight &&
                !(newX === this.enemyGridPos.x && newY === this.enemyGridPos.y)) {
                moves.push({ x: newX, y: newY, direction: dir });
            }
        }

        return moves;
    }

    // Verifica se alvo está no alcance
    isInRange(abilityIndex) {
        const ability = this.player.abilities[abilityIndex];
        const dist = Math.abs(this.playerGridPos.x - this.enemyGridPos.x) +
                     Math.abs(this.playerGridPos.y - this.enemyGridPos.y);
        return dist <= ability.range;
    }
}
