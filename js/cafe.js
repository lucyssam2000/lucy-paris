/* =========================================================
   🥖 블랑제리 & 카페 — cafe.js
   잠봉뵈르 만들기(바게트/식빵 자르기 → 버터 → 재료 한 조각씩 콕콕 → 뚜껑 → 냠냠 베어 먹기)
   + 코코아/라떼(따르기 → 자유 휘핑 → 마시멜로 톡톡·시나몬 사르르 → 빨대 톡! 마시기 ASMR)
   ========================================================= */
(function(){
  'use strict';
  const LP = window.LP;
  const W = 900, H = 700;
  let canvas, ctx, butterCanvas, bctx, sandCanvas, sandCtx, creamCanvas, creamCtx, cinnaCanvas, cinnaCtx;
  let stageCard, cursorEl, badgeEl, fxEl, hints = {}, stepEls = [], stepsBox;

  const J_LABELS = ['1 자르기','2 버터','3 재료','4 완성'];
  const D_LABELS = ['1 따르기','2 휘핑크림','3 토핑','4 완성'];
  const J_HINTS = [
    '🔪 빵 위를 콕- 하고 옆으로 쓱 그어 잘라 보세요!',
    '🧈 빵 속에 황금 버터를 슥슥 발라 보세요!',
    '🥓 재료를 고른 뒤 빵 위를 톡톡! 꾹 끌어도 쏙쏙 올라가요!',
    '🥖 완성! 😋 냠냠을 눌러 끝까지 다 먹어 봐요!'
  ];
  const J_HINT_EATEN = '🎉 다 먹었어! 맛있었어요! 또 먹으려면 🔄 새 샌드위치!';
  const D_HINTS = [
    '🫗 버튼을 길게 꾹 누르면 쪼르륵~ 컵에 가득 따라져요!',
    '🍦 휘핑 짜기를 누르고 컵 위 아무 곳이나 자유롭게 짜 보세요! 넘쳐도 돼요!',
    '🍬 마시멜로는 콕콕 톡톡! ✨ 시나몬은 쓱쓱 문질러 사르르~',
    '☕ 완성! 🥤 마셔 보기를 누르면 빨대가 톡! 쪽쪽쪽~ 꿀꺽꿀꺽!'
  ];

  // 한 입씩 베어 문 자리 (오른쪽 → 왼쪽). EAT_TOTAL번 누르면 싹 사라짐!
  const EAT_TOTAL = 7;
  const PARTIAL_BITES = EAT_TOTAL - 1;

  // 빵 2종: 수채화 그림 + 캔버스 배치 (식빵은 윗빵·아랫빵이 따로 그려진 수채화)
  // 🥖 바게트: 자른 뒤 속살(크림색 단면)이 통통하고 넓게 벌어져 재료를 마음껏 쌓을 수 있어요
  const BREADS = {
    baguette: { key: 'baguette', name: '바게트', img: 'assets/bread-baguette.webp', w: 680, cy: 476, cutFrac: 0.40, bShift: 44, bandInset: 30, bandUp: 18, bandH: 120, crumb: '#fdf1d7', crumbDark: '#e5c089' },
    shokupan: { key: 'shokupan', name: '식빵', split: true, lidImg: 'assets/bread-shokupan-lid.webp', baseImg: 'assets/bread-shokupan-base.webp', w: 352, bottom: 602, crumb: '#fff4dc', crumbDark: '#ecd3a6' }
  };
  const imgs = { board: null, baguette: null, shokupanLid: null, shokupanBase: null };

  const S = {
    tab: 'jambon',
    jambon: { bread: 'baguette', step: 0, cut: false, lidT: 0, lidAnim: null, butter: 0, ing: 'ham', pieces: [], eaten: 0, eatAnim: null, crumbs: [], doneAt: 0, bites: null },
    drink: { step: 0, kind: 'cocoa', fill: 0, cream: 0, whipped: false, creamPainted: false, creamTop: 0, marsh: [], marshAt: -1, cinna: 0, cinnaFx: [], done: false, doneAt: 0, drank: false, drankAt: 0 },
    pourHeld: false, whipMode: false, topping: null,
    pourLoop: null, lastSlather: 0, lastSquirt: 0, lastShake: 0
  };

  let active = false, rafId = 0, lastNow = 0;
  let drag = null;
  let lastButterPt = null;
  let whipLast = null, lastCreamCheck = 0;

  /* ---------- 도형 도우미 ---------- */
  function rr(c, x, y, w, h, r){
    r = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }
  function capsule(c, cx, cy, halfW, halfH){
    const r = halfH;
    c.beginPath();
    c.moveTo(cx - halfW + r, cy - r);
    c.lineTo(cx + halfW - r, cy - r);
    c.arc(cx + halfW - r, cy, r, -Math.PI / 2, Math.PI / 2);
    c.lineTo(cx - halfW + r, cy + r);
    c.arc(cx - halfW + r, cy, r, Math.PI / 2, Math.PI * 3 / 2);
    c.closePath();
  }
  function ellipse(c, x, y, rx, ry){ c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); }
  function easeOut(t){ return 1 - Math.pow(1 - t, 3); }

  function seeded(seed){ let s = seed || 1; return function(){ s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }

  /* =========================================================
     배경 — 수채화 책상 · 수채화 나무 도마 · 허브
     ========================================================= */
  function drawTable(){
    ctx.fillStyle = '#fbf2e1';
    ctx.fillRect(0, 0, W, H);
    const blobs = [
      [120, 110, 170, 'rgba(244,190,205,.30)'], [790, 90, 150, 'rgba(170,205,235,.30)'],
      [760, 640, 180, 'rgba(255,224,160,.34)'], [90, 640, 150, 'rgba(196,228,200,.30)']
    ];
    for(const [x, y, r, col] of blobs){
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, col); g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    ctx.save();
    ctx.strokeStyle = 'rgba(210,170,120,.35)';
    ctx.setLineDash([2, 12]); ctx.lineWidth = 3; ctx.lineCap = 'round';
    rr(ctx, 18, 18, W - 36, H - 36, 30); ctx.stroke();
    ctx.restore();
  }
  function drawBoard(){
    ctx.save();
    ctx.fillStyle = 'rgba(90,60,35,.18)';
    ellipse(ctx, 450, 676, 420, 22); ctx.fill();
    if(imgs.board){
      ctx.drawImage(imgs.board, 44, 296, 812, 390);
    } else {
      const g = ctx.createLinearGradient(0, 380, 0, 676);
      g.addColorStop(0, '#e2b47c'); g.addColorStop(1, '#cf9a5e');
      ctx.fillStyle = g; rr(ctx, 46, 368, 808, 302, 46); ctx.fill();
    }
    ctx.restore();
  }
  function drawSprig(x, y, flip){
    ctx.save(); ctx.translate(x, y); if(flip) ctx.scale(-1, 1);
    ctx.strokeStyle = '#8fb87a'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(30, -36, 74, -54); ctx.stroke();
    ctx.fillStyle = '#9cc781';
    [[18, -14, -0.5], [40, -30, -0.3], [60, -46, -0.2]].forEach(([lx, ly, rot]) => {
      ctx.save(); ctx.translate(lx, ly); ctx.rotate(rot);
      ellipse(ctx, 0, -10, 9, 16); ctx.fill(); ctx.restore();
    });
    ctx.fillStyle = '#f7b3c4';
    ellipse(ctx, 78, -58, 9, 9); ctx.fill();
    ctx.fillStyle = '#fff6d6'; ellipse(ctx, 78, -58, 4, 4); ctx.fill();
    ctx.restore();
  }

  /* =========================================================
     빵 기하 (캔버스 좌표)
     ========================================================= */
  function breadGeo(){
    const B = BREADS[S.jambon.bread];
    if(B.split){
      const bi = imgs.shokupanBase, li = imgs.shokupanLid;
      const w = B.w;
      const baseH = bi && bi.naturalWidth ? w * bi.naturalHeight / bi.naturalWidth : w * 0.36;
      const lidH = li && li.naturalWidth ? w * li.naturalHeight / li.naturalWidth : w * 0.42;
      const x = 450 - w / 2;
      const bottom = B.bottom;
      const baseTop = bottom - baseH;
      const lidRestY = baseTop - lidH + 18;
      const y = lidRestY;
      const h = bottom - y;
      const cut = baseTop + baseH * 0.22;
      const bShift = 0;
      const band = { x: x + 20, y: baseTop + baseH * 0.05, w: w - 40, h: Math.max(30, baseH * 0.32) };
      return { B, im: li, baseIm: bi, lidIm: li, split: true, x: x, y: y, w: w, h: h, cut: cut, bShift: bShift, band: band, bottom: bottom, baseTop: baseTop, baseH: baseH, lidH: lidH, lidRestY: lidRestY };
    }
    const im = imgs[B.key];
    const w = B.w;
    const h = im && im.naturalWidth ? w * (im.naturalHeight || im.height) / (im.naturalWidth || im.width) : w * 0.24;
    const x = 450 - w / 2;
    const y = B.cy - h / 2;
    const cut = y + h * B.cutFrac;
    const bShift = B.bShift != null ? B.bShift : 12;
    // 통통하게 벌어진 속살(크림색 단면): cut 위로 bandUp 만큼 솟고, 아래로 bandH 만큼 깊어요
    const bandUp = B.bandUp != null ? B.bandUp : 18;
    const band = { x: x + B.bandInset, y: cut - bandUp, w: w - B.bandInset * 2, h: B.bandH };
    const bottom = y + h + bShift;
    // 뚜껑: 열렸을 때는 속살 위로 살짝(openLift), 닫히면 속살에 살짝 얹힘(closedLift)
    const openLift = bandUp + 8;
    const closedLift = Math.max(0, bandUp - 8);
    return { B, im: im, split: false, x: x, y: y, w: w, h: h, cut: cut, bShift: bShift, band: band, bottom: bottom, openLift: openLift, closedLift: closedLift };
  }
  function crumbBandPath(c, g){
    capsule(c, g.x + g.w / 2, g.band.y + g.band.h / 2, g.band.w / 2, g.band.h / 2);
  }
  function closedStackH(){
    const n = S.jambon.pieces.length;
    return 12 + Math.min(64, Math.sqrt(n) * 13);
  }
  function biteStackH(g){
    return g.split ? closedStackH() : g.closedLift;
  }
  function placeRect(g){
    if(!g.split){
      return { x0: g.band.x + 34, x1: g.band.x + g.band.w - 34, y0: g.band.y + 14, y1: g.band.y + g.band.h - 14 };
    }
    return { x0: g.x + 22, x1: g.x + g.w - 22, y0: g.cut - g.h * 0.55, y1: g.cut + g.bShift + 12 };
  }

  /* =========================================================
     잠봉뵈르 그리기
     ========================================================= */
  function drawCrumbBand(c, g){
    const b = g.band;
    c.save();
    crumbBandPath(c, g);
    const cg = c.createLinearGradient(0, b.y, 0, b.y + b.h);
    cg.addColorStop(0, '#fff9e8'); cg.addColorStop(0.45, g.B.crumb); cg.addColorStop(1, g.B.crumbDark);
    c.fillStyle = cg; c.fill();
    c.strokeStyle = 'rgba(176,118,60,.5)'; c.lineWidth = 6; c.stroke();
    c.clip();
    const rnd = seeded(g.B.key === 'baguette' ? 515 : 808);
    const holes = Math.max(34, Math.round(34 * (b.h * b.w) / (38 * 576)));
    c.fillStyle = g.B.crumbDark;
    for(let i = 0; i < holes; i++){
      const hx = b.x + 12 + rnd() * (b.w - 24);
      const hy = b.y + 8 + rnd() * (b.h - 16);
      c.globalAlpha = 0.5;
      ellipse(c, hx, hy, 2.5 + rnd() * 5.5, 1.8 + rnd() * 3.2); c.fill();
    }
    c.globalAlpha = 1;
    // 윗면 하이라이트 · 아래쪽 그림자
    const hg = c.createLinearGradient(0, b.y, 0, b.y + b.h);
    hg.addColorStop(0, 'rgba(255,255,255,.45)'); hg.addColorStop(0.4, 'rgba(255,255,255,0)');
    hg.addColorStop(0.82, 'rgba(160,105,55,0)'); hg.addColorStop(1, 'rgba(150,95,45,.22)');
    c.fillStyle = hg; c.fillRect(b.x, b.y, b.w, b.h);
    c.restore();
  }

  function drawLidTo(c, g, im){
    const J = S.jambon;
    const e = J.lidT;
    if(g.split){
      const stackH = closedStackH();
      const lift = 150;
      const dy = -lift * e - (stackH - 12) * (1 - e) * 0.9;
      const rot = (5 * Math.PI / 180) * e;
      const cx = 450, cy = g.baseTop;
      c.save();
      c.translate(cx, cy + dy);
      c.rotate(rot);
      c.translate(-cx, -cy);
      if(e > 0.05){
        c.save(); c.globalAlpha = 0.12 * e; c.fillStyle = '#5a3c1e';
        ellipse(c, 450, g.baseTop + 8 + lift * e * 0.6, g.w * 0.44, 10); c.fill(); c.restore();
      }
      c.drawImage(im, g.x, g.lidRestY, g.w, g.lidH);
      c.restore();
      return;
    }
    // 🥖 바게트: 뚜껑이 속살 위로 살짝 떠 열린 상태 ↔ 닫히면 속살 위에 살짝 얹힘
    const openLift = g.openLift || 20, closedLift = g.closedLift || 0;
    const dy = -(openLift * e + closedLift * (1 - e));
    const rot = (3.5 * Math.PI / 180) * e;
    const cx = 450, cy = g.cut;
    c.save();
    c.translate(cx, cy + dy);
    c.rotate(rot);
    c.translate(-cx, -cy);
    c.beginPath();
    c.rect(g.x - 120, g.y - 200, g.w + 240, g.cut - (g.y - 200));
    c.clip();
    c.drawImage(im, g.x, g.y, g.w, g.h);
    c.restore();
  }

  function drawSandwichTo(c, t){
    const J = S.jambon, g = breadGeo();
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, W, H);
    if(g.split){
      if(!g.baseIm || !g.lidIm) return;
      c.drawImage(g.baseIm, g.x, g.baseTop, g.w, g.baseH);
      // 속설 윗면에 버터 (수채화 단면 위에)
      c.save(); crumbBandPath(c, g); c.clip(); c.drawImage(butterCanvas, 0, 0); c.restore();
      for(const pc of J.pieces) drawPiece(c, pc, t);
      drawLidTo(c, g, g.lidIm);
      return;
    }
    const im = g.im;
    if(!im) return;
    // 아래 빵 (잘린 면 아래쪽만)
    c.save();
    c.beginPath();
    c.rect(g.x - 8, g.cut + g.bShift, g.w + 16, g.y + g.h - g.cut + 14);
    c.clip();
    c.drawImage(im, g.x, g.y + g.bShift, g.w, g.h);
    c.restore();
    // 속설(잘린 단면)
    drawCrumbBand(c, g);
    // 버터
    c.save(); crumbBandPath(c, g); c.clip(); c.drawImage(butterCanvas, 0, 0); c.restore();
    // 재료 조각들 (한 조각씩 콕콕)
    for(const pc of J.pieces) drawPiece(c, pc, t);
    // 뚜껑 (윗빵)
    drawLidTo(c, g, im);
  }

  /* ---------- 재료 한 조각 그리기 ---------- */
  function drawPiece(c, p, t){
    const dt = t - p.at;
    const bump = dt >= 0 && dt < 230 ? Math.sin(dt / 230 * Math.PI) * 0.18 : 0;
    c.save();
    c.translate(p.x, p.y);
    c.rotate(p.rot);
    c.scale(p.sc * 1.3 * (1 + bump), p.sc * 1.3 * (1 + bump));
    if(p.id === 'ham'){
      c.fillStyle = 'rgba(90,60,35,.14)'; ellipse(c, 3, 9, 42, 15); c.fill();
      c.fillStyle = '#f7a8a4';
      c.beginPath();
      c.moveTo(-42, 2);
      for(let x = -42; x < 40; x += 13) c.quadraticCurveTo(x + 6.5, -14, x + 13, 0);
      c.lineTo(42, 8);
      for(let x = 42; x > -42; x -= 13) c.quadraticCurveTo(x - 6.5, 22, x - 13, 12);
      c.closePath(); c.fill();
      c.strokeStyle = 'rgba(205,105,100,.6)'; c.lineWidth = 2.5; c.stroke();
      c.strokeStyle = 'rgba(255,228,224,.88)'; c.lineWidth = 3.6; c.lineCap = 'round';
      for(let x = -29; x < 34; x += 21){ c.beginPath(); c.moveTo(x, 6); c.quadraticCurveTo(x + 6, -2, x + 13, 6); c.stroke(); }
      c.fillStyle = 'rgba(255,246,240,.75)';
      ellipse(c, -26, 0, 4, 2.6); c.fill(); ellipse(c, 22, 10, 4, 2.6); c.fill();
    } else if(p.id === 'cheese'){
      c.fillStyle = 'rgba(90,60,35,.14)'; ellipse(c, 2, 10, 38, 13); c.fill();
      c.fillStyle = '#fff1ba';
      c.beginPath();
      c.moveTo(-37, 8);
      c.quadraticCurveTo(0, -22, 37, 6);
      c.lineTo(33, 20);
      c.quadraticCurveTo(0, 26, -33, 20);
      c.closePath(); c.fill();
      c.strokeStyle = 'rgba(225,185,95,.8)'; c.lineWidth = 3; c.stroke();
      // 흰 브리 껍질 테두리
      c.strokeStyle = 'rgba(255,253,246,.95)'; c.lineWidth = 5; c.lineCap = 'round';
      c.beginPath(); c.moveTo(-32, 6); c.quadraticCurveTo(0, -18, 32, 5); c.stroke();
      c.strokeStyle = 'rgba(225,185,95,.45)'; c.lineWidth = 2; c.stroke();
      c.fillStyle = 'rgba(255,232,160,.9)';
      [[-18, 8], [6, 4], [24, 10]].forEach(([x, y]) => { ellipse(c, x, y, 4.5, 3); c.fill(); });
    } else if(p.id === 'arugula'){
      c.fillStyle = 'rgba(60,90,45,.14)'; ellipse(c, 2, 12, 24, 10); c.fill();
      c.save(); c.rotate(p.rot * 0.6);
      c.fillStyle = '#7ab866';
      c.beginPath(); c.moveTo(0, 22); c.quadraticCurveTo(-26, -4, 6, -26); c.quadraticCurveTo(30, -2, 0, 22); c.fill();
      c.fillStyle = '#8ec979';
      c.beginPath(); c.moveTo(2, 18); c.quadraticCurveTo(-8, -2, 6, -20); c.quadraticCurveTo(16, -2, 2, 18); c.fill();
      c.strokeStyle = 'rgba(70,130,60,.6)'; c.lineWidth = 2.6; c.lineCap = 'round';
      c.beginPath(); c.moveTo(-2, 18); c.quadraticCurveTo(1, 0, 6, -17); c.stroke();
      c.fillStyle = 'rgba(255,255,255,.35)'; ellipse(c, -6, -6, 4, 8); c.fill();
      c.restore();
    } else if(p.id === 'tomato'){
      c.fillStyle = 'rgba(90,60,35,.14)'; ellipse(c, 2, 11, 30, 12); c.fill();
      c.fillStyle = '#e6544a'; ellipse(c, 0, 0, 30, 20); c.fill();
      c.strokeStyle = 'rgba(180,50,45,.65)'; c.lineWidth = 3; c.stroke();
      c.fillStyle = 'rgba(255,146,136,.88)'; ellipse(c, 0, 0, 20, 12); c.fill();
      c.fillStyle = 'rgba(255,228,150,.95)';
      [[-7, -3], [4, 2], [10, -4], [-2, 5], [8, 6]].forEach(([x, y]) => { ellipse(c, x, y, 2.3, 1.6); c.fill(); });
      c.fillStyle = 'rgba(255,205,195,.85)'; ellipse(c, -12, -9, 8, 4); c.fill();
    } else if(p.id === 'pickle'){
      c.fillStyle = 'rgba(60,80,35,.14)'; ellipse(c, 2, 9, 33, 12); c.fill();
      c.fillStyle = '#94b255'; ellipse(c, 0, 0, 33, 14); c.fill();
      c.strokeStyle = 'rgba(100,125,50,.75)'; c.lineWidth = 3; c.stroke();
      c.fillStyle = 'rgba(232,242,196,.9)';
      ellipse(c, -13, 1, 3.6, 2.6); c.fill(); ellipse(c, 0, -2, 3.6, 2.6); c.fill(); ellipse(c, 13, 1, 3.6, 2.6); c.fill();
      c.fillStyle = 'rgba(255,255,255,.3)'; ellipse(c, -8, -7, 12, 3.4); c.fill();
    } else if(p.id === 'mustard'){
      c.strokeStyle = 'rgba(200,150,30,.5)'; c.lineWidth = 9; c.lineCap = 'round'; c.lineJoin = 'round';
      c.beginPath();
      for(let x = -28; x <= 28; x += 11){ const y = ((x / 11) % 2 ? -8 : 8); if(x === -28) c.moveTo(x, y); else c.lineTo(x, y); }
      c.stroke();
      c.strokeStyle = '#f4c63c'; c.lineWidth = 7; c.stroke();
      c.strokeStyle = 'rgba(255,240,170,.8)'; c.lineWidth = 2.5; c.stroke();
    } else if(p.id === 'ham2'){ /* reserved */ }
    c.restore();
  }

  /* ---------- 먹기 (베어 문 자국) ---------- */
  const rndCrumb = seeded(909);
  const LEFTOVER_CRUMBS = Array.from({ length: 18 }, () => ({
    x: 360 + rndCrumb() * 180, y: 420 + (rndCrumb() - 0.5) * 30, r: 2.5 + rndCrumb() * 4.5, a: 0.55 + rndCrumb() * 0.35, rot: rndCrumb() * 3
  }));
  const CRUMB_COLS = ['#e2aa60', '#f3d39a', '#cf9548', '#f7e6c2'];

  function makeBites(g, stackH){
    const spanTop = g.y - stackH;
    const spanBot = g.y + g.h + g.bShift;
    const spanH = spanBot - spanTop;
    const midY = (spanTop + spanBot) / 2 + 2;
    const R = LP.clamp(Math.min(spanH * 0.42, (g.w * 0.88 / PARTIAL_BITES) * 0.86), 34, 82);
    const nLobes = Math.max(4, Math.round(spanH / (R * 0.95)));
    const xR = g.x + g.w - g.w * 0.06, xL = g.x + g.w * 0.06;
    const bites = [];
    for(let k = 0; k < PARTIAL_BITES; k++){
      bites.push({ x: xR - (xR - xL) * (k / PARTIAL_BITES) - R * 0.3, y: midY, r: R, lobes: nLobes, spanH });
    }
    return bites;
  }
  // 베어 문 자리(초승달 모양 스캘럽 한 덩이)를 반시계 방향으로 빼기 → 클립으로 오려냄
  function cutBitePath(c, b, prog){
    const n = b.lobes || 4, R = b.r;
    for(let j = 0; j < n; j++){
      const fy = n === 1 ? 0 : (j / (n - 1)) * 2 - 1;
      const cx = b.x + (1 - fy * fy) * R * 0.85 - (1 - prog) * R * 1.05;
      const cy = b.y + fy * (b.spanH / 2 - R * 0.5);
      const rad = Math.max(0.5, R * (0.94 - 0.12 * Math.abs(fy)) * prog);
      c.moveTo(cx + rad, cy);
      c.arc(cx, cy, rad, 0, Math.PI * 2, true);
    }
  }

  function spawnCrumbs(b){
    const J = S.jambon;
    for(let i = 0; i < 12; i++){
      J.crumbs.push({
        x: b.x + LP.rand(-26, 30), y: b.y + LP.rand(-70, 70),
        vx: LP.rand(-70, 120), vy: LP.rand(-150, -30),
        rot: LP.rand(0, 6), vr: LP.rand(-7, 7),
        r: LP.rand(2.5, 6), life: LP.rand(0.55, 0.95), max: 0.95,
        col: CRUMB_COLS[Math.floor(Math.random() * CRUMB_COLS.length)]
      });
    }
  }
  function stepCrumbs(dt){
    const J = S.jambon;
    if(!J.crumbs.length) return;
    for(const c of J.crumbs){
      c.vy += 520 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.rot += c.vr * dt; c.life -= dt;
    }
    J.crumbs = J.crumbs.filter(c => c.life > 0);
  }
  function drawEatingCrumbs(){
    const J = S.jambon;
    if(!J.crumbs.length) return;
    ctx.save();
    for(const c of J.crumbs){
      if(c.life <= 0) continue;
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, c.life / (c.max * 0.6)));
      ctx.translate(c.x, c.y); ctx.rotate(c.rot);
      ctx.fillStyle = c.col;
      rr(ctx, -c.r, -c.r * 0.7, c.r * 2, c.r * 1.4, c.r * 0.5); ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }
  function drawAllEaten(t){
    ctx.save();
    for(const c of LEFTOVER_CRUMBS){
      ctx.save();
      ctx.globalAlpha = c.a;
      ctx.translate(c.x, c.y + 34); ctx.rotate(c.rot);
      ctx.fillStyle = CRUMB_COLS[Math.floor(c.rot * 10) % CRUMB_COLS.length];
      rr(ctx, -c.r, -c.r * 0.7, c.r * 2, c.r * 1.4, c.r * 0.5); ctx.fill();
      ctx.restore();
    }
    ctx.restore();
    if(S.jambon.doneAt && t - S.jambon.doneAt < 1800){
      const p = (t - S.jambon.doneAt) / 1800;
      ctx.save(); ctx.globalAlpha = 1 - p;
      ctx.font = '44px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for(let k = 0; k < 8; k++){
        const a = k / 8 * Math.PI * 2 + p * 2;
        ctx.fillText('✨', 450 + Math.cos(a) * (130 + p * 170), 420 + Math.sin(a) * (60 + p * 80));
      }
      ctx.restore();
    }
  }

  function drawJambon(t){
    drawTable();
    drawBoard();
    drawSprig(104, 652, false);
    drawSprig(806, 656, true);

    const J = S.jambon;
    const g = breadGeo();

    if(J.eaten >= EAT_TOTAL){
      drawAllEaten(t);
      drawEatingCrumbs();
      return;
    }

    if(J.step === 0 && !J.cut){
      // 아직 안 자른 통 빵
      ctx.save();
      ctx.fillStyle = 'rgba(90,60,30,.16)';
      ellipse(ctx, 450, g.split ? g.bottom - 6 : g.y + g.h - 8, g.w * 0.44, 15); ctx.fill();
      if(g.split){
        if(g.baseIm) ctx.drawImage(g.baseIm, g.x, g.baseTop, g.w, g.baseH);
        if(g.lidIm) ctx.drawImage(g.lidIm, g.x, g.lidRestY, g.w, g.lidH);
      } else if(g.im){
        ctx.drawImage(g.im, g.x, g.y, g.w, g.h);
      }
      ctx.restore();

      // 자르기 가이드 (점선 + 움직이는 칼)
      const pulse = 0.55 + 0.45 * Math.sin(t / 220);
      ctx.save();
      ctx.strokeStyle = 'rgba(62,111,158,' + (0.55 + 0.35 * pulse).toFixed(2) + ')';
      ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.setLineDash([22, 18]);
      ctx.beginPath(); ctx.moveTo(g.x + 36, g.cut); ctx.lineTo(g.x + g.w - 36, g.cut); ctx.stroke();
      ctx.setLineDash([]);
      const kx = g.x + g.w * 0.22 + (Math.sin(t / 700) * 0.5 + 0.5) * g.w * 0.56;
      ctx.font = '60px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('🔪', kx, g.y - 38 + Math.sin(t / 240) * 6);
      ctx.restore();
    } else {
      drawSandwichTo(sandCtx, t);
      if(J.eaten > 0 && J.bites){
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, W, H);
        for(let k = 0; k < J.eaten && k < J.bites.length; k++){
          let prog = 1;
          if(J.eatAnim && J.eatAnim.k === k && t - J.eatAnim.start < 240){
            prog = easeOut(Math.max(0, (t - J.eatAnim.start) / 240));
          }
          cutBitePath(ctx, J.bites[k], prog);
        }
        ctx.clip();
        ctx.drawImage(sandCanvas, 0, 0);
        ctx.restore();
      } else {
        ctx.drawImage(sandCanvas, 0, 0);
      }
      drawEatingCrumbs();
    }

    // 버터 바르는 가이드
    if(J.step === 1){
      const pulse = 0.5 + 0.5 * Math.sin(t / 260);
      ctx.save();
      ctx.strokeStyle = 'rgba(255,190,60,' + (0.35 + 0.4 * pulse).toFixed(2) + ')';
      ctx.lineWidth = 7; ctx.setLineDash([16, 16]);
      crumbBandPath(ctx, g); ctx.stroke();
      ctx.restore();
    }
    // 재료 올리기 가이드
    if(J.step === 2){
      const pulse = 0.5 + 0.5 * Math.sin(t / 300);
      ctx.save();
      ctx.globalAlpha = 0.35 + 0.3 * pulse;
      ctx.strokeStyle = 'rgba(62,111,158,.8)';
      ctx.lineWidth = 5; ctx.setLineDash([10, 14]); ctx.lineCap = 'round';
      crumbBandPath(ctx, g); ctx.stroke();
      ctx.restore();
      // 콕 가이드 손가락 (한 번씩 살짝)
      if(J.pieces.length === 0){
        ctx.save();
        ctx.font = '44px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.globalAlpha = 0.75 + 0.25 * Math.sin(t / 280);
        const hy = g.split ? g.cut - 58 : g.band.y + g.band.h * 0.52;
        ctx.fillText('👆', 450, hy + Math.sin(t / 320) * 6);
        ctx.restore();
      }
    }
    // 완성 반짝임
    if(J.step === 3 && J.eaten === 0 && J.doneAt && t - J.doneAt < 1600){
      const p = (t - J.doneAt) / 1600; const cyS = g.split ? 350 : 468;
      ctx.save(); ctx.globalAlpha = (1 - p);
      ctx.font = '40px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for(let k = 0; k < 8; k++){
        const a = k / 8 * Math.PI * 2 + p * 2;
        ctx.fillText('✨', 450 + Math.cos(a) * (150 + p * 160), cyS + Math.sin(a) * (88 + p * 86));
      }
      ctx.restore();
    }
  }

  /* ---------- 잠봉뵈르 동작 ---------- */
  function setJambonStep(step){
    S.jambon.step = step;
    updateHint(); updateSteps();
  }
  function cutBread(){
    const J = S.jambon;
    if(J.cut) return;
    J.cut = true;
    LP.sfx.crunch();
    animateLid(1, 460);
    setJambonStep(1);
    const g = breadGeo();
    sparksAt(450, g.cut, 8, ['✨','🥖','💫']);
  }
  function animateLid(to, dur){
    const J = S.jambon;
    J.lidAnim = { from: J.lidT, to: to, start: performance.now(), dur: dur };
  }
  function selectIngredient(id){
    S.jambon.ing = id;
    document.querySelectorAll('#jambon-ingredients .chip').forEach(c => c.classList.toggle('on', c.dataset.ing === id));
    LP.sfx.tick();
    if(S.jambon.step < 2){
      LP.toast(S.jambon.step === 0 ? '먼저 빵을 싹둑 잘라 주세요! 🔪' : '버터를 먼저 슥슥 발라 주세요! 🧈');
    }
  }
  function placePiece(x, y, opts){
    const J = S.jambon;
    if(J.step < 2){
      if(!opts || !opts.quiet) LP.toast(J.step === 0 ? '먼저 빵을 싹둑 잘라 주세요! 🔪' : '버터를 먼저 슥슥 발라 주세요! 🧈');
      return false;
    }
    if(J.step >= 3) return false;
    const g = breadGeo(), pr = placeRect(g);
    if(x < pr.x0 || x > pr.x1 || y < pr.y0 || y > pr.y1){
      if(!opts || !opts.quiet) LP.toast(g.B.name + ' 위를 톡 눌러 주세요! 🥖');
      return false;
    }
    if(J.pieces.length >= 140) return false;
    const pc = { id: J.ing, x: x, y: y, rot: LP.rand(-0.32, 0.32), sc: LP.rand(0.88, 1.1), at: performance.now() };
    J.pieces.push(pc);
    LP.sfx.plop();
    if(J.pieces.length % 3 === 1) sparksAt(x, y, 4, ['✨','💛','🥓','🧀','🍅','🌿','🥒']);
    return true;
  }
  function closeLid(){
    const J = S.jambon;
    if(J.step === 0){ LP.toast('먼저 빵을 싹둑 잘라 주세요! 🔪'); return; }
    if(J.step === 1){ LP.toast('버터를 먼저 슥슥 발라 주세요! 🧈'); return; }
    if(J.step === 2){
      if(J.pieces.length === 0){ LP.toast('재료를 하나 이상 빵 위에 톡톡 올려 주세요! 🥓'); return; }
      const g = breadGeo();
      J.bites = makeBites(g, biteStackH(g));
      animateLid(0, 520);
      J.step = 3;
      J.doneAt = performance.now();
      updateHint(); updateSteps();
      LP.sfx.ding();
      setTimeout(() => { LP.sfx.sparkle(); sparksAt(450, 400, 18, ['✨','💫','⭐','🥖','💛','🌸']); }, 480);
      LP.host.cheer('cafe', '와, 파리지앵 같아!');
    } else {
      LP.sfx.popSoft();
      LP.toast('이미 완성했어요! 😋 냠냠 눌러 보거나 새로 만들어요');
    }
  }
  function yumJambon(){
    const J = S.jambon;
    if(J.step !== 3){ LP.toast('뚜껑을 먼저 닫아 완성해 주세요! 🥖'); return; }
    if(J.eaten >= EAT_TOTAL){
      LP.toast('🎉 다 먹었어! 🔄 새 샌드위치로 또 만들어 볼까? 😋');
      return;
    }
    if(!J.bites){
      const g = breadGeo();
      J.bites = makeBites(g, biteStackH(g));
    }
    const k = J.eaten;
    J.eaten++;
    LP.sfx.nom();
    if(J.eaten >= EAT_TOTAL){
      J.eatAnim = null;
      J.doneAt = performance.now();
      spawnCrumbs({ x: 300, y: 440 });
      showBadge('🎉 다 먹었어! 맛있었어요!', true);
      sparksAt(450, 380, 18, ['🎉','✨','😋','💛','⭐']);
      LP.sfx.ding(); LP.sfx.sparkle();
      updateHint();
      LP.host.cheer('cafe', '냠냠! 정말 잘한다 👏');
    } else {
      J.eatAnim = { k: k, start: performance.now() };
      spawnCrumbs(J.bites[k]);
      sparksAt(450, 380, 5, ['😋','✨','💛']);
      updateHint();
    }
  }
  function resetJambonState(){
    const J = S.jambon;
    J.step = 0; J.cut = false; J.lidT = 0; J.lidAnim = null;
    J.butter = 0; J.pieces = []; J.eaten = 0; J.eatAnim = null; J.crumbs = []; J.doneAt = 0; J.bites = null;
    bctx.clearRect(0, 0, W, H);
    hideBadge();
    setJambonStep(0);
  }
  function newJambon(){
    resetJambonState();
    LP.sfx.popSoft();
  }
  function setBread(key){
    if(!BREADS[key] || S.jambon.bread === key) return;
    S.jambon.bread = key;
    document.querySelectorAll('#jambon-bread .seg-btn').forEach(b => b.classList.toggle('on', b.dataset.bread === key));
    resetJambonState();
    LP.sfx.popSoft();
    LP.toast(key === 'baguette' ? '🥖 바게트로 바꿨어요! 쓱 그어 잘라 보세요' : '🍞 식빵으로 바꿨어요! 쓱 그어 잘라 보세요', 1500);
  }

  function butterStamp(x, y){
    const g = breadGeo();
    bctx.save();
    crumbBandPath(bctx, g); bctx.clip();
    const r = 32;
    const gr = bctx.createRadialGradient(x, y, 2, x, y, r);
    gr.addColorStop(0, 'rgba(255,208,86,0.96)');
    gr.addColorStop(0.65, 'rgba(255,214,102,0.86)');
    gr.addColorStop(1, 'rgba(255,220,120,0)');
    bctx.fillStyle = gr;
    bctx.beginPath(); bctx.arc(x, y, r, 0, Math.PI * 2); bctx.fill();
    bctx.restore();
  }
  function butterCoverage(){
    const g = breadGeo(), b = g.band;
    const x0 = Math.max(0, Math.round(b.x + 8)), y0 = Math.max(0, Math.round(b.y + 6));
    const w = Math.min(W - x0, Math.round(b.w - 16)), h = Math.min(H - y0, Math.round(b.h - 12));
    if(w <= 0 || h <= 0) return 0;
    const img = bctx.getImageData(x0, y0, w, h).data;
    let hit = 0, total = 0;
    for(let y = 2; y < h; y += 4){
      for(let x = 2; x < w; x += 4){
        total++;
        if(img[(y * w + x) * 4 + 3] > 70) hit++;
      }
    }
    return total ? hit / total : 0;
  }
  function checkButterDone(){
    const cov = butterCoverage();
    S.jambon.butter = cov;
    if(S.jambon.step === 1 && cov >= 0.42){
      setJambonStep(2);
      LP.sfx.ding();
      const g = breadGeo();
      sparksAt(450, g.band.y + 12, 10, ['🧈','✨','💛']);
      LP.toast('버터 완성! 이제 재료를 골라 빵 위에 톡톡! 🥓');
      LP.host.greet('cafe');
    }
  }
  function butterMove(p){
    const g = breadGeo(), b = g.band;
    const x = p.x, y = p.y;
    if(x < b.x - 6 || x > b.x + b.w + 6 || y < b.y - 6 || y > b.y + b.h + 6) return;
    if(lastButterPt && Math.hypot(x - lastButterPt.x, y - lastButterPt.y) < 7) return;
    if(lastButterPt){
      const d = Math.hypot(x - lastButterPt.x, y - lastButterPt.y);
      const steps = Math.max(1, Math.floor(d / 10));
      for(let k = 1; k <= steps; k++){
        butterStamp(lastButterPt.x + (x - lastButterPt.x) * k / steps, lastButterPt.y + (y - lastButterPt.y) * k / steps);
      }
    } else {
      butterStamp(x, y);
    }
    lastButterPt = { x, y };
    const now = performance.now();
    if(now - S.lastSlather > 180){ S.lastSlather = now; LP.sfx.slather(); }
  }

  /* =========================================================
     코코아 · 카페라떼
     ========================================================= */
  const CUP = { top: 300, bottom: 606, leftTop: 314, rightTop: 586, leftBot: 332, rightBot: 568 };
  function cupInnerPath(c){
    c.beginPath();
    c.moveTo(326, 306); c.lineTo(574, 306);
    c.lineTo(560, 590);
    c.quadraticCurveTo(558, 600, 542, 600);
    c.lineTo(358, 600);
    c.quadraticCurveTo(342, 600, 340, 590);
    c.closePath();
  }
  function drinkColors(){
    return S.drink.kind === 'cocoa'
      ? { top: '#9a6247', bot: '#6a3d29', surf: '#c99574', stream: '#8a5236' }
      : { top: '#ecd0ab', bot: '#c79a69', surf: '#fbf1e0', stream: '#e2bd93' };
  }
  function drinkSurfaceY(){
    const D = S.drink;
    const f = D.drank ? D.fill * 0.7 : D.fill;
    return (CUP.bottom - 6) - f * ((CUP.bottom - 6) - (CUP.top + 22));
  }
  function drawCupShell(){
    ctx.save();
    ctx.fillStyle = 'rgba(90,60,35,.15)'; ellipse(ctx, 450, 636, 200, 22); ctx.fill();
    ctx.fillStyle = '#fffaf2'; ellipse(ctx, 450, 624, 186, 26); ctx.fill();
    ctx.strokeStyle = 'rgba(150,120,95,.35)'; ctx.lineWidth = 4; ctx.stroke();
    ctx.restore();
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(140,115,100,.35)'; ctx.lineWidth = 30;
    ctx.beginPath(); ctx.moveTo(580, 360); ctx.bezierCurveTo(676, 356, 678, 520, 566, 548); ctx.stroke();
    ctx.strokeStyle = '#fffaf2'; ctx.lineWidth = 22;
    ctx.beginPath(); ctx.moveTo(580, 360); ctx.bezierCurveTo(676, 356, 678, 520, 566, 548); ctx.stroke();
    ctx.restore();
  }
  function drawDrink(t){
    drawTable();
    ctx.save(); ctx.translate(0, -26);
    drawDrinkScene(t);
    ctx.restore();
  }
  function drawDrinkScene(t){
    // 쟁반
    ctx.save();
    ctx.fillStyle = 'rgba(90,60,35,.16)'; ellipse(ctx, 450, 706, 320, 28); ctx.fill();
    const tg = ctx.createLinearGradient(0, 610, 0, 720);
    tg.addColorStop(0, '#e2b47c'); tg.addColorStop(1, '#cf9a5e');
    ctx.fillStyle = tg; rr(ctx, 112, 614, 676, 100, 34); ctx.fill();
    ctx.strokeStyle = 'rgba(150,100,52,.35)'; ctx.lineWidth = 4; ctx.stroke();
    ctx.restore();

    drawCupShell();

    const D = S.drink, col = drinkColors();
    const surfY = drinkSurfaceY();
    const creamTopY = D.creamTop > 0 ? Math.min(D.creamTop, surfY - 20) : surfY;
    const fillEff = D.drank ? D.fill * 0.7 : D.fill;

    // 컵 안 유리
    ctx.save();
    cupInnerPath(ctx);
    ctx.fillStyle = 'rgba(255,255,255,.62)'; ctx.fill();
    ctx.clip();
    if(fillEff > 0.002){
      const g = ctx.createLinearGradient(0, surfY, 0, CUP.bottom);
      g.addColorStop(0, col.top); g.addColorStop(1, col.bot);
      ctx.fillStyle = g;
      ctx.fillRect(300, surfY, 300, CUP.bottom - surfY + 10);
      ctx.fillStyle = col.surf;
      const wob = D.pouring ? Math.sin(t / 90) * 4 : Math.sin(t / 420) * 1.5;
      ctx.beginPath();
      ctx.moveTo(300, surfY + 2);
      for(let x = 300; x <= 600; x += 20){
        ctx.lineTo(x, surfY + Math.sin(x / 34 + t / 130) * 3 + wob);
      }
      ctx.lineTo(600, surfY + 16);
      ctx.lineTo(300, surfY + 16);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.28)';
      ellipse(ctx, 410 + Math.sin(t / 300) * 8, surfY + 5, 42, 5); ctx.fill();
    }
    ctx.restore();

    // 유리 광택
    ctx.save();
    cupInnerPath(ctx); ctx.clip();
    ctx.fillStyle = 'rgba(255,255,255,.34)';
    rr(ctx, 344, 320, 20, 262, 10); ctx.fill();
    rr(ctx, 372, 320, 8, 240, 4); ctx.fill();
    ctx.restore();
    // 컵 테두리
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(314, 300); ctx.lineTo(586, 300);
    ctx.lineTo(568, 590);
    ctx.quadraticCurveTo(566, 616, 540, 616);
    ctx.lineTo(360, 616);
    ctx.quadraticCurveTo(334, 616, 332, 590);
    ctx.closePath();
    ctx.strokeStyle = 'rgba(130,105,90,.42)'; ctx.lineWidth = 5; ctx.lineJoin = 'round'; ctx.stroke();
    ctx.fillStyle = '#fffaf2'; ellipse(ctx, 450, 300, 136, 16); ctx.fill();
    ctx.strokeStyle = 'rgba(130,105,90,.42)'; ctx.lineWidth = 4; ctx.stroke();
    ctx.fillStyle = 'rgba(190,170,150,.35)'; ellipse(ctx, 450, 302, 118, 11); ctx.fill();
    ctx.restore();
    // 컵 앞 하트
    ctx.save();
    ctx.translate(450, 520);
    ctx.fillStyle = 'rgba(232,138,165,.85)';
    ctx.beginPath();
    ctx.moveTo(0, 14);
    ctx.bezierCurveTo(-26, -6, -16, -24, 0, -12);
    ctx.bezierCurveTo(16, -24, 26, -6, 0, 14);
    ctx.fill();
    ctx.restore();

    // 따르는 물줄기
    if(D.pouring && D.fill < 1){
      ctx.save();
      ctx.strokeStyle = col.stream; ctx.lineWidth = 18; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(450, 24);
      for(let y = 24; y <= surfY; y += 22){
        ctx.lineTo(450 + Math.sin(y / 26 + t / 70) * 5, y);
      }
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(444, 30);
      for(let y = 30; y <= surfY; y += 22){ ctx.lineTo(444 + Math.sin(y / 26 + t / 70) * 5, y); }
      ctx.stroke();
      ctx.fillStyle = col.surf;
      ellipse(ctx, 450, surfY + 2, 34 + Math.sin(t / 80) * 5, 9); ctx.fill();
      ctx.restore();
    }

    // 손가락으로 자유롭게 짠 휘핑크림 (컵 밖·위·옆 어디든! 입체 그림자)
    if(D.creamPainted){
      ctx.save();
      ctx.shadowColor = 'rgba(110,72,45,.34)';
      ctx.shadowBlur = 12; ctx.shadowOffsetY = 7;
      ctx.drawImage(creamCanvas, 0, 0);
      ctx.restore();
    }
    // 지금 짜는 중 표시 (짤주머니 끝)
    if(S.whipMode && drag && drag.whip && whipLast){
      ctx.save();
      ctx.font = '40px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('🍦', whipLast.x + 6, whipLast.y - 30);
      ctx.restore();
    }

    // 토핑: 마시멜로 (콕콕 톡톡 — 원하는 만큼!)
    if(D.marsh.length) drawMarshmallows(ctx, t);

    // 토핑: 시나몬 가루 (쓱쓱 뿌린 레이어)
    ctx.drawImage(cinnaCanvas, 0, 0);
    // 떨어지는 중인 시나몬 가루
    if(D.cinnaFx.length){
      ctx.save();
      for(const f of D.cinnaFx){
        ctx.fillStyle = f.col;
        ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }

    // 빨대 (마시면 톡! 꽂힘)
    if(D.drank) drawStraw(t);

    // 김이 모락모락
    if(D.fill > 0.5 && !D.drank){
      ctx.save();
      ctx.lineCap = 'round';
      for(let k = 0; k < 3; k++){
        const bx = 420 + k * 30;
        const topY = Math.min(creamTopY, surfY) - 26;
        ctx.strokeStyle = 'rgba(255,255,255,' + (0.42 + 0.18 * Math.sin(t / 400 + k)).toFixed(2) + ')';
        ctx.lineWidth = 9;
        ctx.beginPath();
        ctx.moveTo(bx, topY);
        for(let y = topY; y >= topY - 90; y -= 15){
          ctx.lineTo(bx + Math.sin(y / 18 + t / 320 + k) * 12, y);
        }
        ctx.stroke();
      }
      ctx.restore();
    }
    // 마시기 반짝임
    if(D.drank && D.drankAt && t - D.drankAt < 1800){
      const p = Math.min(1, (t - D.drankAt) / 1800);
      ctx.save(); ctx.globalAlpha = 1 - p;
      ctx.font = '42px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for(let k = 0; k < 7; k++){
        const a = k / 7 * Math.PI * 2 + p * 2;
        ctx.fillText('✨', 450 + Math.cos(a) * (130 + p * 150), 420 + Math.sin(a) * (80 + p * 90));
      }
      ctx.restore();
    }
  }

  function drawMarshmallows(c, t){
    const D = S.drink;
    for(const m of D.marsh){
      const dt = t - m.at;
      const bump = dt >= 0 && dt < 280 ? Math.sin(dt / 280 * Math.PI) * 0.24 : 0;
      c.save();
      c.translate(m.x, m.y - bump * 10);
      c.rotate(m.rot);
      c.scale(m.sc * (1 + bump), m.sc * (1 + bump));
      c.fillStyle = 'rgba(120,80,50,.16)'; rr(c, -19, -8, 42, 28, 9); c.fill();
      const g = c.createLinearGradient(0, -14, 0, 14);
      g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#f9dde3');
      c.fillStyle = g; rr(c, -21, -14, 42, 28, 10); c.fill();
      c.strokeStyle = 'rgba(222,168,180,.7)'; c.lineWidth = 2.6; c.stroke();
      c.fillStyle = 'rgba(255,255,255,.95)'; rr(c, -15, -10, 14, 6, 3); c.fill();
      c.fillStyle = 'rgba(255,214,224,.75)'; rr(c, 4, 3, 10, 5, 2.5); c.fill();
      c.restore();
    }
  }

  function drawStraw(t){
    const D = S.drink;
    const p = LP.clamp((t - D.drankAt) / 420, 0, 1);
    const e = 1 - Math.pow(1 - p, 3);
    const surfY = drinkSurfaceY();
    const bx = 505, by = surfY + 42, tx = 592, ty = 96;
    ctx.save();
    ctx.translate(bx, by - (1 - e) * 30);
    ctx.rotate((1 - e) * 0.32);
    ctx.translate(-bx, -by);
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(120,80,90,.55)'; ctx.lineWidth = 26;
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(tx, ty); ctx.stroke();
    ctx.strokeStyle = '#fffdf8'; ctx.lineWidth = 21;
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(tx, ty); ctx.stroke();
    ctx.strokeStyle = '#ef8fae'; ctx.lineWidth = 21; ctx.setLineDash([15, 21]);
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(tx, ty); ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(bx - 6, by - 6); ctx.lineTo(tx - 6, ty - 6); ctx.stroke();
    // 빨대 입구
    ctx.save();
    ctx.translate(tx, ty);
    ctx.rotate(Math.atan2(ty - by, tx - bx) + Math.PI / 2);
    ctx.fillStyle = '#fffdf8'; ellipse(ctx, 0, 0, 12, 6); ctx.fill();
    ctx.strokeStyle = 'rgba(120,80,90,.55)'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = 'rgba(180,140,150,.55)'; ellipse(ctx, 0, 0, 7, 3.2); ctx.fill();
    ctx.restore();
    ctx.restore();
    // "탁!" 톡 튀는 글자
    if(p < 0.9 && t - D.drankAt < 520){
      const a = 1 - Math.min(1, (t - D.drankAt) / 520);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.font = '700 46px Jua, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = '#d1587a'; ctx.strokeStyle = '#fffdf8'; ctx.lineWidth = 8; ctx.lineJoin = 'round';
      const yy = surfY - 20 - (t - D.drankAt) / 16;
      ctx.strokeText('탁!', 430, yy); ctx.fillText('탁!', 430, yy);
      ctx.restore();
    }
  }

  /* ---------- 휘핑크림: 컵 위 아무 곳이나 자유롭게 (넘쳐도 OK!) ---------- */
  const WHIP = { r: 34, doneCov: 0.42 };

  function creamStamp(x, y, r){
    const r2 = r * LP.rand(0.86, 1.14);
    creamCtx.save();
    const sg = creamCtx.createRadialGradient(x, y + r2 * 0.24, r2 * 0.12, x, y + r2 * 0.2, r2 * 1.06);
    sg.addColorStop(0, 'rgba(118,78,50,.24)'); sg.addColorStop(1, 'rgba(118,78,50,0)');
    creamCtx.fillStyle = sg;
    creamCtx.beginPath(); creamCtx.ellipse(x, y + r2 * 0.22, r2 * 1.02, r2 * 0.9, 0, 0, Math.PI * 2); creamCtx.fill();
    const g = creamCtx.createRadialGradient(x - r2 * 0.3, y - r2 * 0.34, r2 * 0.05, x, y, r2);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.66, 'rgba(255,251,244,1)');
    g.addColorStop(0.9, 'rgba(247,233,222,.97)');
    g.addColorStop(1, 'rgba(240,222,208,0)');
    creamCtx.fillStyle = g;
    creamCtx.beginPath(); creamCtx.arc(x, y, r2, 0, Math.PI * 2); creamCtx.fill();
    creamCtx.fillStyle = 'rgba(255,255,255,.92)';
    creamCtx.beginPath();
    creamCtx.ellipse(x - r2 * 0.28, y - r2 * 0.34, r2 * 0.32, r2 * 0.19, LP.rand(-0.95, -0.45), 0, Math.PI * 2);
    creamCtx.fill();
    creamCtx.restore();
  }
  function whipCoverage(){
    const surfY = drinkSurfaceY();
    const cx = 450, cy = Math.min(surfY - 46, 430), rx = 152, ry = 98;
    const x0 = Math.max(0, Math.round(cx - rx)), x1 = Math.min(W - 1, Math.round(cx + rx));
    const y0 = Math.max(0, Math.round(cy - ry)), y1 = Math.min(H - 1, Math.round(cy + ry));
    const w = x1 - x0 + 1, h = y1 - y0 + 1;
    if(w <= 0 || h <= 0) return { cov: 0, topY: 0 };
    const d = creamCtx.getImageData(x0, y0, w, h).data;
    let hit = 0, total = 0, topY = 0;
    for(let yy = 0; yy < h; yy += 4){
      for(let xx = 0; xx < w; xx += 4){
        const ax = x0 + xx, ay = y0 + yy;
        const dx = (ax - cx) / rx, dy = (ay - cy) / ry;
        if(dx * dx + dy * dy <= 1){
          total++;
          if(d[(yy * w + xx) * 4 + 3] > 110){ hit++; if(topY === 0 || ay < topY) topY = ay; }
        }
      }
    }
    return { cov: total ? hit / total : 0, topY: topY };
  }
  function checkCream(){
    const D = S.drink;
    const r = whipCoverage();
    D.cream = LP.clamp(r.cov, 0, 1);
    if(r.topY) D.creamTop = r.topY;
    if(!D.whipped && D.cream >= WHIP.doneCov){
      D.whipped = true;
      if(D.step < 2){ D.step = 2; }
      LP.sfx.ding();
      sparksAt(450, 210, 10, ['🍦','✨','💫']);
      updateSteps(); updateHint();
      LP.toast('🍦 휘핑크림 완성! 이제 토핑을 톡톡 올려 보세요 🍬');
      LP.host.cheer('cafe', '와, 파리지앵 같아!');
    }
  }
  function paintWhip(p){
    const x = LP.clamp(p.x, 10, W - 10), y = LP.clamp(p.y, 10, H - 10);
    if(whipLast){
      const dist = Math.hypot(x - whipLast.x, y - whipLast.y);
      if(dist < 22) return;
      const steps = Math.max(1, Math.floor(dist / 24));
      for(let k = 1; k <= steps; k++){
        creamStamp(whipLast.x + (x - whipLast.x) * k / steps, whipLast.y + (y - whipLast.y) * k / steps, WHIP.r);
      }
    } else {
      creamStamp(x, y, WHIP.r);
    }
    // 가끔 튀는 크림 방울 (넘침·스플래터)
    if(Math.random() < 0.18){
      const n = 1 + Math.floor(Math.random() * 2);
      for(let i = 0; i < n; i++){
        const a = Math.random() * Math.PI * 2, dd = WHIP.r * (0.95 + Math.random() * 0.9);
        creamStamp(LP.clamp(x + Math.cos(a) * dd, 6, W - 6), LP.clamp(y + Math.sin(a) * dd, 6, H - 6), WHIP.r * (0.34 + Math.random() * 0.24));
      }
    }
    whipLast = { x: x, y: y };
    S.drink.creamPainted = true;
    const now = performance.now();
    if(now - lastCreamCheck > 120){ lastCreamCheck = now; checkCream(); }
    if(now - S.lastSquirt > 105){ S.lastSquirt = now; LP.sfx.squirt(); }
  }

  function syncWhipUI(){
    const btn = LP.$('drink-whip');
    if(btn){
      btn.classList.toggle('active', S.whipMode);
      btn.setAttribute('aria-pressed', String(S.whipMode));
    }
  }
  function toggleWhipMode(){
    const D = S.drink;
    if(D.whipped){
      LP.toast('🍦 휘핑크림 완성! 이제 토핑을 톡톡 올려 보세요 🍬');
      return;
    }
    if(D.fill < 0.999){
      LP.toast('먼저 컵에 가득 따라 주세요! 🫗');
      return;
    }
    S.whipMode = !S.whipMode;
    if(S.whipMode){ S.topping = null; syncToppingUI(); }
    whipLast = null;
    syncWhipUI();
    LP.sfx.popSoft();
    if(S.whipMode) LP.toast('🍦 컵 위 아무 곳이나 뱅글뱅글 짜 보세요! 넘쳐도 돼요 😆', 1900);
  }
  function exitWhipMode(){
    if(!S.whipMode) return;
    S.whipMode = false; whipLast = null;
    syncWhipUI();
  }

  /* ---------- 토핑 도구 (마시멜로 콕콕 / 시나몬 사르르) ---------- */
  function syncToppingUI(){
    document.querySelectorAll('#drink-toppings .chip').forEach(c => c.classList.toggle('on', S.topping === c.dataset.topping));
  }
  function setTopping(kind){
    const D = S.drink;
    if(S.topping === kind){
      S.topping = null; syncToppingUI(); LP.sfx.popSoft();
      return;
    }
    if(!D.whipped && D.cream < 0.2){
      LP.toast('휘핑크림을 먼저 짜 올려 주세요! 🍦');
      return;
    }
    S.topping = kind;
    exitWhipMode();
    syncToppingUI();
    LP.sfx.popSoft();
    LP.toast(kind === 'marsh' ? '🍬 컵 위를 콕콕 누르면 마시멜로가 톡! 꾹 끌어도 돼요' : '✨ 컵 위를 쓱쓱 문지르면 시나몬 가루가 사르르~', 2000);
  }
  function placeMarsh(x, y){
    const D = S.drink;
    if(D.marsh.length >= 240) return;
    if(y < 24 || y > 604 || x < 16 || x > W - 16){
      LP.toast('컵 위를 콕 눌러 주세요! 🍬');
      return;
    }
    const m = { x: x, y: y, rot: LP.rand(-0.55, 0.55), sc: LP.rand(0.86, 1.12), at: performance.now() };
    D.marsh.push(m);
    D.marshAt = m.at;
    LP.sfx.tok();
    if(D.marsh.length % 2 === 1) sparksAt(x, y, 4, ['🍬','✨']);
    if(D.marsh.length === 1) LP.toast('🍬 마시멜로 톡! 콕콕 눌러 원하는 만큼 쌓아 보세요', 1600);
    if(D.step < 2){ D.step = 2; updateSteps(); updateHint(); }
  }
  function stampCinnaSpeck(x, y){
    if(x < 2 || y < 2 || x > W - 2 || y > H - 2) return;
    cinnaCtx.fillStyle = LP.pick(['rgba(136,86,48,.80)','rgba(154,100,56,.76)','rgba(112,68,36,.82)']);
    cinnaCtx.beginPath();
    cinnaCtx.arc(x, y, LP.rand(1.2, 2.8), 0, Math.PI * 2);
    cinnaCtx.fill();
  }
  function cinnaShower(x, y){
    const D = S.drink;
    D.cinna++;
    for(let i = 0; i < 14; i++){
      const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random());
      stampCinnaSpeck(x + Math.cos(a) * r * 76, y + Math.sin(a) * r * 46);
    }
    for(let i = 0; i < 9; i++){
      D.cinnaFx.push({
        x: LP.clamp(x + LP.rand(-64, 64), 4, W - 4), y: LP.clamp(y - LP.rand(40, 120), 4, H - 10),
        vx: LP.rand(-10, 10), vy: LP.rand(150, 300),
        r: LP.rand(1.4, 2.9), col: LP.pick(['rgba(136,86,48,.82)','rgba(154,100,56,.78)','rgba(110,68,38,.8)']),
        targetY: LP.clamp(y + LP.rand(-26, 30), 6, H - 6), life: 0.6
      });
    }
    const now = performance.now();
    if(now - S.lastShake > 170){ S.lastShake = now; LP.sfx.shake(); }
    if(D.cinna === 1) LP.toast('✨ 시나몬 가루가 사르르~ 쓱쓱 문질러 더 뿌려 보세요', 1600);
    if(D.step < 2){ D.step = 2; updateSteps(); updateHint(); }
  }

  /* ---------- 코코아 동작 ---------- */
  function startPour(){
    const D = S.drink;
    if(D.fill >= 0.999){
      LP.toast(D.done ? '이미 완성한 컵이에요! 🔄 새 컵을 눌러 보세요' : '컵이 벌써 가득 찼어요! 😊');
      return;
    }
    S.pourHeld = true;
    S.drink.pouring = true;
    if(!S.pourLoop) S.pourLoop = LP.sfx.pourLoop();
  }
  function stopPour(){
    S.pourHeld = false;
    S.drink.pouring = false;
    if(S.pourLoop){ S.pourLoop.stop(); S.pourLoop = null; }
  }
  // 🔇 v3.2 — 소리 OFF·앱 숨김·종료 시 따르기 루프까지 즉시 정지
  if(LP.sound && LP.sound.addStopper) LP.sound.addStopper(stopPour);
  function finishDrink(){
    const D = S.drink;
    if(D.done){ // 마셔 보기: 빨대 탁! + 쪽쪽쪽 + 꿀꺽꿀꺽 ASMR
      D.drank = true; D.drankAt = performance.now();
      LP.sfx.drinkAsmr();
      sparksAt(450, 330, 9, ['😋','🥤','✨','💛','💫']);
      LP.host.cheer('cafe', '쪽쪽쪽! 꿀꺽꿀꺽~ 정말 잘한다 👏');
      return;
    }
    if(D.fill < 0.999){ LP.toast('컵에 가득 따라 주세요! 🫗'); return; }
    if(!D.whipped){ LP.toast('🍦 휘핑 짜기로 휘핑크림을 짜 올려 주세요!'); return; }
    D.done = true; D.step = 3; D.doneAt = performance.now();
    exitWhipMode();
    S.topping = null; syncToppingUI();
    updateSteps(); updateHint();
    LP.sfx.ding(); LP.sfx.sparkle();
    sparksAt(450, 360, 18, ['✨','💫','⭐','☕','🍬']);
    LP.host.cheer('cafe', '정말 잘한다 👏');
  }
  function newDrink(){
    stopPour();
    exitWhipMode();
    S.topping = null; syncToppingUI();
    if(creamCtx) creamCtx.clearRect(0, 0, W, H);
    if(cinnaCtx) cinnaCtx.clearRect(0, 0, W, H);
    S.drink = { step: 0, kind: S.drink.kind, fill: 0, cream: 0, whipped: false, creamPainted: false, creamTop: 0, marsh: [], marshAt: -1, cinna: 0, cinnaFx: [], done: false, doneAt: 0, drank: false, drankAt: 0, pouring: false };
    whipLast = null;
    hideBadge();
    updateHint(); updateSteps();
    LP.sfx.popSoft();
  }
  function setDrinkKind(kind){
    S.drink.kind = kind;
    document.querySelectorAll('#drink-kind .seg-btn').forEach(b => b.classList.toggle('on', b.dataset.kind === kind));
    LP.sfx.popSoft();
  }

  /* =========================================================
     UI 상태 (힌트 · 단계 · 배지 · 반짝)
     ========================================================= */
  function updateHint(){
    if(S.tab === 'jambon'){
      const J = S.jambon;
      let h = J_HINTS[J.step];
      if(J.step === 0) h = '🔪 ' + BREADS[J.bread].name + ' 위를 콕- 하고 옆으로 쓱 그어 잘라 보세요!';
      hints.jambon.textContent = (J.step === 3 && J.eaten >= EAT_TOTAL) ? J_HINT_EATEN : h;
    } else {
      hints.drink.textContent = D_HINTS[S.drink.step];
    }
    const pourBtn = LP.$('drink-pour'), whipBtn = LP.$('drink-whip');
    if(pourBtn) pourBtn.classList.toggle('ready', S.tab === 'drink' && S.drink.fill < 0.999 && S.drink.step === 0);
    if(whipBtn) whipBtn.classList.toggle('ready', S.tab === 'drink' && S.drink.fill >= 0.999 && !S.drink.whipped && S.drink.cream < 0.1);
    const lidBtn = LP.$('jambon-lid');
    if(lidBtn) lidBtn.classList.toggle('pulse', S.tab === 'jambon' && S.jambon.step === 2 && S.jambon.pieces.length > 0);
  }
  function updateSteps(){
    const isJ = S.tab === 'jambon';
    const labels = isJ ? J_LABELS : D_LABELS;
    const cur = isJ ? S.jambon.step : S.drink.step;
    stepEls.forEach((el, i) => {
      el.textContent = labels[i];
      el.classList.toggle('on', i === cur);
      el.classList.toggle('done', i < cur);
    });
  }
  function showBadge(text, long){
    if(!badgeEl) return;
    badgeEl.textContent = text;
    badgeEl.classList.toggle('long', !!long);
    badgeEl.hidden = false;
    badgeEl.style.animation = 'none';
    void badgeEl.offsetWidth;
    badgeEl.style.animation = '';
  }
  function hideBadge(){ if(badgeEl) badgeEl.hidden = true; }
  function sparksAt(cx, cy, n, emojis){
    if(!fxEl || !stageCard) return;
    const r = stageCard.getBoundingClientRect();
    const x = cx / W * r.width, y = cy / H * r.height;
    LP.sparks(fxEl, x, y, n, emojis);
  }

  /* =========================================================
     포인터 상호작용 (캔버스)
     ========================================================= */
  function toCanvas(e){
    const r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height, px: e.clientX - r.left, py: e.clientY - r.top };
  }
  function moveCursor(p, show, emoji){
    if(!cursorEl) return;
    if(!show){ cursorEl.hidden = true; return; }
    cursorEl.hidden = false;
    cursorEl.textContent = emoji || '🔪';
    cursorEl.style.left = p.px + 'px';
    cursorEl.style.top = p.py + 'px';
  }
  function onDown(e){
    if(e.pointerType === 'mouse' && e.button !== 0) return;
    const p = toCanvas(e);
    try{ canvas.setPointerCapture(e.pointerId); }catch(err){}
    if(S.tab === 'jambon'){
      const J = S.jambon, g = breadGeo();
      if(J.step === 0 && !J.cut){
        drag = { cut: true, minX: p.x, maxX: p.x, inBand: p.y > g.y - 40 && p.y < g.y + g.h + 50 };
        moveCursor(p, true, '🔪');
      } else if(J.step === 1){
        drag = { butter: true };
        lastButterPt = null;
        butterMove(p);
        moveCursor(p, true, '🧈');
      } else if(J.step === 2){
        drag = { ing: true, lastX: p.x, lastY: p.y };
        placePiece(p.x, p.y);
        moveCursor(p, true, '👆');
      } else if(J.step === 3){
        // 냠냠: 완성 상태에서 샌드위치 톡톡
        if(p.x > g.x - 20 && p.x < g.x + g.w + 20 && p.y > g.y - 90 && p.y < g.y + g.h + 40){
          yumJambon();
        }
      }
    } else {
      const D = S.drink;
      if(S.whipMode){
        if(D.fill < 0.999){ LP.toast('먼저 컵에 가득 따라 주세요! 🫗'); return; }
        drag = { whip: true };
        whipLast = null;
        LP.sound.ensure();
        paintWhip(p);
        moveCursor(p, true, '🍦');
        return;
      }
      if(S.topping === 'marsh'){
        if(!D.whipped && D.cream < 0.2){ LP.toast('휘핑크림을 먼저 짜 올려 주세요! 🍦'); return; }
        drag = { marsh: true, lastX: p.x, lastY: p.y };
        placeMarsh(p.x, p.y);
        moveCursor(p, true, '🍬');
        return;
      }
      if(S.topping === 'cinna'){
        if(!D.whipped && D.cream < 0.2){ LP.toast('휘핑크림을 먼저 짜 올려 주세요! 🍦'); return; }
        drag = { cinna: true, lastX: p.x, lastY: p.y };
        cinnaShower(p.x, p.y);
        moveCursor(p, true, '✨');
        return;
      }
      if(D.done && p.x > 300 && p.x < 600 && p.y > 240 && p.y < 620){
        finishDrink();
      }
    }
  }
  function onMove(e){
    if(!drag) return;
    const p = toCanvas(e);
    if(S.tab === 'jambon'){
      const J = S.jambon;
      if(drag.cut){
        moveCursor(p, true, '🔪');
        const g = breadGeo();
        if(p.y > g.y - 40 && p.y < g.y + g.h + 50){
          drag.minX = Math.min(drag.minX, p.x);
          drag.maxX = Math.max(drag.maxX, p.x);
        }
      } else if(drag.butter){
        moveCursor(p, true, '🧈');
        butterMove(p);
      } else if(drag.ing){
        moveCursor(p, true, '👆');
        const d = Math.hypot(p.x - drag.lastX, p.y - drag.lastY);
        if(d >= 54){
          drag.lastX = p.x; drag.lastY = p.y;
          placePiece(p.x, p.y, { quiet: true });
        }
      }
    } else if(drag.whip){
      moveCursor(p, true, '🍦');
      paintWhip(p);
    } else if(drag.marsh){
      moveCursor(p, true, '🍬');
      const d = Math.hypot(p.x - drag.lastX, p.y - drag.lastY);
      if(d >= 46){
        drag.lastX = p.x; drag.lastY = p.y;
        placeMarsh(p.x, p.y);
      }
    } else if(drag.cinna){
      moveCursor(p, true, '✨');
      const d = Math.hypot(p.x - drag.lastX, p.y - drag.lastY);
      if(d >= 20){
        drag.lastX = p.x; drag.lastY = p.y;
        cinnaShower(p.x, p.y);
      }
    }
  }
  function onUp(e){
    if(!drag) return;
    if(S.tab === 'jambon'){
      if(drag.cut){
        const g = breadGeo();
        if(drag.maxX - drag.minX >= g.w * 0.3) cutBread();
      } else if(drag.butter){
        checkButterDone();
      }
    } else if(drag.whip){
      checkCream();
      if(S.drink.whipped) exitWhipMode();
      whipLast = null;
    }
    drag = null;
    moveCursor({ px: 0, py: 0 }, false);
    lastButterPt = null;
  }

  /* =========================================================
     루프 & 업데이트
     ========================================================= */
  function update(dt, now){
    const J = S.jambon, D = S.drink;
    if(J.lidAnim){
      const a = J.lidAnim;
      const k = Math.min(1, (now - a.start) / a.dur);
      J.lidT = a.from + (a.to - a.from) * easeOut(k);
      if(k >= 1){ J.lidT = a.to; J.lidAnim = null; }
    }
    if(S.tab === 'drink'){
      if(S.pourHeld){
        D.fill = Math.min(1, D.fill + dt * 0.52);
        if(D.fill >= 1){
          D.fill = 1;
          stopPour();
          if(D.step === 0){ D.step = 1; }
          LP.sfx.ding();
          sparksAt(450, 320, 8, ['✨','💧','💫']);
          updateSteps(); updateHint();
        }
      }
      if(D.cinnaFx.length){
        for(const f of D.cinnaFx){ f.x += f.vx * dt; f.y += f.vy * dt; f.life -= dt; }
        for(let i = D.cinnaFx.length - 1; i >= 0; i--){
          const f = D.cinnaFx[i];
          if(f.y >= f.targetY || f.life <= 0){ stampCinnaSpeck(f.x, f.targetY); D.cinnaFx.splice(i, 1); }
        }
      }
    }
    if(J.crumbs.length) stepCrumbs(dt);
  }
  function render(now){
    ctx.clearRect(0, 0, W, H);
    if(S.tab === 'jambon') drawJambon(now);
    else drawDrink(now);
  }
  function loop(now){
    if(!active) return;
    const dt = Math.min(0.05, Math.max(0, (now - lastNow) / 1000));
    lastNow = now;
    update(dt, now);
    render(now);
    rafId = requestAnimationFrame(loop);
  }

  /* =========================================================
     탭 전환 · 바인딩
     ========================================================= */
  function setTab(tab){
    if(S.tab === tab) return;
    stopPour(); exitWhipMode();
    S.topping = null; syncToppingUI();
    S.tab = tab;
    document.querySelectorAll('#cafe-tabs .tab').forEach(b => b.classList.toggle('on', b.dataset.cafeTab === tab));
    LP.$('cafe-jambon-panel').hidden = tab !== 'jambon';
    LP.$('cafe-drink-panel').hidden = tab !== 'drink';
    hideBadge();
    updateHint(); updateSteps();
    LP.sfx.popSoft();
  }

  function bindHold(el, onStart, onEnd){
    let holding = false, pid = null;
    const start = (e) => {
      if(holding) return;
      if(e.pointerType === 'mouse' && e.button !== 0) return;
      if(e.cancelable) e.preventDefault();
      holding = true; pid = (e.pointerId == null) ? 'kb' : e.pointerId;
      try{ el.setPointerCapture(pid); }catch(err){}
      el.classList.add('holding');
      try{ onStart(); }catch(err){ console.error(err); }
    };
    const end = (e) => {
      if(!holding) return;
      const p = (e && e.pointerId == null) ? 'kb' : (e ? e.pointerId : null);
      if(p !== null && p !== pid) return;
      holding = false; pid = null;
      el.classList.remove('holding');
      try{ onEnd(); }catch(err){ console.error(err); }
    };
    el.addEventListener('pointerdown', start);
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
    el.addEventListener('lostpointercapture', end);
    el.addEventListener('contextmenu', e => e.preventDefault());
    el.addEventListener('keydown', e => { if((e.key === ' ' || e.key === 'Enter') && !holding){ start(e); } });
    el.addEventListener('keyup', e => { if(e.key === ' ' || e.key === 'Enter'){ end(e); } });
  }

  function init(){
    canvas = LP.$('cafe-canvas');
    if(!canvas) return;
    ctx = canvas.getContext('2d');
    butterCanvas = document.createElement('canvas');
    butterCanvas.width = W; butterCanvas.height = H;
    bctx = butterCanvas.getContext('2d');
    sandCanvas = document.createElement('canvas');
    sandCanvas.width = W; sandCanvas.height = H;
    sandCtx = sandCanvas.getContext('2d');
    creamCanvas = document.createElement('canvas');
    creamCanvas.width = W; creamCanvas.height = H;
    creamCtx = creamCanvas.getContext('2d');
    cinnaCanvas = document.createElement('canvas');
    cinnaCanvas.width = W; cinnaCanvas.height = H;
    cinnaCtx = cinnaCanvas.getContext('2d');
    stageCard = LP.$('cafe-stage-card');
    cursorEl = LP.$('cafe-cursor');
    badgeEl = LP.$('cafe-badge');
    fxEl = LP.$('cafe-fx');
    hints.jambon = LP.$('jambon-hint');
    hints.drink = LP.$('drink-hint');
    stepsBox = LP.$('cafe-steps');
    stepEls = Array.from(stepsBox.querySelectorAll('.step-chip'));

    // 새 수채화 에셋 불러오기 (도마 · 바게트 · 식빵 윗빵/아랫빵)
    LP.loadImg('assets/board.webp').then(im => { imgs.board = im; }).catch(() => {});
    LP.loadImg('assets/bread-baguette.webp').then(im => { imgs.baguette = im; }).catch(() => {});
    LP.loadImg('assets/bread-shokupan-lid.webp').then(im => { imgs.shokupanLid = im; }).catch(() => {});
    LP.loadImg('assets/bread-shokupan-base.webp').then(im => { imgs.shokupanBase = im; }).catch(() => {});

    document.querySelectorAll('#cafe-tabs .tab').forEach(b => LP.tap(b, () => setTab(b.dataset.cafeTab)));
    document.querySelectorAll('#jambon-bread .seg-btn').forEach(b => LP.tap(b, () => setBread(b.dataset.bread)));
    document.querySelectorAll('#jambon-ingredients .chip').forEach(b => LP.tap(b, () => selectIngredient(b.dataset.ing)));
    LP.tap(LP.$('jambon-lid'), closeLid);
    LP.tap(LP.$('jambon-yum'), yumJambon);
    LP.tap(LP.$('jambon-new'), newJambon);

    document.querySelectorAll('#drink-kind .seg-btn').forEach(b => LP.tap(b, () => setDrinkKind(b.dataset.kind)));
    bindHold(LP.$('drink-pour'), startPour, stopPour);
    LP.tap(LP.$('drink-whip'), toggleWhipMode);
    document.querySelectorAll('#drink-toppings .chip').forEach(b => LP.tap(b, () => setTopping(b.dataset.topping)));
    LP.tap(LP.$('drink-done'), finishDrink);
    LP.tap(LP.$('drink-new'), newDrink);

    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointercancel', onUp);
    canvas.addEventListener('contextmenu', e => e.preventDefault());
    canvas.addEventListener('touchmove', e => e.preventDefault(), { passive: false });

    updateHint(); updateSteps();
  }

  LP.rooms.cafe = {
    enter(){
      active = true;
      lastNow = performance.now();
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(loop);
    },
    leave(){
      active = false;
      cancelAnimationFrame(rafId);
      stopPour(); exitWhipMode();
    },
    state: S,
    debug: { cutBread, closeLid, newJambon, yumJambon, finishDrink, toggleWhipMode, checkCream, setBread, selectIngredient, placePiece, setTopping, placeMarsh, cinnaShower, checkButterDone, breadGeo }
  };

  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
