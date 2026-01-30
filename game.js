const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

canvas.width = 600;
canvas.height = 800;

let gameRunning = false;
let score = 0;
let lives = 3;
let power = 1;
let lastTime = 0;

const player = {
    x: canvas.width / 2 - 25,
    y: canvas.height - 100,
    width: 50,
    height: 60,
    speed: 8,
    bullets: [],
    lastShot: 0,
    shootInterval: 100,
    invincible: false,
    invincibleTime: 0
};

let enemies = [];
let enemyBullets = [];
let explosions = [];
let powerUps = [];
let stars = [];

class Star {
    constructor() {
        this.x = Math.random() * canvas.width;
        this.y = Math.random() * canvas.height;
        this.size = Math.random() * 2 + 1;
        this.speed = Math.random() * 3 + 1;
    }
    
    update() {
        this.y += this.speed;
        if (this.y > canvas.height) {
            this.y = 0;
            this.x = Math.random() * canvas.width;
        }
    }
    
    draw() {
        ctx.fillStyle = `rgba(255, 255, 255, ${Math.random() * 0.5 + 0.5})`;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
    }
}

class Bullet {
    constructor(x, y, isPlayer = true, angle = -Math.PI / 2) {
        this.x = x;
        this.y = y;
        this.width = isPlayer ? 8 : 12;
        this.height = isPlayer ? 20 : 12;
        this.speed = isPlayer ? 15 : 6;
        this.isPlayer = isPlayer;
        this.angle = angle;
    }
    
    update() {
        this.x += Math.cos(this.angle) * this.speed;
        this.y += Math.sin(this.angle) * this.speed;
    }
    
    draw() {
        if (this.isPlayer) {
            const gradient = ctx.createLinearGradient(this.x, this.y, this.x, this.y + this.height);
            gradient.addColorStop(0, '#00ffff');
            gradient.addColorStop(1, '#0000ff');
            ctx.fillStyle = gradient;
        } else {
            ctx.fillStyle = '#ff4444';
        }
        ctx.fillRect(this.x - this.width / 2, this.y - this.height / 2, this.width, this.height);
    }
}

class Enemy {
    constructor(type = 'normal') {
        this.type = type;
        this.x = Math.random() * (canvas.width - 60) + 30;
        this.y = -60;
        this.lastShot = 0;
        this.shootInterval = 1500;
        
        switch(type) {
            case 'fast':
                this.width = 40;
                this.height = 40;
                this.speed = 6;
                this.hp = 2;
                this.score = 200;
                this.shootInterval = 1000;
                break;
            case 'tank':
                this.width = 70;
                this.height = 70;
                this.speed = 2;
                this.hp = 10;
                this.score = 500;
                this.shootInterval = 2000;
                break;
            default:
                this.width = 50;
                this.height = 50;
                this.speed = 3;
                this.hp = 3;
                this.score = 100;
        }
    }
    
    update() {
        this.y += this.speed;
        
        if (Date.now() - this.lastShot > this.shootInterval) {
            this.shoot();
            this.lastShot = Date.now();
        }
    }
    
    shoot() {
        const bulletX = this.x + this.width / 2;
        const bulletY = this.y + this.height;
        
        if (this.type === 'tank') {
            enemyBullets.push(new Bullet(bulletX - 20, bulletY, false));
            enemyBullets.push(new Bullet(bulletX + 20, bulletY, false));
        } else {
            enemyBullets.push(new Bullet(bulletX, bulletY, false));
        }
    }
    
    draw() {
        ctx.save();
        ctx.translate(this.x + this.width / 2, this.y + this.height / 2);
        
        if (this.type === 'fast') {
            ctx.fillStyle = '#ff9900';
            ctx.beginPath();
            ctx.moveTo(0, -this.height / 2);
            ctx.lineTo(this.width / 2, this.height / 2);
            ctx.lineTo(0, this.height / 4);
            ctx.lineTo(-this.width / 2, this.height / 2);
            ctx.closePath();
            ctx.fill();
        } else if (this.type === 'tank') {
            ctx.fillStyle = '#ff0066';
            ctx.fillRect(-this.width / 2, -this.height / 2, this.width, this.height);
            ctx.fillStyle = '#ff3399';
            ctx.fillRect(-this.width / 4, -this.height / 4, this.width / 2, this.height / 2);
        } else {
            ctx.fillStyle = '#ff3333';
            ctx.beginPath();
            ctx.moveTo(0, -this.height / 2);
            ctx.lineTo(this.width / 2, this.height / 2);
            ctx.lineTo(0, this.height / 4);
            ctx.lineTo(-this.width / 2, this.height / 2);
            ctx.closePath();
            ctx.fill();
            
            ctx.fillStyle = '#ff6666';
            ctx.beginPath();
            ctx.arc(0, 0, 10, 0, Math.PI * 2);
            ctx.fill();
        }
        
        ctx.restore();
    }
}

