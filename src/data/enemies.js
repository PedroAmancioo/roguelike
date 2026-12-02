// Definições de tipos de inimigos
export const ENEMY_TYPES = {
    goblin: {
        id: 'goblin',
        name: 'Goblin',
        sprite: 'goblin',
        baseStats: {
            hp: 20,
            attack: 5,
            defense: 2,
            speed: 8
        },
        rewards: {
            xp: 25,
            gold: 10
        },
        aiPattern: 'aggressive' // 70% ataque, 20% defende, 10% especial
    },
    orc: {
        id: 'orc',
        name: 'Orc',
        sprite: 'orc',
        baseStats: {
            hp: 35,
            attack: 8,
            defense: 3,
            speed: 6
        },
        rewards: {
            xp: 40,
            gold: 20
        },
        aiPattern: 'aggressive'
    },
    skeleton: {
        id: 'skeleton',
        name: 'Skeleton',
        sprite: 'skeleton',
        baseStats: {
            hp: 25,
            attack: 6,
            defense: 1,
            speed: 12
        },
        rewards: {
            xp: 30,
            gold: 15
        },
        aiPattern: 'aggressive'
    }
};

// Cria uma instância de inimigo com scaling por nível
export function createEnemy(typeId, floor = 1) {
    const type = ENEMY_TYPES[typeId];
    if (!type) {
        throw new Error(`Enemy type ${typeId} not found`);
    }

    // Escala stats baseado no piso
    const levelMod = 1 + (floor - 1) * 0.3;

    const enemy = {
        ...type,
        hp: Math.floor(type.baseStats.hp * levelMod),
        maxHp: Math.floor(type.baseStats.hp * levelMod),
        attack: Math.floor(type.baseStats.attack * levelMod),
        defense: Math.floor(type.baseStats.defense * levelMod),
        speed: type.baseStats.speed, // Speed não escala
        xpReward: Math.floor(type.rewards.xp * levelMod),
        goldReward: Math.floor(type.rewards.gold * levelMod),
        alive: true,
        aggroRange: 5
    };

    return enemy;
}

// Lista de IDs de inimigos para seleção aleatória
export const ENEMY_IDS = Object.keys(ENEMY_TYPES);
