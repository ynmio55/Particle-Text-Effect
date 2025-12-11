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
        // Current position
        this.x = Math.random() * this.effect.canvasWidth;
        this.y = Math.random() * this.effect.canvasHeight;
        // Target position (home)
        this.originX = x;
        this.originY = y;
        
        this.color = color;
        this.size = this.effect.gap;
        
        // Physics
        this.vx = 0;
        this.vy = 0;
        this.ease = 0.08; // Smoothness of returning home
        this.friction = 0.90; // Dampening of velocity
        
        // Random drift/jitter parameters
        this.angle = Math.random() * Math.PI * 2;
        // this.jitterStrength = Math.random() * 0.5;
    }

    draw() {
        // "Lighter" composite operation is handled in the effect render loop for performance
        // But individual particle drawing:
        
        // Using rects is faster than arcs for thousands of particles, 
        // but for "extravagant" we want glow.
        // Let's try to optimize: use small rects but rely on the effect's global glow context or shadow.
        // Actually, with 'lighter', overlap creates the glow.
        
        this.effect.context.fillStyle = this.color;
        this.effect.context.fillRect(this.x, this.y, this.size, this.size);
    }

    update() {
        // Distance to target
        const dx = this.originX - this.x;
        const dy = this.originY - this.y;
        const distance = dx * dx + dy * dy;
        const force = -this.effect.mouse.radius / distance; // Basic placeholder logic
        
        // Mouse Interaction
        const dxMouse = this.effect.mouse.x - this.x;
        const dyMouse = this.effect.mouse.y - this.y;
        const distMouse = Math.sqrt(dxMouse*dxMouse + dyMouse*dyMouse);
        
        // Return to home force
        // We use a spring-like force: (target - current) * ease
        const forceX = dx * this.ease;
        const forceY = dy * this.ease;
        
        // Mouse Repulsion Force
        let repulsionX = 0;
        let repulsionY = 0;
        
        if (distMouse < this.effect.mouse.radius) {
            const angle = Math.atan2(dyMouse, dxMouse);
            // Repel stronger when closer
            const repelForce = (this.effect.mouse.radius - distMouse) / this.effect.mouse.radius * 30; 
            repulsionX = -Math.cos(angle) * repelForce;
            repulsionY = -Math.sin(angle) * repelForce;
        }

        // Apply forces to velocity
        this.vx += forceX + repulsionX;
        this.vy += forceY + repulsionY;
        
        // Apply friction
        this.vx *= this.friction;
        this.vy *= this.friction;
        
        // Apply velocity to position
        this.x += this.vx;
        this.y += this.vy;
    }
}

class Effect {
    constructor(context, canvasWidth, canvasHeight) {
        this.context = context;
        this.canvasWidth = canvasWidth;
        this.canvasHeight = canvasHeight;
        this.textX = this.canvasWidth / 2;
        this.textY = this.canvasHeight / 2;
        this.fontSize = 100;
        this.maxTextWidth = this.canvasWidth * 0.8;
        
        this.particles = [];
        this.gap = 2; // Tighter gap for denser, more impressive particles
        
        this.mouse = {
            radius: 3000, 
            x: 0,
            y: 0,
            pressed: false
        }
        
        // Offscreen canvas for text analysis
        this.offscreenCanvas = document.createElement('canvas');
        this.offscreenCanvas.width = this.canvasWidth;
        this.offscreenCanvas.height = this.canvasHeight;
        this.offscreenCtx = this.offscreenCanvas.getContext('2d', { willReadFrequently: true });
        
        window.addEventListener('mousemove', e => {
            this.mouse.x = e.x;
            this.mouse.y = e.y;
        });

        // Initialize with default state
        this.formBall();
    }
    
    // Create the "Ball" (or Galaxy) effect for empty state
    formBall() {
        const radius = Math.min(this.canvasWidth, this.canvasHeight) * 0.25;
        const centerX = this.canvasWidth / 2;
        const centerY = this.canvasHeight / 2;
        const particleCount = 4000; // Lots of particles for "Wow" factor
        
        if (this.particles.length < particleCount) {
             const diff = particleCount - this.particles.length;
             for (let i = 0; i < diff; i++) {
                 // Spawning from center looks cool
                 this.particles.push(new Particle(this, centerX, centerY, 'white'));
             }
        }
        
        for (let i = 0; i < this.particles.length; i++) {
            const p = this.particles[i];
            
            if (i < particleCount) {
                // Galaxy Spiral Logic
                // const angle = Math.random() * Math.PI * 2;
                // Make it a spiral?
                const angle = i * 0.05; 
                const r = (i / particleCount) * radius; // Spiral out
                
                // Add some randomness
                const randomAngle = Math.random() * Math.PI * 2;
                const randomR = Math.random() * radius;
                
                // Let's do a noisy sphere/cloud instead, it transitions better to text
                const theta = Math.random() * Math.PI * 2;
                // Gaussian-ish distribution for density in center
                const phi = Math.acos((Math.random() * 2) - 1);
                
                // Just a 2D circle with density gradient
                const dist = Math.sqrt(Math.random()) * radius;
                const finalAngle = Math.random() * Math.PI * 2;
                
                p.originX = centerX + Math.cos(finalAngle) * dist;
                p.originY = centerY + Math.sin(finalAngle) * dist;
                
                // Dynamic Color based on angle or distance
                const hue = (Date.now() * 0.05 + dist) % 360; 
                p.color = `hsl(${hue}, 80%, 60%)`;
                p.size = this.gap;
            } else {
                p.originX = Math.random() * this.canvasWidth;
                p.originY = Math.random() * this.canvasHeight;
                p.size = 0; // Hide
            }
        }
    }

