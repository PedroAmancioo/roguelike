export class World {
    constructor(floor) {
        this.floor = floor;
        this.width = 50;
        this.height = 50;
        this.tileSize = 16;

        // 0 = parede, 1 = chão, 2 = escada
        this.tiles = [];
        this.explored = [];
        this.visible = [];

        this.rooms = [];
        this.startX = 0;
        this.startY = 0;
        this.exitX = 0;
        this.exitY = 0;

        this.enemies = [];
        this.items = [];

        this.generate();
    }

    generate() {
        // Inicializa com paredes
        for (let y = 0; y < this.height; y++) {
            this.tiles[y] = [];
            this.explored[y] = [];
            this.visible[y] = [];
            for (let x = 0; x < this.width; x++) {
                this.tiles[y][x] = 0;
                this.explored[y][x] = false;
                this.visible[y][x] = false;
            }
        }

        // Gera salas
        const numRooms = 8 + Math.floor(Math.random() * 5);

        for (let i = 0; i < numRooms; i++) {
            const w = 4 + Math.floor(Math.random() * 6);
            const h = 4 + Math.floor(Math.random() * 6);
            const x = Math.floor(Math.random() * (this.width - w - 2)) + 1;
            const y = Math.floor(Math.random() * (this.height - h - 2)) + 1;

            const newRoom = { x, y, w, h };

            // Verifica overlap
            let overlap = false;
            for (const room of this.rooms) {
                if (this.roomsIntersect(newRoom, room)) {
                    overlap = true;
                    break;
                }
            }

            if (!overlap) {
                this.createRoom(newRoom);

                // Conecta com sala anterior
                if (this.rooms.length > 0) {
                    const prev = this.rooms[this.rooms.length - 1];
                    const prevCenterX = Math.floor(prev.x + prev.w / 2);
                    const prevCenterY = Math.floor(prev.y + prev.h / 2);
                    const newCenterX = Math.floor(x + w / 2);
                    const newCenterY = Math.floor(y + h / 2);

                    if (Math.random() < 0.5) {
                        this.createHTunnel(prevCenterX, newCenterX, prevCenterY);
                        this.createVTunnel(prevCenterY, newCenterY, newCenterX);
                    } else {
                        this.createVTunnel(prevCenterY, newCenterY, prevCenterX);
                        this.createHTunnel(prevCenterX, newCenterX, newCenterY);
                    }
                }

                this.rooms.push(newRoom);
            }
        }

        // Define ponto inicial (primeira sala)
        const firstRoom = this.rooms[0];
        this.startX = Math.floor(firstRoom.x + firstRoom.w / 2);
        this.startY = Math.floor(firstRoom.y + firstRoom.h / 2);

        // Define saída (última sala)
        const lastRoom = this.rooms[this.rooms.length - 1];
        this.exitX = Math.floor(lastRoom.x + lastRoom.w / 2);
        this.exitY = Math.floor(lastRoom.y + lastRoom.h / 2);
        this.tiles[this.exitY][this.exitX] = 2;

        // Popula com inimigos
        this.spawnEnemies();

        // Popula com itens
        this.spawnItems();

        // Atualiza FOV inicial
        this.updateFOV(this.startX, this.startY);
    }

    createRoom(room) {
        for (let y = room.y; y < room.y + room.h; y++) {
            for (let x = room.x; x < room.x + room.w; x++) {
                this.tiles[y][x] = 1;
            }
        }
    }

    createHTunnel(x1, x2, y) {
        const minX = Math.min(x1, x2);
        const maxX = Math.max(x1, x2);
        for (let x = minX; x <= maxX; x++) {
            this.tiles[y][x] = 1;
        }
    }

    createVTunnel(y1, y2, x) {
        const minY = Math.min(y1, y2);
        const maxY = Math.max(y1, y2);
        for (let y = minY; y <= maxY; y++) {
            this.tiles[y][x] = 1;
        }
    }

    roomsIntersect(room1, room2) {
        return (room1.x < room2.x + room2.w + 1 &&
                room1.x + room1.w + 1 > room2.x &&
                room1.y < room2.y + room2.h + 1 &&
                room1.y + room1.h + 1 > room2.y);
    }

    spawnEnemies() {
        const numEnemies = 3 + this.floor + Math.floor(Math.random() * 3);

        const enemyTypes = [
            { name: 'Goblin', hp: 20, attack: 5, defense: 2, speed: 8, xp: 25, gold: 10, sprite: 'goblin' },
            { name: 'Orc', hp: 35, attack: 8, defense: 3, speed: 6, xp: 40, gold: 20, sprite: 'orc' },
            { name: 'Skeleton', hp: 25, attack: 6, defense: 1, speed: 12, xp: 30, gold: 15, sprite: 'skeleton' }
        ];

        for (let i = 0; i < numEnemies; i++) {
            const room = this.rooms[1 + Math.floor(Math.random() * (this.rooms.length - 1))];
            const x = room.x + 1 + Math.floor(Math.random() * (room.w - 2));
            const y = room.y + 1 + Math.floor(Math.random() * (room.h - 2));

            const type = enemyTypes[Math.floor(Math.random() * enemyTypes.length)];
            const levelMod = 1 + (this.floor - 1) * 0.3;

            this.enemies.push({
                ...type,
                x, y,
                hp: Math.floor(type.hp * levelMod),
                maxHp: Math.floor(type.hp * levelMod),
                attack: Math.floor(type.attack * levelMod),
                defense: Math.floor(type.defense * levelMod),
                xpReward: Math.floor(type.xp * levelMod),
                goldReward: Math.floor(type.gold * levelMod),
                alive: true,
                aggroRange: 5
            });
        }
    }

    spawnItems() {
        const numItems = 2 + Math.floor(Math.random() * 3);

        for (let i = 0; i < numItems; i++) {
            const room = this.rooms[Math.floor(Math.random() * this.rooms.length)];
            const x = room.x + 1 + Math.floor(Math.random() * (room.w - 2));
            const y = room.y + 1 + Math.floor(Math.random() * (room.h - 2));

            const type = Math.random() < 0.7 ? 'health' : 'gold';

            this.items.push({
                x, y,
                type,
                value: type === 'gold' ? 20 + Math.floor(Math.random() * 30) : 20
            });
        }
    }

    isWalkable(x, y) {
        if (x < 0 || x >= this.width || y < 0 || y >= this.height) {
            return false;
        }

        // Verifica se é chão ou escada
        if (this.tiles[y][x] === 0) {
            return false;
        }

        // Verifica se tem inimigo vivo
        const hasEnemy = this.enemies.some(e => e.x === x && e.y === y && e.alive);
        return !hasEnemy;
    }

    updateFOV(px, py) {
        // Reset visible
        for (let y = 0; y < this.height; y++) {
            for (let x = 0; x < this.width; x++) {
                this.visible[y][x] = false;
            }
        }

        // Raio de visão
        const radius = 7;

        for (let y = py - radius; y <= py + radius; y++) {
            for (let x = px - radius; x <= px + radius; x++) {
                if (x < 0 || x >= this.width || y < 0 || y >= this.height) continue;

                const dist = Math.sqrt((x - px) ** 2 + (y - py) ** 2);
                if (dist <= radius && this.hasLineOfSight(px, py, x, y)) {
                    this.visible[y][x] = true;
                    this.explored[y][x] = true;
                }
            }
        }
    }

    hasLineOfSight(x0, y0, x1, y1) {
        // Bresenham line algorithm
        const dx = Math.abs(x1 - x0);
        const dy = Math.abs(y1 - y0);
        const sx = x0 < x1 ? 1 : -1;
        const sy = y0 < y1 ? 1 : -1;
        let err = dx - dy;

        let x = x0;
        let y = y0;

        while (true) {
            if (x === x1 && y === y1) return true;

            if (this.tiles[y][x] === 0) return false;

            const e2 = 2 * err;
            if (e2 > -dy) {
                err -= dy;
                x += sx;
            }
            if (e2 < dx) {
                err += dx;
                y += sy;
            }
        }
    }
}