class Explosion {
    constructor(x, y, size = 30) {
        this.x = x;
        this.y = y;
        this.size = size;
        this.maxSize = size * 2;
        this.alpha = 1;
        this.particles = [];
        
        for (let i = 0; i < 20; i++) {
            this.particles.push({
                x: x,
                y: y,
                vx: (Math.random() - 0.5) * 10,
                vy: (Math.random() - 0.5) * 10,
                size: Math.random() * 8 + 4,
                life: 1
            });
        }
    }
    
    update() {
        this.size += 2;
        this.alpha -= 0.05;
        
        this.particles.forEach(p => {
            p.x += p.vx;
            p.y += p.vy;
            p.life -= 0.05;
            p.size *= 0.95;
        });
        
        return this.alpha > 0;
    }
    
    draw() {
        ctx.globalAlpha = this.alpha;
        
        ctx.fillStyle = '#ffff00';
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.fillStyle = '#ff6600';
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size * 0.6, 0, Math.PI * 2);
        ctx.fill();
        
        this.particles.forEach(p => {
            if (p.life > 0) {
                ctx.fillStyle = p.life > 0.5 ? '#ffff00' : '#ff6600';
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
                ctx.fill();
            }
        });
        
        ctx.globalAlpha = 1;
    }
}

class PowerUp {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.width = 30;
        this.height = 30;
        this.speed = 3;
        this.type = Math.random() < 0.7 ? 'power' : 'life';
    }
    
    update() {
        this.y += this.speed;
    }
    
    draw() {
        if (this.type === 'power') {
            const gradient = ctx.createRadialGradient(
                this.x + this.width / 2, this.y + this.height / 2, 0,
                this.x + this.width / 2, this.y + this.height / 2, this.width / 2
            );
            gradient.addColorStop(0, '#ffff00');
            gradient.addColorStop(1, '#ff6600');
            ctx.fillStyle = gradient;
        } else {
            ctx.fillStyle = '#00ff00';
        }
        
        ctx.beginPath();
        ctx.arc(this.x + this.width / 2, this.y + this.height / 2, this.width / 2, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 16px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(this.type === 'power' ? 'P' : 'L', this.x + this.width / 2, this.y + this.height / 2);
    }
}

function init() {
    for (let i = 0; i < 100; i++) {
        stars.push(new Star());
    }
}

function resetGame() {
    player.x = canvas.width / 2 - 25;
    player.y = canvas.height - 100;
    player.bullets = [];
    player.invincible = false;
    enemies = [];
    enemyBullets = [];
    explosions = [];
    powerUps = [];
    score = 0;
    lives = 3;
    power = 1;
}

function updateUI() {
    document.getElementById('score').textContent = `得分: ${score}`;
    document.getElementById('lives').textContent = `生命: ${lives}`;
    document.getElementById('power').textContent = `火力: ${power}`;
}

