import { createPlayerAbilities } from './data/abilities.js';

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
            abilities: createPlayerAbilities()
        };
    }
}
