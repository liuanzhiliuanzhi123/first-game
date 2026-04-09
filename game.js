class Game {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.resizeCanvas();
        window.addEventListener('resize', () => this.resizeCanvas());
        
        this.player = null;
        this.enemies = [];
        this.bullets = [];
        this.enemyBullets = [];
        this.powerUps = [];
        this.explosions = [];
        
        this.score = 0;
        this.lives = 3;
        this.bombs = 3;
        this.gameOver = false;
        this.paused = false;
        this.started = false;
        
        this.lastEnemySpawn = 0;
        this.enemySpawnInterval = 1000;
        
        this.init();
        this.gameLoop();
    }
    
    resizeCanvas() {
        const container = document.getElementById('game-container');
        this.canvas.width = container.clientWidth;
        this.canvas.height = container.clientHeight;
    }
    
    init() {
        this.player = new Player(this.canvas.width / 2, this.canvas.height - 100, this);
        
        document.querySelector('.start-btn').addEventListener('click', () => {
            document.querySelector('.start-screen').style.display = 'none';
            this.started = true;
        });
        
        document.querySelector('.restart-btn').addEventListener('click', () => {
            this.restart();
        });
        
        document.querySelector('.pause-btn').addEventListener('click', () => {
            if (this.started && !this.gameOver) {
                this.paused = !this.paused;
            }
        });
        
        document.querySelector('.bomb-btn').addEventListener('click', () => {
            if (this.started && !this.gameOver && !this.paused) {
                this.useBomb();
            }
        });
        
        this.canvas.addEventListener('mousemove', (e) => {
            if (this.started && !this.gameOver && !this.paused) {
                const rect = this.canvas.getBoundingClientRect();
                const x = e.clientX - rect.left;
                const y = e.clientY - rect.top;
                this.player.move(x, y);
            }
        });
        
        this.canvas.addEventListener('touchmove', (e) => {
            if (this.started && !this.gameOver && !this.paused) {
                e.preventDefault();
                const rect = this.canvas.getBoundingClientRect();
                const x = e.touches[0].clientX - rect.left;
                const y = e.touches[0].clientY - rect.top;
                this.player.move(x, y);
            }
        }, { passive: false });
    }
    
    restart() {
        this.player = new Player(this.canvas.width / 2, this.canvas.height - 100, this);
        this.enemies = [];
        this.bullets = [];
        this.enemyBullets = [];
        this.powerUps = [];
        this.explosions = [];
        
        this.score = 0;
        this.lives = 3;
        this.bombs = 3;
        this.gameOver = false;
        this.paused = false;
        
        document.querySelector('.game-over').style.display = 'none';
        document.querySelector('.score').textContent = `分数: ${this.score}`;
        document.querySelector('.lives').textContent = `生命: ${this.lives}`;
        document.querySelector('.bombs').textContent = `炸弹: ${this.bombs}`;
        
        this.started = true;
    }
    
    update() {
        if (!this.started || this.gameOver || this.paused) return;
        
        // 更新玩家
        this.player.update();
        
        // 生成敌机
        this.spawnEnemies();
        
        // 更新敌机
        for (let i = this.enemies.length - 1; i >= 0; i--) {
            const enemy = this.enemies[i];
            enemy.update();
            
            if (enemy.y > this.canvas.height) {
                this.enemies.splice(i, 1);
            }
        }
        
        // 更新子弹
        for (let i = this.bullets.length - 1; i >= 0; i--) {
            const bullet = this.bullets[i];
            bullet.update();
            
            if (bullet.y < 0) {
                this.bullets.splice(i, 1);
                continue;
            }
            
            // 检测子弹与敌机碰撞
            for (let j = this.enemies.length - 1; j >= 0; j--) {
                const enemy = this.enemies[j];
                if (this.checkCollision(bullet, enemy)) {
                    this.bullets.splice(i, 1);
                    enemy.hp--;
                    
                    if (enemy.hp <= 0) {
                        this.score += enemy.scoreValue;
                        document.querySelector('.score').textContent = `分数: ${this.score}`;
                        
                        // 生成爆炸效果
                        this.explosions.push(new Explosion(enemy.x, enemy.y));
                        
                        // 生成道具
                        if (Math.random() < 0.3) {
                            this.powerUps.push(new PowerUp(enemy.x, enemy.y));
                        }
                        
                        this.enemies.splice(j, 1);
                    }
                    break;
                }
            }
        }
        
        // 更新敌机子弹
        for (let i = this.enemyBullets.length - 1; i >= 0; i--) {
            const bullet = this.enemyBullets[i];
            bullet.update();
            
            if (bullet.y > this.canvas.height) {
                this.enemyBullets.splice(i, 1);
                continue;
            }
            
            // 检测敌机子弹与玩家碰撞
            if (this.checkCollision(bullet, this.player)) {
                this.enemyBullets.splice(i, 1);
                this.lives--;
                document.querySelector('.lives').textContent = `生命: ${this.lives}`;
                
                if (this.lives <= 0) {
                    this.gameOver = true;
                    document.querySelector('.game-over').style.display = 'block';
                    document.getElementById('final-score').textContent = this.score;
                }
                break;
            }
        }
        
        // 更新道具
        for (let i = this.powerUps.length - 1; i >= 0; i--) {
            const powerUp = this.powerUps[i];
            powerUp.update();
            
            if (powerUp.y > this.canvas.height) {
                this.powerUps.splice(i, 1);
                continue;
            }
            
            // 检测道具与玩家碰撞
            if (this.checkCollision(powerUp, this.player)) {
                this.powerUps.splice(i, 1);
                this.applyPowerUp(powerUp.type);
            }
        }
        
        // 更新爆炸效果
        for (let i = this.explosions.length - 1; i >= 0; i--) {
            const explosion = this.explosions[i];
            explosion.update();
            
            if (explosion.done) {
                this.explosions.splice(i, 1);
            }
        }
    }
    
    draw() {
        // 清空画布
        this.ctx.fillStyle = '#0a0a2a';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        // 绘制星空背景
        this.drawStars();
        
        if (!this.started) return;
        
        // 绘制玩家
        this.player.draw(this.ctx);
        
        // 绘制敌机
        this.enemies.forEach(enemy => enemy.draw(this.ctx));
        
        // 绘制子弹
        this.bullets.forEach(bullet => bullet.draw(this.ctx));
        
        // 绘制敌机子弹
        this.enemyBullets.forEach(bullet => bullet.draw(this.ctx));
        
        // 绘制道具
        this.powerUps.forEach(powerUp => powerUp.draw(this.ctx));
        
        // 绘制爆炸效果
        this.explosions.forEach(explosion => explosion.draw(this.ctx));
    }
    
    drawStars() {
        this.ctx.fillStyle = '#fff';
        for (let i = 0; i < 100; i++) {
            const x = Math.random() * this.canvas.width;
            const y = Math.random() * this.canvas.height;
            const size = Math.random() * 2;
            this.ctx.fillRect(x, y, size, size);
        }
    }
    
    spawnEnemies() {
        const now = Date.now();
        if (now - this.lastEnemySpawn > this.enemySpawnInterval) {
            const x = Math.random() * (this.canvas.width - 50);
            const enemyType = Math.random() < 0.8 ? 'normal' : 'elite';
            this.enemies.push(new Enemy(x, -50, enemyType, this));
            this.lastEnemySpawn = now;
        }
    }
    
    checkCollision(a, b) {
        return a.x < b.x + b.width &&
               a.x + a.width > b.x &&
               a.y < b.y + b.height &&
               a.y + a.height > b.y;
    }
    
    applyPowerUp(type) {
        switch (type) {
            case 'bomb':
                this.bombs = Math.min(this.bombs + 1, 3);
                document.querySelector('.bombs').textContent = `炸弹: ${this.bombs}`;
                break;
            case 'life':
                this.lives = Math.min(this.lives + 1, 5);
                document.querySelector('.lives').textContent = `生命: ${this.lives}`;
                break;
            case 'power':
                this.player.powerUp();
                break;
        }
    }
    
    useBomb() {
        if (this.bombs > 0) {
            this.bombs--;
            document.querySelector('.bombs').textContent = `炸弹: ${this.bombs}`;
            
            // 清除所有敌机和敌机子弹
            this.enemies.forEach(enemy => {
                this.explosions.push(new Explosion(enemy.x, enemy.y));
                this.score += enemy.scoreValue;
            });
            this.enemies = [];
            this.enemyBullets = [];
            
            document.querySelector('.score').textContent = `分数: ${this.score}`;
        }
    }
    
    gameLoop() {
        this.update();
        this.draw();
        requestAnimationFrame(() => this.gameLoop());
    }
}

