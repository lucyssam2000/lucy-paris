/* =========================================================
   🛍️ 샹젤리제 쇼핑거리 — champs.js (v3.1)
   Stage A · 개선문 → 샹젤리제 → 클래식 카페·파티세리 → 생제르맹 골동품 상점 → 명품 가방 부티크
             65초 수채화 파노라마 산책 (자동 진행 · 잠깐 멈추기 · 좌우로 밀어 둘러보기 · 언제든 부티크 입장)
   Stage B · 수채화 명품 가방 100종 중 랜덤 10개 진열 (🔄 다른 가방 보기)
   Stage C · 🤍 흰색 까멜리아 선물 포장 — 가방 담기 → 뚜껑 → 새틴 리본 → 까멜리아
   ========================================================= */
(function(){
  'use strict';
  const LP = window.LP;

  /* ---------- 가방 도안 10종 (수채화 일러스트) ---------- */
  const SHAPES = [
    { id: 'quilt',     name: '퀼트 플랩 백',  src: 'assets/bag-quilt.webp',    charm: '🎀' },
    { id: 'vanity',    name: '밴티티 케이스', src: 'assets/bag-vanity.webp',   charm: '🍒' },
    { id: 'saddle',    name: '새들 백',       src: 'assets/bag-saddle.webp',   charm: '🌙' },
    { id: 'tophandle', name: '탑 핸들 백',    src: 'assets/bag-tophandle.webp', charm: '⭐' },
    { id: 'bucket',    name: '버킷 백',       src: 'assets/bag-bucket.webp',   charm: '🧺' },
    { id: 'baguette',  name: '바게트 백',     src: 'assets/bag-baguette.webp', charm: '🥖' },
    { id: 'heart',     name: '하트 백',       src: 'assets/bag-heart.webp',    charm: '💗' },
    { id: 'bowtote',   name: '리본 토트 백',  src: 'assets/bag-bowtote.webp',  charm: '🎀' },
    { id: 'pearl',     name: '진주 스트랩 백', src: 'assets/bag-pearl.webp',   charm: '🫧' },
    { id: 'trunk',     name: '트렁크 박스 백', src: 'assets/bag-trunk.webp',   charm: '🗼' }
  ];

  /* ---------- 럭셔리 컬러웨이 10종 × 하드웨어 4종 ---------- */
  const COLORWAYS = [
    { id: 'rose',     name: '로즈 발레',     hex: '#e2628c', hardware: 'gold' },
    { id: 'creme',    name: '크렘 브륄레',   hex: '#f0d8b0', hardware: 'pearl' },
    { id: 'noir',     name: '블루 누아르',   hex: '#34508f', hardware: 'gold' },
    { id: 'lavande',  name: '라벤더 꿈',     hex: '#a98be8', hardware: 'rose' },
    { id: 'cerise',   name: '체리 루즈',     hex: '#d23a52', hardware: 'gold' },
    { id: 'menthe',   name: '민트 파리',     hex: '#67c9ad', hardware: 'silver' },
    { id: 'seine',    name: '하늘 세느강',   hex: '#5fa8e8', hardware: 'pearl' },
    { id: 'butter',   name: '버터 마들렌',   hex: '#f5c84c', hardware: 'gold' },
    { id: 'caramel',  name: '카라멜 루브르', hex: '#c4834f', hardware: 'gold' },
    { id: 'ivoire',   name: '아이보리 오르세', hex: '#e8e0d2', hardware: 'rose' }
  ];
  const HW_LABEL = { gold: '골드 하드웨어', pearl: '펄 하드웨어', silver: '실버 하드웨어', rose: '로즈골드 하드웨어' };

  /* 10 도안 × 10 컬러웨이 = 100종 (이름 모두 다름) */
  const ALL_BAGS = [];
  SHAPES.forEach(sh => COLORWAYS.forEach(cw => {
    ALL_BAGS.push({ id: sh.id + '__' + cw.id, shape: sh, colorway: cw, name: cw.name + ' ' + sh.name });
  }));

  /* =========================================================
     Stage A — 65초 수채화 파노라마 산책
     champs-pano.webp: 5장면(개선문 · 샹젤리제 부티크 · 카페&파티세리 · 생제르맹 · 가방 부티크)이
     서로 부드럽게 겹쳐 이어진 가로 파노라마 (3680×1152, 한 칸 걸음 704)
     ========================================================= */
  const PANO = { W: 864, H: 1152, B: 200, N: 5 };
  let STRIDE = PANO.W - PANO.B;                      // 664 — 장면 사이 걸음 폭
  let STRIP_W = (PANO.N - 1) * STRIDE + PANO.W;      // 3520 — 파노라마 전체 폭
  const LOOP_SEC = 65;                               // 개선문 → 가방 부티크까지 65초
  const SPOTS = [
    { badge: '🗼 개선문 앞, 샹젤리제의 시작!', cheer: '와, 개선문이 정말 멋져! 🗼' },
    { badge: '🛍️ 샹젤리제 고풍스러운 부티크 거리', cheer: '저 가게들 너무 예뻐! ✨' },
    { badge: '☕ 클래식 카페 & 금빛 파티세리', cheer: '마카롱이 먹고 싶어! 🍰' },
    { badge: '🏛️ 생제르맹 골동품 상점 거리', cheer: '파리지앵 산책 기분이야! 🌸' },
    { badge: '👜 명품 가방 부티크 — 들어가 볼까요?', cheer: '저기 가방 가게가 보여! 👜' }
  ];
  let SPOT_POS = SPOTS.map((_, i) => i * STRIDE + PANO.W / 2); // 파노라마 원본 px 기준 장면 중심
  const ARRIVE_BADGE = '👜 명품 가방 부티크 도착! 들어가 볼까요?';
  const WRAP_BTN = ['👜 상자에 담기', '🎁 뚜껑 닫기', '🎀 리본 묶기', '🤍 까멜리아 달기!'];

  const S = {
    stage: 'walk',
    t: 0, playing: true, arrived: false, drag: null, spot: -1, tipHidden: false, tipTimer: null,
    shelf: [], picked: null, wrapStep: 0
  };
  let el = {};
  let petalsBuilt = false;
  let wrapTimers = [];
  let raf = 0, lastTs = 0;

  /* 파노라마 화면 맞춤 계산값 (measure에서 채움) */
  let viewW = 0, viewH = 0, kZoom = 1, scale = 1, viewSrcW = 0, maxPos = 0, startPos = 0, endPos = 0;

  function clamp(v, a, b){ return Math.max(a, Math.min(b, v)); }
  function shuffle(arr){
    const a = arr.slice(0);
    for(let i = a.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function makeCanvas(w, h){ const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  const easeSine = u => (1 - Math.cos(Math.PI * clamp(u, 0, 1))) / 2;
  const invEaseSine = y => Math.acos(1 - 2 * clamp(y, 0, 1)) / Math.PI;

  /* ---------- 부드러운 파리 바람 앰비언스 (효과음 토글 존중) ---------- */
  let amb = null;
  function startAmb(){
    if(amb) return;
    if(!LP.sound.sfxOn) return;
    if(document.hidden) return;   // 🔇 화면이 숨겨진 동안에는 시작하지 않는다
    const c = LP.sound.ensure();
    if(!c) return;
    try{
      const src = c.createBufferSource(); src.buffer = LP.sound.noiseBuffer(); src.loop = true;
      const flt = c.createBiquadFilter(); flt.type = 'bandpass'; flt.frequency.value = 520; flt.Q.value = 0.55;
      const g = c.createGain(); g.gain.value = 0.0001;
      g.gain.exponentialRampToValueAtTime(0.026, c.currentTime + 1.4);
      const lfo = c.createOscillator(); lfo.frequency.value = 0.12;
      const lg = c.createGain(); lg.gain.value = 180;
      lfo.connect(lg); lg.connect(flt.frequency); lfo.start();
      src.connect(flt); flt.connect(g); g.connect(LP.sound.master);
      src.start();
      amb = { src: src, g: g, lfo: lfo };
    }catch(e){ amb = null; }
  }
  // 🔇 v3.2 — 즉시 정지: 게인 0 + 소스·LFO stop + 연결 해제 (페이드 중 누수가 남지 않게)
  function stopAmb(){
    if(!amb) return;
    const c = LP.sound.ctx; const a = amb; amb = null;
    try{ a.g.gain.cancelScheduledValues(c.currentTime); a.g.gain.setValueAtTime(0, c.currentTime); }catch(e){}
    try{ a.src.stop(); }catch(e){}
    try{ a.lfo.stop(); }catch(e){}
    try{ a.src.disconnect(); }catch(e){}
    try{ a.lfo.disconnect(); }catch(e){}
    try{ a.g.disconnect(); }catch(e){}
  }
  if(LP.sound && LP.sound.addStopper) LP.sound.addStopper(stopAmb);

  /* =========================================================
     가방 색 입히기 — 캔버스 'color' 블렌드 + 작은 금장(하드웨어)만 살려 색 변형
     ========================================================= */
  const BAG_RES = 360;
  const prepCache = {};
  const prepPromises = {};

  function prepShape(shape){
    if(prepCache[shape.id]) return Promise.resolve(prepCache[shape.id]);
    if(prepPromises[shape.id]) return prepPromises[shape.id];
    prepPromises[shape.id] = LP.loadImg(shape.src).then(img => {
      const base = makeCanvas(BAG_RES, BAG_RES);
      const bctx = base.getContext('2d');
      const s = Math.min((BAG_RES - 14) / img.naturalWidth, (BAG_RES - 14) / img.naturalHeight);
      const dw = img.naturalWidth * s, dh = img.naturalHeight * s;
      bctx.drawImage(img, (BAG_RES - dw) / 2, (BAG_RES - dh) / 2, dw, dh);
      const d = bctx.getImageData(0, 0, BAG_RES, BAG_RES).data;
      // 금빛 장식 후보
      const N = BAG_RES * BAG_RES;
      const cand = new Uint8Array(N);
      for(let i = 0; i < N; i++){
        const k = i * 4;
        if(d[k + 3] < 60) continue;
        const r = d[k], g = d[k + 1], b = d[k + 2];
        if(r > 118 && r - b > 36 && g >= b + 12 && r >= g - 6 && g > 60) cand[i] = 1;
      }
      // 연결 요소가 너무 큰 덩어리(가방 본체 색)는 빼고, 클래스프·체인·버클 같은 작은 장식만 '하드웨어'로
      const seen = new Uint8Array(N);
      const hw = new Uint8Array(N);
      const MAX_HW_AREA = 2600;
      for(let i = 0; i < N; i++){
        if(cand[i] && !seen[i]){
          const stack = [i]; seen[i] = 1; const comp = [];
          while(stack.length){
            const j = stack.pop(); comp.push(j);
            const x = j % BAG_RES, y = (j / BAG_RES) | 0;
            if(x > 0){ const n = j - 1; if(cand[n] && !seen[n]){ seen[n] = 1; stack.push(n); } }
            if(x < BAG_RES - 1){ const n = j + 1; if(cand[n] && !seen[n]){ seen[n] = 1; stack.push(n); } }
            if(y > 0){ const n = j - BAG_RES; if(cand[n] && !seen[n]){ seen[n] = 1; stack.push(n); } }
            if(y < BAG_RES - 1){ const n = j + BAG_RES; if(cand[n] && !seen[n]){ seen[n] = 1; stack.push(n); } }
          }
          if(comp.length <= MAX_HW_AREA){ for(let c = 0; c < comp.length; c++) hw[comp[c]] = 1; }
        }
      }
      const hwCache = {};
      function buildHw(kind){
        if(hwCache[kind]) return hwCache[kind];
        const c = makeCanvas(BAG_RES, BAG_RES);
        const cx = c.getContext('2d');
        const out = cx.createImageData(BAG_RES, BAG_RES);
        const od = out.data;
        for(let i = 0; i < N; i++){
          if(!hw[i]) continue;
          const k = i * 4;
          const r = d[k], g = d[k + 1], b = d[k + 2], a = d[k + 3];
          const l = 0.299 * r + 0.587 * g + 0.114 * b;
          if(kind === 'gold'){
            od[k] = r; od[k + 1] = g; od[k + 2] = b; od[k + 3] = a;
          } else if(kind === 'pearl'){
            od[k] = Math.min(255, l * 1.06 + 12); od[k + 1] = Math.min(255, l * 1.04 + 9); od[k + 2] = Math.min(255, l * 1.0 + 5); od[k + 3] = a;
          } else if(kind === 'silver'){
            od[k] = Math.min(255, l * 1.03 + 8); od[k + 1] = Math.min(255, l * 1.06 + 10); od[k + 2] = Math.min(255, l * 1.1 + 14); od[k + 3] = a;
          } else { // rose
            od[k] = Math.min(255, l * 1.06 + 26); od[k + 1] = Math.min(255, l * 0.86 + 12); od[k + 2] = Math.min(255, l * 0.76 + 8); od[k + 3] = a;
          }
        }
        cx.putImageData(out, 0, 0);
        hwCache[kind] = c;
        return c;
      }
      const rec = { base: base, buildHw: buildHw };
      prepCache[shape.id] = rec;
      return rec;
    });
    return prepPromises[shape.id];
  }

  /* 컬러웨이 입힌 가방 360×360 캔버스 만들기 */
  function bagTmp(variant){
    return prepShape(variant.shape).then(prep => {
      const tmp = makeCanvas(BAG_RES, BAG_RES);
      const t = tmp.getContext('2d');
      t.drawImage(prep.base, 0, 0);
      // 1) 컬러웨이로 물들이기 — 명암·수채화 질감은 그대로, 색상만 바뀜
      t.globalCompositeOperation = 'color';
      t.fillStyle = variant.colorway.hex;
      t.fillRect(0, 0, BAG_RES, BAG_RES);
      // 2) 원래 알파(가방 모양) 복원
      t.globalCompositeOperation = 'destination-in';
      t.drawImage(prep.base, 0, 0);
      // 3) 작은 금장·클래스프는 하드웨어 색(골드/펄/실버/로즈골드)으로 또렷하게
      t.globalCompositeOperation = 'source-over';
      t.drawImage(prep.buildHw(variant.colorway.hardware), 0, 0);
      return tmp;
    });
  }

  function paintBag(variant, target){
    return bagTmp(variant).then(tmp => {
      const cx = target.getContext('2d');
      cx.clearRect(0, 0, target.width, target.height);
      cx.drawImage(tmp, 0, 0, target.width, target.height);
      return true;
    });
  }

  /* 상자 입구의 티슈 사이에 가방을 폭신하게 내려앉힌 캔버스 (CSS clip-path로 상자 입구에 깔끔히 가둠) */
  function paintBoxBag(variant){
    if(!el.bag) return Promise.resolve(false);
    return bagTmp(variant).then(tmp => {
      const cv = el.bag, W = cv.width, H = cv.height, cx = cv.getContext('2d');
      const bx = W * 0.452, by = H * 0.463, size = W * 0.425;
      cx.clearRect(0, 0, W, H);
      // 가방 아래 티슈에 고이는 포근한 그림자
      cx.save();
      cx.translate(bx, H * 0.562);
      cx.scale(1, 0.30);
      const g = cx.createRadialGradient(0, 0, size * 0.04, 0, 0, size * 0.52);
      g.addColorStop(0, 'rgba(104,69,38,.34)');
      g.addColorStop(0.58, 'rgba(120,85,50,.17)');
      g.addColorStop(1, 'rgba(120,85,50,0)');
      cx.fillStyle = g;
      cx.beginPath(); cx.arc(0, 0, size * 0.52, 0, Math.PI * 2); cx.fill();
      cx.restore();
      cx.drawImage(tmp, bx - size / 2, by - size / 2, size, size);
      return true;
    });
  }

  /* =========================================================
     Stage A — 수채화 파노라마 산책 엔진
     ========================================================= */
  function buildPetals(){
    if(petalsBuilt || !el.petals) return;
    petalsBuilt = true;
    const kinds = ['🍃', '🌸', '🍂', '✨', '🍃', '🌸'];
    for(let i = 0; i < 14; i++){
      const s = document.createElement('span');
      s.className = 'cw-petal';
      s.textContent = kinds[i % kinds.length];
      s.style.setProperty('--x', (4 + Math.random() * 92).toFixed(1) + '%');
      s.style.setProperty('--dur', (7.5 + Math.random() * 7).toFixed(2) + 's');
      s.style.setProperty('--delay', (-Math.random() * 12).toFixed(2) + 's');
      s.style.setProperty('--size', (11 + Math.random() * 9).toFixed(1) + 'px');
      s.style.setProperty('--drift', (Math.random() * 60 - 30).toFixed(0) + 'px');
      s.style.setProperty('--spin', (Math.random() * 300 - 150).toFixed(0) + 'deg');
      el.petals.appendChild(s);
    }
  }

  function measure(){
    if(!el.scene) return;
    // 실제 파노라마 이미지 폭에 맞춰 장면 간격을 다시 계산 (이미지가 바뀌어도 안전)
    if(el.strip && el.strip.naturalWidth && el.strip.naturalWidth !== STRIP_W){
      STRIP_W = el.strip.naturalWidth;
      STRIDE = (STRIP_W - PANO.W) / (PANO.N - 1);
      SPOT_POS = SPOTS.map((_, i) => i * STRIDE + PANO.W / 2);
      viewW = 0;
    }
    const r = el.scene.getBoundingClientRect();
    if(r.width <= 0 || r.height <= 0) return;
    viewW = r.width; viewH = r.height;
    // 넓은 화면(전자칠판·PC)에서는 파노라마를 살짝 키워 한 번에 1.2장면 정도만 보이게 (세로는 가운데 크롭)
    kZoom = Math.max(1, viewW / (1.18 * (PANO.W / PANO.H) * viewH));
    scale = (viewH * kZoom) / PANO.H;             // CSS px / 원본 px
    viewSrcW = viewW / scale;
    if(el.track) el.track.style.height = (viewH * kZoom) + 'px';
    maxPos = Math.max(0, STRIP_W - viewSrcW);
    startPos = clamp(PANO.W / 2 - viewSrcW / 2, 0, maxPos);
    endPos = clamp((PANO.N - 1) * STRIDE + PANO.W / 2 - viewSrcW / 2, 0, maxPos);
  }

  function posFromT(t){
    return startPos + (endPos - startPos) * easeSine(t / LOOP_SEC);
  }

  function showTip(){
    S.tipHidden = false;
    if(el.tip) el.tip.classList.remove('hide');
    clearTimeout(S.tipTimer);
    S.tipTimer = setTimeout(hideTip, 7000);
  }
  function hideTip(){
    S.tipHidden = true;
    if(el.tip) el.tip.classList.add('hide');
    clearTimeout(S.tipTimer);
  }

  function syncWalkUI(){
    const done = S.arrived;
    const playing = S.playing && !done;
    if(el.pauseBtn){
      el.pauseBtn.classList.toggle('on', playing);
      el.pauseBtn.setAttribute('aria-pressed', String(playing));
      el.pauseBtn.textContent = done ? '🔄 다시 걷기' : (playing ? '⏸️ 잠깐 멈추기' : '🚶‍♀️ 계속 걷기');
    }
    if(el.scene) el.scene.setAttribute('data-arrived', done ? '1' : '0');
    if(el.enterBtn) el.enterBtn.classList.toggle('pulse', done || S.spot === SPOTS.length - 1);
  }

  function nearestSpot(centerSrc){
    let best = 0, bd = 1e9;
    for(let i = 0; i < SPOT_POS.length; i++){
      const d = Math.abs(centerSrc - SPOT_POS[i]);
      if(d < bd){ bd = d; best = i; }
    }
    return best;
  }

  function setSpot(i){
    if(S.arrived || S.spot === i) return;
    S.spot = i;
    if(el.cap){
      el.cap.classList.remove('arrive');
      el.cap.textContent = SPOTS[i].badge;
      el.cap.classList.remove('pop'); void el.cap.offsetWidth; el.cap.classList.add('pop');
    }
    if(el.enterBtn) el.enterBtn.classList.toggle('pulse', i === SPOTS.length - 1);
    // 살짝 둘러본 뒤에는 지나가는 거리에 맞춰 루시가 한마디
    if(S.tipHidden && i > 0 && Math.random() < 0.4){
      try{ LP.host.say('champs', SPOTS[i].cheer, { ms: 2100 }); }catch(e){}
    }
  }

  function arrive(){
    S.arrived = true;
    S.playing = false;
    S.t = LOOP_SEC;
    stopAmb();
    if(el.cap){
      el.cap.classList.add('arrive');
      el.cap.textContent = ARRIVE_BADGE;
      el.cap.classList.remove('pop'); void el.cap.offsetWidth; el.cap.classList.add('pop');
    }
    if(el.scene){
      el.scene.setAttribute('data-arrived', '1');
      const r = el.scene.getBoundingClientRect();
      LP.sparks(el.scene, r.width * 0.5, r.height * 0.42, 12, ['👜', '✨', '🤍', '🌸', '⭐']);
    }
    LP.sfx.sparkle();
    syncWalkUI();
  }

  function frame(ts){
    const dt = lastTs ? Math.min(64, ts - lastTs) : 16;
    lastTs = ts;
    if(!viewW) measure();
    if(S.playing && !S.drag && !S.arrived){
      S.t = Math.min(LOOP_SEC, S.t + dt / 1000);
      if(S.t >= LOOP_SEC) arrive();
    }
    const pos = clamp(posFromT(S.t), 0, maxPos);
    const moving = S.playing && !S.drag && !S.arrived;
    // 걸으면서 살랑살랑 좌우로 조금씩 둘러보기 + 은은한 호흡 줌·걸음 출렁
    const span = endPos - startPos;
    const sway = moving ? Math.sin(ts / 5600) * 0.008 * span : 0;
    const z = 1.028 + 0.012 * Math.sin(ts / 9000);
    const tx = -(pos + sway) * scale * z;
    const dispH = viewH * kZoom * z;
    const bob = moving ? Math.sin(ts / 610) * 1.6 : 0;
    const ty = -(dispH - viewH) * 0.55 + bob;
    if(el.track) el.track.style.transform = 'translate3d(' + tx.toFixed(2) + 'px,' + ty.toFixed(2) + 'px,0) scale(' + z.toFixed(4) + ')';
    const center = clamp(pos + viewSrcW / 2, 0, STRIP_W);
    setSpot(nearestSpot(center));
    if(moving && LP.sound.sfxOn) startAmb(); else stopAmb();
    raf = requestAnimationFrame(frame);
  }

  function ensureLoop(){
    cancelAnimationFrame(raf);
    lastTs = 0;
    raf = requestAnimationFrame(frame);
  }

  function onPauseTap(){
    hideTip();
    if(S.arrived){
      // 부티크에 도착한 뒤 누르면 개선문에서 다시 산책!
      S.arrived = false; S.t = 0; S.playing = true; S.spot = -1;
      if(el.cap) el.cap.classList.remove('arrive');
      if(el.scene) el.scene.setAttribute('data-arrived', '0');
      showTip();
      LP.sfx.tick();
      syncWalkUI();
      return;
    }
    S.playing = !S.playing;
    LP.sfx.tick();
    syncWalkUI();
  }

  function resetWalk(){
    stopAmb();
    S.t = 0; S.playing = true; S.arrived = false; S.drag = null; S.spot = -1;
    if(el.cap) el.cap.classList.remove('arrive');
    if(el.scene) el.scene.setAttribute('data-arrived', '0');
    viewW = 0; measure();
    showTip();
    syncWalkUI();
    if(S.stage === 'walk') ensureLoop();
  }

  function onEnterTap(){
    hideTip();
    LP.sfx.swoosh(); LP.sfx.ding();
    enterShelf(true);
  }

  /* =========================================================
     Stage B — 오늘의 진열 (100종 중 랜덤 10개)
     ========================================================= */
  function pickTen(){
    return shuffle(ALL_BAGS).slice(0, 10);
  }
  function enterShelf(newPick){
    setStage('shelf');
    if(newPick || !S.shelf.length){
      S.shelf = pickTen();
      renderShelf();
    }
  }
  function renderShelf(){
    if(!el.grid) return;
    el.grid.innerHTML = '';
    S.shelf.forEach((v, i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'bag-card';
      btn.dataset.bag = v.id;
      btn.style.setProperty('--delay', (i * 45) + 'ms');
      btn.setAttribute('aria-label', v.name + ' ' + HW_LABEL[v.colorway.hardware] + ' 고르기');
      btn.innerHTML =
        '<span class="bag-tag" aria-hidden="true">' + v.shape.charm + '</span>' +
        '<span class="bag-thumb"><canvas width="320" height="320" aria-hidden="true"></canvas></span>' +
        '<span class="bag-name">' + v.colorway.name + ' <b>' + v.shape.name + '</b></span>' +
        '<span class="bag-hw" style="--dot:' + v.colorway.hex + '">' + HW_LABEL[v.colorway.hardware] + '</span>';
      LP.tap(btn, () => chooseBag(v));
      el.grid.appendChild(btn);
      const cv = btn.querySelector('canvas');
      paintBag(v, cv).catch(err => console.warn(err));
    });
    if(el.shelfCount) el.shelfCount.textContent = '100종 중 랜덤 10개';
  }

  function chooseBag(v){
    S.picked = v;
    LP.sfx.popSoft();
    LP.sfx.ding();
    enterWrap(v);
  }

  /* =========================================================
     Stage C — 🤍 흰색 까멜리아 선물 포장
     ========================================================= */
  function clearWrapTimers(){
    wrapTimers.forEach(t => clearTimeout(t));
    wrapTimers = [];
  }
  function later(fn, ms){ wrapTimers.push(setTimeout(fn, ms)); }

  function enterWrap(v){
    clearWrapTimers();
    S.wrapStep = 0;
    setStage('wrap');
    if(el.picked) el.picked.textContent = v.colorway.name + ' ' + v.shape.name;
    if(el.stageWrap) el.stageWrap.setAttribute('data-step', '0');
    if(el.done) el.done.hidden = true;
    if(el.ctrls) el.ctrls.hidden = false;
    if(el.steps) el.steps.hidden = false;
    syncWrapUI();
    if(el.thumb) paintBag(v, el.thumb).catch(err => console.warn(err));
    paintBoxBag(v).catch(err => console.warn(err));
  }

  function syncWrapUI(){
    const step = S.wrapStep;
    if(el.stageWrap) el.stageWrap.setAttribute('data-step', String(step));
    if(el.nextBtn){
      el.nextBtn.textContent = WRAP_BTN[Math.min(3, step)] || WRAP_BTN[3];
      el.nextBtn.classList.toggle('pulse', step === 3);
      el.nextBtn.disabled = step >= 4;
    }
    document.querySelectorAll('#cwr-steps .cwr-step').forEach(c => {
      const w = Number(c.dataset.w);
      c.classList.toggle('on', w === step);
      c.classList.toggle('done', w < step);
    });
  }

  function bagSparkles(){
    const box = el.fx || el.stage;
    if(!box) return;
    const r = box.getBoundingClientRect();
    LP.sparks(box, r.width * 0.45, r.height * 0.36, 12, ['✨', '🤍', '⭐', '🌸']);
    later(() => LP.sparks(box, r.width * 0.60, r.height * 0.44, 6, ['✨', '🤍']), 240);
  }

  function camelliaSparkles(){
    const box = el.fx || el.stage;
    if(!box) return;
    const r = box.getBoundingClientRect();
    const cx = r.width * 0.5, cy = r.height * 0.29;
    LP.sparks(box, cx, cy, 16, ['🤍', '✨', '💫', '⭐', '🌸']);
    LP.sparks(box, r.width * 0.28, r.height * 0.42, 8, ['🤍', '✨']);
    LP.sparks(box, r.width * 0.72, r.height * 0.42, 8, ['🤍', '✨']);
  }

  function wrapNext(){
    if(S.wrapStep >= 4) return;
    S.wrapStep += 1;
    const step = S.wrapStep;
    if(step === 1){
      LP.sfx.paperFold();
      bagSparkles();
      later(bagSparkles, 320);
    } else if(step === 2){
      LP.sfx.lidClose();
    } else if(step === 3){
      LP.sfx.satinTie();
    } else if(step === 4){
      LP.sfx.camellia();
      camelliaSparkles();
      later(camelliaSparkles, 300);
      later(() => { try{ LP.host.cheer('champs', '봉주르! 완벽한 선물이야! 🤍'); }catch(e){} }, 280);
    }
    syncWrapUI();
    if(step === 4){
      later(() => showWrapDone(), 1150);
    }
  }

  function showWrapDone(){
    if(!el.done || !S.picked) return;
    if(el.doneName){
      el.doneName.innerHTML =
        '<span class="cwr-dot" style="background:' + S.picked.colorway.hex + '"></span>' +
        '<b>' + S.picked.name + '</b><small>' + HW_LABEL[S.picked.colorway.hardware] + '</small>';
    }
    if(el.ctrls) el.ctrls.hidden = true;
    if(el.steps) el.steps.hidden = true;
    el.done.hidden = false;
    LP.sfx.sparkle();
    LP.toast('🤍 흰색 까멜리아 선물 포장 완성!', 2400);
  }

  /* ---------- Stage 전환 ---------- */
  function setStage(name){
    S.stage = name;
    if(el.stage) el.stage.setAttribute('data-stage', name);
    if(el.walkPanel) el.walkPanel.hidden = name !== 'walk';
    if(el.shelfPanel) el.shelfPanel.hidden = name !== 'shelf';
    if(el.wrapPanel) el.wrapPanel.hidden = name !== 'wrap';
    if(name === 'walk'){
      buildPetals();
      viewW = 0; measure();
      ensureLoop();
    } else {
      cancelAnimationFrame(raf);
      stopAmb();
    }
  }

  /* ---------- 초기화 ---------- */
  function init(){
    el.stage = LP.$('champs-stage');
    if(!el.stage) return;
    el.walkPanel = LP.$('champs-walk-panel');
    el.shelfPanel = LP.$('champs-shelf-panel');
    el.wrapPanel = LP.$('champs-wrap-panel');
    el.scene = LP.$('cw-scene');
    el.track = LP.$('cw-track');
    el.strip = el.track ? el.track.querySelector('.cw-strip') : null;
    el.petals = LP.$('cw-petals');
    el.cap = LP.$('cw-cap');
    el.tip = LP.$('cw-tip');
    el.enterBtn = LP.$('cw-enter-btn');
    el.pauseBtn = LP.$('cw-pause-btn');
    el.grid = LP.$('cs-grid');
    el.refresh = LP.$('cs-refresh');
    el.shelfCount = LP.$('cs-shelf-count');
    el.thumb = LP.$('cwr-thumb');
    el.picked = LP.$('cwr-picked');
    el.stageWrap = LP.$('cwr-stage');
    el.nextBtn = LP.$('cwr-next');
    el.backBtn = LP.$('cwr-back');
    el.ctrls = LP.$('cwr-ctrls');
    el.steps = LP.$('cwr-steps');
    el.done = LP.$('cwr-done');
    el.doneName = LP.$('cwr-done-name');
    el.againBtn = LP.$('cwr-again');
    el.rewalkBtn = LP.$('cwr-rewalk');
    el.fx = LP.$('cwr-fx');
    el.bag = LP.$('cwr-bag');

    LP.tap(el.enterBtn, onEnterTap);
    LP.tap(el.pauseBtn, onPauseTap);
    LP.tap(el.refresh, () => {
      S.shelf = pickTen();
      renderShelf();
      LP.sfx.swoosh(); LP.sfx.tick();
      LP.toast('🛍️ 새로운 가방 10개를 진열했어요!', 1700);
    });
    LP.tap(el.nextBtn, wrapNext);
    LP.tap(el.backBtn, () => { LP.sfx.popSoft(); enterShelf(false); });
    LP.tap(el.againBtn, () => { clearWrapTimers(); LP.sfx.popSoft(); enterShelf(true); });
    LP.tap(el.rewalkBtn, () => { clearWrapTimers(); LP.sfx.swoosh(); setStage('walk'); resetWalk(); });

    // 손가락으로 좌우로 밀어 둘러보기 (Street View 느낌) — 파노라마를 직접 앞뒤로 움직임
    if(el.scene){
      el.scene.addEventListener('pointerdown', function(e){
        if(e.pointerType === 'mouse' && e.button !== 0) return;
        if(e.cancelable) e.preventDefault();
        S.drag = { id: e.pointerId, x: e.clientX, t: S.t };
        try{ el.scene.setPointerCapture(e.pointerId); }catch(err){}
        hideTip();
      });
      el.scene.addEventListener('pointermove', function(e){
        if(!S.drag || e.pointerId !== S.drag.id) return;
        if(!viewW) measure();
        const dx = e.clientX - S.drag.x;
        const p0 = posFromT(S.drag.t);
        const np = clamp(p0 - dx / scale, 0, maxPos);
        const span = endPos - startPos;
        const y = span > 0 ? (np - startPos) / span : 1;
        S.t = invEaseSine(y) * LOOP_SEC;
        if(S.arrived && np < endPos - 2){
          S.arrived = false; S.playing = true;
          if(el.cap) el.cap.classList.remove('arrive');
          syncWalkUI();
        }
      });
      const endDrag = e => {
        if(S.drag && e.pointerId === S.drag.id){
          S.drag = null;
          if(!S.arrived && S.playing === false && S.t < LOOP_SEC - 0.01){ /* 멈춰 있으면 그대로 */ }
        }
      };
      el.scene.addEventListener('pointerup', endDrag);
      el.scene.addEventListener('pointercancel', endDrag);
      el.scene.addEventListener('lostpointercapture', endDrag);
    }

    window.addEventListener('resize', () => { viewW = 0; measure(); });

    buildPetals();
    measure();
    syncWalkUI();
  }

  LP.rooms.champs = {
    enter(){
      LP.sound.ensure();
      // 거리 풍경 미리 불러오기
      ['assets/champs-pano.webp', 'assets/bg-paris-boutique.webp', 'assets/champs-shelf.webp', 'assets/champ-box-open.webp', 'assets/champ-box-closed.webp', 'assets/champ-box-tied.webp', 'assets/champ-box-final.webp', 'assets/champ-camellia.webp']
        .forEach(src => LP.loadImg(src).catch(() => {}));
      SHAPES.forEach(sh => LP.loadImg(sh.src).catch(() => {}));
      buildPetals();
      if(S.stage === 'walk') resetWalk();
      else { measure(); }
      if(S.stage === 'walk') ensureLoop();
    },
    leave(){
      stopAmb();
      cancelAnimationFrame(raf);
      clearWrapTimers();
      S.drag = null;
    },
    state: S,
    debug: {
      resetWalk, arrive, onPauseTap, enterShelf, pickTen, chooseBag, enterWrap, wrapNext, showWrapDone,
      setStage, paintBag, paintBoxBag, prepShape, stopAmb, measure,
      ALL_BAGS, SHAPES, COLORWAYS, SPOTS, SPOT_POS,
      setT(t){ S.t = clamp(t, 0, LOOP_SEC); if(S.t >= LOOP_SEC && !S.arrived){ arrive(); } },
      focusSpot(i){
        measure();
        const c = SPOT_POS[i] || SPOT_POS[0];
        const np = clamp(c - viewSrcW / 2, 0, maxPos);
        const span = endPos - startPos;
        const y = span > 0 ? (np - startPos) / span : 1;
        S.t = invEaseSine(y) * LOOP_SEC;
        S.playing = false; S.arrived = false; S.spot = -1;
        if(el.cap) el.cap.classList.remove('arrive');
        if(el.scene) el.scene.setAttribute('data-arrived', '0');
        syncWalkUI();
      },
      geom(){ return { viewW, viewH, kZoom, scale, viewSrcW, maxPos, startPos, endPos, STRIP_W, STRIDE, LOOP_SEC }; }
    }
  };

  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