function drawPlayer() {
    if (player.invincible && Math.floor(Date.now() / 100) % 2 === 0) {
        return;
    }
    
    ctx.save();
    ctx.translate(player.x + player.width / 2, player.y + player.height / 2);
    
    ctx.fillStyle = '#00aaff';
    ctx.beginPath();
    ctx.moveTo(0, -player.height / 2);
    ctx.lineTo(player.width / 2, player.height / 2);
    ctx.lineTo(0, player.height / 4);
    ctx.lineTo(-player.width / 2, player.height / 2);
    ctx.closePath();
    ctx.fill();
    
    ctx.fillStyle = '#0088cc';
    ctx.fillRect(-player.width / 4, 0, player.width / 2, player.height / 2);
    
    ctx.fillStyle = '#ffcc00';
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.fillStyle = '#00ffff';
    ctx.beginPath();
    ctx.arc(0, -player.height / 4, 5, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.restore();
}

function shoot() {
    if (Date.now() - player.lastShot < player.shootInterval) {
        return;
    }
    
    player.lastShot = Date.now();
    
    const centerX = player.x + player.width / 2;
    
    if (power >= 1) {
        player.bullets.push(new Bullet(centerX, player.y));
    }
    
    if (power >= 2) {
        player.bullets.push(new Bullet(centerX - 15, player.y + 10));
        player.bullets.push(new Bullet(centerX + 15, player.y + 10));
    }
    
    if (power >= 3) {
        player.bullets.push(new Bullet(centerX, player.y, true, -Math.PI / 2 - 0.15));
        player.bullets.push(new Bullet(centerX, player.y, true, -Math.PI / 2 + 0.15));
    }
    
    if (power >= 4) {
        player.bullets.push(new Bullet(centerX - 25, player.y + 20, true, -Math.PI / 2 - 0.3));
        player.bullets.push(new Bullet(centerX + 25, player.y + 20, true, -Math.PI / 2 + 0.3));
    }
}

function spawnEnemy() {
    if (Math.random() < 0.02) {
        const rand = Math.random();
        let type = 'normal';
        if (rand < 0.3) type = 'fast';
        else if (rand < 0.4) type = 'tank';
        enemies.push(new Enemy(type));
    }
}

function checkCollision(rect1, rect2) {
    return rect1.x < rect2.x + rect2.width &&
           rect1.x + rect1.width > rect2.x &&
           rect1.y < rect2.y + rect2.height &&
           rect1.y + rect1.height > rect2.y;
}

function checkBulletCollision(bullet, enemy) {
    const bulletRect = {
        x: bullet.x - bullet.width / 2,
        y: bullet.y - bullet.height / 2,
        width: bullet.width,
        height: bullet.height
    };
    return checkCollision(bulletRect, enemy);
}

function checkPlayerHit(bullet) {
    if (player.invincible) return false;
    
    const bulletRect = {
        x: bullet.x - bullet.width / 2,
        y: bullet.y - bullet.height / 2,
        width: bullet.width,
        height: bullet.height
    };
    return checkCollision(bulletRect, player);
}

function hitPlayer() {
    lives--;
    player.invincible = true;
    player.invincibleTime = Date.now();
    
    explosions.push(new Explosion(player.x + player.width / 2, player.y + player.height / 2, 40));
    
    if (lives <= 0) {
        gameOver();
    }
    
    updateUI();
}

function gameOver() {
    gameRunning = false;
    document.getElementById('final-score').textContent = `最终得分: ${score}`;
    document.getElementById('game-over-screen').classList.add('active');
}

function update(deltaTime) {
    if (!gameRunning) return;
    
    stars.forEach(star => star.update());
    
    if (player.invincible && Date.now() - player.invincibleTime > 2000) {
        player.invincible = false;
    }
    
    if (keys['ArrowLeft'] || keys['a']) {
        player.x -= player.speed;
    }
    if (keys['ArrowRight'] || keys['d']) {
        player.x += player.speed;
    }
    if (keys['ArrowUp'] || keys['w']) {
        player.y -= player.speed;
    }
    if (keys['ArrowDown'] || keys['s']) {
        player.y += player.speed;
    }
    
    player.x = Math.max(0, Math.min(canvas.width - player.width, player.x));
    player.y = Math.max(0, Math.min(canvas.height - player.height, player.y));
    
    if (keys[' ']) {
        shoot();
    }
    
    player.bullets = player.bullets.filter(bullet => {
        bullet.update();
        return bullet.y > -50 && bullet.y < canvas.height + 50;
    });
    
    spawnEnemy();
    
    enemies = enemies.filter(enemy => {
        enemy.update();
        
        player.bullets = player.bullets.filter(bullet => {
            if (checkBulletCollision(bullet, enemy)) {
                enemy.hp--;
                if (enemy.hp <= 0) {
                    score += enemy.score;
                    explosions.push(new Explosion(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2));
                    
                    if (Math.random() < 0.1) {
                        powerUps.push(new PowerUp(enemy.x + enemy.width / 2 - 15, enemy.y));
                    }
                }
                updateUI();
                return false;
            }
            return true;
        });
        
        if (checkCollision(player, enemy)) {
            hitPlayer();
            explosions.push(new Explosion(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2));
            return false;
        }
        
        return enemy.y < canvas.height + 100 && enemy.hp > 0;
    });
    
    enemyBullets = enemyBullets.filter(bullet => {
        bullet.update();
        
        if (checkPlayerHit(bullet)) {
            hitPlayer();
            return false;
        }
        
        return bullet.y < canvas.height + 50;
    });
    
    explosions = explosions.filter(explosion => explosion.update());
    
    powerUps = powerUps.filter(powerUp => {
        powerUp.update();
        
        if (checkCollision(powerUp, player)) {
            if (powerUp.type === 'power') {
                power = Math.min(power + 1, 4);
            } else {
                lives++;
            }
            updateUI();
            return false;
        }
        
        return powerUp.y < canvas.height + 50;
    });
}

function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    stars.forEach(star => star.draw());
    
    player.bullets.forEach(bullet => bullet.draw());
    
    enemies.forEach(enemy => enemy.draw());
    
    enemyBullets.forEach(bullet => bullet.draw());
    
    explosions.forEach(explosion => explosion.draw());
    
    powerUps.forEach(powerUp => powerUp.draw());
    
    drawPlayer();
}

function gameLoop(timestamp) {
    const deltaTime = timestamp - lastTime;
    lastTime = timestamp;
    
    update(deltaTime);
    draw();
    
    requestAnimationFrame(gameLoop);
}

const keys = {};

document.addEventListener('keydown', (e) => {
    keys[e.key] = true;
    if ([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
        e.preventDefault();
    }
});

document.addEventListener('keyup', (e) => {
    keys[e.key] = false;
});

document.getElementById('start-btn').addEventListener('click', () => {
    document.getElementById('start-screen').classList.remove('active');
    resetGame();
    gameRunning = true;
});

document.getElementById('restart-btn').addEventListener('click', () => {
    document.getElementById('game-over-screen').classList.remove('active');
    resetGame();
    gameRunning = true;
});

init();
document.getElementById('start-screen').classList.add('active');
requestAnimationFrame(gameLoop);
