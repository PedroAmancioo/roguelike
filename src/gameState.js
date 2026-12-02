export class GameState {
    constructor() {
        this.floor = 1;
        this.player = {
            x: 0,
            y: 0,
            hp: 100,
            maxHp: 100,
            level: 1,
            xp: 0,
            xpToNext: 100,
            gold: 0,
            attack: 10,
            defense: 5,
            speed: 10,
            abilities: [
                {
                    name: 'Ataque Básico',
                    damage: 1.0,
                    range: 1,
                    type: 'melee',
                    description: 'Um ataque corpo a corpo simples'
                },
                {
                    name: 'Golpe Forte',
                    damage: 1.5,
                    range: 1,
                    type: 'melee',
                    cooldown: 2,
                    currentCooldown: 0,
                    description: 'Ataque poderoso com recarga'
                },
                {
                    name: 'Fireball',
                    damage: 1.2,
                    range: 3,
                    type: 'ranged',
                    cooldown: 3,
                    currentCooldown: 0,
                    description: 'Projétil de fogo à distância'
                }
            ]
        };
    }
}