class Player {
    constructor(x, y, game) {
        this.x = x;
        this.y = y;
        this.width = 60;
        this.height = 80;
        this.speed = 5;
        this.shootInterval = 200;
        this.lastShot = 0;
        this.power = 1;
        this.game = game;
    }
    
    move(x, y) {
        this.x = Math.max(0, Math.min(x - this.width / 2, this.game.canvas.width - this.width));
        this.y = Math.max(0, Math.min(y - this.height / 2, this.game.canvas.height - this.height));
    }
    
    update() {
        const now = Date.now();
        if (now - this.lastShot > this.shootInterval) {
            this.shoot();
            this.lastShot = now;
        }
    }
    
    shoot() {
        if (this.power === 1) {
            this.game.bullets.push(new Bullet(this.x + this.width / 2 - 2, this.y, -10, 'player'));
        } else if (this.power === 2) {
            this.game.bullets.push(new Bullet(this.x + this.width / 2 - 15, this.y, -10, 'player'));
            this.game.bullets.push(new Bullet(this.x + this.width / 2 + 11, this.y, -10, 'player'));
        } else if (this.power >= 3) {
            this.game.bullets.push(new Bullet(this.x + this.width / 2 - 2, this.y, -12, 'player'));
            this.game.bullets.push(new Bullet(this.x + this.width / 2 - 20, this.y, -10, 'player'));
            this.game.bullets.push(new Bullet(this.x + this.width / 2 + 16, this.y, -10, 'player'));
        }
    }
    
