// Simple scratch card logic for 3 cards
// Draw a metallic foil, and erase with pointer to reveal the prize.
// When ~45% is cleared, snap to full reveal.

class ScratchCard {
  constructor(root) {
    this.root = root;
    this.canvas = root.querySelector('canvas.scratch');
    this.ctx = this.canvas.getContext('2d');
    this.foilEl = root.querySelector('.foil');
    this.revealed = false;
    this.down = false;
    this.brush = 26; // px

    // Resize observer
    const ro = new ResizeObserver(() => this.resize());
    ro.observe(this.root);
    this.resize();

    // Events
    this.canvas.addEventListener('pointerdown', this.onDown.bind(this));
    window.addEventListener('pointerup', this.onUp.bind(this));
    this.canvas.addEventListener('pointermove', this.onMove.bind(this));
    // Prevent scrolling while scratching on mobile
    this.canvas.addEventListener('touchmove', e => e.preventDefault(), { passive: false });
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    const ratio = window.devicePixelRatio || 1;
    this.canvas.width = Math.floor(rect.width * ratio);
    this.canvas.height = Math.floor(rect.height * ratio);
    this.ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    this.paintFoil();
  }

  paintFoil() {
    const { width, height } = this.canvas;
    const g = this.ctx.createLinearGradient(0, 0, width, height);
    g.addColorStop(0, '#bdbdbd');
    g.addColorStop(0.5, '#9e9e9e');
    g.addColorStop(1, '#7d7d7d');
    this.ctx.globalCompositeOperation = 'source-over';
    this.ctx.fillStyle = g;
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    // Noise speckles
    const imgData = this.ctx.getImageData(0, 0, this.canvas.width, this.canvas.height);
    const data = imgData.data;
    for (let i = 0; i < data.length; i += 4) {
      const n = (Math.random() * 30) - 15;
      data[i] = Math.max(0, Math.min(255, data[i] + n));
      data[i+1] = Math.max(0, Math.min(255, data[i+1] + n));
      data[i+2] = Math.max(0, Math.min(255, data[i+2] + n));
    }
    this.ctx.putImageData(imgData, 0, 0);
  }

  onDown(e) { this.down = true; this.scratch(e); }
  onUp() { this.down = false; this.checkReveal(); }
  onMove(e) { if (!this.down) return; this.scratch(e); }

  scratch(e) {
    if (this.revealed) return;
    const rect = this.canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    this.ctx.globalCompositeOperation = 'destination-out';
    this.ctx.beginPath();
    this.ctx.arc(x, y, this.brush, 0, Math.PI * 2);
    this.ctx.fill();
  }

  checkReveal() {
    if (this.revealed) return;
    const percent = this.clearedPercent();
    if (percent > 45) this.reveal();
  }

  clearedPercent(samples = 24) {
    const { width, height } = this.canvas;
    const img = this.ctx.getImageData(0, 0, width, height).data;
    let cleared = 0, total = 0;
    const stepX = Math.max(1, Math.floor(width / samples));
    const stepY = Math.max(1, Math.floor(height / samples));
    for (let y = 0; y < height; y += stepY) {
      for (let x = 0; x < width; x += stepX) {
        const idx = (y * width + x) * 4 + 3; // alpha
        total++;
        if (img[idx] < 64) cleared++;
      }
    }
    return (cleared / total) * 100;
  }

  reveal() {
    this.revealed = true;
    this.root.classList.add('revealed');
    // Clear canvas & hide foil label
    this.ctx.clearRect(0,0,this.canvas.width,this.canvas.height);
    this.foilEl.style.opacity = '0';
    this.foilEl.style.pointerEvents = 'none';
  }
}

document.querySelectorAll('.card').forEach(c => new ScratchCard(c));
