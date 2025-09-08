(()=>{
  const scene = document.getElementById('scene');
  const cover = document.getElementById('cover');
  const stage = document.getElementById('stage');
  const flap = document.getElementById('flap');
  const letter = document.getElementById('letter');
  const envMouth = document.querySelector('.env-mouth');
  const finalV = document.getElementById('final');
  const bgm = document.getElementById('bgm');

  const pages = Array.from(letter.querySelectorAll('.page'));
  let idx = 0;         // current page
  let state = 0;       // 0 init; 1 ready-to-open; 2 letter; 3 reading; 4 final
  let locked = true;
  let openingGuard = false;

  // Controls
  const intro = document.getElementById('intro');
  const startBtn = document.getElementById('startBtn');
  const openBtn = document.getElementById('openBtn');
  const muteBtn = document.getElementById('muteBtn');
  const resetBtn = document.getElementById('resetBtn');

  function playMusicOnce(){
    if(!bgm) return;
    if(bgm.paused){ bgm.volume = 0.7; bgm.play().catch(()=>{}); }
  }
  function toggleMute(){
    if(!bgm) return;
    bgm.muted = !bgm.muted;
    if(muteBtn){
      muteBtn.setAttribute('aria-pressed', String(!bgm.muted));
      muteBtn.innerHTML = `<i class="bi ${bgm.muted ? 'bi-volume-mute' : 'bi-volume-up'}"></i>`;
    }
  }

  // Countdown ring
  function startCountdown(seconds=10, onDone){
    const countdownEl = document.getElementById('countdown');
    const cdNum = document.getElementById('cdNum');
    const ring = countdownEl ? countdownEl.querySelector('.ring') : null;
    if(!countdownEl || !cdNum || !ring){ onDone && onDone(); return; }
    countdownEl.classList.remove('hidden');
    let c = seconds; cdNum.textContent = c;
    const t0 = performance.now();
    function raf(t){
      const pct = Math.min(100, ((t - t0) / (seconds*1000)) * 100);
      ring.style.setProperty('--pct', pct + '%');
      if(pct < 100) requestAnimationFrame(raf);
    }
    requestAnimationFrame(raf);
    const timer = setInterval(()=>{
      c--; if(c>0) cdNum.textContent = c;
      else { clearInterval(timer); countdownEl.classList.add('hidden'); onDone && onDone(); }
    }, 1000);
  }

  // Confetti (light)
  const confettiCanvas = document.getElementById('confetti');
  const ctx = confettiCanvas.getContext('2d');
  function runConfetti(duration=5000){
    const rect = confettiCanvas.getBoundingClientRect();
    const width = rect.width, height = rect.height;
    confettiCanvas.width = width * devicePixelRatio; confettiCanvas.height = height * devicePixelRatio; ctx.setTransform(devicePixelRatio,0,0,devicePixelRatio,0,0);
    const N = (innerWidth <= 640 ? 90 : 150);
    const parts = Array.from({length:N}, ()=>({
      x: Math.random()*width, y: -10 - Math.random()*height*0.2,
      w: 6+Math.random()*6, h: 8+Math.random()*10,
      rot: Math.random()*Math.PI, v: 2+Math.random()*3, vr: (Math.random()-.5)*0.2,
      color: `hsl(${Math.random()*360}, 90%, 60%)`
    }));
    const t0 = performance.now();
    function step(t){
      const dt = Math.min(40, t - (step.tprev||t)); step.tprev = t;
      ctx.clearRect(0,0,width,height);
      for(const p of parts){
        p.y += p.v * dt/16; p.rot += p.vr * dt/16; p.x += Math.sin((p.y+p.w)*0.02)*0.6;
        if(p.y > height+20){ p.y = -10; p.x = Math.random()*width; }
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = p.color; ctx.fillRect(-p.w/2, -p.h/2, p.w, p.h); ctx.restore();
      }
      if(t - t0 < duration) requestAnimationFrame(step); else ctx.clearRect(0,0,width,height);
    }
    requestAnimationFrame(step);
  }
  function spawnBalloons(){
    const colors = ['#ff9ecd','#ffd166','#8dd3ff','#bdb2ff'];
    for(let i=0;i<6;i++){
      const b = document.createElement('div');
      b.style.cssText = `position:absolute; bottom:-80px; left:${10+Math.random()*80}%; width:24px; height:32px; border-radius:50% 50% 45% 45% / 55% 55% 45% 45%; background:${colors[i%colors.length]}; box-shadow: inset 0 -6px 14px rgba(0,0,0,.15); transform: translateX(-50%);`;
      const s = document.createElement('span'); s.style.cssText='position:absolute; left:50%; top:32px; width:2px; height:70px; background:rgba(0,0,0,.15); transform:translateX(-50%)'; b.appendChild(s);
      finalV.appendChild(b);
      const dur = 9000 + Math.random()*4000; const delay = Math.random()*800;
      b.animate([{transform:'translate(-50%,0)'},{transform:'translate(-50%,-90vh)'}],{duration:dur,delay,easing:'cubic-bezier(.2,.6,.2,1)',fill:'forwards'}).onfinish=()=>b.remove();
    }
  }

  function timelineOpen(){
    if(openingGuard) return; openingGuard = true;
    cover.classList.add('open');
    stage.hidden = false;
    locked = true;
    setTimeout(()=>{ flap.classList.add('open'); }, 450);
    setTimeout(()=>{
      letter.classList.remove('start','raised');
      letter.classList.add('raising');
      const onEnd = ()=>{
        letter.classList.remove('raising','start');
        letter.classList.add('raised');       // đưa thư lên trên
        envMouth && envMouth.classList.add('opened'); // hạ miệng phong bì
        letter.removeEventListener('animationend', onEnd);
        state = 2; locked = false;
      };
      letter.addEventListener('animationend', onEnd, {once:true});
    }, 950);
  }

  function goNext(){
    if(locked) return;
    playMusicOnce();
    if(state === 2 || state === 3){
      state = 3;
      const cur = pages[idx];
      if(idx < pages.length-1){ cur.classList.remove('active'); idx++; pages[idx].classList.add('active'); }
      else { finalV.classList.add('active'); state = 4; runConfetti(); spawnBalloons(); }
    }
  }

  // === Bindings ===
  startBtn.addEventListener('click', ()=>{
    playMusicOnce();
    intro.classList.add('hidden');

    // reset
    cover.classList.remove('open'); stage.hidden = true; flap.classList.remove('open');
    letter.classList.remove('raised','raising'); letter.classList.add('start'); envMouth && envMouth.classList.remove('opened');
    pages.forEach((p,i)=>p.classList.toggle('active', i===0)); idx = 0; state = 0; locked = true; openingGuard = false;

    // đếm ngược → tự mở
    startCountdown(10, ()=>{ timelineOpen(); });
  });

  openBtn && openBtn.addEventListener('click', timelineOpen);
  cover.addEventListener('click', ()=>{ if(!openingGuard) timelineOpen(); });

  muteBtn.addEventListener('click', toggleMute);

  resetBtn.addEventListener('click', ()=>{
    finalV.classList.remove('active'); ctx && ctx.clearRect(0,0,confettiCanvas.width, confettiCanvas.height);
    pages.forEach(p=>p.classList.remove('active')); pages[0].classList.add('active'); idx=0;
    letter.classList.remove('raised','raising'); letter.classList.add('start');
    flap.classList.remove('open'); stage.hidden = true; cover.classList.remove('open');
    envMouth && envMouth.classList.remove('opened');
    state = 0; locked = true; openingGuard = false;
    intro.classList.remove('hidden');
  });

  scene.addEventListener('click', goNext);
  document.addEventListener('keydown', (e)=>{ if(['Enter',' '].includes(e.key)) goNext(); });

  // initial pose
  letter.classList.add('start');
})();