    powerUp() {
        this.power = Math.min(this.power + 1, 3);
    }
    
    draw(ctx) {
        // 绘制战机主体
        ctx.fillStyle = '#00ffff';
        ctx.beginPath();
        ctx.moveTo(this.x + this.width / 2, this.y);
        ctx.lineTo(this.x, this.y + this.height);
        ctx.lineTo(this.x + this.width, this.y + this.height);
        ctx.closePath();
        ctx.fill();
        
        // 绘制机翼
        ctx.fillStyle = '#00aaff';
        ctx.fillRect(this.x - 10, this.y + 30, 10, 20);
        ctx.fillRect(this.x + this.width, this.y + 30, 10, 20);
    }
}

class Enemy {
    constructor(x, y, type, game) {
        this.x = x;
        this.y = y;
        this.type = type;
        this.game = game;
        
        if (type === 'normal') {
            this.width = 40;
            this.height = 40;
            this.speed = 2;
            this.hp = 1;
            this.scoreValue = 10;
            this.shootInterval = 2000;
        } else if (type === 'elite') {
            this.width = 60;
            this.height = 60;
            this.speed = 1.5;
            this.hp = 3;
            this.scoreValue = 50;
            this.shootInterval = 1500;
        }
        
        this.lastShot = 0;
    }
    
    update() {
        this.y += this.speed;
        
        // 随机左右移动
        if (Math.random() < 0.02) {
            this.x += (Math.random() - 0.5) * 20;
            this.x = Math.max(0, Math.min(this.x, this.game.canvas.width - this.width));
        }
        
        // 射击
        const now = Date.now();
        if (now - this.lastShot > this.shootInterval) {
            this.shoot();
            this.lastShot = now;
        }
    }
    
    shoot() {
        this.game.enemyBullets.push(new Bullet(this.x + this.width / 2 - 2, this.y + this.height, 5, 'enemy'));
    }
    
    draw(ctx) {
        if (this.type === 'normal') {
            ctx.fillStyle = '#ff6666';
        } else if (this.type === 'elite') {
            ctx.fillStyle = '#ffaa00';
        }
        
        ctx.fillRect(this.x, this.y, this.width, this.height);
        
        // 绘制敌机细节
        ctx.fillStyle = '#000';
        ctx.fillRect(this.x + 10, this.y + 10, 5, 5);
        ctx.fillRect(this.x + this.width - 15, this.y + 10, 5, 5);
    }
}

class Bullet {
    constructor(x, y, speed, type) {
        this.x = x;
        this.y = y;
        this.width = 4;
        this.height = 10;
        this.speed = speed;
        this.type = type;
    }
    
    update() {
        this.y += this.speed;
    }
    
    draw(ctx) {
        ctx.fillStyle = this.type === 'player' ? '#00ffff' : '#ff6666';
        ctx.fillRect(this.x, this.y, this.width, this.height);
    }
}

class PowerUp {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.width = 30;
        this.height = 30;
        this.speed = 2;
        this.types = ['bomb', 'life', 'power'];
        this.type = this.types[Math.floor(Math.random() * this.types.length)];
    }
    
    update() {
        this.y += this.speed;
    }
    
    draw(ctx) {
        switch (this.type) {
            case 'bomb':
                ctx.fillStyle = '#ff0000';
                break;
            case 'life':
                ctx.fillStyle = '#00ff00';
                break;
            case 'power':
                ctx.fillStyle = '#ffff00';
                break;
        }
        
        ctx.beginPath();
        ctx.arc(this.x + this.width / 2, this.y + this.height / 2, this.width / 2, 0, Math.PI * 2);
        ctx.fill();
    }
}

class Explosion {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.size = 0;
        this.maxSize = 50;
        this.speed = 3;
        this.done = false;
    }
    
    update() {
        this.size += this.speed;
        if (this.size > this.maxSize) {
            this.done = true;
        }
    }
    
    draw(ctx) {
        ctx.fillStyle = 'rgba(255, 255, 0, 0.8)';
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
    }
}

// 初始化游戏
new Game();