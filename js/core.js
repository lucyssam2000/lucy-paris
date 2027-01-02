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
    boutique: 'assets/bg-paris-boutique.webp',
    boulangerie: 'assets/bg-paris-boulangerie.webp',
    beauty: 'assets/bg-paris-beauty.webp',
    terrace: 'assets/bg-paris-cafe.webp',
    mona: 'assets/mona-lisa-trace.webp',
    'mona-orig': 'assets/mona-lisa-original.webp',
    'eiffel-trace': 'assets/eiffel-trace.webp',
    'seine-trace': 'assets/seine-trace.webp',
    'avatar-lucy': 'assets/avatar-lucy.webp',
    'avatar-rui': 'assets/avatar-rui.webp',
    'avatar-lumi': 'assets/avatar-lumi.webp',
    'lucy-face': 'assets/avatar-lucy-face.webp',
    'board': 'assets/board.webp',
    'bread-baguette': 'assets/bread-baguette.webp',
    'bread-shokupan-lid': 'assets/bread-shokupan-lid.webp',
    'bread-shokupan-base': 'assets/bread-shokupan-base.webp'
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

  /* ---------- 저작권 서명 워터마크 (저장 이미지 우측 하단에 아주 작고 은은하게) ---------- */
  LP.WATERMARK = '@lucy_ssam_2000';
  LP.drawWatermark = function(c, w, h, opts){
    opts = opts || {};
    c.save();
    const size = opts.size || Math.max(12, Math.round(Math.min(w, h) * 0.0205));
    const pad = opts.pad == null ? Math.round(size * 0.8) : opts.pad;
    c.font = '700 ' + size + 'px Pretendard, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
    c.textAlign = 'right'; c.textBaseline = 'bottom';
    try{ c.letterSpacing = '0.02em'; }catch(e){}
    const x = w - pad, y = h - pad;
    c.lineJoin = 'round';
    c.lineWidth = Math.max(2, size * 0.24);
    c.strokeStyle = 'rgba(255,253,248,.60)';
    c.strokeText(LP.WATERMARK, x, y);
    c.fillStyle = opts.color || 'rgba(126,108,196,.62)';
    c.fillText(LP.WATERMARK, x, y);
    c.restore();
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
    sfxOn: false,            // 🔇 v3.2 — 모든 앱은 소리 OFF에서 시작 (사용자가 직접 켤 때만)
    musicOn: false,
    ctx: null,
    master: null,
    masterBase: 1.0,
    bgm: null,
    bgmVol: 0.20,
    _noise: null,
    musicListeners: [],
    stoppers: [],            // 바람·따르기 루프 등 "계속 나는 소리" 정지 함수 목록
    init(){
      if(this.ctx) return this.ctx;
      const AC = window.AudioContext || window.webkitAudioContext;
      if(!AC) return null;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.masterBase;
      this.master.connect(this.ctx.destination);
      this.bgm = document.getElementById('bgm');
      if(this.bgm){ this.bgm.volume = this.bgmVol; }
      return this.ctx;
    },
    ensure(){
      const c = this.init();
      // 🔇 v3.2 — 소리·음악이 모두 OFF면 깨우지 않는다 (방에 들어올 때 자동 재개 방지)
      if(c && c.state === 'suspended' && (this.sfxOn || this.musicOn)) c.resume().catch(() => {});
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
  // 🔇 v3.2 — 이전에 저장된 '켬' 상태는 무시한다. 페이지를 열면 늘 소리 OFF로 시작.
  Sound.sfxOn = false;
  Sound.musicOn = false;

  /* ---------- 🔇 v3.2 — 모든 소리 즉시 정지 도우미 ---------- */
  Sound.addStopper = function(fn){
    if(typeof fn === 'function' && this.stoppers.indexOf(fn) < 0) this.stoppers.push(fn);
  };
  Sound.stopAllLoops = function(){
    this.stoppers.slice().forEach(fn => { try{ fn(); }catch(e){ console.error(e); } });
  };
  Sound.muteMaster = function(v){
    if(!this.ctx || !this.master) return;
    try{
      const t = this.ctx.currentTime;
      this.master.gain.cancelScheduledValues(t);
      this.master.gain.setValueAtTime(v, t);
      this.master.gain.value = v;
    }catch(e){}
  };
  // 🔇 앱을 나가거나 숨기거나 닫을 때: <audio> 정지 · 루프 정지 · 마스터 0 · 컨텍스트 suspend · 플래그 OFF
  Sound.silenceAll = function(){
    document.querySelectorAll('audio').forEach(a => {
      try{ a.pause(); }catch(e){}
      try{ a.currentTime = 0; }catch(e){}
    });
    try{ this.stopAllLoops(); }catch(e){}
    this.muteMaster(0);
    try{ if(this.ctx && this.ctx.state === 'running') this.ctx.suspend().catch(() => {}); }catch(e){}
    Sound.sfxOn = false; Sound.musicOn = false;
    try{ this.syncButtons(); }catch(e){}
  };
  document.addEventListener('visibilitychange', function(){ if(document.hidden) Sound.silenceAll(); });
  window.addEventListener('pagehide', function(){ Sound.silenceAll(); });
  window.addEventListener('beforeunload', function(){ Sound.silenceAll(); });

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
      // 🚪 입장 — 부드럽고 다정한 초인종 「띵동~」 (거친 소리·삐걱 0, 맑은 사인 종소리만)
      const bell = (f, delay, vol) => {
        tone({ f, type: 'sine', dur: 1.15, vol, delay, attack: 0.022 });
        tone({ f: f * 2, type: 'sine', dur: 0.55, vol: vol * 0.22, delay, attack: 0.015 });
        tone({ f: f * 3, type: 'sine', dur: 0.3, vol: vol * 0.07, delay, attack: 0.012 });
        tone({ f: f / 2, type: 'sine', dur: 0.72, vol: vol * 0.3, delay, attack: 0.035 });
      };
      bell(659.25, 0, 0.17);      // 딩~ (미)
      bell(523.25, 0.36, 0.155);  // 동~ (도)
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
    // 🥤 빨대 꽂기 "탁!" — 짧고 또렷한 플라스틱 톡 + 살짝 통통
    strawPop(){
      noise({ dur: .022, vol: .34, type: 'bandpass', f: 2800, q: 2.4, attack: .001 });
      tone({ f: 640, f2: 190, type: 'sine', dur: .06, vol: .34 });
      tone({ f: 1560, f2: 980, type: 'triangle', dur: .028, vol: .10, delay: .004 });
      noise({ dur: .05, vol: .12, type: 'lowpass', f: 900, delay: .03 });
    },
    // 쪽—쪽—쪽 빨아들이기 (한 번)
    slurpSip(delay, pitch){
      pitch = pitch || 1;
      noise({ dur: .23, vol: .17, type: 'bandpass', f: 620 * pitch, f2: 1650 * pitch, q: 5.5, attack: .045, delay: delay || 0 });
      tone({ f: 330 * pitch, f2: 690 * pitch, type: 'sine', dur: .19, vol: .075, delay: (delay || 0) + .03 });
      noise({ dur: .05, vol: .07, type: 'highpass', f: 3400, delay: (delay || 0) + .19 });
    },
    // 꿀꺽! 목 넘김 (한 번)
    gulp(delay, base){
      base = base || 1;
      tone({ f: 265 * base, f2: 92 * base, type: 'triangle', dur: .19, vol: .27, lp: 720, lp2: 260, delay: delay || 0 });
      noise({ dur: .13, vol: .09, type: 'lowpass', f: 420, f2: 180, delay: (delay || 0) + .01 });
      tone({ f: 150 * base, f2: 78 * base, type: 'sine', dur: .16, vol: .14, delay: (delay || 0) + .09 });
    },
    // 🥤 마셔보기 ASMR — 빨대 탁! → 쪽쪽쪽 → 꿀꺽꿀꺽
    drinkAsmr(){
      this.strawPop();
      this.slurpSip(.36, 1.00);
      this.slurpSip(.63, 1.10);
      this.slurpSip(.90, 1.20);
      this.gulp(1.26, 1.00);
      this.gulp(1.55, 0.88);
      tone({ f: 1046.5, type: 'sine', dur: .28, vol: .06, delay: 1.86 });
      tone({ f: 1567.98, type: 'sine', dur: .34, vol: .05, delay: 1.92 });
    },
    // 호스트 루시 박수 소리 (아주 작고 귀엽게)
    cheer(){
      tone({ f: 988, type: 'sine', dur: .08, vol: .07 });
      tone({ f: 1319, type: 'sine', dur: .1, vol: .08, delay: .07 });
      noise({ dur: .05, vol: .05, type: 'bandpass', f: 2400, q: 1.4, delay: .01 });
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
    // 🖌️ 수채화 붓 슥슥 — 물기를 머금은 부드러운 붓결 (쇠소리·삐걱 0)
    brush(){
      const d = 0.9 + Math.random() * 0.25;
      noise({ dur: 0.2 * d, vol: 0.06, type: 'bandpass', f: 760 * d, f2: 1220 * d, q: 0.62, attack: 0.06 });
      noise({ dur: 0.16 * d, vol: 0.03, type: 'bandpass', f: 2100 * d, f2: 2900 * d, q: 0.7, attack: 0.05 });
      noise({ dur: 0.15 * d, vol: 0.024, type: 'lowpass', f: 430, attack: 0.045 });
    },
    // 👟 샹젤리제 발걸음 — 포근한 한 걸음 + 멀리 바람
    step(alt){
      const f = alt ? 172 : 150;
      tone({ f, f2: 92, type: 'sine', dur: 0.11, vol: 0.13, attack: 0.004, lp: 520 });
      noise({ dur: 0.05, vol: 0.045, type: 'bandpass', f: alt ? 660 : 530, q: 0.9, attack: 0.003 });
      noise({ dur: 0.5, vol: 0.022, type: 'bandpass', f: 520, f2: 900, q: 0.5, attack: 0.18 });
    },
    breeze(){
      noise({ dur: 0.7, vol: 0.035, type: 'bandpass', f: 480, f2: 1050, q: 0.55, attack: 0.25 });
      noise({ dur: 0.5, vol: 0.02, type: 'highpass', f: 3600, attack: 0.22, delay: 0.1 });
    },
    // 🧻 포장지 사르르
    paperFold(){
      noise({ dur: 0.26, vol: 0.07, type: 'bandpass', f: 1900, f2: 950, q: 0.8, attack: 0.05 });
      noise({ dur: 0.16, vol: 0.035, type: 'highpass', f: 3200, attack: 0.04, delay: 0.04 });
    },
    // 🎁 뚜껑 닫기 톡
    lidClose(){
      tone({ f: 260, f2: 150, type: 'sine', dur: 0.11, vol: 0.2, lp: 900 });
      noise({ dur: 0.05, vol: 0.06, type: 'lowpass', f: 1000, attack: 0.004 });
    },
    // 🎀 새틴 리본 스르륵
    satinTie(){
      noise({ dur: 0.34, vol: 0.05, type: 'bandpass', f: 1700, f2: 3600, q: 1.3, attack: 0.09 });
      noise({ dur: 0.24, vol: 0.025, type: 'highpass', f: 5200, attack: 0.06, delay: 0.06 });
      tone({ f: 880, type: 'sine', dur: 0.35, vol: 0.045, delay: 0.16 });
    },
    // 🤍 까멜리아 달기 — 맑고 포근한 종소리
    camellia(){
      [783.99, 987.77, 1174.66, 1567.98].forEach((f, i) => {
        tone({ f, type: 'sine', dur: 0.95, vol: 0.11 - i * 0.015, delay: i * 0.075, attack: 0.02 });
        tone({ f: f * 2, type: 'sine', dur: 0.4, vol: 0.022, delay: i * 0.075, attack: 0.015 });
      });
      noise({ dur: 0.4, vol: 0.025, type: 'highpass', f: 5600, attack: 0.1, delay: 0.12 });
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
          try{ g.gain.cancelScheduledValues(c.currentTime); g.gain.setValueAtTime(0, c.currentTime); }catch(e){}
          try{ src.stop(); }catch(e){}
          try{ src.disconnect(); }catch(e){}
          try{ g.disconnect(); }catch(e){}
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
    if(Sound.musicOn){
      this.playBgm();
    } else if(Sound.bgm){
      try{ Sound.bgm.pause(); }catch(e){}
      try{ Sound.bgm.currentTime = 0; }catch(e){}
    }
    Sound.musicListeners.forEach(fn => { try{ fn(Sound.musicOn); }catch(e){ console.error(e); } });
    this.syncButtons();
    if(Sound.sfxOn) LP.sfx.tick();
  };
  Sound.toggleSfx = function(){
    Sound.sfxOn = !Sound.sfxOn;
    this.init();
    LP.store.set('sfx', Sound.sfxOn);
    if(Sound.sfxOn){
      try{ if(this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {}); }catch(e){}
      this.muteMaster(this.masterBase);
    } else {
      // 효과음 OFF → 바람 앰비언트·따르기 루프까지 전부 즉시 정지하고 소리 문을 닫는다
      this.stopAllLoops();
      this.muteMaster(0);
      try{ if(this.ctx && this.ctx.state === 'running') this.ctx.suspend().catch(() => {}); }catch(e){}
    }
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
     호스트 루시 — 6개 방 코너에 상시 동행 (말풍선 + 박수, AI 음성 없음!)
     ========================================================= */
  const HOST_LINES = {
    cafe: {
      hello: ['봉주르! 맛있는 거 만들어 볼까? 🥐', '봉주르! 오늘은 뭘 먹어 볼까? ☕'],
      cheer: ['와, 파리지앵 같아!', '정말 잘한다 👏', '냠냠! 최고야 😋', '파리 블랑제리에서 일해도 되겠어! 🥖']
    },
    snap: {
      hello: ['봉주르! 예쁘게 찍어 줄게 📸', '봉주르! 어떤 파리 배경으로 찍을까? 🗼'],
      cheer: ['봉주르! 너무 예뻐!', '정말 잘한다 👏', '와, 파리지앵 같아!', '파리 잡지 표지에 나와도 되겠어! ✨']
    },
    art: {
      hello: ['봉주르! 오늘은 뭘 그려 볼까? 🎨', '봉주르! 천천히 따라 그려 봐 🖌️'],
      cheer: ['와, 파리지앵 같아!', '정말 잘한다 👏', '색깔이 너무 예뻐! ✨', '몽마르트 화가들도 감탄하겠어! 🎨']
    },
    couture: {
      hello: ['봉주르! 멋진 옷을 만들어 봐 👗', '봉주르! 오늘의 디자이너는 너야! ✨'],
      cheer: ['와, 파리지앵 같아!', '정말 잘한다 👏', '파리 패션위크에 나가도 되겠어! 👗', '너무 예뻐! 봉주르! 💕']
    },
    shop: {
      hello: ['봉주르! 선물 상자를 채워 볼까? 🎁', '봉주르! 주문 카드를 잘 보고 담아 줘 ✨'],
      cheer: ['정말 잘한다 👏', '와, 파리지앵 같아!', '봉주르! 완벽한 포장이야! 🎀']
    },
    champs: {
      hello: ['봉주르! 샹젤리제로 쇼핑 가 볼까? 🛍️', '봉주르! 예쁜 가방이 잔뜩 있어! ✨'],
      cheer: ['와, 파리지앵 같아!', '정말 잘한다 👏', '완벽한 선물이야! 🤍', '파리 부티크 마담 같아! 🛍️']
    }
  };
  const HOST_ROOMS = ['cafe', 'snap', 'art', 'couture', 'shop', 'champs'];
  const hostTimers = {};

  LP.host = {
    el: {},
    build(){
      HOST_ROOMS.forEach(room => {
        const screen = LP.$('screen-' + room);
        const parent = screen ? screen.querySelector('.room-body') : null;
        if(!parent || LP.$('host-' + room)) return;
        const d = document.createElement('div');
        d.className = 'host host-' + room;
        d.id = 'host-' + room;
        d.setAttribute('aria-hidden', 'true');
        d.innerHTML =
          '<div class="host-figure" id="host-figure-' + room + '">' +
            '<span class="host-clap">👏</span>' +
            '<img src="assets/avatar-lucy-face.webp" alt="" draggable="false">' +
          '</div>' +
          '<div class="host-bubble" id="host-bubble-' + room + '"></div>';
        parent.appendChild(d);
        LP.host.el[room] = d;
      });
    },
    say(room, text, opts){
      opts = opts || {};
      const d = LP.host.el[room] || LP.$('host-' + room);
      if(!d || !text) return;
      LP.host.el[room] = d;
      const bubble = d.querySelector('.host-bubble');
      const fig = d.querySelector('.host-figure');
      bubble.textContent = text;
      bubble.classList.remove('show');
      void bubble.offsetWidth;
      bubble.classList.add('show');
      if(opts.clap){
        fig.classList.remove('cheer');
        void fig.offsetWidth;
        fig.classList.add('cheer');
        try{ LP.sfx.cheer(); }catch(e){}
      } else {
        fig.classList.remove('hop');
        void fig.offsetWidth;
        fig.classList.add('hop');
      }
      d.classList.add('talking');
      clearTimeout(hostTimers[room]);
      const ms = opts.ms || (opts.clap ? 2900 : 2400);
      hostTimers[room] = setTimeout(() => {
        bubble.classList.remove('show');
        fig.classList.remove('cheer', 'hop');
        d.classList.remove('talking');
      }, ms);
    },
    greet(room){
      const L = HOST_LINES[room];
      if(!L) return;
      LP.host.say(room, LP.pick(L.hello), { ms: 2600 });
    },
    cheer(room, text){
      const L = HOST_LINES[room];
      if(!L) return;
      LP.host.say(room, text || LP.pick(L.cheer), { clap: true });
    },
    lines: HOST_LINES
  };

  /* =========================================================
     낮 / 노을 / 밤 자동 테마 — 폰 시계(07~16 낮 · 17~18 노을 · 19~06 밤)
     lucy-play 놀이하우스와 같은 기준 + 상단바 버튼(자동 → 낮 → 노을 → 밤)
     ========================================================= */
  const THEME_KEY = 'lucyParis.theme.v1';
  const THEME_CYCLE = ['auto', 'day', 'sunset', 'night'];
  const THEME_INFO = { day: { ico: '☀️', label: '낮' }, sunset: { ico: '🌇', label: '노을' }, night: { ico: '🌙', label: '밤' } };
  // 입장 화면 오스만 아파트 창문 [x, y, w, h] (% · 9:16 그림 기준 · 수채화 원본 창 위치에 맞춤)
  const ENTRY_WINDOWS = [
    [26, 10.6, 7, 5.6], [46.2, 14.2, 6, 5], [61.8, 17.8, 5.6, 4.8],
    [6.4, 14.6, 6.2, 6.8], [28, 18.9, 5.4, 3.6], [46, 23.7, 5.2, 3.2], [64, 26, 4.2, 5], [74.6, 27.8, 4.2, 3.4],
    [6.8, 27.8, 6.2, 5.8], [27.8, 29, 6.2, 4.8], [47.6, 32.2, 5.4, 4.6], [64.2, 35.4, 4, 5.6], [76.6, 33.4, 3.4, 3.2],
    [5.6, 38.2, 6.6, 8.2], [28.5, 40.8, 5.6, 5.4], [76, 41.2, 3.4, 3.2],
    [5.6, 51, 6.8, 3.8], [28, 52.6, 5.4, 3], [48, 54.2, 5, 5.8], [64.8, 50, 3.2, 2.6], [64.8, 55.8, 3.2, 3.2], [78.4, 57, 3.6, 3.6]
  ];
  // 황동 벽등 + 파란 문 유리 불빛
  const ENTRY_LAMPS = [ [39.4, 73.5, 8.5], [25, 71.5, 13, 'door'] ];
  // 살롱 허브: 샹들리에 · 창가 불빛 물들 · 벽난로 · 에펠탑 반짝  [x, y, r(%), kind]
  const HUB_WINDOWS = [];
  const HUB_LAMPS = [ [29.5, 27, 20, 'lamp'], [85, 44, 34, 'wash'], [19.5, 58, 7.5, 'ember'] ];
  function seededStars(seed){ let s = seed; return function(){ s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }

  LP.theme = {
    mode: 'auto',
    theme: 'day',
    frames(){ return [LP.$('entry-frame'), LP.$('hub-stage')].filter(Boolean); },
    auto(h){
      const hh = (h == null) ? new Date().getHours() : h;
      if(hh >= 7 && hh < 17) return 'day';
      if(hh >= 17 && hh < 19) return 'sunset';
      return 'night';
    },
    effective(){ return this.mode === 'auto' ? this.auto() : this.mode; },
    apply(){
      const eff = this.effective();
      this.theme = eff;
      this.frames().forEach(f => f.setAttribute('data-theme', eff));
      const info = THEME_INFO[eff];
      const nextMode = THEME_CYCLE[(THEME_CYCLE.indexOf(this.mode) + 1) % THEME_CYCLE.length];
      const nextEff = nextMode === 'auto' ? this.auto() : nextMode;
      document.querySelectorAll('[data-theme-btn]').forEach(b => {
        b.textContent = info.ico + ' ' + (this.mode === 'auto' ? '자동' : info.label);
        b.setAttribute('aria-label', '배경 테마: ' + (this.mode === 'auto' ? '자동 (' + info.label + ')' : info.label) + ' — 누르면 ' + (nextMode === 'auto' ? '자동' : THEME_INFO[nextMode].label) + '(' + THEME_INFO[nextEff].label + ')');
      });
    },
    set(mode){
      if(THEME_CYCLE.indexOf(mode) < 0) mode = 'auto';
      this.mode = mode;
      try{ localStorage.setItem(THEME_KEY, mode); }catch(e){}
      this.apply();
    },
    cycle(){
      const next = THEME_CYCLE[(THEME_CYCLE.indexOf(this.mode) + 1) % THEME_CYCLE.length];
      this.set(next);
      try{ LP.sfx.tick(); }catch(e){}
    },
    buildLights(){
      const box = LP.$('entry-lights');
      if(box && !box.childElementCount){
        ENTRY_WINDOWS.forEach(([x, y, w, h], i) => {
          const s = document.createElement('span');
          s.className = 'win-glow';
          s.style.cssText = '--x:' + x + '%;--y:' + y + '%;--w:' + w + '%;--h:' + h + '%;--d:' + ((i * 0.37) % 4).toFixed(2) + 's';
          box.appendChild(s);
        });
        ENTRY_LAMPS.forEach(([x, y, r, kind]) => {
          const s = document.createElement('span');
          s.className = 'lamp-glow' + (kind === 'door' ? ' door-ember' : '');
          s.style.cssText = '--x:' + x + '%;--y:' + y + '%;--r:' + r + '%;';
          box.appendChild(s);
        });
      }
      const hbox = LP.$('hub-lights');
      if(hbox && !hbox.childElementCount){
        HUB_WINDOWS.forEach(([x, y, w, h, kind]) => {
          const s = document.createElement('span');
          s.className = 'win-glow ' + (kind || '');
          s.style.cssText = '--x:' + x + '%;--y:' + y + '%;--w:' + w + '%;--h:' + h + '%;';
          hbox.appendChild(s);
        });
        HUB_LAMPS.forEach(([x, y, r, kind]) => {
          const s = document.createElement('span');
          s.className = 'lamp-glow ' + (kind || '');
          s.style.cssText = '--x:' + x + '%;--y:' + y + '%;--r:' + r + '%;';
          hbox.appendChild(s);
        });
      }
      document.querySelectorAll('.sky-stars').forEach(host => {
        if(host.childElementCount) return;
        const isEntry = host.getAttribute('data-stars') === 'entry';
        const rnd = seededStars(isEntry ? 4242 : 9090);
        const n = isEntry ? 36 : 12;
        for(let i = 0; i < n; i++){
          const s = document.createElement('span');
          s.className = 'sky-star';
          let x, y;
          if(isEntry){ x = rnd() * 100; y = 1 + rnd() * 28; }
          else { x = 76.5 + rnd() * 13.5; y = 30.5 + rnd() * 10.5; }
          const size = isEntry ? (1.8 + rnd() * 2.6) : (1.4 + rnd() * 1.8);
          s.style.cssText = '--x:' + x.toFixed(2) + '%;--y:' + y.toFixed(2) + '%;--s:' + size.toFixed(2) + 'px;--t:' + (2.4 + rnd() * 3.2).toFixed(2) + 's;--d:' + (rnd() * 4).toFixed(2) + 's;';
          host.appendChild(s);
        }
      });
    },
    init(){
      try{
        const m = localStorage.getItem(THEME_KEY);
        if(m && THEME_CYCLE.indexOf(m) >= 0) this.mode = m;
      }catch(e){}
      this.buildLights();
      this.apply();
      document.querySelectorAll('[data-theme-btn]').forEach(b => LP.tap(b, () => this.cycle()));
      setInterval(() => { if(this.mode === 'auto') this.apply(); }, 30000);
    }
  };

  /* =========================================================
     저작권 3종 — 첫 방문 1회용 「사용 약속」 모달
     ========================================================= */
  LP.promise = {
    init(){
      const el = LP.$('promise-modal');
      if(!el) return;
      if(LP.store.get('promise', false)){ el.hidden = true; return; }
      el.hidden = false;
      requestAnimationFrame(() => el.classList.add('show'));
      const btn = LP.$('promise-ok');
      const close = () => {
        if(el.hidden || el.classList.contains('closing')) return;
        el.classList.add('closing');
        LP.store.set('promise', true);
        el.classList.remove('show');
        setTimeout(() => { el.hidden = true; el.classList.remove('closing'); }, 280);
        try{ LP.sfx.ding(); }catch(e){}
      };
      LP.tap(btn, close);
      el.addEventListener('keydown', e => { if(e.key === 'Enter' || e.key === ' ') close(); });
      // 터치 기기에서는 포커스 링을 띄우지 않고, 키보드 환경에서만 버튼으로 포커스
      let coarse = false;
      try{ coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches; }catch(e){}
      if(!coarse) setTimeout(() => { try{ btn.focus({ preventScroll: true }); }catch(e){} }, 80);
    }
  };

  /* =========================================================
     화면 이동
     ========================================================= */
  const SCREENS = ['entry','hub','cafe','snap','art','couture','shop','champs'];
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
    if(HOST_LINES[name]){
      const d = LP.host.el[name] || LP.$('host-' + name);
      if(d){ try{ LP.host.greet(name); }catch(e){ console.error(e); } }
    }
  };
  LP.initNav = function(){
    // 첫 사용자 제스처에서 오디오 깨우기 — 🔇 v3.2: 자동으로 음악·소리를 켜지 않는다
    let unlocked = false;
    const unlock = () => {
      if(unlocked) return; unlocked = true;
      if(Sound.sfxOn) Sound.ensure();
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
    LP.host.build();
    LP.theme.init();
    LP.promise.init();
    LP.preload();
    LP.initNav();
  };
})();
