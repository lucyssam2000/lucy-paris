/* =========================================================
   📸 파리 스냅사진관 — snap.js
   배경(에펠탑·센 강 노을·몽마르트 카페) 보케 블러 + 인물 또렷
   필름 필터 3종 · PARIS 2026 스탬프 · PNG 저장 · 인쇄
   ========================================================= */
(function(){
  'use strict';
  const LP = window.LP;
  const W = 900, H = 1125;

  const BGS = {
    eiffel: { src: 'assets/bg-eiffel-day.webp', name: '에펠탑', pos: 0.42 },
    seine: { src: 'assets/bg-seine-sunset.webp', name: '센 강 노을', pos: 0.50 },
    cafe: { src: 'assets/bg-cafe-street.webp', name: '몽마르트 카페', pos: 0.52 }
  };
  const FILTERS = {
    morning: { name: '파리 아침', css: 'saturate(1.06) brightness(1.05) contrast(.97) sepia(.10) hue-rotate(-4deg)' },
    sunset: { name: '노을 필름', css: 'saturate(1.22) contrast(1.04) brightness(1.02) sepia(.22) hue-rotate(-12deg)' },
    bw: { name: '빈티지 흑백', css: 'grayscale(1) contrast(1.08) brightness(1.03) sepia(.15)' }
  };

  const S = { src: 'avatar-lucy', bg: 'eiffel', filter: 'morning', bokeh: 55, stamp: true, shotTaken: false, shooting: false };
  let canvas, ctx, bdCanvas, bdCtx, video, flashEl, countEl, markEl, saveBtn, printBtn, shootBtn;
  let active = false, rafId = 0, dirty = true, bdDirty = true;
  let camStream = null, uploadImg = null;
  let avatarImgs = {};
  let bdImg = null, bdImgKey = '';

  function seeded(seed){ let s = seed; return function(){ s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
  const rnd = seeded(1234);
  const BOKEH = Array.from({ length: 20 }, () => ({
    x: rnd() * W, y: rnd() * H * 0.85, r: 26 + rnd() * 58,
    a: 0.10 + rnd() * 0.16, warm: rnd() > 0.35
  }));

  function drawCover(c, img, dx, dy, dw, dh, focusY){
    const iw = img.videoWidth || img.naturalWidth || img.width;
    const ih = img.videoHeight || img.naturalHeight || img.height;
    if(!iw || !ih) return;
    const s = Math.max(dw / iw, dh / ih);
    const sw = Math.min(iw, dw / s), sh = Math.min(ih, dh / s);
    const sx = (iw - sw) / 2;
    const fy = focusY == null ? 0.5 : focusY;
    const sy = (ih - sh) * fy;
    c.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
  }
  function archPath(c, cx, w, topY, bottomY){
    const r = w / 2;
    c.beginPath();
    c.moveTo(cx - r, bottomY);
    c.lineTo(cx - r, topY + r);
    c.arc(cx, topY + r, r, Math.PI, 0);
    c.lineTo(cx + r, bottomY);
    c.closePath();
  }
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

  /* ---------- 배경(보케 블러) 캔버스 ---------- */
  function renderBackdrop(){
    bdCtx.clearRect(0, 0, W, H);
    bdCtx.fillStyle = '#f4e9d8'; bdCtx.fillRect(0, 0, W, H);
    const img = bdImg;
    if(!img) return;
    const blurPx = S.bokeh / 100 * 30;
    bdCtx.save();
    bdCtx.filter = 'blur(' + blurPx.toFixed(1) + 'px)';
    const m = Math.ceil(blurPx * 1.6) + 14;
    // 번짐 가장자리를 감싸도록 넉넉히 확대해서 그림
    const ex = m / (W / 2);
    drawCover(bdCtx, img, -m, -m + (BGS[S.bg].pos - 0.5) * 80, W + m * 2, H + m * 2, BGS[S.bg].pos);
    bdCtx.restore();
    // 보케 알갱이
    if(S.bokeh > 8){
      const k = S.bokeh / 100;
      bdCtx.save();
      for(const b of BOKEH){
        const g = bdCtx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r);
        const col = b.warm ? '255,236,200' : '255,205,220';
        g.addColorStop(0, 'rgba(' + col + ',' + (b.a * k).toFixed(3) + ')');
        g.addColorStop(0.7, 'rgba(' + col + ',' + (b.a * k * 0.5).toFixed(3) + ')');
        g.addColorStop(1, 'rgba(' + col + ',0)');
        bdCtx.fillStyle = g;
        bdCtx.beginPath(); bdCtx.arc(b.x, b.y, b.r, 0, Math.PI * 2); bdCtx.fill();
      }
      bdCtx.restore();
    }
    // 은은한 베일 + 비네트
    const vg = bdCtx.createRadialGradient(W / 2, H * 0.48, H * 0.28, W / 2, H * 0.5, H * 0.78);
    vg.addColorStop(0, 'rgba(255,248,235,0)');
    vg.addColorStop(1, 'rgba(60,40,25,.34)');
    bdCtx.fillStyle = vg; bdCtx.fillRect(0, 0, W, H);
    bdDirty = false;
  }

  /* ---------- 인물 ---------- */
  function drawAvatar(){
    const img = avatarImgs[S.src];
    if(!img) return;
    const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
    const targetH = H * 0.90;
    const targetW = targetH * iw / ih;
    const bx = W / 2 - targetW / 2 + 6;
    const by = H - targetH + 14;
    // 바닥 그림자
    ctx.save();
    const sg = ctx.createRadialGradient(W / 2, H - 26, 10, W / 2, H - 26, targetW * 0.52);
    sg.addColorStop(0, 'rgba(50,30,15,.34)'); sg.addColorStop(1, 'rgba(50,30,15,0)');
    ctx.fillStyle = sg;
    ctx.beginPath(); ctx.ellipse(W / 2, H - 22, targetW * 0.5, 34, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.drawImage(img, bx, by, targetW, targetH);
  }
  function drawArchSubject(){
    const cx = W / 2, w = W * 0.66, topY = H * 0.10, bottomY = H + 6;
    const r = w / 2;
    ctx.save();
    // 부드러운 그림자 테두리
    ctx.save();
    archPath(ctx, cx, w + 16, topY - 8, bottomY); ctx.fillStyle = 'rgba(40,25,12,.28)'; ctx.fill();
    ctx.restore();
    ctx.save();
    archPath(ctx, cx, w, topY, bottomY);
    ctx.clip();
    ctx.fillStyle = '#efe4d2'; ctx.fillRect(cx - r, topY, w, bottomY - topY);
    const srcEl = S.src === 'cam' ? video : uploadImg;
    if(S.src === 'cam' && video && video.readyState >= 2 && video.videoWidth){
      ctx.save();
      ctx.translate(2 * cx, 0); ctx.scale(-1, 1);
      drawCover(ctx, video, cx - r, topY, w, bottomY - topY, 0.42);
      ctx.restore();
    } else if(S.src === 'upload' && uploadImg){
      drawCover(ctx, uploadImg, cx - r, topY, w, bottomY - topY, 0.42);
    }
    ctx.restore();
    // 아치 창 테두리
    ctx.save();
    archPath(ctx, cx, w, topY, bottomY);
    ctx.lineWidth = 18; ctx.strokeStyle = 'rgba(255,250,240,.96)'; ctx.stroke();
    ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(190,150,105,.55)'; ctx.stroke();
    ctx.restore();
  }

  /* ---------- 스탬프 ---------- */
  function drawStamp(){
    if(!S.stamp) return;
    ctx.save();
    ctx.font = 'italic 700 46px Georgia, "Times New Roman", serif';
    ctx.textAlign = 'right'; ctx.textBaseline = 'alphabetic';
    try{ ctx.letterSpacing = '3px'; }catch(e){}
    const x = W - 44, y = H - 46;
    ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(70,30,5,.55)';
    ctx.strokeText('PARIS 2026', x, y);
    ctx.fillStyle = '#ffa23c';
    ctx.fillText('PARIS 2026', x, y);
    ctx.restore();
  }

  function render(){
    if(bdDirty || !bdImg){ renderBackdrop(); }
    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(bdCanvas, 0, 0);
    if(S.src === 'cam' || S.src === 'upload') drawArchSubject();
    else drawAvatar();
    drawStamp();
    canvas.style.filter = FILTERS[S.filter].css;
    dirty = false;
  }

  function loop(){
    if(!active) return;
    let live = false;
    if(S.src === 'cam' && video && video.readyState >= 2 && video.videoWidth) live = true;
    if(dirty || bdDirty || live) render();
    rafId = requestAnimationFrame(loop);
  }

  /* ---------- 소스 전환 ---------- */
  function stopCam(){
    if(camStream){ camStream.getTracks().forEach(t => { try{ t.stop(); }catch(e){} }); camStream = null; }
    if(video){ try{ video.srcObject = null; }catch(e){} }
  }
  function setSource(src){
    if(src === 'upload'){
      try{ LP.$('snap-file').click(); }catch(e){}
      return;
    }
    if(src === S.src){ syncSourceChips(); return; }
    if(S.src === 'cam' && src !== 'cam') stopCam();
    S.src = src;
    syncSourceChips();
    if(src === 'cam'){
      startCam();
    } else {
      dirty = true;
      LP.sfx.popSoft();
    }
  }
  async function startCam(){
    if(!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia){
      LP.toast('이 브라우저에서는 카메라를 못 써요. 캐릭터로 찍어 봐요! 👧');
      S.src = 'avatar-lucy'; syncSourceChips(); dirty = true; return;
    }
    LP.toast('📷 카메라를 켜는 중...');
    try{
      stopCam();
      camStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 960 } }, audio: false
      });
      video.srcObject = camStream;
      await video.play();
      S.src = 'cam'; syncSourceChips(); dirty = true;
      LP.sfx.popSoft();
      LP.toast('📷 카메라 켜짐! 포즈를 잡아 보세요 ✨');
    }catch(err){
      console.warn('camera failed', err);
      stopCam();
      S.src = 'avatar-lucy'; syncSourceChips(); dirty = true;
      LP.toast('카메라를 쓸 수 없어요 😢 캐릭터나 사진으로 찍어 봐요!');
    }
  }
  function onFile(e){
    const f = e.target.files && e.target.files[0];
    if(!f) return;
    const url = URL.createObjectURL(f);
    const im = new Image();
    im.onload = () => {
      uploadImg = im;
      if(S.src === 'cam') stopCam();
      S.src = 'upload';
      syncSourceChips();
      dirty = true;
      LP.sfx.popSoft();
      LP.toast('🖼️ 사진을 배경 앞에 세웠어요!');
      URL.revokeObjectURL(url);
    };
    im.onerror = () => { LP.toast('사진을 열 수 없어요 😢'); URL.revokeObjectURL(url); };
    im.src = url;
    e.target.value = '';
  }
  function syncSourceChips(){
    document.querySelectorAll('#snap-source .chip').forEach(c => c.classList.toggle('on', c.dataset.src === S.src));
  }
  function setBg(bg){
    if(!BGS[bg]) return;
    S.bg = bg;
    bdDirty = true; dirty = true;
    watchBg();
    document.querySelectorAll('#snap-bg .chip').forEach(c => c.classList.toggle('on', c.dataset.bg === bg));
    LP.sfx.popSoft();
  }
  function setFilter(f){
    if(!FILTERS[f]) return;
    S.filter = f;
    document.querySelectorAll('#snap-filter .fchip[data-filter]').forEach(c => c.classList.toggle('on', c.dataset.filter === f));
    dirty = true;
    LP.sfx.popSoft();
  }
  function setBokeh(v){
    S.bokeh = LP.clamp(Number(v) || 0, 0, 100);
    const out = LP.$('snap-bokeh-out');
    if(out) out.textContent = String(S.bokeh);
    bdDirty = true; dirty = true;
  }

  /* ---------- 촬영 ---------- */
  function beep(f, d, v){
    LP.sfx.tone({ f: f, type: 'sine', dur: d || .1, vol: v || .16 });
  }
  function shoot(){
    if(S.shooting) return;
    S.shooting = true;
    shootBtn.disabled = true;
    let n = 3;
    countEl.hidden = false; countEl.textContent = String(n);
    beep(660, .1, .14);
    const iv = setInterval(() => {
      n--;
      if(n > 0){
        countEl.textContent = String(n);
        beep(660, .1, .14);
      } else {
        clearInterval(iv);
        countEl.hidden = true;
        doCapture();
      }
    }, 420);
  }
  function doCapture(){
    render();
    flashEl.classList.remove('go');
    void flashEl.offsetWidth;
    flashEl.classList.add('go');
    LP.sfx.shutter();
    S.shotTaken = true;
    S.shooting = false;
    shootBtn.disabled = false;
    saveBtn.disabled = false; printBtn.disabled = false;
    markEl.hidden = false;
    clearTimeout(doCapture._t);
    doCapture._t = setTimeout(() => { markEl.hidden = true; }, 1500);
  }
  function buildExportCanvas(){
    render();
    const ex = document.createElement('canvas');
    ex.width = W; ex.height = H;
    const c = ex.getContext('2d');
    c.fillStyle = '#fff'; c.fillRect(0, 0, W, H);
    c.save();
    c.filter = FILTERS[S.filter].css;
    c.drawImage(canvas, 0, 0);
    c.restore();
    return ex;
  }
  function saveSnap(){
    const ex = buildExportCanvas();
    LP.downloadCanvas(ex, 'paris-snap_' + LP.fileStamp() + '.png');
    LP.sfx.sparkle();
  }
  function printSnap(){
    const ex = buildExportCanvas();
    const url = ex.toDataURL('image/png');
    const area = LP.$('print-area');
    area.innerHTML = '';
    const im = document.createElement('img');
    im.src = url; im.alt = '파리 스냅사진';
    area.appendChild(im);
    LP.sfx.popSoft();
    setTimeout(() => { try{ window.print(); }catch(e){ console.error(e); } }, 120);
  }

  function init(){
    canvas = LP.$('snap-canvas');
    if(!canvas) return;
    ctx = canvas.getContext('2d');
    bdCanvas = document.createElement('canvas');
    bdCanvas.width = W; bdCanvas.height = H;
    bdCtx = bdCanvas.getContext('2d');
    video = LP.$('snap-video');
    flashEl = LP.$('snap-flash');
    countEl = LP.$('snap-count');
    markEl = LP.$('snap-shot-mark');
    saveBtn = LP.$('snap-save');
    printBtn = LP.$('snap-print');
    shootBtn = LP.$('snap-shoot');

    document.querySelectorAll('#snap-source .chip').forEach(b => LP.tap(b, () => setSource(b.dataset.src)));
    document.querySelectorAll('#snap-bg .chip').forEach(b => LP.tap(b, () => setBg(b.dataset.bg)));
    document.querySelectorAll('#snap-filter .fchip[data-filter]').forEach(b => LP.tap(b, () => setFilter(b.dataset.filter)));
    const stampBtn = LP.$('snap-stamp-btn');
    LP.tap(stampBtn, () => {
      S.stamp = !S.stamp;
      stampBtn.classList.toggle('on', S.stamp);
      stampBtn.setAttribute('aria-pressed', String(S.stamp));
      dirty = true; LP.sfx.tick();
    });
    LP.$('snap-bokeh').addEventListener('input', (e) => setBokeh(e.target.value));
    LP.$('snap-file').addEventListener('change', onFile);
    LP.tap(shootBtn, shoot);
    LP.tap(saveBtn, saveSnap);
    LP.tap(printBtn, printSnap);

    // 아바타 이미지 미리 불러오기
    ['avatar-lucy', 'avatar-rui', 'avatar-lumi'].forEach(k => {
      LP.loadImg(LP.ASSETS[k]).then(im => { avatarImgs[k] = im; dirty = true; }).catch(() => {});
    });
  }

  async function loadBg(){
    const key = S.bg;
    try{
      const im = await LP.loadImg(BGS[key].src);
      if(S.bg !== key) return;
      bdImg = im; bdImgKey = key; bdDirty = true; dirty = true;
    }catch(e){ console.warn(e); }
  }
  // bg 변경 감지
  let lastBgKey = '';
  function watchBg(){
    if(lastBgKey !== S.bg){ lastBgKey = S.bg; loadBg(); }
  }

  LP.rooms.snap = {
    enter(){
      active = true;
      watchBg();
      lastNowReset();
      dirty = true; bdDirty = true;
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(loop);
    },
    leave(){
      active = false;
      cancelAnimationFrame(rafId);
      if(S.src === 'cam'){ stopCam(); S.src = 'avatar-lucy'; syncSourceChips(); dirty = true; }
    },
    state: S,
    debug: { render, buildExportCanvas, setSource, setBg, setBokeh, setFilter }
  };
  function lastNowReset(){}

  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
