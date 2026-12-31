/* =========================================================
   👗 오트쿠튀르 아틀리에 — couture.js
   옷 실루엣 4종 + 원단 색 + 옷 안쪽에만 클리핑되는 패턴 브러시(스트라이프·도트·자유)
   + 모양 도장 톡톡(리본·꽃·하트·별·진주·에펠탑·나비) + PNG 저장
   ========================================================= */
(function(){
  'use strict';
  const LP = window.LP;
  const CW = 900, CH = 1100;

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

  /* ---------- 옷 실루엣 (viewBox 360×450) ---------- */
  const SILS = {
    dress: {
      name: '클래식 원피스',
      parts: [
        'M146 96 C136 100 130 110 132 124 C118 118 102 126 100 142 C98 158 110 168 126 164 C130 180 140 194 152 202 C132 240 106 322 94 396 C118 408 148 412 180 412 C212 412 242 408 266 396 C254 322 228 240 208 202 C220 194 230 180 234 164 C250 168 262 158 260 142 C258 126 242 118 228 124 C230 110 224 100 214 96 C208 104 194 108 180 108 C166 108 152 104 146 96 Z'
      ],
      seams: ['M180 202 L180 410'],
      buttons: [[180, 228], [180, 260], [180, 292]]
    },
    trench: {
      name: '파리 트렌치코트',
      parts: [
        'M150 80 L180 126 L210 80 C230 84 246 94 250 106 C256 152 262 252 268 332 C270 380 272 404 272 412 C240 418 210 420 180 420 C150 420 120 418 88 412 C88 404 90 380 92 332 C98 252 104 152 110 106 C114 94 130 84 150 80 Z',
        'M112 106 C92 114 76 134 68 172 C60 216 58 266 62 302 C66 316 96 318 104 306 C106 266 108 224 112 188 C114 162 116 130 112 106 Z',
        'M248 106 C268 114 284 134 292 172 C300 216 302 266 298 302 C294 316 264 318 256 306 C254 266 252 224 248 188 C246 162 244 130 248 106 Z',
        'M150 80 L180 126 L148 142 L126 100 Z',
        'M210 80 L180 126 L212 142 L234 100 Z',
        'M111 212 L249 212 L251 240 L109 240 Z'
      ],
      seams: ['M180 126 L180 420'],
      buttons: [[150, 226], [212, 226], [180, 292], [180, 330], [180, 368]]
    },
    tutu: {
      name: '발레리나 튜튀',
      parts: [
        'M150 96 L160 96 L164 124 L152 128 Z',
        'M210 96 L200 96 L196 124 L208 128 Z',
        'M152 118 C162 128 172 132 180 132 C188 132 198 128 208 118 L210 130 C216 152 216 178 208 196 L152 196 C144 178 144 152 150 130 Z',
        'M152 190 L208 190 L212 206 L148 206 Z',
        'M152 204 C120 212 80 226 54 250 C36 266 30 284 42 296 C62 314 110 326 180 326 C250 326 298 314 318 296 C330 284 324 266 306 250 C280 226 240 212 208 204 Z'
      ],
      seams: ['M58 266 C120 282 240 282 302 266', 'M46 296 C120 312 240 312 314 296'],
      buttons: []
    },
    free: {
      name: '자유 도안 (빈 화면)',
      free: true,
      parts: [],
      seams: [],
      buttons: []
    },
    beret: {
      name: '베레모 셋업',
      parts: [
        'M130 64 C130 40 154 28 182 28 C216 28 240 44 238 64 C237 78 220 84 196 84 L160 84 C140 84 130 76 130 64 Z',
        'M180 28 L181 16 L189 16 L187 28 Z',
        'M150 84 L206 84 L204 97 L152 97 Z',
        'M148 112 C160 122 170 126 180 126 C190 126 200 122 212 112 L220 120 C224 150 226 190 228 228 L132 228 C134 190 136 150 140 120 Z',
        'M140 120 C126 124 114 134 108 150 C104 162 112 172 126 168 C134 166 140 158 142 146 Z',
        'M220 120 C234 124 246 134 252 150 C256 162 248 172 234 168 C226 166 220 158 218 146 Z',
        'M136 240 L224 240 C234 272 242 302 246 326 C218 334 186 338 180 338 C174 338 142 334 114 326 C118 302 126 272 136 240 Z'
      ],
      seams: ['M158 246 L150 330', 'M180 242 L180 336', 'M202 246 L210 330'],
      buttons: []
    }
  };

  const S = { sil: 'dress', fabric: 1, paint: 1, pattern: 'stripe', stamp: 'none' };

  let canvas, ctx, maskCanvas, mctx, baseCanvas, bctx, decoCanvas, dctx, clipCanvas, cctx, fxEl, stage;
  let ox, oy, sc;
  let drawing = false, lastPt = null, prevMid = null, stampRnd = 0;
  let rafPending = false;
  const maskDirty = true;
  let needBase = true;

  function rr(c, x, y, w, h, r){
    r = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }
  function seeded(seed){ let s = seed; return function(){ s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }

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
    // 바닥 그림자 · 옷걸이 폴 (빈 화면 자유 도안은 종이만)
    if(!SILS[S.sil].free){
      c.save();
      c.fillStyle = 'rgba(120,80,50,.16)';
      c.beginPath(); c.ellipse(CW / 2, oy + 432 * sc, 190, 22, 0, 0, Math.PI * 2); c.fill();
      c.restore();
      c.save();
      c.strokeStyle = 'rgba(180,140,95,.55)'; c.lineWidth = 10; c.lineCap = 'round';
      c.beginPath(); c.moveTo(CW / 2, oy + 400 * sc); c.lineTo(CW / 2, oy + 448 * sc); c.stroke();
      c.beginPath(); c.moveTo(CW / 2 - 70, oy + 448 * sc); c.lineTo(CW / 2 + 70, oy + 448 * sc); c.stroke();
      c.restore();
    } else {
      // 자유 도안: 종이 안쪽 아기자기한 점선 가이드
      c.save();
      c.strokeStyle = 'rgba(210,170,120,.22)'; c.setLineDash([14, 16]); c.lineWidth = 4; c.lineCap = 'round';
      rr(c, 70, 70, CW - 140, CH - 140, 36); c.stroke();
      c.restore();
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
    mctx.setTransform(sc, 0, 0, sc, ox, oy);
    mctx.fillStyle = '#ffffff';
    for(const p of sil.parts) mctx.fill(new Path2D(p));
    mctx.setTransform(1, 0, 0, 1, 0, 0);

    // 바탕 원단
    bctx.setTransform(1, 0, 0, 1, 0, 0);
    bctx.globalCompositeOperation = 'source-over';
    bctx.clearRect(0, 0, CW, CH);
    bctx.fillStyle = FABRICS[S.fabric].hex;
    bctx.fillRect(0, 0, CW, CH);
    // 수채화 느낌 명암
    bctx.globalCompositeOperation = 'source-atop';
    const g = bctx.createLinearGradient(ox, oy, ox + 360 * sc, oy + 450 * sc);
    g.addColorStop(0, 'rgba(255,255,255,.34)');
    g.addColorStop(0.45, 'rgba(255,255,255,0)');
    g.addColorStop(1, 'rgba(70,45,35,.20)');
    bctx.fillStyle = g; bctx.fillRect(0, 0, CW, CH);
    const rg = bctx.createRadialGradient(ox + 150 * sc, oy + 150 * sc, 10, ox + 180 * sc, oy + 220 * sc, 300 * sc);
    rg.addColorStop(0, 'rgba(255,255,255,.26)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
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
    if(!sil.free){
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
    // 3) 옷 테두리 · 솔기 · 단추
    ctx.save();
    ctx.setTransform(sc, 0, 0, sc, ox, oy);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(74,54,44,.55)'; ctx.lineWidth = 2.4;
    for(const p of sil.parts) ctx.stroke(new Path2D(p));
    ctx.strokeStyle = 'rgba(74,54,44,.32)'; ctx.lineWidth = 1.5; ctx.setLineDash([4, 5]);
    for(const s of (sil.seams || [])) ctx.stroke(new Path2D(s));
    ctx.setLineDash([]);
    for(const [bx, by] of (sil.buttons || [])){
      ctx.beginPath(); ctx.arc(bx, by, 4.6, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,252,244,.95)'; ctx.fill();
      ctx.strokeStyle = 'rgba(90,60,40,.55)'; ctx.lineWidth = 1.6; ctx.stroke();
    }
    ctx.restore();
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
    const d = document.createElement('canvas').getContext('2d');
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
    const r = 27;
    if(S.pattern === 'free'){
      dctx.lineCap = 'round'; dctx.lineJoin = 'round';
      dctx.strokeStyle = PAINTS[S.paint].hex; dctx.lineWidth = SILS[S.sil].free ? 26 : 16;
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
    drawStampShape(dctx, S.stamp, x, y, 88 + (stampRnd % 2) * 6);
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
    // 마스크 픽셀 검사 (대략 4px 간격 샘플)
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
    canvas.setAttribute('aria-label', free ? '자유 도안 캔버스 (빈 화면)' : '옷 디자인 캔버스');
  }
  function selectSil(id){
    if(!SILS[id] || S.sil === id) return;
    S.sil = id;
    clearDeco();
    needBase = true;
    document.querySelectorAll('#couture-silhouette .sil').forEach(c => c.classList.toggle('on', c.dataset.sil === id));
    syncFreeUI();
    if(SILS[id].free){
      selectPattern('free');
      LP.toast('✏️ 자유 도안! 붓으로 옷을 그리고 도장·패턴도 찍어 보세요!', 2200);
    }
    LP.sfx.popSoft();
    render();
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

    sc = Math.min(CW * 0.92 / 360, CH * 0.92 / 450);
    ox = (CW - 360 * sc) / 2;
    oy = (CH - 450 * sc) / 2;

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
    LP.loadImg('assets/room-atelier.webp').catch(() => {});
  }

  LP.rooms.couture = {
    enter(){ requestRender(); },
    leave(){ drawing = false; },
    state: S,
    debug: { selectSil, selectPattern, selectStamp, selectFabric, selectPaint, render, newOutfit }
  };

  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
