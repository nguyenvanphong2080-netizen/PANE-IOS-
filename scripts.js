// Script cho UI, âm thanh và hiệu ứng 4D (particles canvas)
// Không có tương tác thật với game — chỉ giao diện giả lập.

(() => {
  // Elements
  const buffScreen = document.getElementById('buffScreen');
  const sliderValue = document.getElementById('sliderValue');
  const fns = Array.from(document.querySelectorAll('.fn'));
  const logEl = document.getElementById('log');
  const toggleSelectedBtn = document.getElementById('toggleSelected');
  const enableAllBtn = document.getElementById('enableAll');
  const disableAllBtn = document.getElementById('disableAll');

  // Hiển thị giá trị slider
  sliderValue.textContent = buffScreen.value;
  buffScreen.addEventListener('input', () => {
    sliderValue.textContent = buffScreen.value;
    appendLog(`BUFF MÀN IOS set to ${buffScreen.value}`);
  });

  // WebAudio: sound khi bật/tắt (pitch khác nhau)
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  const audioCtx = new AudioCtx();

  function beep(duration = 0.08, frequency = 800, type = 'sine', volume = 0.05) {
    try {
      const o = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(frequency, audioCtx.currentTime);
      g.gain.setValueAtTime(volume, audioCtx.currentTime);
      o.connect(g);
      g.connect(audioCtx.destination);
      o.start();
      g.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + duration);
      o.stop(audioCtx.currentTime + duration + 0.02);
    } catch (e) {
      // Safari may block audio until user gesture
      console.warn('Audio error', e);
    }
  }

  // Ghi log đủ thông tin
  function appendLog(msg) {
    const p = document.createElement('p');
    p.textContent = `${new Date().toLocaleTimeString()} — ${msg}`;
    logEl.prepend(p);
    // Giới hạn số dòng
    while (logEl.childElementCount > 80) logEl.removeChild(logEl.lastChild);
  }

  // Handler khi toggle từng chức năng
  fns.forEach(inp => {
    inp.addEventListener('change', (e) => {
      const name = inp.dataset.name || inp.id;
      const state = inp.checked ? 'ON' : 'OFF';
      appendLog(`${name} → ${state}`);
      // Âm thanh: bật cao, tắt thấp
      if (inp.checked) beep(0.09, 900, 'sawtooth', 0.06);
      else beep(0.08, 420, 'sine', 0.045);
      // Visual: nếu bật + highlight
      inp.parentElement.style.boxShadow = inp.checked ? '0 12px 40px rgba(255,100,30,0.18)' : 'none';
    });
  });

  // Bật/Tắt các checkbox đã chọn (các checkbox có class .fn và checked==true OR selected?)
  // Ý user: "Bật/tắt nhiều chức năng cùng lúc" -> ta hiểu là bật/tắt tất cả những checkbox đang được tick? 
  // Cung cấp hành động "Bật/Tắt đã chọn" => toggle trạng thái hiện tại của các input được tick bởi user trong một danh sách khác.
  // Để trực quan: chúng ta sẽ coi "đã chọn" là có :focus hoặc đang checked? Thực tế dễ nhất: toggle tất cả checkbox có attribute data-active-manual (giao diện không cần).
  // Thực hiện: Toggle tất cả checkbox nhanh (nếu có ít nhất 1 off thì bật tất cả; nếu tất cả on thì tắt tất cả).
  toggleSelectedBtn.addEventListener('click', () => {
    // Kiểm tra: nếu ít nhất 1 chưa được chọn => bật tất cả, ngược lại tắt tất cả
    const anyOff = fns.some(i => !i.checked);
    fns.forEach(i => i.checked = anyOff);
    appendLog(anyOff ? 'Bật tất cả chức năng' : 'Tắt tất cả chức năng');
    beep(0.09, anyOff ? 950 : 380, 'triangle', 0.06);
    // Trigger change manually
    fns.forEach(i => i.dispatchEvent(new Event('change')));
  });

  enableAllBtn.addEventListener('click', () => {
    fns.forEach(i => i.checked = true);
    appendLog('Bật tất cả (nút)');
    beep(0.08, 1000, 'sawtooth', 0.07);
    fns.forEach(i => i.dispatchEvent(new Event('change')));
  });

  disableAllBtn.addEventListener('click', () => {
    fns.forEach(i => i.checked = false);
    appendLog('Tắt tất cả (nút)');
    beep(0.07, 360, 'sine', 0.045);
    fns.forEach(i => i.dispatchEvent(new Event('change')));
  });

  // ---------- Hiệu ứng 4D: canvas particles ----------
  const canvas = document.getElementById('bgCanvas');
  const ctx = canvas.getContext('2d');
  let W, H, particles = [];

  function resize() {
    W = canvas.width = innerWidth;
    H = canvas.height = innerHeight;
  }
  window.addEventListener('resize', resize);
  resize();

  // Particle class
  class P {
    constructor() {
      this.reset();
    }
    reset() {
      this.x = Math.random() * W;
      this.y = Math.random() * H;
      this.vx = (Math.random() - 0.5) * 0.6;
      this.vy = (Math.random() - 0.5) * 0.6;
      this.r = 4 + Math.random() * 10;
      this.life = 30 + Math.random() * 200;
      this.age = 0;
      this.h = 10 + Math.random() * 60; // hue shift
    }
    step() {
      this.x += this.vx;
      this.y += this.vy;
      this.age++;
      if (this.x < -50 || this.x > W + 50 || this.y < -50 || this.y > H + 50 || this.age > this.life) {
        this.reset();
        this.x = Math.random() * W;
        this.y = Math.random() * H;
      }
    }
    draw(ctx) {
      const g = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, this.r*2.6);
      g.addColorStop(0, `hsla(${this.h},100%,65%,0.9)`);
      g.addColorStop(0.25, `hsla(${this.h+15},100%,55%,0.45)`);
      g.addColorStop(1, `rgba(0,0,0,0)`);
      ctx.beginPath();
      ctx.fillStyle = g;
      ctx.arc(this.x, this.y, this.r, 0, Math.PI*2);
      ctx.fill();
    }
  }

  function initParticles(n = Math.max(40, Math.floor((W*H)/80000))) {
    particles = [];
    for (let i=0;i<n;i++) particles.push(new P());
  }
  initParticles();

  function drawBg() {
    // Background gradient (fire-like)
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#1b0b0f');
    g.addColorStop(0.2, '#140b0b');
    g.addColorStop(0.6, 'rgba(20,8,8,0.5)');
    ctx.fillStyle = g;
    ctx.fillRect(0,0,W,H);

    // Add a large soft radial glow
    const rg = ctx.createRadialGradient(W*0.2, H*0.2, 0, W*0.2, H*0.2, Math.max(W,H));
    rg.addColorStop(0, 'rgba(255,120,40,0.08)');
    rg.addColorStop(0.4, 'rgba(255,80,20,0.02)');
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(0,0,W,H);

    // Draw particles
    particles.forEach(p => {
      p.step();
      p.draw(ctx);
    });

    // Subtle lines for depth (4D feeling)
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = 'rgba(255,140,60,0.03)';
    for (let i=0;i<40;i++){
      const x = (i/W) * W * 0.6 + (Math.sin(Date.now()/2000 + i) * 60);
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.bezierCurveTo(x+30, H*0.4, x-30, H*0.6, x, H);
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }
    ctx.restore();

    requestAnimationFrame(drawBg);
  }
  drawBg();

  // Try to resume audio context on user gesture
  function resumeAudio() {
    if (audioCtx.state === 'suspended') audioCtx.resume();
  }
  window.addEventListener('click', resumeAudio, {once:true});
  window.addEventListener('touchstart', resumeAudio, {once:true});

  // Visual tiny hover parallax on the card
  const card = document.querySelector('.card');
  card.addEventListener('mousemove', (e) => {
    const rX = (e.clientX / window.innerWidth - 0.5) * 12;
    const rY = (e.clientY / window.innerHeight - 0.5) * -8;
    card.style.transform = `perspective(1200px) rotateX(${rY}deg) rotateY(${rX}deg) translateZ(0)`;
  });
  card.addEventListener('mouseleave', () => {
    card.style.transform = `perspective(1200px) rotateX(0) rotateY(0)`;
  });

  // initial demo log
  appendLog('Interface ready — chọn chức năng và thử bật/tắt.');
})();