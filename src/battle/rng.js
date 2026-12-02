// RNG determinístico usando algoritmo Mulberry32
// https://stackoverflow.com/questions/521295/seeding-the-random-number-generator-in-javascript

/**
 * Cria um gerador de números aleatórios com seed
 * @param {number} seed - Seed inicial (qualquer número inteiro)
 * @returns {function} Função que retorna número aleatório entre 0 e 1
 */
export function mulberry32(seed) {
    return function() {
        let t = seed += 0x6D2B79F5;
        t = Math.imul(t ^ t >>> 15, t | 1);
        t ^= t + Math.imul(t ^ t >>> 7, t | 61);
        return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
}

/**
 * RNG padrão usando Math.random (não determinístico)
 */
export function defaultRNG() {
    return Math.random();
}
