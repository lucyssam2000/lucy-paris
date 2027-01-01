/* =========================================================
   👗 오뜨꾸뛰르 아틀리에 — couture.js
   귀여운 빈 색칠 도안 4종(퍼프 원피스 · 아기곰 파리 코트 · 발레리나 튀튀 · 리본 베레모&케이프) + 자유 도안(빈 화면)
   원단 색 + 옷 안쪽에만 클리핑되는 패턴 브러시(스트라이프·도트·자유)
   + 모양 도장 톡톡(리본·꽃·하트·별·진주·에펠탑·나비) + PNG 저장
   ========================================================= */
(function(){
  'use strict';
  const LP = window.LP;
  const CW = 900, CH = 1120;

  const FABRICS = [
    { hex: '#fffdf8', name: '아이보리' }, { hex: '#f7c2cd', name: '블러시 핑크' }, { hex: '#b9d6f2', name: '스카이 블루' },
    { hex: '#bfe6d2', name: '민트' }, { hex: '#d3c4f2', name: '라벤더' }, { hex: '#ffe4a1', name: '버터 옐로' },
    { hex: '#e2604f', name: '파리 팝피' }, { hex: '#31456b', name: '네이비' }, { hex: '#f6e3c3', name: '크렘 브륄레' }
  ];
  const PAINTS = [
    { hex: '#fffdf8', name: '흰색' }, { hex: '#31456b', name: '네이비' }, { hex: '#d9a24c', name: '골드' },
    { hex: '#e2604f', name: '팝피' }, { hex: '#f07fa5', name: '핑크' }, { hex: '#5aa9e6', name: '스카이' },
    { hex: '#58a877', name: '그린' }, { hex: '#7a5038', name: '브라운' }
  ];

  /* ---------- 옷 도안 (굵은 검정 아웃라인 · 속은 새하얀 빈 도안 · 900×1120) ---------- */
  const SILS = {
    dress: { name: '어린이용 퍼프 원피스', art: 'dress' },
    coat: { name: '아기곰 더블버튼 파리 코트', art: 'coat' },
    tutu: { name: '발레리나 튀튀 드레스', art: 'tutu' },
    beret: { name: '리본 베레모·케이프 세트', art: 'beret' },
    free: { name: '자유 도안 (빈 화면)', free: true }
  };
  const artCache = {};      // art id -> { id, ink, mask, bbox }
  const artPromises = {};
  let curArt = null;

  const S = { sil: 'dress', fabric: 1, paint: 1, pattern: 'stripe', stamp: 'none' };

  let canvas, ctx, maskCanvas, mctx, baseCanvas, bctx, decoCanvas, dctx, clipCanvas, cctx, fxEl, stage;
  let drawing = false, lastPt = null, stampRnd = 0;
  let rafPending = false;
  let needBase = true;

  function rr(c, x, y, w, h, r){
    r = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }

  /* ---------- 옷 도안 불러오기 (펜선 + 실루엣 마스크) ---------- */
  function loadArt(id){
    if(artCache[id]) return Promise.resolve(artCache[id]);
    if(artPromises[id]) return artPromises[id];
    artPromises[id] = Promise.all([
      LP.loadImg('assets/couture-' + id + '-line.webp'),
      LP.loadImg('assets/couture-' + id + '-mask.webp')
    ]).then(([inkImg, maskImg]) => {
      const ink = document.createElement('canvas'); ink.width = CW; ink.height = CH;
      ink.getContext('2d').drawImage(inkImg, 0, 0, CW, CH);
      const mc = document.createElement('canvas'); mc.width = CW; mc.height = CH;
      const m2 = mc.getContext('2d');
      m2.drawImage(maskImg, 0, 0, CW, CH);
      let x0 = CW, x1 = 0, y0 = CH, y1 = 0;
      const d = m2.getImageData(0, 0, CW, CH).data;
      for(let y = 0; y < CH; y += 2){
        for(let x = 0; x < CW; x += 2){
          if(d[(y * CW + x) * 4 + 3] > 40){
            if(x < x0) x0 = x; if(x > x1) x1 = x; if(y < y0) y0 = y; if(y > y1) y1 = y;
          }
        }
      }
      if(x1 <= x0){ x0 = 0; x1 = CW; y0 = 0; y1 = CH; }
      const rec = { id: id, ink: ink, mask: mc, bbox: { x0: x0, x1: x1, y0: y0, y1: y1 } };
      artCache[id] = rec;
      return rec;
    });
    return artPromises[id];
  }

  /* ---------- 배경 + 마스크 + 바탕 ---------- */
  function drawBackground(c){
    c.fillStyle = '#fffbf3'; c.fillRect(0, 0, CW, CH);
    const blobs = [
      [140, 150, 210, 'rgba(244,190,205,.30)'], [780, 120, 190, 'rgba(170,205,235,.30)'],
      [780, 960, 220, 'rgba(255,224,160,.34)'], [120, 960, 200, 'rgba(196,228,200,.28)'],
      [450, 560, 400, 'rgba(255,255,255,.65)']
    ];
    for(const [x, y, r, col] of blobs){
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, col); g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
    }
    // 도트 테두리
    c.save();
    c.strokeStyle = 'rgba(210,170,120,.35)'; c.setLineDash([2, 12]); c.lineWidth = 3; c.lineCap = 'round';
    rr(c, 18, 18, CW - 36, CH - 36, 30); c.stroke();
    c.restore();
    if(SILS[S.sil].free){
      // 자유 도안: 종이 안쪽 아기자기한 점선 가이드
      c.save();
      c.strokeStyle = 'rgba(210,170,120,.22)'; c.setLineDash([14, 16]); c.lineWidth = 4; c.lineCap = 'round';
      rr(c, 70, 70, CW - 140, CH - 140, 36); c.stroke();
      c.restore();
    } else if(curArt){
      // 바닥 그림자 · 옷걸이 폴 (도안의 아래 위치에 맞춰)
      const bb = curArt.bbox, cx = (bb.x0 + bb.x1) / 2, by = bb.y1;
      c.save();
      c.fillStyle = 'rgba(120,80,50,.15)';
      c.beginPath(); c.ellipse(cx, Math.min(CH - 24, by + 8), Math.max(130, (bb.x1 - bb.x0) * 0.34), 18, 0, 0, Math.PI * 2); c.fill();
      c.restore();
      if(by + 40 < CH - 12){
        c.save();
        c.strokeStyle = 'rgba(180,140,95,.5)'; c.lineWidth = 10; c.lineCap = 'round';
        c.beginPath(); c.moveTo(cx, by + 4); c.lineTo(cx, by + 40); c.stroke();
        c.beginPath(); c.moveTo(cx - 66, by + 40); c.lineTo(cx + 66, by + 40); c.stroke();
        c.restore();
      }
    }
  }
  function buildMaskAndBase(){
    const sil = SILS[S.sil];
    mctx.setTransform(1, 0, 0, 1, 0, 0);
    mctx.clearRect(0, 0, CW, CH);
    if(sil.free){
      // 자유 도안: 클리핑 없이 전체 캔버스에 자유롭게 그리기
      mctx.fillStyle = '#ffffff';
      mctx.fillRect(0, 0, CW, CH);
      bctx.setTransform(1, 0, 0, 1, 0, 0);
      bctx.globalCompositeOperation = 'source-over';
      bctx.clearRect(0, 0, CW, CH);
      needBase = false;
      return;
    }
    if(!curArt || curArt.id !== sil.art){ needBase = false; return; }
    mctx.drawImage(curArt.mask, 0, 0);

    // 바탕 원단 + 수채화 느낌 명암
    const bb = curArt.bbox;
    bctx.setTransform(1, 0, 0, 1, 0, 0);
    bctx.globalCompositeOperation = 'source-over';
    bctx.clearRect(0, 0, CW, CH);
    bctx.fillStyle = FABRICS[S.fabric].hex;
    bctx.fillRect(0, 0, CW, CH);
    bctx.globalCompositeOperation = 'source-atop';
    const g = bctx.createLinearGradient(bb.x0, bb.y0, bb.x1, bb.y1);
    g.addColorStop(0, 'rgba(255,255,255,.36)');
    g.addColorStop(0.45, 'rgba(255,255,255,0)');
    g.addColorStop(1, 'rgba(70,45,35,.20)');
    bctx.fillStyle = g; bctx.fillRect(0, 0, CW, CH);
    const cx = (bb.x0 + bb.x1) / 2, cy = bb.y0 + (bb.y1 - bb.y0) * 0.32;
    const rg = bctx.createRadialGradient(cx - 40, cy, 10, cx, cy + 120, Math.max(220, (bb.x1 - bb.x0) * 0.85));
    rg.addColorStop(0, 'rgba(255,255,255,.28)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
    bctx.fillStyle = rg; bctx.fillRect(0, 0, CW, CH);
    bctx.globalCompositeOperation = 'destination-in';
    bctx.drawImage(maskCanvas, 0, 0);
    bctx.globalCompositeOperation = 'source-over';
    needBase = false;
  }
  function render(){
    rafPending = false;
    if(needBase) buildMaskAndBase();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, CW, CH);
    drawBackground(ctx);
    const sil = SILS[S.sil];
    if(!sil.free && curArt){
      // 1) 바탕 원단
      ctx.drawImage(baseCanvas, 0, 0);
    }
    // 2) 꾸밈 (옷 모양은 옷 안쪽에만, 자유 도안은 캔버스 전체에)
    cctx.setTransform(1, 0, 0, 1, 0, 0);
    cctx.globalCompositeOperation = 'source-over';
    cctx.clearRect(0, 0, CW, CH);
    cctx.drawImage(decoCanvas, 0, 0);
    cctx.globalCompositeOperation = 'destination-in';
    cctx.drawImage(maskCanvas, 0, 0);
    cctx.globalCompositeOperation = 'source-over';
    ctx.drawImage(clipCanvas, 0, 0);
    if(sil.free){ ctx.setTransform(1, 0, 0, 1, 0, 0); return; }
    // 3) 수채화 펜선 도안을 맨 위에 (원단·패턴·도장 위로 잉크가 살짝 비침)
    if(curArt){
      ctx.save();
      ctx.globalAlpha = 0.96;
      ctx.drawImage(curArt.ink, 0, 0);
      ctx.restore();
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }
  function requestRender(){
    if(rafPending) return;
    rafPending = true;
    requestAnimationFrame(render);
  }

  /* ---------- 패턴 브러시 ---------- */
  const tileCache = {};
  function patternTile(){
    const key = S.pattern + '|' + S.paint;
    if(tileCache[key]) return tileCache[key];
    const col = PAINTS[S.paint].hex;
    const t = document.createElement('canvas');
    if(S.pattern === 'stripe'){
      t.width = 30; t.height = 30;
      const c = t.getContext('2d');
      c.strokeStyle = col; c.lineWidth = 9; c.lineCap = 'square';
      for(let k = -1; k <= 1; k++){
        c.beginPath(); c.moveTo(k * 30, 30); c.lineTo(k * 30 + 30, 0); c.stroke();
      }
    } else if(S.pattern === 'dot'){
      t.width = 26; t.height = 26;
      const c = t.getContext('2d');
      c.fillStyle = col;
      c.beginPath(); c.arc(13, 13, 5.2, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.arc(0, 0, 3, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.arc(26, 0, 3, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.arc(0, 26, 3, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.arc(26, 26, 3, 0, Math.PI * 2); c.fill();
    }
    tileCache[key] = t;
    return t;
  }
  function stampPatternAt(x, y){
    const r = 30;
    if(S.pattern === 'free'){
      dctx.lineCap = 'round'; dctx.lineJoin = 'round';
      dctx.strokeStyle = PAINTS[S.paint].hex; dctx.lineWidth = SILS[S.sil].free ? 26 : 18;
      if(lastPt){
        dctx.beginPath(); dctx.moveTo(lastPt.x, lastPt.y); dctx.lineTo(x, y); dctx.stroke();
      } else {
        dctx.beginPath(); dctx.arc(x, y, 8, 0, Math.PI * 2); dctx.fillStyle = PAINTS[S.paint].hex; dctx.fill();
      }
    } else {
      const pat = dctx.createPattern(patternTile(), 'repeat');
      dctx.fillStyle = pat;
      if(lastPt){
        const dist = Math.hypot(x - lastPt.x, y - lastPt.y);
        const steps = Math.max(1, Math.floor(dist / 12));
        for(let k = 1; k <= steps; k++){
          const px = lastPt.x + (x - lastPt.x) * k / steps, py = lastPt.y + (y - lastPt.y) * k / steps;
          dctx.beginPath(); dctx.arc(px, py, r, 0, Math.PI * 2); dctx.fill();
        }
      } else {
        dctx.beginPath(); dctx.arc(x, y, r, 0, Math.PI * 2); dctx.fill();
      }
    }
  }
  function clearDeco(){
    dctx.setTransform(1, 0, 0, 1, 0, 0);
    dctx.clearRect(0, 0, CW, CH);
    requestRender();
  }

  /* ---------- 모양 도장 ---------- */
  function drawStampShape(c, kind, x, y, size){
    const col = PAINTS[S.paint].hex;
    const line = 'rgba(72,52,42,.55)';
    const s = size / 60;
    c.save();
    c.translate(x, y); c.scale(s, s);
    c.lineJoin = 'round'; c.lineCap = 'round';
    c.fillStyle = col; c.strokeStyle = line; c.lineWidth = 3 / s;
    if(kind === 'ribbon'){
      c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(-34, -26, -42, 10, -6, 6); c.closePath(); c.fill(); c.stroke();
      c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(34, -26, 42, 10, 6, 6); c.closePath(); c.fill(); c.stroke();
      c.beginPath(); c.moveTo(-5, 5); c.lineTo(-22, 30); c.lineTo(-8, 26); c.lineTo(-2, 9); c.closePath(); c.fill(); c.stroke();
      c.beginPath(); c.moveTo(5, 5); c.lineTo(22, 30); c.lineTo(8, 26); c.lineTo(2, 9); c.closePath(); c.fill(); c.stroke();
      c.beginPath(); c.arc(0, 3, 8.5, 0, Math.PI * 2); c.fill(); c.stroke();
    } else if(kind === 'flower'){
      c.fillStyle = col;
      for(let k = 0; k < 5; k++){
        const a = k / 5 * Math.PI * 2 - Math.PI / 2;
        c.beginPath(); c.ellipse(Math.cos(a) * 16, Math.sin(a) * 16, 14, 10, a, 0, Math.PI * 2); c.fill(); c.stroke();
      }
      c.beginPath(); c.arc(0, 0, 9, 0, Math.PI * 2);
      c.fillStyle = 'rgba(255,236,170,.95)'; c.fill(); c.stroke();
    } else if(kind === 'heart'){
      c.beginPath();
      c.moveTo(0, 22);
      c.bezierCurveTo(-38, -4, -24, -30, 0, -12);
      c.bezierCurveTo(24, -30, 38, -4, 0, 22);
      c.closePath(); c.fill(); c.stroke();
      c.fillStyle = 'rgba(255,255,255,.5)';
      c.beginPath(); c.ellipse(-10, -10, 6, 4, -0.6, 0, Math.PI * 2); c.fill();
    } else if(kind === 'star'){
      c.beginPath();
      for(let k = 0; k < 10; k++){
        const r = k % 2 ? 11 : 26;
        const a = -Math.PI / 2 + k * Math.PI / 5;
        const px = Math.cos(a) * r, py = Math.sin(a) * r;
        if(k === 0) c.moveTo(px, py); else c.lineTo(px, py);
      }
      c.closePath(); c.fill(); c.stroke();
    } else if(kind === 'pearl'){
      const g = c.createRadialGradient(-7, -8, 2, 0, 0, 22);
      g.addColorStop(0, '#ffffff'); g.addColorStop(0.6, '#fbf3ee'); g.addColorStop(1, '#dcc9cf');
      c.beginPath(); c.arc(0, 0, 20, 0, Math.PI * 2);
      c.fillStyle = g; c.fill();
      c.strokeStyle = 'rgba(120,95,90,.45)'; c.lineWidth = 2.5 / s; c.stroke();
      c.fillStyle = 'rgba(255,255,255,.95)';
      c.beginPath(); c.ellipse(-6, -8, 5.5, 3.6, -0.5, 0, Math.PI * 2); c.fill();
      c.strokeStyle = 'rgba(240,150,180,.75)'; c.lineWidth = 2 / s;
      c.beginPath(); c.arc(2, 4, 14, 0.3, 1.9); c.stroke();
    } else if(kind === 'eiffel'){
      c.beginPath();
      c.moveTo(0, -32); c.lineTo(4, -30); c.lineTo(5, -12); c.lineTo(8, -10); c.lineTo(6, 2);
      c.lineTo(14, 12); c.lineTo(11, 13); c.lineTo(15, 24); c.lineTo(24, 32); c.lineTo(8, 32);
      c.quadraticCurveTo(6, 22, 0, 22); c.quadraticCurveTo(-6, 22, -8, 32); c.lineTo(-24, 32);
      c.lineTo(-15, 24); c.lineTo(-11, 13); c.lineTo(-14, 12); c.lineTo(-6, 2); c.lineTo(-8, -10);
      c.lineTo(-5, -12); c.lineTo(-4, -30); c.closePath();
      c.fill(); c.stroke();
      c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 2.2 / s;
      c.beginPath(); c.moveTo(-10, 12); c.lineTo(10, 12); c.moveTo(-6, 2); c.lineTo(6, 2); c.stroke();
    } else if(kind === 'butterfly'){
      c.beginPath(); c.ellipse(-16, -12, 17, 13, -0.5, 0, Math.PI * 2); c.fill(); c.stroke();
      c.beginPath(); c.ellipse(16, -12, 17, 13, 0.5, 0, Math.PI * 2); c.fill(); c.stroke();
      c.beginPath(); c.ellipse(-12, 10, 11, 9, 0.4, 0, Math.PI * 2); c.fill(); c.stroke();
      c.beginPath(); c.ellipse(12, 10, 11, 9, -0.4, 0, Math.PI * 2); c.fill(); c.stroke();
      c.fillStyle = 'rgba(72,52,42,.75)';
      c.beginPath(); c.ellipse(0, 0, 4, 15, 0, 0, Math.PI * 2); c.fill();
      c.strokeStyle = 'rgba(72,52,42,.75)'; c.lineWidth = 2.4 / s;
      c.beginPath(); c.moveTo(-2, -13); c.quadraticCurveTo(-9, -24, -13, -25); c.stroke();
      c.beginPath(); c.moveTo(2, -13); c.quadraticCurveTo(9, -24, 13, -25); c.stroke();
      c.fillStyle = 'rgba(255,255,255,.45)';
      c.beginPath(); c.arc(-18, -14, 4.5, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.arc(18, -14, 4.5, 0, Math.PI * 2); c.fill();
    }
    c.restore();
  }
  function placeStamp(x, y){
    stampRnd = (stampRnd + 1) % 5;
    drawStampShape(dctx, S.stamp, x, y, 94 + (stampRnd % 2) * 6);
    requestRender();
    LP.sfx.stamp();
    const r = canvas.getBoundingClientRect();
    LP.sparks(fxEl, x / CW * r.width, y / CH * r.height, 5, ['✨','💫','⭐']);
  }

  /* ---------- 포인터 ---------- */
  function toCanvas(e){
    const r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) * CW / r.width, y: (e.clientY - r.top) * CH / r.height };
  }
  function insideGarment(p){
    const x = Math.round(p.x), y = Math.round(p.y);
    if(x < 0 || y < 0 || x >= CW || y >= CH) return false;
    const d = mctx.getImageData(x, y, 1, 1).data;
    return d[3] > 40;
  }
  function onDown(e){
    if(e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    try{ canvas.setPointerCapture(e.pointerId); }catch(err){}
    const p = toCanvas(e);
    LP.sound.ensure();
    if(S.stamp !== 'none'){
      placeStamp(p.x, p.y);
      return;
    }
    drawing = true;
    lastPt = null;
    stampPatternAt(p.x, p.y);
    lastPt = p;
    requestRender();
    LP.sfx.brush();
  }
  function onMove(e){
    if(!drawing) return;
    const list = (e.getCoalescedEvents ? e.getCoalescedEvents() : null) || [e];
    for(const ev of list){
      const p = toCanvas(ev);
      stampPatternAt(p.x, p.y);
      lastPt = p;
    }
    requestRender();
  }
  function onUp(){ drawing = false; lastPt = null; }

  /* ---------- 도구 선택 ---------- */
  function syncFreeUI(){
    const free = !!SILS[S.sil].free;
    const fabLine = LP.$('couture-fabric-line');
    if(fabLine) fabLine.hidden = free;
    const paintLabel = LP.$('couture-paint-label');
    if(paintLabel) paintLabel.textContent = free ? '그림·도장 색' : '도장 색';
    canvas.setAttribute('aria-label', free ? '자유 도안 캔버스 (빈 화면)' : '오뜨꾸뛰르 옷 디자인 캔버스');
  }
  function selectSil(id){
    if(!SILS[id]) return;
    const sil = SILS[id];
    if(S.sil === id && (sil.free || (curArt && curArt.id === sil.art))) return;
    S.sil = id;
    dctx.setTransform(1, 0, 0, 1, 0, 0);
    dctx.clearRect(0, 0, CW, CH);
    document.querySelectorAll('#couture-silhouette .sil').forEach(c => c.classList.toggle('on', c.dataset.sil === id));
    syncFreeUI();
    if(sil.free){
      curArt = null;
      selectPattern('free');
      needBase = true;
      render();
      LP.toast('✏️ 자유 도안! 붓으로 옷을 그리고 도장·패턴도 찍어 보세요!', 2200);
    } else if(artCache[sil.art]){
      curArt = artCache[sil.art];
      needBase = true;
      render();
    } else {
      curArt = null;
      needBase = true;
      render();
      loadArt(sil.art).then(rec => {
        if(S.sil !== id) return;
        curArt = rec;
        needBase = true;
        render();
      }).catch(e => { console.warn(e); LP.toast('옷 도안을 불러오지 못했어요 😢'); });
    }
    LP.sfx.popSoft();
  }
  function selectFabric(i){
    if(SILS[S.sil].free) return;
    S.fabric = i; needBase = true;
    document.querySelectorAll('#couture-colors .swatch').forEach((el, k) => el.classList.toggle('on', k === i));
    requestRender();
    LP.sfx.tick();
  }
  function selectPaint(i){
    S.paint = i;
    document.querySelectorAll('#couture-paint .swatch').forEach((el, k) => el.classList.toggle('on', k === i));
    LP.sfx.tick();
  }
  function selectPattern(p){
    S.pattern = p; S.stamp = 'none';
    document.querySelectorAll('#couture-patterns .tool').forEach(c => c.classList.toggle('on', c.dataset.pat === p));
    document.querySelectorAll('#couture-stamps .stamp-btn').forEach(c => c.classList.toggle('on', c.dataset.stamp === 'none'));
    LP.sfx.popSoft();
  }
  function selectStamp(k){
    S.stamp = k;
    document.querySelectorAll('#couture-stamps .stamp-btn').forEach(c => c.classList.toggle('on', c.dataset.stamp === k));
    if(k !== 'none') document.querySelectorAll('#couture-patterns .tool').forEach(c => c.classList.remove('on'));
    else {
      const cur = document.querySelector('#couture-patterns .tool[data-pat="' + S.pattern + '"]');
      if(cur) cur.classList.add('on');
    }
    LP.sfx.tick();
  }
  function newOutfit(){
    clearDeco();
    S.fabric = 1; S.paint = 1; S.stamp = 'none';
    document.querySelectorAll('#couture-colors .swatch').forEach((el, k) => el.classList.toggle('on', k === S.fabric));
    document.querySelectorAll('#couture-paint .swatch').forEach((el, k) => el.classList.toggle('on', k === S.paint));
    S.pattern = SILS[S.sil].free ? 'free' : 'stripe';
    selectPattern(S.pattern);
    needBase = true;
    render();
    LP.sfx.popSoft();
    LP.toast(SILS[S.sil].free ? '새 도화지 준비 완료! ✏️✨' : '새 옷 도화지 준비 완료! 👗✨');
  }
  function save(){
    render();
    const ex = document.createElement('canvas');
    ex.width = CW; ex.height = CH;
    const c = ex.getContext('2d');
    c.fillStyle = '#fffbf3'; c.fillRect(0, 0, CW, CH);
    c.drawImage(canvas, 0, 0);
    LP.drawWatermark(c, CW, CH);
    LP.downloadCanvas(ex, 'paris-couture_' + S.sil + '_' + LP.fileStamp() + '.png');
    LP.sfx.sparkle();
    LP.host.cheer('couture');
  }

  function buildSwatches(){
    const fabEl = LP.$('couture-colors');
    fabEl.innerHTML = '';
    FABRICS.forEach((f, i) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'swatch sm' + (i === S.fabric ? ' on' : '');
      b.style.background = f.hex; b.setAttribute('aria-label', f.name + ' 원단');
      LP.tap(b, () => selectFabric(i));
      fabEl.appendChild(b);
    });
    const paintEl = LP.$('couture-paint');
    if(paintEl){
      paintEl.innerHTML = '';
      PAINTS.forEach((p, i) => {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'swatch sm' + (i === S.paint ? ' on' : '');
        b.style.background = p.hex; b.setAttribute('aria-label', p.name + ' 패턴 색');
        b.addEventListener('pointerdown', (e) => { if(e.cancelable) e.preventDefault(); selectPaint(i); });
        paintEl.appendChild(b);
      });
    }
  }

  function init(){
    canvas = LP.$('couture-canvas');
    if(!canvas) return;
    ctx = canvas.getContext('2d');
    stage = LP.$('couture-stage');
    fxEl = LP.$('couture-fx');
    const mk = () => { const c = document.createElement('canvas'); c.width = CW; c.height = CH; return c; };
    maskCanvas = mk(); mctx = maskCanvas.getContext('2d');
    baseCanvas = mk(); bctx = baseCanvas.getContext('2d');
    decoCanvas = mk(); dctx = decoCanvas.getContext('2d');
    clipCanvas = mk(); cctx = clipCanvas.getContext('2d');

    buildSwatches();
    syncFreeUI();
    document.querySelectorAll('#couture-silhouette .sil').forEach(b => LP.tap(b, () => selectSil(b.dataset.sil)));
    document.querySelectorAll('#couture-patterns .tool').forEach(b => LP.tap(b, () => selectPattern(b.dataset.pat)));
    document.querySelectorAll('#couture-stamps .stamp-btn').forEach(b => LP.tap(b, () => selectStamp(b.dataset.stamp)));
    LP.tap(LP.$('couture-new'), newOutfit);
    LP.tap(LP.$('couture-save'), save);

    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointercancel', onUp);
    canvas.addEventListener('contextmenu', e => e.preventDefault());
    canvas.addEventListener('touchmove', e => e.preventDefault(), { passive: false });

    needBase = true;
    render();
    loadArt('dress').then(rec => {
      if(S.sil === 'dress'){ curArt = rec; needBase = true; render(); }
    }).catch(e => console.warn(e));
    loadArt('coat'); loadArt('tutu'); loadArt('beret');
    LP.loadImg('assets/room-atelier.webp').catch(() => {});
  }

  LP.rooms.couture = {
    enter(){ requestRender(); },
    leave(){ drawing = false; },
    state: S,
    debug: { selectSil, selectPattern, selectStamp, selectFabric, selectPaint, render, newOutfit, loadArt, artCache }
  };

  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
