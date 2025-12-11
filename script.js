const canvas = document.getElementById('canvas1');
const ctx = canvas.getContext('2d', {
    willReadFrequently: true
});
canvas.width = window.innerWidth;
canvas.height = window.innerHeight;

const textInput = document.getElementById('textInput');

class Particle {
    constructor(effect, x, y, color) {
        this.effect = effect;
        this.x = Math.random() * this.effect.canvasWidth;
        this.y = Math.random() * this.effect.canvasHeight;
        this.originX = x;
        this.originY = y;
        this.size = this.effect.gap; 
        this.dx = 0;
        this.dy = 0;
        this.vx = 0;
        this.vy = 0;
        this.force = 0;
        this.angle = 0;
        this.distance = 0;
        this.friction = 0.92;
        this.ease = 0.05; // Slightly faster ease for snappy feel
        this.color = color;
    }

    draw() {
        this.effect.context.fillStyle = this.color;
        this.effect.context.fillRect(this.x, this.y, this.size, this.size);
    }

    update() {
        // Linear interpolation for smooth movement to target
        this.dx = this.originX - this.x;
        this.dy = this.originY - this.y;
        
        let moveX = this.dx * this.ease;
        let moveY = this.dy * this.ease;

        this.x += moveX;
        this.y += moveY;
        
        // Add "jitter" or "alive" movement
        // Only apply significant jitter if we are essentially "at" the target to keep the text readable but dynamic
        // Or apply constantly for a chaotic feel? User said "come together but still move".
        
        const jitterSpeed = 0.5; // Controls how fast they jitter
        const jitterRange = 1.0;  // Controls how far they jitter
        
        this.x += (Math.random() - 0.5) * jitterSpeed;
        this.y += (Math.random() - 0.5) * jitterSpeed;
        
        // Mouse interaction (optional, adds "explosion" dynamic)
        /*
        const dxMouse = this.effect.mouse.x - this.x;
        const dyMouse = this.effect.mouse.y - this.y;
        const distanceMouse = Math.sqrt(dxMouse*dxMouse + dyMouse*dyMouse);
        if (distanceMouse < this.effect.mouseRadius) {
            const angle = Math.atan2(dyMouse, dxMouse);
            const force = (this.effect.mouseRadius - distanceMouse) / this.effect.mouseRadius;
            const repulsion = force * 5;
            this.x -= Math.cos(angle) * repulsion;
            this.y -= Math.sin(angle) * repulsion;
        } 
        */
    }
}

class Effect {
    constructor(context, canvasWidth, canvasHeight) {
        this.context = context;
        this.canvasWidth = canvasWidth;
        this.canvasHeight = canvasHeight;
        this.textX = this.canvasWidth / 2;
        this.textY = this.canvasHeight / 2;
        this.fontSize = 120;
        this.maxTextWidth = this.canvasWidth * 0.8;
        this.particles = [];
        this.gap = 3; 
        this.mouse = {
            radius: 20000,
            x: 0,
            y: 0
        }
        
        // Offscreen canvas for text analysis
        this.offscreenCanvas = document.createElement('canvas');
        this.offscreenCanvas.width = this.canvasWidth;
        this.offscreenCanvas.height = this.canvasHeight;
        this.offscreenCtx = this.offscreenCanvas.getContext('2d', { willReadFrequently: true });
        
        this.formBall();
    }

    resize(width, height) {
        this.canvasWidth = width;
        this.canvasHeight = height;
        this.offscreenCanvas.width = width;
        this.offscreenCanvas.height = height;
        this.textX = this.canvasWidth / 2;
        this.textY = this.canvasHeight / 2;
        this.maxTextWidth = this.canvasWidth * 0.8;
        
        if (textInput.value.trim() === '') {
            this.formBall();
        } else {
            this.wrapText(textInput.value);
        }
    }

    formBall() {
        const radius = Math.min(this.canvasWidth, this.canvasHeight) * 0.2;
        const centerX = this.canvasWidth / 2;
        const centerY = this.canvasHeight / 2;
        const particleCount = 2000; 
        
        if (this.particles.length < particleCount) {
             const diff = particleCount - this.particles.length;
             for (let i = 0; i < diff; i++) {
                 this.particles.push(new Particle(this, centerX, centerY, 'white'));
             }
        }
        
        for (let i = 0; i < this.particles.length; i++) {
            const p = this.particles[i];
            if (i < particleCount) {
                const angle = Math.random() * Math.PI * 2;
                const r = Math.sqrt(Math.random()) * radius;
                
                p.originX = centerX + Math.cos(angle) * r;
                p.originY = centerY + Math.sin(angle) * r;
                
                const dist = r / radius;
                const hue = 180 + (dist * 60); 
                p.color = `hsl(${hue}, 100%, 50%)`;
                p.size = this.gap;
            } else {
                p.size = 0;
            }
        }
    }

    wrapText(text) {
        const ctx = this.offscreenCtx;
        ctx.clearRect(0, 0, this.canvasWidth, this.canvasHeight);
        
        const gradient = ctx.createLinearGradient(0, 0, this.canvasWidth, this.canvasHeight);
        gradient.addColorStop(0.3, '#00ffff');
        gradient.addColorStop(0.5, '#ff00ff');
        gradient.addColorStop(0.7, '#ffff00');
        
        ctx.fillStyle = gradient;
        ctx.font = 'bold ' + this.fontSize + 'px Orbitron';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        
        ctx.fillText(text, this.textX, this.textY);
        
        const pixels = ctx.getImageData(0, 0, this.canvasWidth, this.canvasHeight).data;
        const usefulParticles = [];
        
        for (let y = 0; y < this.canvasHeight; y += this.gap) {
            for (let x = 0; x < this.canvasWidth; x += this.gap) {
                const index = (y * this.canvasWidth + x) * 4;
                const alpha = pixels[index + 3];
                if (alpha > 0) {
                     const red = pixels[index];
                    const green = pixels[index + 1];
                    const blue = pixels[index + 2];
                    const color = `rgb(${red}, ${green}, ${blue})`;
                    usefulParticles.push({x, y, color});
                }
            }
        }
        
        if (this.particles.length < usefulParticles.length) {
            const diff = usefulParticles.length - this.particles.length;
            for (let i = 0; i < diff; i++) {
                 this.particles.push(new Particle(this, this.canvasWidth/2, this.canvasHeight/2, 'white'));
            }
        }
        
        for (let i = 0; i < this.particles.length; i++) {
            const p = this.particles[i];
            if (i < usefulParticles.length) {
                p.originX = usefulParticles[i].x;
                p.originY = usefulParticles[i].y;
                p.color = usefulParticles[i].color;
                p.size = this.gap;
            } else {
                p.size = 0;
            }
        }
    }

    render() {
        this.particles.forEach(particle => {
            particle.update();
            particle.draw();
        });
    }
}

const effect = new Effect(ctx, canvas.width, canvas.height);

function animate() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    effect.render();
    requestAnimationFrame(animate);
}
animate();

window.addEventListener('resize', function(){
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    effect.resize(canvas.width, canvas.height);
});

textInput.addEventListener('keyup', function(e){
    if (e.target.value.trim() !== "") {
        effect.wrapText(e.target.value);
    } else {
        effect.formBall();
    }
});