    wrapText(text) {
        const ctx = this.offscreenCtx;
        ctx.clearRect(0, 0, this.canvasWidth, this.canvasHeight);
        
        // Extravagant Gradient for the text source
        const gradient = ctx.createLinearGradient(0, 0, this.canvasWidth, this.canvasHeight);
        const time = Date.now() * 0.002;
        // Animated gradient simulated by static offsets for now, 
        // effectively we pick colors from this gradient.
        // Let's just use fixed vibrant colors, logic below overrides it anyway.
        gradient.addColorStop(0.2, '#ff0055');
        gradient.addColorStop(0.5, '#00ffaa');
        gradient.addColorStop(0.8, '#5500ff');
        
        ctx.fillStyle = gradient;
        ctx.font = '900 ' + this.fontSize + 'px Orbitron'; // Bolder font
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        
        ctx.fillText(text, this.textX, this.textY);
        
        const pixels = ctx.getImageData(0, 0, this.canvasWidth, this.canvasHeight).data;
        const usefulParticles = [];
        
        // Scan for pixels
        // Optimized gap: larger gap = fewer particles but we can compensate with size/glow
        for (let y = 0; y < this.canvasHeight; y += this.gap) {
            for (let x = 0; x < this.canvasWidth; x += this.gap) {
                const index = (y * this.canvasWidth + x) * 4;
                const alpha = pixels[index + 3];
                if (alpha > 128) {
                    // We found a pixel
                    const red = pixels[index];
                    const green = pixels[index + 1];
                    const blue = pixels[index + 2];
                    const color = `rgb(${red}, ${green}, ${blue})`;
                    usefulParticles.push({x, y, color});
                }
            }
        }
        
        // Adjust particle count
        if (this.particles.length < usefulParticles.length) {
            const diff = usefulParticles.length - this.particles.length;
            for (let i = 0; i < diff; i++) {
                 this.particles.push(new Particle(this, this.canvasWidth/2, this.canvasHeight/2, 'white'));
            }
        }
        
        // Assign targets
        for (let i = 0; i < this.particles.length; i++) {
            const p = this.particles[i];
            if (i < usefulParticles.length) {
                p.originX = usefulParticles[i].x;
                p.originY = usefulParticles[i].y;
                p.color = usefulParticles[i].color;
                p.size = this.gap;
            } else {
                // Excess particles float away or hide
                // Let's make them float around randomly for "atmosphere" instead of hiding
                // Or just hide them to keep text sharp
                p.size = 0;
                // p.originX = Math.random() * this.canvasWidth;
                // p.originY = Math.random() * this.canvasHeight;
            }
        }
    }

    render() {
        this.particles.forEach(particle => {
            particle.update();
            particle.draw();
        });
        
        // Draw connections? (Too expensive for JS+Canvas2D usually with >2000 particles)
        // Instead, rely on CompositeOperation for "glow"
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
}

const effect = new Effect(ctx, canvas.width, canvas.height);

function animate() {
    // Trail effect: instead of clearRect, we draw a semi-transparent black rect
    // This creates trails/motion blur
    ctx.fillStyle = 'rgba(0, 0, 0, 0.2)'; 
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Additive blending for neon glow
    ctx.globalCompositeOperation = 'lighter';
    
    effect.render();
    
    // Reset for next frame background clearing
    ctx.globalCompositeOperation = 'source-over';
    
    requestAnimationFrame(animate);
}
animate();

window.addEventListener('resize', function(){
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    effect.resize(canvas.width, canvas.height);
});

textInput.addEventListener('input', function(e){ // 'input' fires immediately vs 'keyup'
    const val = e.target.value;
    if (val.trim() !== "") {
        effect.wrapText(val);
    } else {
        effect.formBall();
    }
});
