import { defaultRNG } from './rng.js';

/**
 * Sistema de batalha puro - sem dependências de DOM ou Canvas
 * Emite eventos que o sistema de apresentação consome
 */
export class BattleSystem {
    constructor(playerRef, enemyRef, rng = defaultRNG) {
        // Referências diretas aos combatentes
        this.player = playerRef;
        this.enemy = enemyRef;

        // RNG injetável (permite testes determinísticos)
        this.rng = rng;

        // Estado da batalha
        this.phase = 'BATTLE_START';
        this.round = 0;
        this.turnQueue = [];
        this.currentTurnIndex = 0;

        // Estados temporários de defesa
        this.playerIsDefending = false;
        this.enemyIsDefending = false;

        // Histórico de eventos para debug/replay
        this.eventHistory = [];
    }

    /**
     * Inicia a batalha
     * @returns {Array} Array de eventos iniciais
     */
    start() {
        this.phase = 'ROUND_START';
        this.round = 0; // Começa em 0, startNewRound incrementa para 1

        const events = [
            { type: 'battle_start', player: this.player, enemy: this.enemy },
            { type: 'message', text: `Batalha contra ${this.enemy.name} começou!` }
        ];

        this.buildTurnQueue();
        events.push(...this.startNewRound());

        return events;
    }

    /**
     * Constrói a fila de turnos baseada em speed
     * Em caso de empate, jogador age primeiro
     */
    buildTurnQueue() {
        this.turnQueue = [
            { actor: 'player', speed: this.player.speed || 10 },
            { actor: 'enemy', speed: this.enemy.speed || 8 }
        ].sort((a, b) => {
            if (b.speed === a.speed) {
                return a.actor === 'player' ? -1 : 1; // Player primeiro em empate
            }
            return b.speed - a.speed;
        });

        this.currentTurnIndex = 0;
    }

    /**
     * Inicia um novo round
     */
    startNewRound() {
        this.round++;
        this.playerIsDefending = false;
        this.enemyIsDefending = false;
        this.decreaseCooldowns();

        return [
            { type: 'round_start', round: this.round },
            { type: 'message', text: `--- Round ${this.round} ---` }
        ];
    }

    /**
     * Executa uma ação de combate (player ou enemy escolheu)
     * @param {string} actor - 'player' ou 'enemy'
     * @param {object} action - {type: 'attack'/'ability'/'defend'/'flee', data: {...}}
     * @returns {object} {events: [...], battleEnd: false/true, winner: 'player'/'enemy'/null}
     */
    executeAction(actor, action) {
        const events = [];
        const isPlayer = actor === 'player';
        const attacker = isPlayer ? this.player : this.enemy;
        const defender = isPlayer ? this.enemy : this.player;
        const actorName = isPlayer ? 'Você' : this.enemy.name;
        const defenderName = isPlayer ? this.enemy.name : 'Você';

        // Log da ação
        this.eventHistory.push({ round: this.round, actor, action });

        switch (action.type) {
            case 'attack':
            case 'ability': {
                const result = this.executeAttack(attacker, defender, action, isPlayer);
                events.push(...result.events);
                break;
            }

            case 'defend': {
                // Defesa já foi definida no executeRound, apenas emite evento
                if (isPlayer) {
                    events.push({
                        type: 'defend',
                        actor,
                        message: `${actorName} assume postura defensiva!`
                    });
                } else {
                    events.push({
                        type: 'defend',
                        actor,
                        message: `${actorName} está defendendo!`
                    });
                }
                break;
            }

            case 'flee': {
                if (isPlayer) {
                    const fleeResult = this.attemptFlee();
                    events.push(...fleeResult.events);

                    if (fleeResult.success) {
                        this.phase = 'FLED';
                        return {
                            events,
                            battleEnd: true,
                            winner: null,
                            fled: true
                        };
                    }
                }
                break;
            }
        }

        // Verifica condições de vitória/derrota
        if (this.player.hp <= 0) {
            this.phase = 'DEFEAT';
            events.push({
                type: 'defeat',
                message: 'Você foi derrotado!'
            });
            return { events, battleEnd: true, winner: 'enemy' };
        }

        if (this.enemy.hp <= 0) {
            this.phase = 'VICTORY';
            events.push({
                type: 'victory',
                message: `Você derrotou ${this.enemy.name}!`,
                rewards: {
                    xp: this.enemy.xpReward,
                    gold: this.enemy.goldReward
                }
            });
            return { events, battleEnd: true, winner: 'player' };
        }

        return { events, battleEnd: false, winner: null };
    }

