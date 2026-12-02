export class UI {
    constructor() {
        this.logElement = document.getElementById('log');
        this.maxLogEntries = 50;
    }

    addLog(message, type = 'info') {
        const entry = document.createElement('div');
        entry.className = `log-entry log-${type}`;
        entry.textContent = `> ${message}`;

        this.logElement.appendChild(entry);

        // Remove entradas antigas
        while (this.logElement.children.length > this.maxLogEntries) {
            this.logElement.removeChild(this.logElement.firstChild);
        }

        // Auto scroll
        this.logElement.scrollTop = this.logElement.scrollHeight;
    }

    updateStats(player, floor) {
        // HP
        const hpPercent = (player.hp / player.maxHp) * 100;
        document.getElementById('hpFill').style.width = `${hpPercent}%`;
        document.getElementById('hpText').textContent = `${player.hp}/${player.maxHp}`;

        // XP
        const xpPercent = (player.xp / player.xpToNext) * 100;
        document.getElementById('xpFill').style.width = `${xpPercent}%`;
        document.getElementById('xpText').textContent = `${player.xp}/${player.xpToNext}`;

        // Level
        document.getElementById('level').textContent = player.level;

        // Floor
        document.getElementById('floor').textContent = floor;
    }
}
