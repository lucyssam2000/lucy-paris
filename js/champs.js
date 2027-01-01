/* =========================================================
   🛍️ 샹젤리제 쇼핑거리 — champs.js
   Stage A · 개선문에서 출발해 가로수길을 걸어 부티크로 (🚶 걸어가기 · ✨ 자동 산책)
   Stage B · 수채화 명품 가방 100종 중 랜덤 10개 진열 (🔄 다른 가방 보기)
   Stage C · 🤍 흰색 까멜리아 선물 포장 — 포장지 → 뚜껑 → 새틴 리본 → 까멜리아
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

  /* ---------- Stage A 산책 대사 ---------- */
  const WALK_STEPS = 6;
  const WALK_CAPS = [
    '🗼 개선문 앞, 샹젤리제의 시작!',
    '🍃 플라타너스 가로수길을 따라~',
    '✨ 반짝이는 쇼윈도를 지나',
    '🎀 핑크 차양 부티크가 보여!',
    '🛍️ 부티크가 코앞이에요!',
    '🚪 샹젤리제 부티크 입구 도착!',
    '🛍️ 부티크 안으로 들어가 볼까요?'
  ];
  const WRAP_BTN = ['🧻 포장지 접기', '🎁 뚜껑 닫기', '🎀 리본 묶기', '🤍 까멜리아 달기!'];

  const S = {
    stage: 'walk',
    walk: 0, walkVis: 0, auto: false, autoTimer: null, walkRaf: 0,
    shelf: [], picked: null, wrapStep: 0
  };
  let el = {};
  let petalsBuilt = false;
  let wrapTimers = [];

  function clamp(v, a, b){ return Math.max(a, Math.min(b, v)); }
  function shuffle(arr){
    const a = arr.slice();
    for(let i = a.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function makeCanvas(w, h){ const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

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

  function paintBag(variant, target){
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
      const cx = target.getContext('2d');
      cx.clearRect(0, 0, target.width, target.height);
      cx.drawImage(tmp, 0, 0, target.width, target.height);
      return true;
    });
  }

  /* =========================================================
     Stage A — 샹젤리제 산책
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

  function applyWalk(){
    const w = S.walkVis;
    if(el.arc){
      const aOp = clamp(1 - (w - 0.85) / 0.75, 0, 1);
      el.arc.style.opacity = aOp.toFixed(3);
      el.arc.style.transform = 'scale(' + (1 + w * 0.16).toFixed(4) + ') translateY(' + (-w * 1.1).toFixed(2) + '%)';
    }
    if(el.walkImg){
      const wIn = clamp((w - 0.9) / 0.65, 0, 1);
      const wOut = clamp((5.55 - w) / 0.65, 0, 1);
      el.walkImg.style.opacity = Math.min(wIn, wOut).toFixed(3);
      el.walkImg.style.transform = 'scale(' + (1.03 + Math.max(0, w - 1) * 0.085).toFixed(4) + ') translateY(' + (-(w - 2.8) * 1.2).toFixed(2) + '%)';
    }
    if(el.boutique){
      const b = clamp((w - 4.95) / 0.7, 0, 1);
      el.boutique.style.opacity = b.toFixed(3);
      el.boutique.style.transform = 'scale(' + (1.24 - b * 0.24).toFixed(4) + ') translateY(' + ((1 - b) * 2).toFixed(2) + '%)';
    }
    if(el.scene) el.scene.setAttribute('data-walk', String(Math.round(w * 10) / 10));
  }

  function animateWalk(){
    cancelAnimationFrame(S.walkRaf);
    const tick = () => {
      const diff = S.walk - S.walkVis;
      if(Math.abs(diff) < 0.004){
        S.walkVis = S.walk;
        applyWalk();
        return;
      }
      S.walkVis += diff * 0.14;
      applyWalk();
      S.walkRaf = requestAnimationFrame(tick);
    };
    S.walkRaf = requestAnimationFrame(tick);
  }

  function syncWalkUI(){
    const n = S.walk;
    if(el.cap) el.cap.textContent = WALK_CAPS[Math.min(WALK_CAPS.length - 1, n)];
    if(el.count) el.count.textContent = '🚶 ' + n + ' / ' + WALK_STEPS;
    if(el.fill) el.fill.style.width = (n / WALK_STEPS * 100) + '%';
    if(el.walkBtn){
      if(n >= WALK_STEPS){
        el.walkBtn.textContent = '🛍️ 부티크 들어가기';
        el.walkBtn.classList.add('pulse');
      } else {
        el.walkBtn.textContent = '🚶 걸어가기';
        el.walkBtn.classList.remove('pulse');
      }
    }
    if(el.scene) el.scene.setAttribute('data-arrived', n >= WALK_STEPS ? '1' : '0');
  }

  function stepWalk(){
    if(S.walk >= WALK_STEPS) return false;
    S.walk += 1;
    LP.sfx.step(S.walk % 2 === 0);
    if(S.walk === 1 || S.walk === 4) LP.sfx.breeze();
    syncWalkUI();
    animateWalk();
    if(S.walk >= WALK_STEPS){
      stopAuto();
      // 도착 반짝임
      const r = el.scene ? el.scene.getBoundingClientRect() : null;
      if(r) LP.sparks(el.scene, r.width / 2, r.height * 0.46, 10, ['✨', '🤍', '🌟', '🎀']);
    }
    return true;
  }

  function resetWalk(){
    stopAuto();
    S.walk = 0; S.walkVis = 0;
    applyWalk(); syncWalkUI();
  }

  function stopAuto(){
    if(S.autoTimer){ clearInterval(S.autoTimer); S.autoTimer = null; }
    S.auto = false;
    if(el.autoBtn){
      el.autoBtn.classList.remove('on');
      el.autoBtn.setAttribute('aria-pressed', 'false');
      el.autoBtn.textContent = '✨ 자동 산책';
    }
  }
  function toggleAuto(){
    if(S.auto){ stopAuto(); LP.sfx.tick(); return; }
    if(S.walk >= WALK_STEPS){ LP.toast('이미 부티크에 도착했어요! 🛍️'); return; }
    S.auto = true;
    el.autoBtn.classList.add('on');
    el.autoBtn.setAttribute('aria-pressed', 'true');
    el.autoBtn.textContent = '⏸️ 산책 멈추기';
    LP.sfx.tick();
    S.autoTimer = setInterval(() => {
      if(!S.auto) return;
      const moved = stepWalk();
      if(!moved) stopAuto();
    }, 1150);
  }

  function onWalkTap(){
    if(S.walk >= WALK_STEPS){
      stopAuto();
      LP.sfx.swoosh(); LP.sfx.ding();
      enterShelf(true);
      return;
    }
    stepWalk();
  }

  /* =========================================================
     Stage B — 오늘의 진열 (100종 중 랜덤 10개)
     ========================================================= */
  function pickTen(){
    return shuffle(ALL_BAGS).slice(0, 10);
  }
  function enterShelf(newPick){
    stopAuto();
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
    if(name === 'walk'){ buildPetals(); applyWalk(); }
    if(name === 'shelf') stopAuto();
  }

  /* ---------- 음악/효과음 토글 옆 호스트 인사 ---------- */
  function init(){
    el.stage = LP.$('champs-stage');
    if(!el.stage) return;
    el.walkPanel = LP.$('champs-walk-panel');
    el.shelfPanel = LP.$('champs-shelf-panel');
    el.wrapPanel = LP.$('champs-wrap-panel');
    el.scene = LP.$('cw-scene');
    el.arc = el.scene ? el.scene.querySelector('.cw-arc') : null;
    el.walkImg = el.scene ? el.scene.querySelector('.cw-walkimg') : null;
    el.boutique = el.scene ? el.scene.querySelector('.cw-boutique') : null;
    el.petals = LP.$('cw-petals');
    el.cap = LP.$('cw-cap');
    el.count = LP.$('cw-count');
    el.fill = LP.$('cw-progress-fill');
    el.walkBtn = LP.$('cw-walk-btn');
    el.autoBtn = LP.$('cw-auto-btn');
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

    LP.tap(el.walkBtn, onWalkTap);
    LP.tap(el.autoBtn, toggleAuto);
    LP.tap(el.refresh, () => {
      if(S.auto) return;
      S.shelf = pickTen();
      renderShelf();
      LP.sfx.swoosh(); LP.sfx.tick();
      LP.toast('🛍️ 새로운 가방 10개를 진열했어요!', 1700);
    });
    LP.tap(el.nextBtn, wrapNext);
    LP.tap(el.backBtn, () => { LP.sfx.popSoft(); enterShelf(false); });
    LP.tap(el.againBtn, () => { clearWrapTimers(); LP.sfx.popSoft(); enterShelf(true); });
    LP.tap(el.rewalkBtn, () => { clearWrapTimers(); LP.sfx.swoosh(); resetWalk(); setStage('walk'); });

    buildPetals();
    applyWalk();
    syncWalkUI();
  }

  LP.rooms.champs = {
    enter(){
      LP.sound.ensure();
      // 거리 풍경 미리 불러오기
      ['assets/champs-arc.webp', 'assets/champs-walk.webp', 'assets/bg-paris-boutique.webp', 'assets/champs-shelf.webp', 'assets/champ-box-open.webp', 'assets/champ-box-closed.webp', 'assets/champ-box-tied.webp', 'assets/champ-box-final.webp', 'assets/champ-camellia.webp']
        .forEach(src => LP.loadImg(src).catch(() => {}));
      SHAPES.forEach(sh => LP.loadImg(sh.src).catch(() => {}));
      buildPetals();
      applyWalk();
    },
    leave(){
      stopAuto();
      cancelAnimationFrame(S.walkRaf);
      clearWrapTimers();
    },
    state: S,
    debug: {
      stepWalk, resetWalk, enterShelf, pickTen, chooseBag, enterWrap, wrapNext, showWrapDone,
      setStage, ALL_BAGS, SHAPES, COLORWAYS, paintBag, prepShape, stopAuto
    }
  };

  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
