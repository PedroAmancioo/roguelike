// Definições de habilidades do jogador
export const PLAYER_ABILITIES = [
    {
        id: 'basic_attack',
        name: 'Ataque Básico',
        damage: 1.0,
        range: 1,
        type: 'melee',
        cooldown: 0,
        description: 'Um ataque corpo a corpo simples'
    },
    {
        id: 'power_strike',
        name: 'Golpe Forte',
        damage: 1.5,
        range: 1,
        type: 'melee',
        cooldown: 2,
        description: 'Ataque poderoso com recarga'
    },
    {
        id: 'fireball',
        name: 'Fireball',
        damage: 1.2,
        range: 3,
        type: 'ranged',
        cooldown: 3,
        description: 'Projétil de fogo à distância'
    }
];

// Função auxiliar para criar instâncias de habilidades com estado
export function createAbilityInstance(abilityId) {
    const template = PLAYER_ABILITIES.find(a => a.id === abilityId);
    if (!template) {
        throw new Error(`Ability ${abilityId} not found`);
    }

    return {
        ...template,
        currentCooldown: 0
    };
}

// Cria conjunto completo de habilidades do jogador
export function createPlayerAbilities() {
    return PLAYER_ABILITIES.map(ability => ({
        ...ability,
        currentCooldown: 0
    }));
}
