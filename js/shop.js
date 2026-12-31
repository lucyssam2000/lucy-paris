/* =========================================================
   🎁 디저트 기념품샵 — shop.js
   1인용 파리 디저트 매칭 퍼즐 (2×2 쉬움 / 3×3 기본 / 4×4 어려움)
   주문 카드대로 빈 파스텔 마블 상자에 담으면 →
   금테 뚜껑 스르륵 + 실크 리본 톡! + 따다닥 위글 + 금가루 +
   "파리 기념품 포장 완성! Bon Voyage 🇫🇷"
   ========================================================= */
(function(){
  'use strict';
  const LP = window.LP;

  const DESSERTS = [
    { id: 'macaron', name: '마카롱', src: 'assets/dessert-macaron.webp' },
    { id: 'madeleine', name: '마들렌', src: 'assets/dessert-madeleine.webp' },
    { id: 'croissant', name: '크루아상', src: 'assets/dessert-croissant.webp' },
    { id: 'tart', name: '딸기 타르트', src: 'assets/dessert-tart.webp' },
    { id: 'eclair', name: '에클레어', src: 'assets/dessert-eclair.webp' },
    { id: 'cupcake', name: '컵케이크', src: 'assets/dessert-cupcake.webp' },
    { id: 'millefeuille', name: '밀푀유', src: 'assets/dessert-millefeuille.webp' },
    { id: 'canele', name: '까눌레', src: 'assets/dessert-canele.webp' },
    { id: 'lemontart', name: '레몬 타르트', src: 'assets/dessert-lemontart.webp' }
  ];
  const BY_ID = {};
  DESSERTS.forEach(d => { BY_ID[d.id] = d; });
  const RIBBONS = { pink: '#f48fb8', sky: '#7cb8ee', gold: '#d9a24c', navy: '#31456b' };

  const S = {
    level: 'normal', n: 3, solution: [], filled: [], tray: [],
    selected: null, startAt: 0, elapsed: 0, running: false, finished: false, ribbon: 'gold'
  };

  let el = {};
  let timerIv = null, animTimers = [];
  let drag = null;
  let ro = null;

  function shuffle(arr){
    const a = arr.slice();
    for(let i = a.length - 1; i > 0; i--){
      const j = Math.floor(Math.random() * (i + 1));
      const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function fmt(ms){
    const s = Math.max(0, Math.floor(ms / 1000));
    return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  }
  function bestKey(){ return 'best_' + S.level; }
  function clearAnim(){
    animTimers.forEach(t => clearTimeout(t));
    animTimers = [];
  }
  function later(fn, ms){ animTimers.push(setTimeout(fn, ms)); }
  function levelClass(){ return S.n === 2 ? ' easy' : (S.n === 4 ? ' hard' : ''); }

  /* ---------- 상자 크기: 남는 공간에 맞춰 정사각형으로 (잘림 없음) ---------- */
  function layoutBox(){
    if(!el.wrap || !el.box) return;
    const r = el.wrap.getBoundingClientRect();
    if(r.width < 20) return;
    const size = Math.max(140, Math.min(r.width, r.height, 470));
    const px = Math.floor(size) + 'px';
    el.box.style.width = px;
    el.box.style.height = px;
    positionHostBubble();
  }
  /* 모바일: 난이도 줄이 루시 옆으로 올라갔으니, 루시 말풍선은 주문 카드 바로 아래 빈 곳에 띄워요 */
  function positionHostBubble(){
    const host = LP.$('host-shop');
    if(!host || !el.order) return;
    const hr = host.getBoundingClientRect(), or = el.order.getBoundingClientRect();
    if(hr.height < 5 || or.height < 5) return;
    host.style.setProperty('--bubble-top', Math.round(or.bottom - hr.top + 8) + 'px');
  }
  function scheduleLayout(){
    requestAnimationFrame(layoutBox);
    setTimeout(layoutBox, 40);
  }

  /* ---------- 주문 카드 ---------- */
  function newOrder(){
    clearAnim();
    stopTimer();
    S.n = S.level === 'easy' ? 2 : (S.level === 'hard' ? 4 : 3);
    const count = S.n * S.n;
    let picks;
    if(count <= DESSERTS.length){
      picks = shuffle(DESSERTS).slice(0, count).map(d => d.id);
    } else {
      // 4×4: 9종을 모두 담고, 7종을 한 번씩 더 담아 16칸 (중복 허용 · 칸마다 정확히 1:1 매칭)
      const base = shuffle(DESSERTS).map(d => d.id);
      const extra = shuffle(base).slice(0, count - base.length);
      picks = base.concat(extra);
    }
    S.solution = shuffle(picks);
    S.filled = new Array(count).fill(null);
    // 트레이: 칸 하나하나에 대응하는 고유 조각(uid). 같은 디저트가 2개면 조각도 2개.
    S.tray = shuffle(S.solution.map((id, i) => ({ uid: i, id: id, used: false })));
    S.selected = null;
    S.startAt = 0; S.elapsed = 0; S.running = false; S.finished = false;

    // 초기화 연출
    el.box.classList.remove('wiggle', 'started');
    el.lid.classList.remove('closing', 'tied');
    el.finish.hidden = true;
    el.tray.hidden = false;
    el.time.textContent = '⏱️ 0:00';
    const best = LP.store.get(bestKey(), 0);
    el.best.textContent = '🏆 ' + (best ? fmt(best) : '-');

    el.orderGrid.className = 'oc-grid' + levelClass();
    el.boxGrid.className = 'gb-grid' + levelClass();
    el.tray.classList.toggle('hard', S.n === 4);
    el.tray.classList.toggle('easy', S.n === 2);

    el.orderGrid.innerHTML = S.solution.map(id => {
      const d = BY_ID[id];
      return '<div class="oc-cell" title="' + d.name + '"><img src="' + d.src + '" alt="' + d.name + '" draggable="false"></div>';
    }).join('');
    el.boxGrid.innerHTML = S.filled.map((_, i) =>
      '<button type="button" class="slot" data-slot="' + i + '" aria-label="' + (i + 1) + '번 칸"></button>'
    ).join('');
    el.trayRow.innerHTML = S.tray.map(t => {
      const d = BY_ID[t.id];
      return '<button type="button" class="tray-item" data-uid="' + t.uid + '" data-id="' + t.id + '" aria-label="' + d.name + '"><img src="' + d.src + '" alt="" draggable="false"></button>';
    }).join('');
    setRibbon(S.ribbon, true);
    scheduleLayout();
  }

  /* ---------- 타이머 ---------- */
  function startTimer(){
    if(S.running) return;
    S.running = true;
    S.startAt = performance.now() - S.elapsed;
    clearInterval(timerIv);
    timerIv = setInterval(() => {
      S.elapsed = performance.now() - S.startAt;
      el.time.textContent = '⏱️ ' + fmt(S.elapsed);
    }, 120);
  }
  function stopTimer(){
    if(timerIv){ clearInterval(timerIv); timerIv = null; }
    S.running = false;
  }

  /* ---------- 선택 · 배치 ---------- */
  function setSelected(uid){
    S.selected = (S.selected === uid) ? null : uid;
    el.trayRow.querySelectorAll('.tray-item').forEach(item => {
      item.classList.toggle('sel', Number(item.dataset.uid) === S.selected);
    });
    LP.sfx.tick();
  }
  function tryPlace(slotIdx, uid){
    if(S.finished || S.filled[slotIdx] != null) return;
    const item = S.tray.find(t => t.uid === Number(uid));
    if(!item || item.used) return;
    if(S.solution[slotIdx] === item.id){
      place(slotIdx, item);
    } else {
      wrong(slotIdx);
    }
  }
  function place(slotIdx, item){
    const d = BY_ID[item.id];
    item.used = true;
    S.filled[slotIdx] = item.id;
    S.selected = null;
    startTimer();
    const slotEl = el.boxGrid.querySelector('.slot[data-slot="' + slotIdx + '"]');
    if(slotEl){
      slotEl.classList.remove('wrong', 'over');
      slotEl.classList.add('filled');
      slotEl.innerHTML = '<img src="' + d.src + '" alt="' + d.name + '" draggable="false">';
    }
    const trayItem = el.trayRow.querySelector('.tray-item[data-uid="' + item.uid + '"]');
    if(trayItem){ trayItem.classList.remove('sel'); trayItem.classList.add('used'); }
    el.trayRow.querySelectorAll('.tray-item.sel').forEach(it => it.classList.remove('sel'));
    el.box.classList.add('started');
    LP.sfx.plop();
    const r = el.box.getBoundingClientRect();
    const sr = slotEl ? slotEl.getBoundingClientRect() : r;
    LP.sparks(el.box, sr.left - r.left + sr.width / 2, sr.top - r.top + sr.height / 2, 6, ['✨','💫','⭐','🎀']);
    if(S.filled.every(x => x != null)) complete();
  }
  function wrong(slotIdx){
    const slotEl = el.boxGrid.querySelector('.slot[data-slot="' + slotIdx + '"]');
    if(slotEl){
      slotEl.classList.remove('wrong');
      void slotEl.offsetWidth;
      slotEl.classList.add('wrong');
      setTimeout(() => slotEl.classList.remove('wrong'), 460);
    }
    LP.sfx.tone({ f: 330, f2: 190, type: 'triangle', dur: .2, vol: .2 });
    LP.sfx.tone({ f: 240, f2: 170, type: 'sine', dur: .22, vol: .16, delay: .1 });
    LP.toast('앗, 주문 카드와 달라요! 다시 살펴봐요 🔍');
  }

  /* ---------- 완성 피날레 ---------- */
  function complete(){
    S.finished = true;
    S.elapsed = performance.now() - S.startAt;
    stopTimer();
    el.time.textContent = '⏱️ ' + fmt(S.elapsed);
    const prev = LP.store.get(bestKey(), 0);
    let record = false;
    if(!prev || S.elapsed < prev){ LP.store.set(bestKey(), Math.round(S.elapsed)); record = true; }
    const best = LP.store.get(bestKey(), 0);
    el.best.textContent = '🏆 ' + fmt(best);
    if(record) LP.toast('🏆 신기록! ' + fmt(S.elapsed) + ' 만에 포장했어요!', 2200);

    later(() => {
      el.lid.classList.add('closing');
      LP.sfx.swoosh();
    }, 80);
    later(() => {
      el.lid.classList.add('tied');
      LP.sfx.stamp();
      LP.sfx.ding();
      goldDust();
      LP.sparks(el.box, el.box.clientWidth / 2, el.box.clientHeight * 0.4, 16, ['✨','🌟','⭐','💛','🎀']);
    }, 760);
    later(() => {
      el.box.classList.add('wiggle');
      LP.sfx.tok();
      later(() => el.box.classList.remove('wiggle'), 640);
    }, 840);
    later(() => {
      LP.sfx.sparkle();
      el.finish.hidden = false;
      el.tray.hidden = true;
      scheduleLayout();
      LP.toast('파리 기념품 포장 완성! Bon Voyage 🇫🇷', 2800);
      LP.host.cheer('shop', '봉주르! 완벽한 포장이야! 🎀');
    }, 1250);
  }
  function goldDust(){
    const w = el.box.clientWidth, h = el.box.clientHeight;
    for(let i = 0; i < 18; i++){
      const s = document.createElement('span');
      s.className = 'gold-dust';
      s.style.left = (w * (0.1 + Math.random() * 0.8)) + 'px';
      s.style.top = (h * (0.15 + Math.random() * 0.7)) + 'px';
      const ang = -Math.PI / 2 + (Math.random() - 0.5) * 2.2;
      const dist = 34 + Math.random() * 70;
      s.style.setProperty('--dx', (Math.cos(ang) * dist).toFixed(1) + 'px');
      s.style.setProperty('--dy', (Math.sin(ang) * dist).toFixed(1) + 'px');
      s.style.animationDelay = (Math.random() * 0.25).toFixed(2) + 's';
      s.style.width = s.style.height = (5 + Math.random() * 6).toFixed(1) + 'px';
      el.box.appendChild(s);
      setTimeout(() => s.remove(), 1400);
    }
  }
  function setRibbon(color, silent){
    if(!RIBBONS[color]) return;
    S.ribbon = color;
    el.box.style.setProperty('--rb', RIBBONS[color]);
    document.querySelectorAll('#shop-ribbon-picks .rb-chip').forEach(c => c.classList.toggle('on', c.dataset.ribbon === color));
    if(!silent){ LP.sfx.tick(); LP.sfx.tok(); }
  }

  /* ---------- 드래그 & 탭 ---------- */
  function slotUnder(x, y){
    const t = document.elementFromPoint(x, y);
    const slot = t && t.closest ? t.closest('.slot') : null;
    return (slot && el.boxGrid.contains(slot)) ? slot : null;
  }
  function onTrayDown(e){
    const item = e.target.closest('.tray-item');
    if(!item || item.classList.contains('used')) return;
    if(e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    if(S.finished) return;
    drag = { uid: Number(item.dataset.uid), id: item.dataset.id, item: item, x: e.clientX, y: e.clientY, moved: false, ghost: null, over: null, pid: e.pointerId };
    try{ el.trayRow.setPointerCapture(e.pointerId); }catch(err){}
  }
  function onTrayMove(e){
    if(!drag || e.pointerId !== drag.pid) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if(!drag.moved && Math.hypot(dx, dy) > 9){
      drag.moved = true;
      drag.item.classList.add('dragging');
      const d = BY_ID[drag.id];
      const g = document.createElement('div');
      g.className = 'drag-ghost';
      g.innerHTML = '<img src="' + d.src + '" alt="" draggable="false">';
      document.body.appendChild(g);
      drag.ghost = g;
      LP.sound.ensure();
    }
    if(drag.moved){
      drag.ghost.style.left = e.clientX + 'px';
      drag.ghost.style.top = e.clientY + 'px';
      const s = slotUnder(e.clientX, e.clientY);
      if(s !== drag.over){
        if(drag.over) drag.over.classList.remove('over');
        drag.over = s;
        if(s && !s.classList.contains('filled')) s.classList.add('over');
      }
    }
  }
  function onTrayUp(e){
    if(!drag) return;
    const d = drag; drag = null;
    d.item.classList.remove('dragging');
    if(d.ghost) d.ghost.remove();
    if(d.over) d.over.classList.remove('over');
    if(!d.moved){
      setSelected(d.uid);
      return;
    }
    const s = slotUnder(e.clientX, e.clientY);
    if(s && !s.classList.contains('filled')){
      tryPlace(Number(s.dataset.slot), d.uid);
    }
  }
  function onSlotClick(e){
    const slot = e.target.closest('.slot');
    if(!slot || S.finished) return;
    const i = Number(slot.dataset.slot);
    if(S.filled[i] != null) return;
    if(S.selected == null){
      LP.toast('트레이에서 디저트를 먼저 톡 골라 주세요! 🧺');
      return;
    }
    tryPlace(i, S.selected);
  }

  /* ---------- 기념품 상자 저장 ---------- */
  async function save(){
    const W = 900, H = 1000;
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const x = c.getContext('2d');
    // 파스텔 마블 배경
    const g = x.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#fbe7ee'); g.addColorStop(0.35, '#efe7fb'); g.addColorStop(0.65, '#e2f0fb'); g.addColorStop(1, '#fdf3e4');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.save();
    x.globalAlpha = .5; x.strokeStyle = '#ffffff'; x.lineWidth = 14; x.lineCap = 'round';
    [[90, 180, 380, 120], [560, 700, 820, 760], [640, 240, 800, 320]].forEach(([a, b, cc, d]) => {
      x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo((a + cc) / 2 + 30, (b + d) / 2 - 40, cc, d); x.stroke();
    });
    x.restore();
    // 금테 상자
    const bx = 70, by = 80, bw = W - 140, bh = H - 200;
    x.save();
    x.shadowColor = 'rgba(80,50,20,.3)'; x.shadowBlur = 30; x.shadowOffsetY = 14;
    x.fillStyle = 'rgba(255,252,246,.94)';
    x.beginPath(); x.roundRect(bx, by, bw, bh, 42); x.fill();
    x.restore();
    x.strokeStyle = '#d9b36c'; x.lineWidth = 10; x.beginPath(); x.roundRect(bx, by, bw, bh, 42); x.stroke();
    x.strokeStyle = 'rgba(217,179,108,.55)'; x.lineWidth = 4; x.beginPath(); x.roundRect(bx + 18, by + 18, bw - 36, bh - 36, 30); x.stroke();
    // 디저트
    const n = S.n, pad = 44, gap = 14;
    const cell = (bw - pad * 2 - gap * (n - 1)) / n;
    for(let i = 0; i < n * n; i++){
      const cx = bx + pad + (i % n) * (cell + gap), cy = by + pad + Math.floor(i / n) * (cell + gap);
      x.fillStyle = 'rgba(255,255,255,.7)';
      x.beginPath(); x.roundRect(cx, cy, cell, cell, 22); x.fill();
      x.strokeStyle = 'rgba(217,179,108,.7)'; x.lineWidth = 3; x.beginPath(); x.roundRect(cx, cy, cell, cell, 22); x.stroke();
      const id = S.filled[i];
      if(id){
        try{
          const im = await LP.loadImg(BY_ID[id].src);
          const s = Math.min((cell - 26) / im.naturalWidth, (cell - 26) / im.naturalHeight);
          const dw = im.naturalWidth * s, dh = im.naturalHeight * s;
          x.drawImage(im, cx + (cell - dw) / 2, cy + (cell - dh) / 2, dw, dh);
        }catch(e){ console.warn(e); }
      }
    }
    // 리본
    const col = RIBBONS[S.ribbon];
    x.save();
    x.globalAlpha = .92; x.fillStyle = col;
    x.fillRect(bx + bw / 2 - 32, by, 64, bh);
    x.fillRect(bx, by + bh / 2 - 32, bw, 64);
    x.globalAlpha = 1;
    x.beginPath(); x.ellipse(bx + bw / 2 - 74, by + bh / 2 - 20, 76, 50, -0.3, 0, Math.PI * 2); x.fill();
    x.beginPath(); x.ellipse(bx + bw / 2 + 74, by + bh / 2 - 20, 76, 50, 0.3, 0, Math.PI * 2); x.fill();
    x.fillStyle = 'rgba(255,255,255,.35)';
    x.beginPath(); x.ellipse(bx + bw / 2 - 84, by + bh / 2 - 30, 30, 14, -0.3, 0, Math.PI * 2); x.fill();
    x.fillStyle = col;
    x.beginPath(); x.arc(bx + bw / 2, by + bh / 2, 34, 0, Math.PI * 2); x.fill();
    x.restore();
    // 문구
    x.fillStyle = '#7a5116'; x.textAlign = 'center';
    x.font = '48px Jua, sans-serif';
    x.fillText('파리 기념품 포장 완성!', W / 2, H - 66);
    x.fillStyle = '#3e6f9e'; x.font = '34px Jua, sans-serif';
    x.fillText('Bon Voyage 🇫🇷  ·  ' + fmt(S.elapsed), W / 2, H - 22);
    LP.drawWatermark(x, W, H);
    LP.downloadCanvas(c, 'paris-souvenir_' + LP.fileStamp() + '.png');
    LP.sfx.sparkle();
    LP.host.cheer('shop');
  }

  /* ---------- 초기화 ---------- */
  function init(){
    el.level = LP.$('shop-level');
    el.time = LP.$('shop-time');
    el.best = LP.$('shop-best');
    el.order = LP.$('shop-order');
    el.orderGrid = LP.$('shop-order-grid');
    el.wrap = LP.$('shop-box-wrap');
    el.box = LP.$('shop-box');
    el.boxGrid = LP.$('shop-box-grid');
    el.lid = LP.$('shop-lid');
    el.finish = LP.$('shop-finish');
    el.tray = LP.$('shop-tray');
    el.trayRow = LP.$('shop-tray-row');
    if(!el.box) return;

    document.querySelectorAll('#shop-level .seg-btn').forEach(b => LP.tap(b, () => {
      if(S.level === b.dataset.level) return;
      S.level = b.dataset.level;
      document.querySelectorAll('#shop-level .seg-btn').forEach(x => x.classList.toggle('on', x.dataset.level === S.level));
      newOrder();
      LP.sfx.popSoft();
    }));
    document.querySelectorAll('#shop-ribbon-picks .rb-chip').forEach(b => LP.tap(b, () => setRibbon(b.dataset.ribbon)));
    LP.tap(LP.$('shop-again'), () => { newOrder(); LP.sfx.popSoft(); LP.toast('새 주문 카드가 나왔어요! 📝'); });
    LP.tap(LP.$('shop-save'), save);

    el.boxGrid.addEventListener('click', onSlotClick);
    el.trayRow.addEventListener('pointerdown', onTrayDown);
    el.trayRow.addEventListener('pointermove', onTrayMove);
    el.trayRow.addEventListener('pointerup', onTrayUp);
    el.trayRow.addEventListener('pointercancel', onTrayUp);
    el.trayRow.addEventListener('contextmenu', e => e.preventDefault());

    if(typeof ResizeObserver !== 'undefined' && el.wrap){
      ro = new ResizeObserver(() => layoutBox());
      ro.observe(el.wrap);
    }
    window.addEventListener('resize', scheduleLayout);
    window.addEventListener('orientationchange', () => setTimeout(scheduleLayout, 120));

    newOrder();
  }

  LP.rooms.shop = {
    enter(){ LP.sound.ensure(); positionHostBubble(); scheduleLayout(); },
    leave(){
      if(drag){ if(drag.ghost) drag.ghost.remove(); drag = null; }
    },
    state: S,
    debug: { newOrder, complete, tryPlace, place, setRibbon, layoutBox }
  };

  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
