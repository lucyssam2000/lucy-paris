/* =========================================================
   🎨 몽마르트 미술방 — art.js
   크게 넓힌 캔버스(900×960) · 색깔 팔레트 · 🪣 페인트 붓기(플러드필 + 되돌리기) ·
   되돌리기 / 모두 지우기 · PNG 저장
   배경: 백지 이젤 / 에펠탑 / 센 강 / 모나리자 따라 그리기(가이드 투명도·숨기기)
   ========================================================= */
(function(){
  'use strict';
  const LP = window.LP;
  const W = 900, H = 960;

  const COLORS = [
    { hex: '#e8556d', name: '딸기' }, { hex: '#ff8a4c', name: '주황' }, { hex: '#ffd24d', name: '노랑' },
    { hex: '#7fcf6b', name: '연두' }, { hex: '#3fb3a6', name: '민트' }, { hex: '#5aa9e6', name: '하늘' },
    { hex: '#3d5fb8', name: '파랑' }, { hex: '#9a7cd8', name: '보라' }, { hex: '#f48fb8', name: '분홍' },
    { hex: '#8a5a3c', name: '갈색' }, { hex: '#4a3b32', name: '먹색' }, { hex: '#ffffff', name: '흰색' }
  ];
  const SIZES = [
    { px: 5, label: '🖌️ 얇게' }, { px: 11, label: '🖌️ 보통' }, { px: 22, label: '🖌️ 굵게' }
  ];
  const BGS = {
    paper: { src: null, trace: null, name: '백지 이젤' },
    eiffel: { src: 'assets/bg-eiffel-day.webp', trace: 'assets/eiffel-trace.webp', name: '에펠탑', cap: '🗼 에펠탑 원본', tip: '🗼 에펠탑 원본을 보고 연한 밑그림을 따라 그려 보세요!' },
    seine: { src: 'assets/bg-seine-sunset.webp', trace: 'assets/seine-trace.webp', name: '센 강', cap: '🌅 센 강 원본', tip: '🌅 센 강 원본을 보고 연한 밑그림을 따라 그려 보세요!' },
    mona: { src: 'assets/mona-lisa-original.webp', trace: 'assets/mona-lisa-trace.webp', name: '모나리자 따라 그리기', cap: '🖼️ 모나리자 원본', tip: '🖼️ 모나리자 원본(컬러)을 보고 선을 따라 색칠해 보세요!' }
  };

  const S = { bg: 'paper', color: '#3d5fb8', sizeIdx: 1, guideOpacity: 55, guideVisible: true, colorIdx: 6, bucket: false };

  let canvas, ctx, stage, fillCanvas, fctx, bgImg, guideImg, guideRow, guideRange, guideToggle, sizeBtn, bucketBtn, paletteEl;
  let miniEl, miniImgEl, miniCapEl; 
  let drawing = false, lastPt = null, prevMid = null, curPointer = null;
  const undoStack = [];
  const MAX_UNDO = 12;
  let lastBrushSfx = 0;
  let lastBucketToast = 0;
  const bgCache = {};

  function snapLayer(src){
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    c.getContext('2d').drawImage(src, 0, 0);
    return c;
  }
  /* 붓 획 캔버스와 페인트 붓기(색칠) 캔버스를 한 번에 되돌리기 스냅샷으로 저장 */
  function pushUndo(){
    undoStack.push({ ink: snapLayer(canvas), fill: snapLayer(fillCanvas) });
    if(undoStack.length > MAX_UNDO) undoStack.shift();
  }
  function undo(){
    if(!undoStack.length){ LP.toast('되돌릴 그림이 없어요 🙂'); return; }
    const snap = undoStack.pop();
    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(snap.ink, 0, 0);
    fctx.clearRect(0, 0, W, H);
    fctx.drawImage(snap.fill, 0, 0);
    LP.sfx.popSoft();
  }
  function clearAll(){
    if(!hasInk()){ LP.toast('이미 깨끗한 캔버스예요 ✨'); return; }
    pushUndo();
    ctx.clearRect(0, 0, W, H);
    fctx.clearRect(0, 0, W, H);
    LP.sfx.popSoft();
  }
  function hasInk(){
    const d = ctx.getImageData(0, 0, W, H).data;
    for(let i = 3; i < d.length; i += 4 * 97){ if(d[i] > 10) return true; }
    const f = fctx.getImageData(0, 0, W, H).data;
    for(let i = 3; i < f.length; i += 4 * 97){ if(f[i] > 10) return true; }
    return false;
  }

  /* ---------- 🪣 페인트 붓기 — 스캔라인 플러드필 (그린 선이 벽!) ----------
     누른 자리에서 연결된 '선이 아닌 곳'을 한 번에 칠해요.
     이미 칠한 곳도 다시 톡 누르면 새 색으로 덮어써요(색칠공부처럼).
     되돌리기 스냅샷은 pushUndo가 붓 획 + 색칠을 함께 저장합니다. */
  function hexToRgb(hex){
    const m = /^#?([0-9a-f]{6})$/i.exec(hex || '');
    const n = m ? parseInt(m[1], 16) : 0x3d5fb8;
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function floodFillAt(p){
    const WALL_ALPHA = 48;             // 이보다 진하면 '그린 선(벽)'
    const px = Math.round(p.x), py = Math.round(p.y);
    if(px < 0 || py < 0 || px >= W || py >= H) return null;
    const ink = ctx.getImageData(0, 0, W, H).data;
    const isWall = (x, y) => ink[(y * W + x) * 4 + 3] > WALL_ALPHA;
    // 누른 자리가 선 위면 가까운 빈 곳 찾기
    const nearestOpen = (x0, y0) => {
      if(!isWall(x0, y0)) return [x0, y0];
      const maxR = 56, step = 2;
      for(let r = step; r <= maxR; r += step){
        const n = Math.max(12, Math.round(r * 1.6));
        for(let a = 0; a < n; a++){
          const ang = (a / n) * Math.PI * 2;
          const x = Math.round(x0 + Math.cos(ang) * r), y = Math.round(y0 + Math.sin(ang) * r);
          if(x >= 0 && y >= 0 && x < W && y < H && !isWall(x, y)) return [x, y];
        }
      }
      return null;
    };
    const start = nearestOpen(px, py);
    if(!start) return null;
    // 스캔라인 플러드필
    const seen = new Uint8Array(W * H);
    const stack = [];
    const sx = start[0], sy = start[1];
    if(isWall(sx, sy)) return null;
    stack.push(sy * W + sx); seen[sy * W + sx] = 1;
    let count = 0;
    while(stack.length){
      const idx = stack.pop();
      const y = (idx / W) | 0;
      let x1 = idx % W;
      let xl = x1;
      while(xl > 0 && !isWall(xl - 1, y) && !seen[y * W + xl - 1]) xl--;
      let xr = x1;
      while(xr < W - 1 && !isWall(xr + 1, y) && !seen[y * W + xr + 1]) xr++;
      for(let x = xl; x <= xr; x++){
        seen[y * W + x] = 1; count++;
      }
      // 위·아래 줄로 확장
      for(const ny of [y - 1, y + 1]){
        if(ny < 0 || ny >= H) continue;
        let x = xl;
        while(x <= xr){
          if(!isWall(x, ny) && !seen[ny * W + x]){
            stack.push(ny * W + x);
            seen[ny * W + x] = 1;
            while(x <= xr && !isWall(x, ny) && !seen[ny * W + x]) x++;
          } else x++;
        }
      }
    }
    if(count < 24) return null;
    const [r, g, b] = hexToRgb(S.color);
    const img = fctx.getImageData(0, 0, W, H);
    const d = img.data;
    for(let i = 0; i < W * H; i++){
      if(!seen[i]) continue;
      const k = i * 4;
      d[k] = r; d[k + 1] = g; d[k + 2] = b; d[k + 3] = 255;
    }
    fctx.putImageData(img, 0, 0);
    return count;
  }
  function paintAt(p){
    LP.sound.ensure();
    pushUndo();
    const n = floodFillAt(p);
    if(!n){
      undoStack.pop();                // 실패한 터치는 되돌리기 칸을 차지하지 않아요
      LP.sfx.tick();
      const now = performance.now();
      if(now - lastBucketToast > 1800){
        lastBucketToast = now;
        LP.toast('빈 곳이나 그린 선 안쪽을 톡 눌러 주세요 🪣');
      }
      return;
    }
    LP.sfx.popSoft();
    LP.sfx.brush();
    const r = canvas.getBoundingClientRect();
    LP.sparks(stage, p.x / W * r.width, p.y / H * r.height, 6, ['💧','✨','💦','🎨']);
  }
  function setBucket(on){
    S.bucket = (on == null) ? !S.bucket : !!on;
    if(bucketBtn){
      bucketBtn.classList.toggle('on', S.bucket);
      bucketBtn.setAttribute('aria-pressed', String(S.bucket));
      bucketBtn.textContent = S.bucket ? '🪣 붓 내려놓기' : '🪣 페인트 붓기';
    }
    canvas.classList.toggle('bucket-on', S.bucket);
    LP.sfx.tick();
    if(S.bucket) LP.toast('🪣 페인트 붓! 그린 선 안쪽을 톡 누르면 사르르 칠해져요', 2400);
  }

  function toCanvas(e){
    const r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height };
  }
  function strokeStyleNow(){
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.strokeStyle = S.color; ctx.fillStyle = S.color;
    ctx.lineWidth = SIZES[S.sizeIdx].px;
  }
  function onDown(e){
    if(e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    const p = toCanvas(e);
    if(S.bucket){
      paintAt(p);
      return;
    }
    try{ canvas.setPointerCapture(e.pointerId); }catch(err){}
    pushUndo();
    drawing = true;
    lastPt = p; prevMid = p;
    strokeStyleNow();
    ctx.beginPath(); ctx.arc(p.x, p.y, ctx.lineWidth / 2, 0, Math.PI * 2); ctx.fill();
    LP.sound.ensure();
  }
  function onMove(e){
    if(!drawing) return;
    const list = (e.getCoalescedEvents ? e.getCoalescedEvents() : null) || [e];
    for(const ev of list){
      const p = toCanvas(ev);
      const mid = { x: (lastPt.x + p.x) / 2, y: (lastPt.y + p.y) / 2 };
      strokeStyleNow();
      ctx.beginPath();
      ctx.moveTo(prevMid.x, prevMid.y);
      ctx.quadraticCurveTo(lastPt.x, lastPt.y, mid.x, mid.y);
      ctx.stroke();
      prevMid = mid; lastPt = p;
    }
    const now = performance.now();
    if(now - lastBrushSfx > 120){ lastBrushSfx = now; LP.sfx.brush(); }
  }
  function onUp(e){
    if(!drawing) return;
    drawing = false;
    if(lastPt && prevMid){
      strokeStyleNow();
      ctx.beginPath(); ctx.moveTo(prevMid.x, prevMid.y); ctx.lineTo(lastPt.x, lastPt.y); ctx.stroke();
    }
    lastPt = null; prevMid = null;
  }

  /* ---------- 배경 (에펠탑 · 센 강 · 모나리자 = 원본 미니 액자 + 연한 밑그림 가이드로 통일) ---------- */
  function applyBg(){
    const b = BGS[S.bg];
    const tracing = S.bg !== 'paper';
    bgImg.hidden = true;
    if(tracing){
      const traceSrc = b.trace;
      if(guideImg.getAttribute('data-src') !== traceSrc){
        guideImg.src = traceSrc;
        guideImg.setAttribute('data-src', traceSrc);
      }
      guideImg.alt = b.name + ' 따라 그리기 반투명 선화 가이드';
      guideImg.hidden = !S.guideVisible;
      guideImg.style.opacity = String(S.guideOpacity / 100);
      guideRow.hidden = false;
      miniEl.hidden = false;
      if(miniImgEl.getAttribute('data-src') !== b.src){
        miniImgEl.src = b.src;
        miniImgEl.setAttribute('data-src', b.src);
      }
      miniImgEl.alt = b.cap + ' 컬러 미리보기';
      miniCapEl.textContent = b.cap;
      guideToggle.textContent = S.guideVisible ? '👁️ 가이드 숨기기' : '👁️ 가이드 보기';
      guideToggle.classList.toggle('on', !S.guideVisible);
      guideToggle.setAttribute('aria-pressed', String(S.guideVisible));
    } else {
      guideImg.hidden = true; guideRow.hidden = true; miniEl.hidden = true;
    }
    document.querySelectorAll('#art-bg .abg').forEach(c => c.classList.toggle('on', c.dataset.artbg === S.bg));
  }
  function setBg(mode){
    if(!BGS[mode]) return;
    S.bg = mode; applyBg(); LP.sfx.popSoft();
    const b = BGS[mode];
    if(b.tip && miniEl) LP.toast(b.tip, 2200);
  }
  function setGuideOpacity(v){
    S.guideOpacity = LP.clamp(Number(v) || 0, 10, 100);
    if(S.bg !== 'paper' && S.guideVisible) guideImg.style.opacity = String(S.guideOpacity / 100);
  }
  function toggleGuide(){
    if(S.bg === 'paper') return;
    S.guideVisible = !S.guideVisible;
    guideImg.hidden = !S.guideVisible;
    if(S.guideVisible) guideImg.style.opacity = String(S.guideOpacity / 100);
    guideToggle.textContent = S.guideVisible ? '👁️ 가이드 숨기기' : '👁️ 가이드 보기';
    guideToggle.classList.toggle('on', !S.guideVisible);
    guideToggle.setAttribute('aria-pressed', String(S.guideVisible));
    LP.sfx.tick();
  }

  /* ---------- 팔레트 ---------- */
  function buildPalette(){
    paletteEl.innerHTML = '';
    COLORS.forEach((c, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'swatch' + (i === S.colorIdx ? ' on' : '');
      b.style.background = c.hex;
      b.setAttribute('aria-label', c.name + ' 색');
      b.dataset.color = c.hex;
      LP.tap(b, () => selectColor(i));
      paletteEl.appendChild(b);
    });
  }
  function selectColor(i){
    S.colorIdx = i; S.color = COLORS[i].hex;
    paletteEl.querySelectorAll('.swatch').forEach((el, k) => el.classList.toggle('on', k === i));
    LP.sfx.tick();
  }
  function cycleSize(){
    S.sizeIdx = (S.sizeIdx + 1) % SIZES.length;
    sizeBtn.textContent = SIZES[S.sizeIdx].label;
    LP.sfx.tick();
  }

  /* ---------- 저장 ---------- */
  async function save(){
    const EW = 900, EH = Math.round(900 * H / W);
    const ex = document.createElement('canvas');
    ex.width = EW; ex.height = EH;
    const c = ex.getContext('2d');
    c.fillStyle = '#fffdf8'; c.fillRect(0, 0, EW, EH);
    if(S.bg !== 'paper' && S.guideVisible){
      try{
        const im = await LP.loadImg(BGS[S.bg].trace);
        c.save();
        c.globalAlpha = S.guideOpacity / 100;
        const s = Math.min(EW / im.naturalWidth, EH / im.naturalHeight);
        const dw = im.naturalWidth * s, dh = im.naturalHeight * s;
        c.drawImage(im, (EW - dw) / 2, (EH - dh) / 2, dw, dh);
        c.restore();
      }catch(e){ console.warn(e); }
    }
    // 페인트 붓기(색칠)가 밑에, 붓 획이 위에 — 화면과 똑같은 순서로 저장
    c.drawImage(fillCanvas, 0, 0, EW, EH);
    c.drawImage(canvas, 0, 0, EW, EH);
    LP.drawWatermark(c, EW, EH);
    const tag = S.bg === 'mona' ? 'monalisa' : (S.bg === 'paper' ? 'eisel' : S.bg);
    LP.downloadCanvas(ex, 'paris-art_' + tag + '_' + LP.fileStamp() + '.png');
    LP.sfx.sparkle();
    LP.host.cheer('art');
  }

  function init(){
    canvas = LP.$('art-canvas');
    if(!canvas) return;
    ctx = canvas.getContext('2d');
    stage = LP.$('art-stage');
    // 페인트 붓기 색칠은 붓 획 캔버스 '아래'에 깔리는 전용 캔버스
    fillCanvas = document.createElement('canvas');
    fillCanvas.id = 'art-fill-canvas';
    fillCanvas.className = 'art-fill-canvas';
    fillCanvas.width = W; fillCanvas.height = H;
    fillCanvas.setAttribute('aria-hidden', 'true');
    stage.insertBefore(fillCanvas, canvas);
    fctx = fillCanvas.getContext('2d');
    bucketBtn = LP.$('art-bucket');
    bgImg = LP.$('art-bg-img');
    guideImg = LP.$('art-guide-img');
    guideRow = LP.$('art-guide-row');
    guideRange = LP.$('art-guide-opacity');
    guideToggle = LP.$('art-guide-toggle');
    sizeBtn = LP.$('art-size');
    paletteEl = LP.$('art-palette');
    miniEl = LP.$('art-mini');
    miniImgEl = LP.$('art-mini-img');
    miniCapEl = LP.$('art-mini-cap');

    buildPalette();
    applyBg();

    document.querySelectorAll('#art-bg .abg').forEach(b => LP.tap(b, () => setBg(b.dataset.artbg)));
    guideRange.addEventListener('input', (e) => setGuideOpacity(e.target.value));
    LP.tap(guideToggle, toggleGuide);
    LP.tap(sizeBtn, cycleSize);
    if(bucketBtn) LP.tap(bucketBtn, () => setBucket());
    LP.tap(LP.$('art-undo'), undo);
    LP.tap(LP.$('art-clear'), clearAll);
    LP.tap(LP.$('art-save'), save);

    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointercancel', onUp);
    canvas.addEventListener('pointerleave', (e) => { if(drawing && e.buttons === 0) onUp(e); });
    canvas.addEventListener('contextmenu', e => e.preventDefault());
    canvas.addEventListener('touchmove', e => e.preventDefault(), { passive: false });
  }

  LP.rooms.art = {
    enter(){ LP.sound.ensure(); },
    leave(){ if(drawing) drawing = false; },
    state: S,
    debug: { setBg, toggleGuide, undo, clearAll, save, hasInk, setBucket, paintAt, floodFillAt }
  };

  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
