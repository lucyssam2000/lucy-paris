/* =========================================================
   🥖 블랑제리 & 카페 — cafe.js
   잠봉뵈르 만들기(자르기→버터→재료→뚜껑) + 코코아/라떼(따르기→휘핑→토핑)
   ========================================================= */
(function(){
  'use strict';
  const LP = window.LP;
  const W = 900, H = 700;
  let canvas, ctx, butterCanvas, bctx, stageCard, cursorEl, badgeEl, fxEl, hints = {}, stepEls = [], stepsBox;

  const J_LABELS = ['1 자르기','2 버터','3 재료','4 완성'];
  const D_LABELS = ['1 따르기','2 휘핑크림','3 토핑','4 완성'];
  const J_HINTS = [
    '🔪 바게트 위를 콕- 하고 옆으로 쓱 그어 잘라 보세요!',
    '🧈 바게트 속에 황금 버터를 슥슥 발라 보세요!',
    '🥓 재료를 쏙쏙 넣고 뚜껑을 닫아 완성해요!',
    '🥖 완성! 냠냠 먹어 보거나 새 샌드위치를 만들어요!'
  ];
  const D_HINTS = [
    '🫗 버튼을 길게 꾹 누르면 쪼르륵~ 컵에 가득 따라져요!',
    '🍦 휘핑크림 버튼을 길게 눌러 빙글빙글 솟아오르게 해요!',
    '🍬 마시멜로·시나몬을 톡톡 올려 보세요!',
    '☕ 완성! 🥤 마셔 보기를 눌러 냠냠!'
  ];

  const S = {
    tab: 'jambon',
    jambon: { step: 0, cut: false, lidT: 0, lidAnim: null, butter: 0, ingredients: [], bitten: 0, doneAt: 0 },
    drink: { step: 0, kind: 'cocoa', fill: 0, cream: 0, marsh: 0, cinna: 0, done: false, drank: 0, cinnaAt: -1, marshAt: -1 },
    pourHeld: false, whipHeld: false,
    pourLoop: null, lastSlather: 0, lastSquirt: 0
  };

  let active = false, rafId = 0, lastNow = 0;
  let drag = null; // { minX, maxX, lastX, lastY, moved }
  let lastButterPt = null;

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

  // 결정적 난수 (깨소금 점 등)
  function seeded(seed){ let s = seed; return function(){ s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
  const rndCrust = seeded(77);
  const CRUST_DOTS = Array.from({ length: 90 }, () => ({ x: rndCrust(), y: rndCrust(), r: 1.2 + rndCrust() * 2.4, a: 0.18 + rndCrust() * 0.3 }));
  const CRUMB_HOLES = Array.from({ length: 26 }, () => ({ x: rndCrust(), y: rndCrust(), r: 2.5 + rndCrust() * 4.5 }));
  const CINNA_DOTS = Array.from({ length: 90 }, () => { const a = rndCrust() * Math.PI * 2; const r = Math.sqrt(rndCrust()) * 74; return { x: Math.cos(a) * r * 1.15, y: Math.sin(a) * r * 0.62 - 34, r: 1.4 + rndCrust() * 2.2 }; });
  const MARSH_POS = [
    { x: -52, y: -22, rot: -0.18 }, { x: 54, y: -28, rot: 0.14 }, { x: -2, y: -60, rot: 0.05 },
    { x: -70, y: 8, rot: 0.22 }, { x: 68, y: 4, rot: -0.12 }
  ];

  /* =========================================================
     캔버스 그리기 — 공통 배경
     ========================================================= */
  function drawTable(t){
    // 부드러운 크림 종이 + 수채화 번짐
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
    // 살랑이는 점선 테두리
    ctx.save();
    ctx.strokeStyle = 'rgba(210,170,120,.35)';
    ctx.setLineDash([2, 12]); ctx.lineWidth = 3; ctx.lineCap = 'round';
    rr(ctx, 18, 18, W - 36, H - 36, 30); ctx.stroke();
    ctx.restore();
  }
  function drawBoard(){
    ctx.save();
    ctx.fillStyle = 'rgba(90,60,35,.16)';
    ellipse(ctx, 450, 674, 420, 26); ctx.fill();
    // 나무 도마
    const g = ctx.createLinearGradient(0, 380, 0, 676);
    g.addColorStop(0, '#e2b47c'); g.addColorStop(1, '#cf9a5e');
    ctx.fillStyle = g;
    rr(ctx, 46, 368, 808, 302, 46); ctx.fill();
    ctx.strokeStyle = 'rgba(150,100,52,.35)'; ctx.lineWidth = 4; ctx.stroke();
    // 나뭇결
    ctx.strokeStyle = 'rgba(160,110,60,.22)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    for(let i = 0; i < 6; i++){
      const y = 404 + i * 42;
      ctx.beginPath(); ctx.moveTo(90 + (i % 2) * 30, y);
      ctx.bezierCurveTo(300, y + 6, 560, y - 6, 800 - (i % 3) * 24, y); ctx.stroke();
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
     잠봉뵈르
     ========================================================= */
  const CRUMB = { cx: 450, cy: 470, hw: 278, hh: 24 };   // 크럼 부분
  const BOTTOM = { cx: 450, cy: 470, hw: 290, hh: 30 };  // 아래 빵
  const LID_Y = 440; // 뚜껑이 닫혔을 때의 기준 y (= 아래 빵 윗면)

  function crumbPath(c){ capsule(c, CRUMB.cx, CRUMB.cy, CRUMB.hw, CRUMB.hh); }

  function drawCrustHalf(cx, cy, halfW, halfH){
    const g = ctx.createLinearGradient(0, cy - halfH, 0, cy + halfH);
    g.addColorStop(0, '#f0c37c'); g.addColorStop(0.55, '#e0a65a'); g.addColorStop(1, '#c5853f');
    capsule(ctx, cx, cy, halfW, halfH);
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = 'rgba(150,90,40,.45)'; ctx.lineWidth = 4; ctx.stroke();
  }
  function drawSpeckles(cx, cy, halfW, halfH, seedOffset){
    ctx.save();
    capsule(ctx, cx, cy, halfW - 12, halfH - 6); ctx.clip();
    for(let i = 0; i < CRUST_DOTS.length; i++){
      const d = CRUST_DOTS[i];
      ctx.fillStyle = 'rgba(140,84,36,' + (d.a * 0.7).toFixed(2) + ')';
      ellipse(ctx, cx - halfW + 14 + d.x * (halfW * 2 - 28), cy - halfH + 8 + ((d.y + seedOffset) % 1) * (halfH * 2 - 16), d.r, d.r * 0.8);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawBottomHalf(){
    drawCrustHalf(BOTTOM.cx, BOTTOM.cy, BOTTOM.hw, BOTTOM.hh);
    drawSpeckles(BOTTOM.cx, BOTTOM.cy, BOTTOM.hw, BOTTOM.hh, 0.13);
    // 크럼(속살)
    capsule(ctx, CRUMB.cx, CRUMB.cy, CRUMB.hw, CRUMB.hh);
    ctx.fillStyle = '#f9ebc9'; ctx.fill();
    ctx.strokeStyle = 'rgba(190,140,80,.35)'; ctx.lineWidth = 3; ctx.stroke();
    // 크럼 구멍
    ctx.save(); crumbPath(ctx); ctx.clip();
    ctx.fillStyle = 'rgba(214,176,120,.6)';
    for(const hdot of CRUMB_HOLES){
      ellipse(ctx, CRUMB.cx - CRUMB.hw + 20 + hdot.x * (CRUMB.hw * 2 - 40), CRUMB.cy - CRUMB.hh + 8 + hdot.y * (CRUMB.hh * 2 - 16), hdot.r, hdot.r * 0.7);
      ctx.fill();
    }
    ctx.restore();
    // 버터 레이어
    ctx.save(); crumbPath(ctx); ctx.clip();
    ctx.drawImage(butterCanvas, 0, 0);
    ctx.restore();
  }

  function drawLid(t, stackH){
    // 닫힘(lidT=0) ↔ 열림(lidT=1)
    const e = S.jambon.lidT;
    const dx = 30 * e;
    const dy = (-stackH - 2) * (1 - e) + (-182 * e);
    const rot = (7 * Math.PI / 180) * e;
    ctx.save();
    ctx.translate(BOTTOM.cx + dx, LID_Y + dy);
    ctx.rotate(rot);
    // 그림자
    ctx.fillStyle = 'rgba(90,60,30,.14)';
    ellipse(ctx, 0, 6, 296, 26); ctx.fill();
    // 뚜껑 몸통 (y -60 .. 0)
    const g = ctx.createLinearGradient(0, -60, 0, 0);
    g.addColorStop(0, '#f3cb88'); g.addColorStop(0.5, '#e4ab60'); g.addColorStop(1, '#cf9048');
    capsule(ctx, 0, -30, 290, 30);
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = 'rgba(150,90,40,.5)'; ctx.lineWidth = 4; ctx.stroke();
    // 아랫면(자른 단면) 살짝
    ctx.save();
    capsule(ctx, 0, -30, 290, 30); ctx.clip();
    ctx.fillStyle = 'rgba(249,235,201,.9)'; ctx.fillRect(-300, -10, 600, 14);
    ctx.restore();
    // 스코어 자국 (빵 갈라진 금)
    ctx.save();
    capsule(ctx, 0, -30, 278, 26); ctx.clip();
    ctx.lineCap = 'round';
    [-176, -62, 54, 166].forEach((sx) => {
      ctx.strokeStyle = 'rgba(178,110,52,.40)'; ctx.lineWidth = 11;
      ctx.beginPath(); ctx.moveTo(sx - 34, -56); ctx.lineTo(sx + 30, -16); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,238,197,.9)'; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.moveTo(sx - 32, -60); ctx.lineTo(sx + 28, -22); ctx.stroke();
    });
    for(let i = 0; i < CRUST_DOTS.length; i++){
      const d = CRUST_DOTS[i];
      ctx.fillStyle = 'rgba(140,84,36,0.20)';
      ellipse(ctx, -278 + d.x * 556, -58 + ((d.y + 0.42) % 1) * 52, d.r, d.r * 0.8); ctx.fill();
    }
    ctx.restore();
    // 냠냠 베어 문 자국
    if(S.jambon.bitten > 0){
      for(let i = 0; i < S.jambon.bitten; i++){
        const bx = 210 - i * 74, by = -52 + (i % 2) * 20;
        ctx.save();
        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = '#fbf2e1';
        ctx.beginPath(); ctx.arc(bx, by, 32, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(170,105,50,.45)'; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.arc(bx, by, 32, 0.15, Math.PI - 0.15); ctx.stroke();
        ctx.restore();
      }
    }
    ctx.restore();
  }

  function drawIngredient(id, i, t){
    const yC = 440 - 10 - i * 12;
    ctx.save();
    if(id === 'ham'){
      ctx.fillStyle = '#f5a7a2';
      ctx.beginPath();
      ctx.moveTo(168, yC + 8);
      for(let x = 168; x <= 732; x += 47){
        ctx.quadraticCurveTo(x + 24, yC - 12, x + 47, yC + 4);
      }
      ctx.lineTo(732, yC + 15);
      for(let x = 732; x >= 168; x -= 47){
        ctx.quadraticCurveTo(x - 24, yC + 24, x - 47, yC + 14);
      }
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(210,110,105,.6)'; ctx.lineWidth = 3; ctx.stroke();
      ctx.strokeStyle = 'rgba(255,225,222,.85)'; ctx.lineWidth = 4; ctx.lineCap = 'round';
      for(let x = 210; x < 720; x += 86){
        ctx.beginPath(); ctx.moveTo(x, yC + 6); ctx.quadraticCurveTo(x + 16, yC - 2, x + 34, yC + 6); ctx.stroke();
      }
    } else if(id === 'cheese'){
      ctx.fillStyle = '#fff1ba';
      ctx.beginPath();
      ctx.moveTo(176, yC + 10);
      ctx.quadraticCurveTo(450, yC - 16, 724, yC + 8);
      ctx.lineTo(718, yC + 20);
      ctx.quadraticCurveTo(450, yC + 26, 182, yC + 20);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(225,185,95,.75)'; ctx.lineWidth = 3.5; ctx.stroke();
      ctx.fillStyle = '#ffe9a0';
      [[250, 4], [450, -2], [640, 6]].forEach(([x, dy]) => {
        ctx.beginPath(); ctx.moveTo(x - 30, yC + dy + 12); ctx.lineTo(x, yC + dy - 8); ctx.lineTo(x + 30, yC + dy + 12); ctx.closePath(); ctx.fill();
        ctx.stroke();
      });
    } else if(id === 'arugula'){
      ctx.fillStyle = '#7ab866';
      for(let k = 0; k < 9; k++){
        const x = 200 + k * 62 + ((k % 2) * 14);
        ctx.save(); ctx.translate(x, yC + 4); ctx.rotate((k % 2 ? -1 : 1) * 0.5);
        ctx.beginPath(); ctx.moveTo(0, 6); ctx.quadraticCurveTo(-16, -16, 4, -22); ctx.quadraticCurveTo(20, -8, 0, 6); ctx.fill();
        ctx.restore();
      }
      ctx.strokeStyle = 'rgba(70,130,60,.5)'; ctx.lineWidth = 2.5;
      for(let k = 0; k < 9; k++){
        const x = 200 + k * 62 + ((k % 2) * 14);
        ctx.beginPath(); ctx.moveTo(x - 6, yC + 4); ctx.lineTo(x + 6, yC - 12); ctx.stroke();
      }
    } else if(id === 'tomato'){
      for(let k = 0; k < 5; k++){
        const x = 232 + k * 108, y = yC + 2 + (k % 2 ? -3 : 3);
        ctx.fillStyle = '#e6544a'; ellipse(ctx, x, y, 28, 17); ctx.fill();
        ctx.strokeStyle = 'rgba(180,50,45,.6)'; ctx.lineWidth = 3; ctx.stroke();
        ctx.fillStyle = 'rgba(255,190,180,.85)'; ellipse(ctx, x - 9, y - 5, 9, 4.5); ctx.fill();
        ctx.fillStyle = 'rgba(255,225,150,.9)';
        ellipse(ctx, x + 3, y + 2, 2.5, 1.8); ctx.fill();
        ellipse(ctx, x + 10, y - 3, 2.5, 1.8); ctx.fill();
      }
    } else if(id === 'pickle'){
      for(let k = 0; k < 5; k++){
        const x = 240 + k * 104, y = yC + 2 + (k % 2 ? 2 : -2);
        ctx.fillStyle = '#94b255'; ellipse(ctx, x, y, 33, 13); ctx.fill();
        ctx.strokeStyle = 'rgba(100,125,50,.7)'; ctx.lineWidth = 3; ctx.stroke();
        ctx.fillStyle = 'rgba(230,240,190,.9)';
        ellipse(ctx, x - 12, y, 3.5, 2.5); ctx.fill(); ellipse(ctx, x, y - 2, 3.5, 2.5); ctx.fill();
        ellipse(ctx, x + 12, y, 3.5, 2.5); ctx.fill();
      }
    } else if(id === 'mustard'){
      ctx.strokeStyle = '#f4c63c'; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath();
      for(let x = 186; x <= 714; x += 22){
        const y = yC + 4 + ((x / 22) % 2 ? -9 : 9);
        if(x === 186) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.strokeStyle = 'rgba(200,150,30,.5)'; ctx.lineWidth = 2.5; ctx.stroke();
    }
    ctx.restore();
  }

  function drawJambon(t){
    drawTable(t);
    drawBoard();
    drawSprig(104, 652, false);
    drawSprig(806, 656, true);

    const J = S.jambon;
    const stackH = J.ingredients.length * 12;
    drawBottomHalf();
    // 재료 층
    J.ingredients.forEach((id, i) => drawIngredient(id, i, t));
    // 뚜껑
    drawLid(t, stackH);

    // 자르기 가이드 (아직 안 잘랐을 때)
    if(J.step === 0 && !J.cut){
      const pulse = 0.55 + 0.45 * Math.sin(t / 220);
      ctx.save();
      ctx.strokeStyle = 'rgba(62,111,158,' + (0.55 + 0.35 * pulse).toFixed(2) + ')';
      ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.setLineDash([22, 18]);
      ctx.beginPath(); ctx.moveTo(190, 436); ctx.lineTo(710, 436); ctx.stroke();
      ctx.setLineDash([]);
      // 움직이는 칼 가이드
      const kx = 250 + (Math.sin(t / 700) * 0.5 + 0.5) * 400;
      ctx.font = '64px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('🔪', kx, 340 + Math.sin(t / 240) * 6);
      ctx.restore();
    }
    // 버터 바르는 가이드
    if(J.step === 1){
      const pulse = 0.5 + 0.5 * Math.sin(t / 260);
      ctx.save();
      ctx.strokeStyle = 'rgba(255,190,60,' + (0.35 + 0.4 * pulse).toFixed(2) + ')';
      ctx.lineWidth = 8; ctx.setLineDash([16, 16]);
      capsule(ctx, CRUMB.cx, CRUMB.cy, CRUMB.hw - 30, CRUMB.hh - 8); ctx.stroke();
      ctx.restore();
    }
    // 완성 반짝임
    if(J.step === 3 && J.doneAt && t - J.doneAt < 1600){
      const p = (t - J.doneAt) / 1600;
      ctx.save(); ctx.globalAlpha = (1 - p);
      ctx.font = '40px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for(let k = 0; k < 8; k++){
        const a = k / 8 * Math.PI * 2 + p * 2;
        ctx.fillText('✨', 450 + Math.cos(a) * (120 + p * 160), 340 + Math.sin(a) * (66 + p * 86));
      }
      ctx.restore();
    }
  }

  /* ---------- 잠봉뵈르 동작 ---------- */
  function setJambonStep(step){
    S.jambon.step = step;
    updateHint(); updateSteps();
  }
  function cutBaguette(){
    const J = S.jambon;
    if(J.cut) return;
    J.cut = true;
    LP.sfx.crunch();
    animateLid(1, 460);
    setJambonStep(1);
    sparksAt(450, 400, 8, ['✨','🥖','💫']);
  }
  function animateLid(to, dur){
    const J = S.jambon;
    J.lidAnim = { from: J.lidT, to: to, start: performance.now(), dur: dur };
  }
  function addIngredient(id){
    const J = S.jambon;
    if(J.step < 2){
      LP.toast(J.step === 0 ? '먼저 바게트를 싹둑 잘라 주세요! 🔪' : '버터를 먼저 슥슥 발라 주세요! 🧈');
      return;
    }
    if(J.step === 3) return;
    const idx = J.ingredients.indexOf(id);
    if(idx >= 0){
      J.ingredients.splice(idx, 1);
      LP.sfx.popSoft();
    } else {
      if(J.ingredients.length >= 6){
        LP.toast('샌드위치가 벌써 높아요! 😆');
        return;
      }
      J.ingredients.push(id);
      LP.sfx.plop();
      sparksAt(450, 440 - J.ingredients.length * 12, 5, ['✨','💛','🥓','🧀','🍅','🌿','🥒']);
    }
    syncIngredientChips();
  }
  function syncIngredientChips(){
    document.querySelectorAll('#jambon-ingredients .chip').forEach(c => {
      c.classList.toggle('on', S.jambon.ingredients.indexOf(c.dataset.ing) >= 0);
    });
  }
  function closeLid(){
    const J = S.jambon;
    if(J.step === 0){
      LP.toast('먼저 바게트를 싹둑 잘라 주세요! 🔪'); return;
    }
    if(J.step === 1){
      LP.toast('버터를 먼저 슥슥 발라 주세요! 🧈'); return;
    }
    if(J.step === 2){
      if(J.ingredients.length === 0){
        LP.toast('재료를 하나 이상 쏙쏙 넣어 주세요! 🥓');
        return;
      }
      animateLid(0, 520);
      J.step = 3;
      J.doneAt = performance.now();
      updateHint(); updateSteps();
      LP.sfx.ding();
      setTimeout(() => { LP.sfx.sparkle(); showBadge('완성! 🥖'); sparksAt(450, 350, 16, ['✨','💫','⭐','🥖','💛','🌸']); }, 480);
    } else {
      LP.sfx.popSoft();
      LP.toast('이미 완성했어요! 😋 냠냠 눌러 보거나 새로 만들어요');
    }
  }
  function yumJambon(){
    const J = S.jambon;
    if(J.step !== 3){ LP.toast('뚜껑을 먼저 닫아 완성해 주세요! 🥖'); return; }
    if(J.bitten >= 3){
      LP.toast('냠냠! 배부르겠어요 😆 새 샌드위치를 만들어 볼까요?');
    }
    J.bitten = Math.min(3, J.bitten + 1);
    LP.sfx.nom();
    sparksAt(450, 350, 6, ['😋','💛','✨']);
  }
  function newJambon(){
    S.jambon.step = 0; S.jambon.cut = false; S.jambon.lidT = 0; S.jambon.lidAnim = null;
    S.jambon.butter = 0; S.jambon.ingredients = []; S.jambon.bitten = 0; S.jambon.doneAt = 0;
    bctx.clearRect(0, 0, W, H);
    syncIngredientChips();
    hideBadge();
    setJambonStep(0);
    LP.sfx.popSoft();
  }

  function butterStamp(x, y){
    bctx.save();
    crumbPath(bctx); bctx.clip();
    const r = 27;
    const g = bctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, 'rgba(255,208,86,0.96)');
    g.addColorStop(0.65, 'rgba(255,214,102,0.86)');
    g.addColorStop(1, 'rgba(255,220,120,0)');
    bctx.fillStyle = g;
    bctx.beginPath(); bctx.arc(x, y, r, 0, Math.PI * 2); bctx.fill();
    bctx.restore();
  }
  function butterCoverage(){
    const img = bctx.getImageData(190, 444, 520, 52).data;
    let hit = 0, total = 0;
    for(let y = 2; y < 52; y += 5){
      for(let x = 2; x < 520; x += 5){
        total++;
        if(img[(y * 520 + x) * 4 + 3] > 70) hit++;
      }
    }
    return hit / total;
  }
  function checkButterDone(){
    const cov = butterCoverage();
    S.jambon.butter = cov;
    if(S.jambon.step === 1 && cov >= 0.42){
      setJambonStep(2);
      LP.sfx.ding();
      sparksAt(450, 468, 10, ['🧈','✨','💛']);
      LP.toast('버터 완성! 이제 재료를 쏙쏙 넣어요 🥓');
    }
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
    return (CUP.bottom - 6) - D.fill * ((CUP.bottom - 6) - (CUP.top + 22));
  }
  function drawCupShell(t){
    // 받침 접시
    ctx.save();
    ctx.fillStyle = 'rgba(90,60,35,.15)'; ellipse(ctx, 450, 636, 200, 22); ctx.fill();
    ctx.fillStyle = '#fffaf2'; ellipse(ctx, 450, 624, 186, 26); ctx.fill();
    ctx.strokeStyle = 'rgba(150,120,95,.35)'; ctx.lineWidth = 4; ctx.stroke();
    ctx.restore();
    // 손잡이
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(140,115,100,.35)'; ctx.lineWidth = 30;
    ctx.beginPath(); ctx.moveTo(580, 360); ctx.bezierCurveTo(676, 356, 678, 520, 566, 548); ctx.stroke();
    ctx.strokeStyle = '#fffaf2'; ctx.lineWidth = 22;
    ctx.beginPath(); ctx.moveTo(580, 360); ctx.bezierCurveTo(676, 356, 678, 520, 566, 548); ctx.stroke();
    ctx.restore();
  }
  function drawDrink(t){
    drawTable(t);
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

    drawCupShell(t);

    const D = S.drink, col = drinkColors();
    const surfY = drinkSurfaceY();
    const creamTopY = surfY - (D.cream > 0 ? 16 + D.cream * 104 : 0);

    // 컵 안 유리
    ctx.save();
    cupInnerPath(ctx);
    ctx.fillStyle = 'rgba(255,255,255,.62)'; ctx.fill();
    ctx.clip();
    if(D.fill > 0.002){
      const g = ctx.createLinearGradient(0, surfY, 0, CUP.bottom);
      g.addColorStop(0, col.top); g.addColorStop(1, col.bot);
      ctx.fillStyle = g;
      ctx.fillRect(300, surfY, 300, CUP.bottom - surfY + 10);
      // 출렁이는 윗면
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
      // 표면 하이라이트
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
    ctx.translate(450, 500); ctx.scale(1, 1);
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
      // 물보라
      ctx.fillStyle = col.surf;
      ellipse(ctx, 450, surfY + 2, 34 + Math.sin(t / 80) * 5, 9); ctx.fill();
      ctx.restore();
    }

    // 휘핑크림 (빙글빙글 솟아오름)
    if(D.cream > 0.001){
      const loops = Math.max(1, Math.floor(D.cream * 13));
      const tg2 = S.drink;
      ctx.save();
      // 그림자
      ctx.fillStyle = 'rgba(120,80,50,.14)';
      ellipse(ctx, 450, surfY + 4, 68, 12); ctx.fill();
      for(let i = 0; i < loops; i++){
        const frac = i / 13;
        const r = 58 - frac * 42;
        const wob = D.whipHeld ? Math.sin(t / 60 + i) * 3 : Math.sin(t / 500 + i) * 1.2;
        const x = 450 + Math.cos(i * 0.95) * (r * 0.42) + wob;
        const y = surfY - 14 - i * 7.6;
        const g = ctx.createRadialGradient(x - r * 0.25, y - r * 0.3, 2, x, y, r);
        g.addColorStop(0, '#ffffff');
        g.addColorStop(0.72, '#fffaf4');
        g.addColorStop(1, '#f0e2d6');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(210,180,160,.35)'; ctx.lineWidth = 3; ctx.stroke();
      }
      if(D.cream >= 0.999){
        // 뾰족한 꼭지
        const topY = surfY - 14 - 12 * 7.6;
        ctx.fillStyle = '#fffdf9';
        ctx.beginPath();
        ctx.moveTo(430, topY + 4); ctx.quadraticCurveTo(452, topY - 44, 468, topY - 4); ctx.quadraticCurveTo(450, topY + 8, 430, topY + 4);
        ctx.fill();
        ctx.strokeStyle = 'rgba(210,180,160,.4)'; ctx.lineWidth = 3; ctx.stroke();
      }
      ctx.restore();
    }

    // 토핑: 마시멜로
    if(D.marsh > 0 && D.cream > 0.3){
      const baseY = surfY - 14;
      for(let k = 0; k < Math.min(D.marsh, MARSH_POS.length); k++){
        const p = MARSH_POS[k];
        const just = (D.marshAt >= 0 && t - D.marshAt < 260 && k === D.marsh - 1) ? Math.sin((t - D.marshAt) / 260 * Math.PI) * 8 : 0;
        ctx.save();
        ctx.translate(450 + p.x, baseY + p.y - 14 - just);
        ctx.rotate(p.rot);
        ctx.fillStyle = 'rgba(120,80,50,.14)'; rr(ctx, -15, -8, 32, 22, 8); ctx.fill();
        const g = ctx.createLinearGradient(0, -13, 0, 13);
        g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#f9e3e6');
        ctx.fillStyle = g; rr(ctx, -16, -13, 32, 24, 8); ctx.fill();
        ctx.strokeStyle = 'rgba(220,170,180,.65)'; ctx.lineWidth = 3; ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,.9)'; rr(ctx, -11, -9, 12, 5, 2.5); ctx.fill();
        ctx.restore();
      }
    }
    // 토핑: 시나몬 파우더
    if(D.cinna > 0 && D.cream > 0.3){
      ctx.save();
      const baseY = surfY - 14;
      const n = Math.min(CINNA_DOTS.length, D.cinna * 30);
      ctx.fillStyle = 'rgba(134,86,50,.78)';
      for(let k = 0; k < n; k++){
        const d = CINNA_DOTS[k];
        ctx.beginPath(); ctx.arc(450 + d.x, baseY + d.y, d.r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }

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
    if(D.drank && S.drink.drankAt && t - S.drink.drankAt < 1500){
      const p = (t - S.drink.drankAt) / 1500;
      ctx.save(); ctx.globalAlpha = 1 - p;
      ctx.font = '42px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for(let k = 0; k < 7; k++){
        const a = k / 7 * Math.PI * 2 + p * 2;
        ctx.fillText('✨', 450 + Math.cos(a) * (130 + p * 150), 420 + Math.sin(a) * (80 + p * 90));
      }
      ctx.restore();
    }
  }

  /* ---------- 코코아 동작 ---------- */
  function startPour(){
    const D = S.drink;
    if(D.fill >= 0.999){
      LP.toast(D.done ? '이미 완성한 컵이에요! 🔄 새 컵을 눌러 보세요' : '컵이 벌써 가득 찼어요! 😊');
      return;
    }
    S.pourHeld = true;
    if(!S.pourLoop) S.pourLoop = LP.sfx.pourLoop();
  }
  function stopPour(){
    S.pourHeld = false;
    if(S.pourLoop){ S.pourLoop.stop(); S.pourLoop = null; }
  }
  function startWhip(){
    const D = S.drink;
    if(D.fill < 0.5){
      LP.toast('먼저 컵에 가득 따라 주세요! 🫗');
      return;
    }
    if(D.cream >= 0.999){
      LP.toast('휘핑크림이 벌써 산처럼 솟았어요! 🍦');
      return;
    }
    S.whipHeld = true;
    LP.sfx.squirt();
  }
  function stopWhip(){ S.whipHeld = false; }
  function addTopping(kind){
    const D = S.drink;
    if(D.cream < 0.3){
      LP.toast('휘핑크림을 먼저 쭉~ 짜 주세요! 🍦');
      return;
    }
    if(kind === 'marsh'){
      if(D.marsh >= MARSH_POS.length){
        LP.toast('마시멜로가 벌써 가득 올라갔어요! 🍬');
        return;
      }
      D.marsh++; D.marshAt = performance.now();
      LP.sfx.tok();
      sparksAt(450, 300, 4, ['🍬','✨']);
    } else {
      if(D.cinna >= 3){
        LP.toast('시나몬 향이 벌써 솔솔~ 😋');
        return;
      }
      D.cinna++; D.cinnaAt = performance.now();
      LP.sfx.shake();
      sparksAt(450, 280, 5, ['✨','🟤','💫']);
    }
    if(D.step < 2){ D.step = 2; updateSteps(); updateHint(); }
    if(D.marsh > 0 || D.cinna > 0){
      if(D.step < 3 && !D.done){ /* 완성 버튼으로 마무리 */ }
    }
  }
  function finishDrink(){
    const D = S.drink;
    if(D.done){ // 마셔 보기
      D.drank = true; D.drankAt = performance.now();
      LP.sfx.slurp(); LP.sfx.nom();
      sparksAt(450, 360, 7, ['😋','☕','💛','✨']);
      return;
    }
    if(D.fill < 0.999){ LP.toast('컵에 가득 따라 주세요! 🫗'); return; }
    if(D.cream < 0.999){ LP.toast('휘핑크림을 쭉~ 짜서 올려 주세요! 🍦'); return; }
    D.done = true; D.step = 3;
    updateSteps(); updateHint();
    LP.sfx.ding(); LP.sfx.sparkle();
    showBadge('완성! ☕');
    sparksAt(450, 360, 16, ['✨','💫','⭐','☕','🍬']);
  }
  function newDrink(){
    stopPour(); stopWhip();
    S.drink = { step: 0, kind: S.drink.kind, fill: 0, cream: 0, marsh: 0, cinna: 0, done: false, drank: false, drankAt: 0, marshAt: -1, cinnaAt: -1 };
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
      hints.jambon.textContent = J_HINTS[S.jambon.step];
    } else {
      hints.drink.textContent = D_HINTS[S.drink.step];
    }
    // 홀드 버튼 강조
    const pourBtn = LP.$('drink-pour'), whipBtn = LP.$('drink-whip');
    if(pourBtn) pourBtn.classList.toggle('ready', S.tab === 'drink' && S.drink.fill < 0.999 && S.drink.step === 0);
    if(whipBtn) whipBtn.classList.toggle('ready', S.tab === 'drink' && S.drink.fill >= 0.999 && S.drink.cream < 0.999 && S.drink.step === 1);
    const lidBtn = LP.$('jambon-lid');
    if(lidBtn) lidBtn.classList.toggle('pulse', S.tab === 'jambon' && S.jambon.step === 2 && S.jambon.ingredients.length > 0);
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
  function showBadge(text){
    if(!badgeEl) return;
    badgeEl.textContent = text;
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
      const J = S.jambon;
      if(J.step === 0){
        drag = { minX: p.x, maxX: p.x, inBand: p.y > 320 && p.y < 560 };
        moveCursor(p, true, '🔪');
      } else if(J.step === 1){
        drag = { butter: true };
        lastButterPt = null;
        butterMove(p);
        moveCursor(p, true, '🧈');
      } else {
        // 냠냠: 완성 상태에서 샌드위치 톡톡
        if(J.step === 3 && p.x > 160 && p.x < 740 && p.y > 290 && p.y < 510){
          yumJambon();
        }
      }
    } else {
      // 코코아: 컵을 문지르면? (휘핑 버튼이 주!) 그냥 톡 → 마시기
      const D = S.drink;
      if(D.done && p.x > 300 && p.x < 600 && p.y > 280 && p.y < 620){
        finishDrink();
      }
    }
  }
  function butterMove(p){
    const x = p.x, y = p.y;
    if(x < 175 || x > 725 || y < 436 || y > 506) return;
    if(lastButterPt && Math.hypot(x - lastButterPt.x, y - lastButterPt.y) < 7) return;
    // 사이 보간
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
  function onMove(e){
    if(!drag) return;
    const p = toCanvas(e);
    if(S.tab === 'jambon'){
      if(S.jambon.step === 0 && drag && !drag.butter){
        moveCursor(p, true, '🔪');
        if(p.y > 320 && p.y < 560){
          drag.minX = Math.min(drag.minX, p.x);
          drag.maxX = Math.max(drag.maxX, p.x);
        }
      } else if(S.jambon.step === 1 && drag && drag.butter){
        moveCursor(p, true, '🧈');
        butterMove(p);
      }
    }
  }
  function onUp(e){
    if(!drag) return;
    if(S.tab === 'jambon' && S.jambon.step === 0 && !drag.butter && drag.maxX - drag.minX >= 230){
      cutBaguette();
    } else if(S.tab === 'jambon' && S.jambon.step === 1){
      checkButterDone();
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
      if(S.whipHeld){
        D.cream = Math.min(1, D.cream + dt * 0.44);
        if(now - S.lastSquirt > 105){ S.lastSquirt = now; LP.sfx.squirt(); }
        if(D.cream >= 1){
          D.cream = 1;
          stopWhip();
          if(D.step < 2){ D.step = 2; }
          LP.sfx.ding();
          sparksAt(450, 240, 10, ['🍦','✨','💫']);
          updateSteps(); updateHint();
        }
      }
    }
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
    stopPour(); stopWhip();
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
    stageCard = LP.$('cafe-stage-card');
    cursorEl = LP.$('cafe-cursor');
    badgeEl = LP.$('cafe-badge');
    fxEl = LP.$('cafe-fx');
    hints.jambon = LP.$('jambon-hint');
    hints.drink = LP.$('drink-hint');
    stepsBox = LP.$('cafe-steps');
    stepEls = Array.from(stepsBox.querySelectorAll('.step-chip'));

    document.querySelectorAll('#cafe-tabs .tab').forEach(b => LP.tap(b, () => setTab(b.dataset.cafeTab)));
    document.querySelectorAll('#jambon-ingredients .chip').forEach(b => LP.tap(b, () => addIngredient(b.dataset.ing)));
    LP.tap(LP.$('jambon-lid'), closeLid);
    LP.tap(LP.$('jambon-yum'), yumJambon);
    LP.tap(LP.$('jambon-new'), newJambon);

    document.querySelectorAll('#drink-kind .seg-btn').forEach(b => LP.tap(b, () => setDrinkKind(b.dataset.kind)));
    bindHold(LP.$('drink-pour'), startPour, stopPour);
    bindHold(LP.$('drink-whip'), startWhip, stopWhip);
    document.querySelectorAll('#drink-toppings .chip').forEach(b => LP.tap(b, () => addTopping(b.dataset.topping)));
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
      stopPour(); stopWhip();
    },
    state: S,
    debug: { cutBaguette, closeLid, newJambon, finishDrink }
  };

  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
