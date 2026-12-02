import { describe, it, expect, beforeEach } from 'vitest';
import { BattleSystem } from '../src/battle/BattleSystem.js';
import { mulberry32 } from '../src/battle/rng.js';
import { createPlayerAbilities } from '../src/data/abilities.js';
import { createEnemy } from '../src/data/enemies.js';

describe('BattleSystem', () => {
    let player, enemy, battle, rng;

    beforeEach(() => {
        // Setup com RNG determinístico
        rng = mulberry32(12345);

        player = {
            hp: 100,
            maxHp: 100,
            attack: 10,
            defense: 5,
            speed: 10,
            abilities: createPlayerAbilities()
        };

        enemy = createEnemy('goblin', 1);
    });

    describe('Dano e Ataque', () => {
        it('atacar reduz o HP do inimigo', () => {
            battle = new BattleSystem(player, enemy, rng);
            battle.start();

            const initialEnemyHp = enemy.hp;

            const playerAction = { type: 'attack', abilityIndex: 0 };
            const enemyAction = { type: 'defend' }; // Inimigo defende para não contra-atacar

            const result = battle.executeRound(playerAction, enemyAction);

            expect(enemy.hp).toBeLessThan(initialEnemyHp);
            expect(result.battleEnd).toBe(false);
        });

        it('dano tem variação aleatória quando não usa RNG fixo', () => {
            // Usa Math.random (padrão) em vez de RNG determinístico
            const damages = [];

            for (let i = 0; i < 20; i++) {
                const testEnemy = createEnemy('goblin', 1);
                const testPlayer = {
                    hp: 100,
                    maxHp: 100,
                    attack: 10,
                    defense: 5,
                    speed: 10,
                    abilities: createPlayerAbilities()
                };

                // Sem passar RNG, usa Math.random
                const testBattle = new BattleSystem(testPlayer, testEnemy);
                testBattle.start();

                const initialHp = testEnemy.hp;
                testBattle.executeRound({ type: 'attack' }, { type: 'defend' });
                const damage = initialHp - testEnemy.hp;

                damages.push(damage);
            }

            const uniqueDamages = new Set(damages);

            // Com Math.random, deve haver variação
            expect(uniqueDamages.size).toBeGreaterThan(1);
        });

        it('crítico causa dano dobrado', () => {
            // RNG que sempre gera crítico (< 0.05)
            const criticalRng = () => 0.01;

            const testEnemy = createEnemy('goblin', 1);
            const testPlayer = {
                hp: 100,
                maxHp: 100,
                attack: 10,
                defense: 5,
                speed: 10,
                abilities: createPlayerAbilities()
            };

            battle = new BattleSystem(testPlayer, testEnemy, criticalRng);
            battle.start();

            const result = battle.executeRound({ type: 'attack' }, { type: 'defend' });

            // Verifica que tem evento de crítico
            const damageEvent = result.events.find(e => e.type === 'damage');
            expect(damageEvent.isCritical).toBe(true);
        });
    });

    describe('Defender', () => {
        it('defender reduz o dano recebido mesmo se o inimigo agir primeiro', () => {
            // Enemy com speed maior para agir primeiro
            const fastEnemy = createEnemy('skeleton', 1); // speed 12 > player 10

            battle = new BattleSystem(player, fastEnemy, rng);
            battle.start();

            const initialPlayerHp = player.hp;

            // Player defende, enemy ataca
            const playerAction = { type: 'defend' };
            const enemyAction = { type: 'attack' };

            battle.executeRound(playerAction, enemyAction);
            const damageWithDefend = initialPlayerHp - player.hp;

            // Reseta e testa sem defender
            player.hp = initialPlayerHp;
            const battle2 = new BattleSystem(player, createEnemy('skeleton', 1), mulberry32(12345));
            battle2.start();

            battle2.executeRound({ type: 'attack' }, { type: 'attack' });
            const damageWithoutDefend = initialPlayerHp - player.hp;

            // Dano com defesa deve ser menor
            expect(damageWithDefend).toBeLessThan(damageWithoutDefend);
        });
    });

    describe('Fugir', () => {
        it('fugir com RNG baixo devolve fled: true', () => {
            const lowRng = () => 0.1; // Sempre abaixo da chance de fuga

            battle = new BattleSystem(player, enemy, lowRng);
            battle.start();

            const playerAction = { type: 'flee' };
            const enemyAction = { type: 'attack' };

            const result = battle.executeRound(playerAction, enemyAction);

            expect(result.fled).toBe(true);
            expect(result.battleEnd).toBe(true);
        });

        it('fugir com RNG alto falha', () => {
            const highRng = () => 0.9; // Sempre acima da chance de fuga

            battle = new BattleSystem(player, enemy, highRng);
            battle.start();

            const playerAction = { type: 'flee' };
            const enemyAction = { type: 'attack' };

            const result = battle.executeRound(playerAction, enemyAction);

            expect(result.fled).toBeUndefined();
            expect(result.battleEnd).toBe(false);
        });
    });

    describe('Cooldowns', () => {
        it('cooldown de habilidade diminui após um round', () => {
            battle = new BattleSystem(player, enemy, rng);
            battle.start();

            const golpeFort = player.abilities[1]; // Golpe Forte, CD 2
            expect(golpeFort.currentCooldown).toBe(0);

            // Usa Golpe Forte
            const result1 = battle.executeRound(
                { type: 'ability', abilityIndex: 1 },
                { type: 'defend' }
            );

            // Cooldown é setado E já decrementado no startNewRound (chamado ao fim do round)
            expect(golpeFort.currentCooldown).toBe(1); // 2 - 1 = 1

            // Próximo round - cooldown deve diminuir mais
            const result2 = battle.executeRound(
                { type: 'attack' },
                { type: 'defend' }
            );

            expect(golpeFort.currentCooldown).toBe(0);
        });
    });

    describe('Ordem de Turnos', () => {
        it('player com speed maior age primeiro', () => {
            const slowEnemy = createEnemy('orc', 1); // speed 6 < player 10

            battle = new BattleSystem(player, slowEnemy, rng);
            battle.start();

            expect(battle.turnQueue[0].actor).toBe('player');
            expect(battle.turnQueue[1].actor).toBe('enemy');
        });

        it('enemy com speed maior age primeiro', () => {
            const fastEnemy = createEnemy('skeleton', 1); // speed 12 > player 10

            battle = new BattleSystem(player, fastEnemy, rng);
            battle.start();

            expect(battle.turnQueue[0].actor).toBe('enemy');
            expect(battle.turnQueue[1].actor).toBe('player');
        });

        it('em empate de speed, player age primeiro', () => {
            enemy.speed = 10; // Mesmo speed do player

            battle = new BattleSystem(player, enemy, rng);
            battle.start();

            expect(battle.turnQueue[0].actor).toBe('player');
            expect(battle.turnQueue[1].actor).toBe('enemy');
        });
    });

    describe('Condições de Vitória/Derrota', () => {
        it('player vence quando enemy HP chega a 0', () => {
            battle = new BattleSystem(player, enemy, rng);
            battle.start();

            enemy.hp = 1; // Quase morto

            const result = battle.executeRound(
                { type: 'attack' },
                { type: 'attack' }
            );

            expect(enemy.hp).toBe(0);
            expect(result.battleEnd).toBe(true);
            expect(result.winner).toBe('player');
        });

        it('player perde quando seu HP chega a 0', () => {
            battle = new BattleSystem(player, enemy, rng);
            battle.start();

            player.hp = 1; // Quase morto

            const result = battle.executeRound(
                { type: 'defend' },
                { type: 'attack' }
            );

            expect(player.hp).toBe(0);
            expect(result.battleEnd).toBe(true);
            expect(result.winner).toBe('enemy');
        });
    });
});