    /**
     * Executa ambas as ações do round (player e enemy) na ordem correta
     */
    executeRound(playerAction, enemyAction) {
        const events = [];
        this.phase = 'EXECUTING';

        // Define estados de defesa ANTES do loop
        this.playerIsDefending = playerAction.type === 'defend';
        this.enemyIsDefending = enemyAction.type === 'defend';

        // Determina ordem de execução por turnQueue
        const actionsInOrder = this.turnQueue.map(turn => ({
            actor: turn.actor,
            action: turn.actor === 'player' ? playerAction : enemyAction
        }));

        // Executa cada ação na ordem
        for (const { actor, action } of actionsInOrder) {
            const result = this.executeAction(actor, action);
            events.push(...result.events);

            // Se a batalha acabou, retorna imediatamente
            if (result.battleEnd) {
                return {
                    events,
                    battleEnd: true,
                    winner: result.winner,
                    fled: result.fled
                };
            }
        }

        // Round terminou, prepara o próximo
        this.phase = 'PLAYER_CHOOSING';
        events.push(...this.startNewRound()); // Chama startNewRound que decrementa cooldowns

        // Zera flags de defesa após o round
        this.playerIsDefending = false;
        this.enemyIsDefending = false;

        return { events, battleEnd: false, winner: null };
    }

    /**
     * Executa um ataque ou habilidade
     */
    executeAttack(attacker, defender, action, isPlayer) {
        const events = [];
        const actorName = isPlayer ? 'Você' : this.enemy.name;
        const defenderName = isPlayer ? this.enemy.name : 'Você';

        // Pega habilidade
        const abilityIndex = action.abilityIndex || 0;
        const ability = attacker.abilities?.[abilityIndex] || {
            damage: 1.0,
            name: action.isSpecial ? 'Ataque Especial' : 'Ataque'
        };

        const damageMultiplier = action.isSpecial ? 1.5 : ability.damage;

        // Calcula dano usando fórmula centralizada
        const damageResult = this.calculateDamage(
            attacker,
            defender,
            damageMultiplier,
            isPlayer ? this.enemyIsDefending : this.playerIsDefending
        );

        // Aplica dano
        defender.hp = Math.max(0, defender.hp - damageResult.damage);

        // Evento de dano
        events.push({
            type: 'damage',
            attacker: isPlayer ? 'player' : 'enemy',
            defender: isPlayer ? 'enemy' : 'player',
            amount: damageResult.damage,
            isCritical: damageResult.isCritical,
            wasDefending: damageResult.wasDefending,
            abilityName: ability.name,
            message: this.formatDamageMessage(actorName, ability.name, damageResult)
        });

        // Aplica cooldown
        if (ability.cooldown) {
            ability.currentCooldown = ability.cooldown;
        }

        return { events };
    }

    /**
     * Fórmula de dano centralizada
     * @param {object} attacker - Atacante
     * @param {object} defender - Defensor
     * @param {number} multiplier - Multiplicador de dano da habilidade
     * @param {boolean} isDefending - Se o defensor está defendendo
     * @returns {object} {damage, isCritical, wasDefending}
     */
    calculateDamage(attacker, defender, multiplier, isDefending = false) {
        // Dano base
        const baseDamage = attacker.attack * multiplier;

        // Reduz pela defesa
        const afterDefense = baseDamage - defender.defense * 0.5;

        // Variação aleatória de ±10%
        const variation = 0.9 + this.rng() * 0.2; // [0.9, 1.1]
        let damage = Math.max(1, Math.floor(afterDefense * variation));

        // Chance de 5% de crítico
        const isCritical = this.rng() < 0.05;
        if (isCritical) {
            damage *= 2;
        }

        // Aplica redução de defesa (50%)
        if (isDefending) {
            damage = Math.floor(damage * 0.5);
        }

        return {
            damage,
            isCritical,
            wasDefending: isDefending
        };
    }

    /**
     * Formata mensagem de dano
     */
    formatDamageMessage(actorName, abilityName, damageResult) {
        let message = `${actorName} usou ${abilityName}!`;

        if (damageResult.wasDefending) {
            message += ` O alvo defendeu!`;
        }

        if (damageResult.isCritical) {
            message += ` ACERTO CRÍTICO! ${damageResult.damage} de dano!`;
        } else {
            message += ` ${damageResult.damage} de dano.`;
        }

        return message;
    }

    /**
     * Tenta fugir da batalha
     */
    attemptFlee() {
        const playerSpeed = this.player.speed || 10;
        const enemySpeed = this.enemy.speed || 8;

        // Chance base de fuga: 40% * (player_speed / enemy_speed)
        // Mínimo 20%, máximo 80%
        const baseChance = 0.4 * (playerSpeed / enemySpeed);
        const fleeChance = Math.min(0.8, Math.max(0.2, baseChance));

        const success = this.rng() < fleeChance;

        return {
            success,
            events: [
                {
                    type: 'flee_attempt',
                    success,
                    message: success
                        ? 'Você conseguiu fugir!'
                        : 'Não conseguiu fugir!'
                }
            ]
        };
    }

    /**
     * Diminui cooldowns no início de cada round
     */
    decreaseCooldowns() {
        for (const ability of this.player.abilities) {
            if (ability.currentCooldown > 0) {
                ability.currentCooldown--;
            }
        }
    }

    /**
     * Retorna estado atual da batalha (para debug/testes)
     */
    getState() {
        return {
            phase: this.phase,
            round: this.round,
            playerHp: this.player.hp,
            enemyHp: this.enemy.hp,
            playerIsDefending: this.playerIsDefending,
            enemyIsDefending: this.enemyIsDefending,
            turnQueue: this.turnQueue
        };
    }
}
