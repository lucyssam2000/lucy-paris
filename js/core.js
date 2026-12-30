/* =========================================================
   🇫🇷 루시의 파리 에어비앤비 — core.js
   상태 · 저장 · 사운드(🎵 음악 / 🔊 효과음 완전 분리) · 내비 · 도우미
   ========================================================= */
(function(){
  'use strict';
  const LP = window.LP = window.LP || {};
  LP.rooms = LP.rooms || {};

  /* ---------- 저장소 ---------- */
  LP.store = {
    get(key, def){
      try{
        const raw = localStorage.getItem('lucyParis.' + key + '.v1');
        return raw == null ? def : JSON.parse(raw);
      }catch(e){ return def; }
    },
    set(key, val){
      try{ localStorage.setItem('lucyParis.' + key + '.v1', JSON.stringify(val)); return true; }
      catch(e){ return false; }
    }
  };

  LP.$ = function(id){ return document.getElementById(id); };
  LP.rand = function(min, max){ return min + Math.random() * (max - min); };
  LP.pick = function(arr){ return arr[Math.floor(Math.random() * arr.length)]; };
  LP.clamp = function(v, a, b){ return Math.max(a, Math.min(b, v)); };
  LP.fileStamp = function(d){
    d = d || new Date();
    const p = n => String(n).padStart(2, '0');
    return `${d.getFullYear()}${p(d.getMonth()+1)}${p(d.getDate())}_${p(d.getHours())}${p(d.getMinutes())}`;
  };

  /* ---------- 토스트 ---------- */
  let toastTimer = null;
  LP.toast = function(msg, ms){
    const el = LP.$('toast');
    if(!el) return;
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    requestAnimationFrame(() => el.classList.add('show'));
    toastTimer = setTimeout(() => {
      el.classList.remove('show');
      setTimeout(() => { el.hidden = true; }, 240);
    }, ms || 2000);
  };

  /* ---------- 즉시 반응 탭 (스크롤 오터치 방지) ---------- */
  LP.tap = function(el, fn){
    if(!el) return;
    let last = 0;
    el.addEventListener('pointerdown', function(e){
      if(e.pointerType === 'mouse' && e.button !== 0) return;
      if(e.cancelable) e.preventDefault();
      const now = performance.now();
      if(now - last < 60) return;
      last = now;
      el.classList.add('pressed');
      setTimeout(() => el.classList.remove('pressed'), 140);
      try{ fn(e); }catch(err){ console.error(err); }
    });
    el.addEventListener('keydown', function(e){
      if(e.key === 'Enter' || e.key === ' '){
        e.preventDefault();
        try{ fn(e); }catch(err){ console.error(err); }
      }
    });
  };

  /* ---------- 이미지 미리 불러오기 ---------- */
  const imgCache = {};
  LP.loadImg = function(src){
    if(imgCache[src]) return imgCache[src];
    imgCache[src] = new Promise((resolve, reject) => {
      const im = new Image();
      im.onload = () => resolve(im);
      im.onerror = () => reject(new Error('image load failed: ' + src));
      im.src = src;
    });
    return imgCache[src];
  };
  LP.ASSETS = {
    eiffel: 'assets/bg-eiffel-day.webp',
    seine: 'assets/bg-seine-sunset.webp',
    cafe: 'assets/bg-cafe-street.webp',
    mona: 'assets/mona-lisa-trace.webp',
    'avatar-lucy': 'assets/avatar-lucy.webp',
    'avatar-rui': 'assets/avatar-rui.webp',
    'avatar-lumi': 'assets/avatar-lumi.webp'
  };
  LP.preload = function(){
    Object.values(LP.ASSETS).forEach(src => { LP.loadImg(src).catch(() => {}); });
  };

  /* ---------- 캔버스 저장 ---------- */
  LP.downloadCanvas = function(canvas, filename){
    try{
      canvas.toBlob(function(blob){
        if(!blob){ LP.toast('저장에 실패했어요 😢'); return; }
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = filename;
        document.body.appendChild(a);
        a.click();
        setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 1500);
        LP.toast('💾 ' + filename + ' 으로 저장했어요!');
      }, 'image/png');
    }catch(e){
      console.error(e);
      LP.toast('저장에 실패했어요 😢');
    }
  };

  /* ---------- 반짝이 ---------- */
  LP.sparks = function(container, x, y, count, emojis){
    if(!container) return;
    count = count || 10;
    emojis = emojis || ['✨','💫','⭐','🌟','💛'];
    for(let i = 0; i < count; i++){
      const s = document.createElement('span');
      s.className = 'spark';
      s.textContent = LP.pick(emojis);
      const ang = Math.random() * Math.PI * 2;
      const dist = LP.rand(40, 110);
      s.style.left = x + 'px';
      s.style.top = y + 'px';
      s.style.setProperty('--dx', (Math.cos(ang) * dist).toFixed(1) + 'px');
      s.style.setProperty('--dy', (Math.sin(ang) * dist - 24).toFixed(1) + 'px');
      s.style.setProperty('--rot', Math.round(LP.rand(-90, 90)) + 'deg');
      s.style.animationDelay = (Math.random() * 0.12).toFixed(2) + 's';
      container.appendChild(s);
      setTimeout(() => s.remove(), 1300);
    }
  };

  /* =========================================================
     사운드 — 🎵 음악(BGM) / 🔊 효과음(SFX) 완전 분리
     ========================================================= */
  const Sound = LP.sound = {
    sfxOn: true,
    musicOn: true,
    ctx: null,
    master: null,
    bgm: null,
    bgmVol: 0.20,
    _noise: null,
    musicListeners: [],
    init(){
      if(this.ctx) return this.ctx;
      const AC = window.AudioContext || window.webkitAudioContext;
      if(!AC) return null;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 1.0;
      this.master.connect(this.ctx.destination);
      this.bgm = document.getElementById('bgm');
      if(this.bgm){ this.bgm.volume = this.bgmVol; }
      return this.ctx;
    },
    ensure(){
      const c = this.init();
      if(c && c.state === 'suspended') c.resume().catch(() => {});
      return c;
    },
    noiseBuffer(){
      const c = this.ctx;
      if(this._noise) return this._noise;
      const len = Math.floor(c.sampleRate * 1.5);
      const buf = c.createBuffer(1, len, c.sampleRate);
      const d = buf.getChannelData(0);
      for(let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this._noise = buf;
      return buf;
    }
  };
  Sound.sfxOn = LP.store.get('sfx', true) !== false;
  Sound.musicOn = LP.store.get('music', true) !== false;

  function ctxIfOn(){
    if(!Sound.sfxOn) return null;
    return Sound.ensure() || null;
  }
  function tone(o){
    const c = ctxIfOn(); if(!c) return;
    const t0 = c.currentTime + (o.delay || 0);
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(Math.max(20, o.f), t0);
    if(o.f2) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.f2), t0 + o.dur);
    const vol = Math.max(0.0002, o.vol == null ? 0.25 : o.vol);
    const atk = o.attack == null ? 0.004 : o.attack;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + atk);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + o.dur);
    if(o.lp){
      const flt = c.createBiquadFilter();
      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(o.lp, t0);
      if(o.lp2) flt.frequency.exponentialRampToValueAtTime(Math.max(60, o.lp2), t0 + o.dur);
      flt.Q.value = o.q == null ? 0.8 : o.q;
      osc.connect(flt); flt.connect(g);
    } else {
      osc.connect(g);
    }
    g.connect(Sound.master);
    osc.start(t0); osc.stop(t0 + o.dur + 0.05);
  }
  function noise(o){
    const c = ctxIfOn(); if(!c) return;
    const t0 = c.currentTime + (o.delay || 0);
    const src = c.createBufferSource();
    src.buffer = Sound.noiseBuffer();
    src.loop = true;
    const flt = c.createBiquadFilter();
    flt.type = o.type || 'bandpass';
    flt.Q.value = o.q == null ? 1 : o.q;
    flt.frequency.setValueAtTime(Math.max(30, o.f || 1000), t0);
    if(o.f2) flt.frequency.exponentialRampToValueAtTime(Math.max(30, o.f2), t0 + o.dur);
    const g = c.createGain();
    const vol = Math.max(0.0002, o.vol == null ? 0.15 : o.vol);
    const atk = o.attack == null ? 0.003 : o.attack;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + atk);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + o.dur);
    src.connect(flt); flt.connect(g); g.connect(Sound.master);
    src.start(t0, Math.random()); src.stop(t0 + o.dur + 0.05);
  }

  LP.sfx = {
    tone, noise,
    tick(){ tone({ f: 880, type: 'sine', dur: .04, vol: .07 }); },
    popSoft(){
      tone({ f: 600, f2: 220, type: 'sine', dur: .09, vol: .26 });
      noise({ dur: .03, vol: .06, type: 'lowpass', f: 1200 });
    },
    swoosh(){ noise({ dur: .22, vol: .08, type: 'bandpass', f: 480, f2: 2100, q: 1.2 }); },
    door(){
      // 파란 문 열림: 낮은 끼익 + 톡
      tone({ f: 210, f2: 128, type: 'sawtooth', dur: .42, vol: .10, lp: 900, lp2: 420, q: 1.4 });
      tone({ f: 150, f2: 96, type: 'triangle', dur: .38, vol: .14 });
      noise({ dur: .2, vol: .05, type: 'bandpass', f: 700, f2: 1400, q: 1.6, delay: .05 });
      tone({ f: 520, f2: 260, type: 'sine', dur: .1, vol: .2, delay: .34 });
      noise({ dur: .04, vol: .1, type: 'lowpass', f: 900, delay: .34 });
    },
    // 바게트 싹둑
    crunch(){
      noise({ dur: .14, vol: .26, type: 'bandpass', f: 2600, q: .9, attack: .002 });
      noise({ dur: .22, vol: .16, type: 'highpass', f: 3600, delay: .04 });
      tone({ f: 190, f2: 80, type: 'triangle', dur: .13, vol: .24, delay: .02 });
      noise({ dur: .1, vol: .2, type: 'bandpass', f: 1800, q: 1.4, delay: .13 });
    },
    // 버터 슥슥
    slather(){
      noise({ dur: .16, vol: .10, type: 'bandpass', f: 620 + Math.random() * 240, f2: 900, q: 1.6, attack: .03 });
      tone({ f: 220 + Math.random() * 40, type: 'sine', dur: .09, vol: .04 });
    },
    // 재료 톡
    plop(){
      tone({ f: 440 + Math.random() * 220, f2: 150, type: 'sine', dur: .11, vol: .3 });
      noise({ dur: .04, vol: .08, type: 'lowpass', f: 1400 });
    },
    ding(){
      [1046.5, 1318.51, 1567.98].forEach((f, i) => {
        tone({ f, type: 'sine', dur: .8, vol: .16, delay: i * .07 });
        tone({ f: f * 2, type: 'sine', dur: .35, vol: .035, delay: i * .07 });
      });
    },
    sparkle(){
      [1046.5, 1318.51, 1567.98, 2093].forEach((f, i) => {
        tone({ f, type: 'sine', dur: .6 + i * .12, vol: .13, delay: i * .05 });
      });
      noise({ dur: .3, vol: .04, type: 'highpass', f: 5200, attack: .05 });
    },
    // 냠냠
    nom(){
      [0, .16, .32].forEach((d, i) => {
        tone({ f: 300 - i * 30, f2: 150, type: 'triangle', dur: .12, vol: .22, delay: d });
        noise({ dur: .08, vol: .1, type: 'bandpass', f: 900, q: 1.4, delay: d });
      });
      tone({ f: 520, f2: 660, type: 'sine', dur: .16, vol: .12, delay: .5 });
    },
    // 휘핑 짜기 (짧은 삐죽 소리)
    squirt(){
      noise({ dur: .11, vol: .11, type: 'bandpass', f: 1300 + Math.random() * 500, f2: 2400, q: 2.2, attack: .02 });
      tone({ f: 520 + Math.random() * 90, f2: 700, type: 'sine', dur: .09, vol: .05 });
    },
    // 마시멜로 톡
    tok(){
      tone({ f: 720 + Math.random() * 160, f2: 300, type: 'sine', dur: .08, vol: .24 });
      noise({ dur: .03, vol: .06, type: 'lowpass', f: 1600 });
    },
    // 시나몬 살살
    shake(){
      noise({ dur: .28, vol: .07, type: 'highpass', f: 4200, attack: .04 });
      noise({ dur: .2, vol: .05, type: 'bandpass', f: 2600, q: 1.2, delay: .08 });
    },
    slurp(){
      noise({ dur: .32, vol: .12, type: 'bandpass', f: 700, f2: 1700, q: 3, attack: .05 });
      tone({ f: 420, f2: 760, type: 'sine', dur: .22, vol: .09, delay: .05 });
    },
    // 카메라 셔터
    shutter(){
      noise({ dur: .035, vol: .34, type: 'bandpass', f: 3200, q: 1.6 });
      tone({ f: 1400, f2: 380, type: 'square', dur: .03, vol: .07 });
      noise({ dur: .05, vol: .26, type: 'bandpass', f: 2100, q: 1.3, delay: .06 });
      tone({ f: 210, f2: 120, type: 'triangle', dur: .07, vol: .2, delay: .05 });
    },
    stamp(){
      tone({ f: 320, f2: 140, type: 'sine', dur: .09, vol: .3 });
      noise({ dur: .05, vol: .12, type: 'lowpass', f: 1100 });
      tone({ f: 880, type: 'sine', dur: .07, vol: .06, delay: .03 });
    },
    brush(){
      noise({ dur: .05, vol: .035, type: 'bandpass', f: 1700, q: 1.1, attack: .01 });
    },
    // 따르기 루프 (시작/정지)
    pourLoop(){
      const c = ctxIfOn(); if(!c) return { stop(){} };
      const src = c.createBufferSource();
      src.buffer = Sound.noiseBuffer(); src.loop = true;
      const flt = c.createBiquadFilter();
      flt.type = 'bandpass'; flt.Q.value = 2.4;
      flt.frequency.setValueAtTime(680, c.currentTime);
      flt.frequency.linearRampToValueAtTime(1150, c.currentTime + .6);
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, c.currentTime);
      g.gain.exponentialRampToValueAtTime(.11, c.currentTime + .07);
      src.connect(flt); flt.connect(g); g.connect(Sound.master);
      src.start();
      const dropTimer = setInterval(() => {
        if(!Sound.sfxOn) return;
        const f = 300 + Math.random() * 500;
        tone({ f, f2: f * 2.2, type: 'sine', dur: .05, vol: .05 });
      }, 110);
      let stopped = false;
      return {
        stop(){
          if(stopped) return; stopped = true;
          clearInterval(dropTimer);
          try{
            g.gain.cancelScheduledValues(c.currentTime);
            g.gain.setValueAtTime(Math.max(0.0001, g.gain.value), c.currentTime);
            g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + .12);
            src.stop(c.currentTime + .16);
          }catch(e){}
        }
      };
    }
  };

  /* ---------- BGM ---------- */
  Sound.playBgm = function(){
    this.init();
    if(!Sound.musicOn || !Sound.bgm) return;
    Sound.bgm.volume = Sound.bgmVol;
    const p = Sound.bgm.play();
    if(p && p.catch) p.catch(() => {});
  };
  Sound.syncButtons = function(){
    document.querySelectorAll('[data-music]').forEach(b => {
      b.textContent = Sound.musicOn ? '🎵 음악' : '🔇 음악';
      b.classList.toggle('on', Sound.musicOn);
      b.classList.toggle('off', !Sound.musicOn);
      b.setAttribute('aria-pressed', String(Sound.musicOn));
    });
    document.querySelectorAll('[data-sfx]').forEach(b => {
      b.textContent = Sound.sfxOn ? '🔊 효과음' : '🔇 효과음';
      b.classList.toggle('on', Sound.sfxOn);
      b.classList.toggle('off', !Sound.sfxOn);
      b.setAttribute('aria-pressed', String(Sound.sfxOn));
    });
  };
  Sound.toggleMusic = function(){
    Sound.musicOn = !Sound.musicOn;
    this.init();
    LP.store.set('music', Sound.musicOn);
    if(Sound.musicOn) this.playBgm();
    else if(Sound.bgm) Sound.bgm.pause();
    Sound.musicListeners.forEach(fn => { try{ fn(Sound.musicOn); }catch(e){ console.error(e); } });
    this.syncButtons();
    LP.sfx.tick();
  };
  Sound.toggleSfx = function(){
    Sound.sfxOn = !Sound.sfxOn;
    this.init();
    LP.store.set('sfx', Sound.sfxOn);
    this.syncButtons();
    if(Sound.sfxOn) LP.sfx.tick();
  };
  Sound.onMusic = function(fn){ Sound.musicListeners.push(fn); };

  LP.buildBars = function(){
    document.querySelectorAll('.bar-sounds').forEach(box => {
      box.innerHTML =
        '<button class="sound-btn music-btn" data-music type="button" aria-label="배경 음악 켜기/끄기">🎵 음악</button>' +
        '<button class="sound-btn sfx-btn" data-sfx type="button" aria-label="효과음 켜기/끄기">🔊 효과음</button>';
    });
    document.querySelectorAll('[data-music]').forEach(b => LP.tap(b, () => Sound.toggleMusic()));
    document.querySelectorAll('[data-sfx]').forEach(b => LP.tap(b, () => Sound.toggleSfx()));
    Sound.syncButtons();
  };

  /* =========================================================
     화면 이동
     ========================================================= */
  const SCREENS = ['entry','hub','cafe','snap','art','couture','shop'];
  LP.current = 'entry';
  LP.go = function(name, opts){
    if(SCREENS.indexOf(name) < 0) name = 'entry';
    const prev = LP.current;
    if(prev === name) return;
    const pr = LP.rooms[prev];
    if(pr && pr.leave){ try{ pr.leave(); }catch(e){ console.error(e); } }
    document.querySelectorAll('.screen').forEach(s => s.classList.toggle('active', s.dataset.screen === name));
    LP.current = name;
    if(!opts || opts.hash !== false){
      try{ history.replaceState(null, '', '#' + name); }catch(e){}
    }
    const nr = LP.rooms[name];
    if(nr && nr.enter){ try{ nr.enter(); }catch(e){ console.error(e); } }
  };
  LP.initNav = function(){
    // 첫 사용자 제스처에서 오디오 깨우기 + BGM 시작
    let unlocked = false;
    const unlock = () => {
      if(unlocked) return; unlocked = true;
      Sound.ensure();
      Sound.playBgm();
    };
    window.addEventListener('pointerdown', unlock, { capture: true, passive: true });
    window.addEventListener('keydown', unlock, { capture: true });

    document.querySelectorAll('[data-go]').forEach(b => LP.tap(b, () => {
      LP.sfx.swoosh(); LP.sfx.popSoft();
      LP.go(b.getAttribute('data-go'));
    }));
    document.querySelectorAll('[data-home]').forEach(b => LP.tap(b, () => {
      LP.sfx.swoosh();
      LP.go('hub');
    }));
    const enter = () => { LP.sfx.door(); LP.go('hub'); };
    LP.tap(LP.$('enter-btn'), enter);
    LP.tap(LP.$('door-hotspot'), enter);

    // 주소 해시로 바로 들어오기 (#cafe 등)
    const fromHash = () => {
      const h = (location.hash || '').replace('#', '');
      if(SCREENS.indexOf(h) >= 0 && h !== LP.current) LP.go(h, { hash: false });
    };
    window.addEventListener('hashchange', fromHash);
    fromHash();
  };

  LP.init = function(){
    if(LP._inited) return;
    LP._inited = true;
    LP.buildBars();
    LP.preload();
    LP.initNav();
  };
})();
