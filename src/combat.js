export class CombatSystem {
    constructor(playerRef, enemyRef) {
        // Trabalha com referências diretas, não cópias
        this.player = playerRef;
        this.enemy = enemyRef;

        // Estados do combate
        this.phase = 'PLAYER_CHOOSING'; // 'PLAYER_CHOOSING', 'EXECUTING', 'ENDED'
        this.playerAction = null;
        this.enemyAction = null;

        this.message = 'O que você vai fazer?';
        this.selectedCommand = 0; // Comando atualmente selecionado
        this.selectedAbility = 0; // Habilidade selecionada no submenu
        this.inAbilityMenu = false; // Está no submenu de habilidades?

        this.playerIsDefending = false;
        this.enemyIsDefending = false;

        // Comandos disponíveis
        this.commands = [
            { type: 'attack', label: 'Lutar', description: 'Ataque físico básico' },
            { type: 'ability', label: 'Magia', description: 'Use suas habilidades' },
            { type: 'defend', label: 'Defender', description: 'Reduz dano recebido' },
            { type: 'flee', label: 'Fugir', description: 'Tente escapar' }
        ];
    }

    // Navega entre comandos com teclado
    navigateCommand(direction) {
        if (this.phase !== 'PLAYER_CHOOSING') return;

        if (this.inAbilityMenu) {
            // Navega entre habilidades
            this.selectedAbility += direction;
            if (this.selectedAbility < 0) this.selectedAbility = this.player.abilities.length - 1;
            if (this.selectedAbility >= this.player.abilities.length) this.selectedAbility = 0;
        } else {
            // Navega entre comandos principais
            this.selectedCommand += direction;
            if (this.selectedCommand < 0) this.selectedCommand = this.commands.length - 1;
            if (this.selectedCommand >= this.commands.length) this.selectedCommand = 0;
        }
    }

    // Confirma comando selecionado
    confirmCommand() {
        if (this.phase !== 'PLAYER_CHOOSING') return null;

        if (this.inAbilityMenu) {
            // Confirma habilidade
            const ability = this.player.abilities[this.selectedAbility];
            if (ability.currentCooldown > 0) {
                this.message = 'Essa habilidade está em recarga!';
                return null;
            }
            return this.chooseAction('ability', { abilityIndex: this.selectedAbility });
        } else {
            const command = this.commands[this.selectedCommand];

            if (command.type === 'ability') {
                // Entra no submenu de habilidades
                this.inAbilityMenu = true;
                this.selectedAbility = 0;
                this.message = 'Escolha uma habilidade!';
                return null;
            } else {
                return this.chooseAction(command.type);
            }
        }
    }

    // Cancela/volta no menu
    cancelCommand() {
        if (this.inAbilityMenu) {
            this.inAbilityMenu = false;
            this.message = 'O que você vai fazer?';
            return true;
        }
        return false;
    }

    // Escolhe ação do jogador
    chooseAction(actionType, actionData = {}) {
        if (this.phase !== 'PLAYER_CHOOSING') return null;

        switch (actionType) {
            case 'attack':
                this.playerAction = { type: 'attack', abilityIndex: 0 };
                this.message = 'Você prepara um ataque!';
                this.inAbilityMenu = false;
                break;

            case 'ability':
                const ability = this.player.abilities[actionData.abilityIndex];
                if (ability.currentCooldown > 0) {
                    this.message = 'Habilidade em cooldown!';
                    return null;
                }
                this.playerAction = { type: 'ability', abilityIndex: actionData.abilityIndex };
                this.message = `Você prepara ${ability.name}!`;
                this.inAbilityMenu = false;
                break;

            case 'defend':
                this.playerAction = { type: 'defend' };
                this.message = 'Você assume postura defensiva!';
                break;

            case 'flee':
                this.playerAction = { type: 'flee' };
                this.message = 'Você tenta fugir!';
                break;
        }

        // Se ação foi escolhida, IA escolhe também e executa
        if (this.playerAction) {
            this.chooseEnemyAction();
            return { readyToExecute: true };
        }

        return null;
    }

    // IA simples escolhe ação do inimigo
    chooseEnemyAction() {
        // 70% ataca, 20% defende, 10% usa habilidade especial (se tiver)
        const roll = Math.random();

        if (roll < 0.7) {
            this.enemyAction = { type: 'attack' };
        } else if (roll < 0.9) {
            this.enemyAction = { type: 'defend' };
        } else {
            // Ataque especial mais forte
            this.enemyAction = { type: 'attack', isSpecial: true };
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
                { actor: 'player', action: this.playerAction, isDefending: false },
                { actor: 'enemy', action: this.enemyAction, isDefending: false }
              ]
            : [
                { actor: 'enemy', action: this.enemyAction, isDefending: false },
                { actor: 'player', action: this.playerAction, isDefending: false }
              ];

        // Reseta estados de defesa
        this.playerIsDefending = false;
        this.enemyIsDefending = false;

        // Executa ações na ordem
        for (const { actor, action } of actionsInOrder) {
            const result = this.executeAction(actor, action);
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
            this.message = 'O que você vai fazer?';
            events.push({ type: 'new_turn' });
        }

        return { events, ended: this.phase === 'ENDED' };
    }

    executeAction(actor, action) {
        const events = [];
        const isPlayer = actor === 'player';
        const attacker = isPlayer ? this.player : this.enemy;
        const defender = isPlayer ? this.enemy : this.player;
        const actorName = isPlayer ? 'Você' : this.enemy.name;
        const defenderName = isPlayer ? this.enemy.name : 'Você';

        switch (action.type) {
            case 'attack':
            case 'ability': {
                const abilityIndex = action.abilityIndex || 0;
                const ability = attacker.abilities?.[abilityIndex] || {
                    damage: 1.0,
                    name: action.isSpecial ? 'Ataque Especial' : 'Ataque'
                };

                // Aplica multiplicador de ataque especial do inimigo
                const damageMultiplier = action.isSpecial ? 1.5 : ability.damage;

                // Calcula dano com variação aleatória de ±10%
                const baseDamage = attacker.attack * damageMultiplier;
                const variation = 0.9 + Math.random() * 0.2; // [0.9, 1.1]
                let damage = Math.max(1, Math.floor(baseDamage * variation - defender.defense * 0.5));

                // Chance de 5% de crítico (dobra o dano)
                const isCritical = Math.random() < 0.05;
                if (isCritical) {
                    damage *= 2;
                }

                // Aplica defesa se ativo
                const defenderIsDefending = isPlayer ? this.enemyIsDefending : this.playerIsDefending;
                if (defenderIsDefending) {
                    damage = Math.floor(damage * 0.5);
                    events.push({
                        type: 'message',
                        text: `${defenderName} defendeu e reduziu o dano!`
                    });
                }

                defender.hp = Math.max(0, defender.hp - damage);

                events.push({
                    type: 'damage',
                    target: isPlayer ? 'enemy' : 'player',
                    amount: damage,
                    isCritical: isCritical,
                    abilityName: ability.name
                });

                let damageText = `${actorName} usou ${ability.name}!`;
                if (isCritical) {
                    damageText += ` CRÍTICO! ${damage} de dano!`;
                } else {
                    damageText += ` ${damage} de dano!`;
                }

                events.push({
                    type: 'message',
                    text: damageText
                });

                // Cooldown
                if (ability.cooldown) {
                    ability.currentCooldown = ability.cooldown;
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
}
