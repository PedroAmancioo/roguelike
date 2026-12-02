import { BattleSystem } from './battle/BattleSystem.js';

/**
 * Wrapper de apresentação para o BattleSystem
 * Gerencia UI/input e delega lógica para BattleSystem puro
 */
export class CombatSystem {
    constructor(playerRef, enemyRef) {
        // Sistema de batalha puro (lógica)
        this.battleSystem = new BattleSystem(playerRef, enemyRef);

        // Referências diretas para apresentação
        this.player = playerRef;
        this.enemy = enemyRef;

        // Inicia a batalha
        this.battleSystem.start();

        // Estados de UI
        this.phase = 'PLAYER_CHOOSING';
        this.message = 'O que você vai fazer?';
        this.selectedCommand = 0;
        this.selectedAbility = 0;
        this.inAbilityMenu = false;

        // Ações escolhidas
        this.playerAction = null;
        this.enemyAction = null;

        // Comandos de UI
        this.commands = [
            { type: 'attack', label: 'Lutar', description: 'Ataque físico básico' },
            { type: 'ability', label: 'Magia', description: 'Use suas habilidades' },
            { type: 'defend', label: 'Defender', description: 'Reduz dano recebido' },
            { type: 'flee', label: 'Fugir', description: 'Tente escapar' }
        ];

        this.playerIsDefending = false;
        this.enemyIsDefending = false;
    }

    // Navega entre comandos com teclado
    navigateCommand(direction) {
        if (this.phase !== 'PLAYER_CHOOSING') return;

        if (this.inAbilityMenu) {
            this.selectedAbility += direction;
            if (this.selectedAbility < 0) this.selectedAbility = this.player.abilities.length - 1;
            if (this.selectedAbility >= this.player.abilities.length) this.selectedAbility = 0;
        } else {
            this.selectedCommand += direction;
            if (this.selectedCommand < 0) this.selectedCommand = this.commands.length - 1;
            if (this.selectedCommand >= this.commands.length) this.selectedCommand = 0;
        }
    }

    // Confirma comando selecionado
    confirmCommand() {
        if (this.phase !== 'PLAYER_CHOOSING') return null;

        if (this.inAbilityMenu) {
            const ability = this.player.abilities[this.selectedAbility];
            if (ability.currentCooldown > 0) {
                this.message = 'Essa habilidade está em recarga!';
                return null;
            }
            return this.chooseAction('ability', { abilityIndex: this.selectedAbility });
        } else {
            const command = this.commands[this.selectedCommand];

            if (command.type === 'ability') {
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

        if (this.playerAction) {
            this.chooseEnemyAction();
            this.phase = 'WAITING'; // Evita execução dupla
            return { readyToExecute: true };
        }

        return null;
    }

    // IA escolhe ação do inimigo
    chooseEnemyAction() {
        const roll = Math.random();

        if (roll < 0.7) {
            this.enemyAction = { type: 'attack' };
        } else if (roll < 0.9) {
            this.enemyAction = { type: 'defend' };
        } else {
            this.enemyAction = { type: 'attack', isSpecial: true };
        }
    }

    // Executa as ações usando o BattleSystem
    executeActions() {
        if (!this.playerAction || !this.enemyAction) return null;

        this.phase = 'EXECUTING';

        // Delega para o BattleSystem puro
        const result = this.battleSystem.executeRound(this.playerAction, this.enemyAction);

        // Atualiza estados de UI
        this.playerIsDefending = this.battleSystem.playerIsDefending;
        this.enemyIsDefending = this.battleSystem.enemyIsDefending;

        if (!result.battleEnd) {
            this.phase = 'PLAYER_CHOOSING';
            this.playerAction = null;
            this.enemyAction = null;
            this.message = 'O que você vai fazer?';
        } else {
            this.phase = 'ENDED';
        }

        return {
            events: result.events,
            ended: result.battleEnd,
            winner: result.winner,
            fled: result.fled
        };
    }
}

