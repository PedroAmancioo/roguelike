# OmniRoute - Roguelike Pixel Art

## Stack Tecnológica
- **JavaScript puro (ES6+)** com ES modules
- **HTML5 Canvas** para renderização
- **Sem bibliotecas externas** em runtime
- Testes: vitest (devDependency)

## Estrutura de Pastas

```
game/
├── index.html              # Ponto de entrada, UI HTML
├── CLAUDE.md              # Este arquivo
├── src/
│   ├── main.js            # Game loop, orquestração principal
│   ├── gameState.js       # Estado global do jogo (player, floor)
│   ├── world.js           # Geração procedural de dungeons
│   ├── combat.js          # Sistema de combate (será refatorado)
│   ├── renderer.js        # Renderização pixel art no canvas
│   ├── input.js           # Captura de teclado e mouse
│   ├── ui.js              # Atualização de DOM (HP/XP bars, log)
│   ├── data/              # Dados estáticos (a criar)
│   │   ├── enemies.js     # Definições de inimigos
│   │   └── abilities.js   # Definições de habilidades
│   └── battle/            # Sistema de batalha refatorado (a criar)
│       └── BattleSystem.js
└── tests/                 # Testes automatizados (a criar)
```

## Convenções de Código

### Módulos
- Usar ES modules (`import`/`export`)
- Uma classe por arquivo
- Nome do arquivo = nome da classe (PascalCase)

### Estilo
- Classes em PascalCase
- Métodos e variáveis em camelCase
- Constantes em UPPER_SNAKE_CASE
- Comentários em **português**
- Funções pequenas e focadas

### Arquitetura
- **Separação de responsabilidades**: lógica separada de apresentação
- **Dados imutáveis quando possível**: evitar `{...spread}` que cria cópias desconectadas
- **Eventos/mensagens** para comunicação entre sistemas

## Regras do Jogo

### Atributos Base
#### Jogador
- `hp` / `maxHp`: pontos de vida
- `attack`: ataque base
- `defense`: defesa base
- `speed`: velocidade (define ordem de turnos) - **a adicionar**
- `level`: nível atual
- `xp` / `xpToNext`: experiência
- `gold`: ouro coletado

#### Inimigos
- `hp` / `maxHp`: pontos de vida
- `attack`: ataque base
- `defense`: defesa base
- `speed`: velocidade - **a adicionar**
- `xpReward`: XP ao derrotar
- `goldReward`: ouro ao derrotar
- `aggroRange`: distância de detecção do jogador

### Fórmulas de Combate

#### Dano
```javascript
// Fórmula base
dano_base = ataque_atacante * multiplicador_habilidade - defesa_alvo * 0.5
dano_final = max(1, floor(dano_base))

// Com variação aleatória (±10%)
variacao = 0.9 + random() * 0.2  // [0.9, 1.1]
dano_com_variacao = floor(dano_final * variacao)

// Chance de crítico (5%)
if (random() < 0.05) {
    dano_critico = dano_com_variacao * 2
}
```

#### Level Up
```javascript
// Ao ganhar nível
maxHp += 10
hp = maxHp (cura completa)
attack += 2
defense += 1
xpToNext = floor(xpToNext * 1.5)
```

#### Ordem de Turnos
- Baseada em `speed` (maior = age primeiro)
- Em caso de empate, jogador age primeiro

### Sistema de Combate (Yomi Hustle)
**Mecânica de turnos simultâneos:**
1. Jogador escolhe ação (Atacar, Mover, Habilidade, Defender, Fugir)
2. Inimigo escolhe ação (IA)
3. Ambas as ações são executadas simultaneamente
4. Ordem de resolução baseada em `speed` (maior age primeiro)
5. Novo turno começa

### Ações Disponíveis
- **Atacar**: ataque básico (dano 100%, alcance 1)
- **Mover**: move 1-2 tiles no grid tático
- **Habilidades**:
  - **Golpe Forte**: dano 150%, alcance 1, cooldown 2 turnos
  - **Fireball**: dano 120%, alcance 3, cooldown 3 turnos
- **Defender**: reduz dano recebido em 50% neste turno
- **Fugir**: chance de escapar baseada em speed

### Mecânicas de Exploração
- Movimento em grid (WASD ou setas)
- FOV com raio de 7 tiles
- Bump combat: colidir com inimigo inicia batalha
- Itens coletados automaticamente ao pisar
- Escadas para próximo piso (cura +20 HP)

### Bugs Conhecidos (a corrigir na Fase 1)
1. `combat.js` faz `{...player}` e `{...enemy}`, perdendo referência ao estado real
2. Múltiplos inimigos podem iniciar combate simultaneamente
3. Colisão de inimigos não verifica corretamente antes de mover para tile do jogador
4. Game over usa `location.reload()` em vez de tela própria
5. HP/XP não atualizam corretamente após combate

## Roadmap de Desenvolvimento

### ✅ Fase 0 - Base Atual
- Exploração roguelike funcional
- Combate tático em grid
- Geração procedural
- Sistema de level up

### 🔄 Fase 1 - Correção de Bugs
- Corrigir referências de player/enemy no combate
- Prevenir múltiplos combates simultâneos
- Corrigir colisão de movimento de inimigos
- Implementar tela de Game Over
- Garantir atualização correta de stats

### 📋 Fase 2 - Refatoração
- Criar `BattleSystem.js` com lógica pura
- Implementar máquina de estados de batalha
- Mover dados para `src/data/`
- Adicionar atributo `speed`
- Centralizar fórmula de dano com RNG com seed

### 🎮 Fase 3 - Batalha Estilo JRPG
- Tela lateral de batalha
- Comandos: Atacar, Habilidades, Item, Defender, Fugir
- Navegação por teclado e mouse
- Feedback visual (animações, números flutuantes)
- Suporte a grupos de inimigos (1-3)
- Sistema de inventário para itens

### 🧪 Fase 4 - Testes
- Setup de vitest
- Testes de fórmula de dano
- Testes de ordem de turnos
- Testes de cooldowns e comandos
- Testes de condições de vitória/derrota

## RNG Determinístico (Fase 2+)

Para testes reproduzíveis, usar gerador Mulberry32:

```javascript
function mulberry32(seed) {
    return function() {
        let t = seed += 0x6D2B79F5;
        t = Math.imul(t ^ t >>> 15, t | 1);
        t ^= t + Math.imul(t ^ t >>> 7, t | 61);
        return ((t ^ t >>> 14) >>> 0) / 4294967296;
    }
}
```

Injetável no BattleSystem via construtor para permitir seed fixo em testes.

## Notas de Desenvolvimento
- **Nunca quebrar o modo exploração** ao modificar combate
- Commits no fim de cada fase
- Testar no navegador antes de commitar
- Console sem erros obrigatório
