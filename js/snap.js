/* =========================================================
   📸 파리 스냅사진관 — snap.js
   배경(에펠탑·센 강 노을·몽마르트 카페) 보케 블러 + 인물 또렷
   필름 필터 3종 · PARIS 2026 스탬프 · PNG 저장 · 인쇄
   촬영한 순간의 인물(카메라·사진·캐릭터)을 '얼어붙은' 사진 레이어로
   보관해, 찍은 사진이 사라지지 않고 폴라로이드 프레임에 남습니다.
   필터·스탬프·배경을 바꿔도 사진은 그대로 유지되고,
   '🔄 다시 찍기'를 눌러야 새 촬영으로 넘어갑니다.
   ========================================================= */
(function(){
  'use strict';
  const LP = window.LP;
  const W = 900, H = 1125;
  const STORE_KEY = 'lucyParis.snapShot.v1';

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

  const S = { src: 'avatar-lucy', bg: 'eiffel', filter: 'morning', bokeh: 55, stamp: true, shotTaken: false, shooting: false, frozen: false };
  let canvas, ctx, bdCanvas, bdCtx, video, flashEl, countEl, markEl, saveBtn, printBtn, shootBtn;
  let active = false, rafId = 0, dirty = true, bdDirty = true;
  let camStream = null, uploadImg = null, uploadUrl = null;
  let avatarImgs = {};
  let bdImg = null, bdImgKey = '';
  let subjectCanvas = null, sctx = null;   // 찍은 순간에 얼어붙은 인물(배경·필터 제외)
  let photoCanvas = null, pctx = null;     // 필터·스탬프를 입힌 사진 레이어
  let countdownIv = null;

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
    if(!img){ bdDirty = false; return; }
    const blurPx = S.bokeh / 100 * 30;
    bdCtx.save();
    bdCtx.filter = 'blur(' + blurPx.toFixed(1) + 'px)';
    const m = Math.ceil(blurPx * 1.6) + 14;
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

  /* ---------- 인물 (어떤 캔버스에도 그릴 수 있게 컨텍스트를 받음) ---------- */
  function drawAvatar(c){
    const img = avatarImgs[S.src];
    if(!img) return;
    const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
    if(!iw || !ih) return;
    const targetH = H * 0.90;
    const targetW = targetH * iw / ih;
    const bx = W / 2 - targetW / 2 + 6;
    const by = H - targetH + 14;
    // 바닥 그림자
    c.save();
    const sg = c.createRadialGradient(W / 2, H - 26, 10, W / 2, H - 26, targetW * 0.52);
    sg.addColorStop(0, 'rgba(50,30,15,.34)'); sg.addColorStop(1, 'rgba(50,30,15,0)');
    c.fillStyle = sg;
    c.beginPath(); c.ellipse(W / 2, H - 22, targetW * 0.5, 34, 0, 0, Math.PI * 2); c.fill();
    c.restore();
    c.drawImage(img, bx, by, targetW, targetH);
  }
  function drawArchSubject(c){
    const cx = W / 2, w = W * 0.66, topY = H * 0.10, bottomY = H + 6;
    const r = w / 2;
    c.save();
    // 부드러운 그림자 테두리
    c.save();
    archPath(c, cx, w + 16, topY - 8, bottomY); c.fillStyle = 'rgba(40,25,12,.28)'; c.fill();
    c.restore();
    c.save();
    archPath(c, cx, w, topY, bottomY);
    c.clip();
    c.fillStyle = '#efe4d2'; c.fillRect(cx - r, topY, w, bottomY - topY);
    if(S.src === 'cam' && video && video.readyState >= 2 && video.videoWidth){
      c.save();
      c.translate(2 * cx, 0); c.scale(-1, 1);
      drawCover(c, video, cx - r, topY, w, bottomY - topY, 0.42);
      c.restore();
    } else if(S.src === 'upload' && uploadImg){
      drawCover(c, uploadImg, cx - r, topY, w, bottomY - topY, 0.42);
    }
    c.restore();
    // 아치 창 테두리
    c.save();
    archPath(c, cx, w, topY, bottomY);
    c.lineWidth = 18; c.strokeStyle = 'rgba(255,250,240,.96)'; c.stroke();
    c.lineWidth = 5; c.strokeStyle = 'rgba(190,150,105,.55)'; c.stroke();
    c.restore();
  }
  function drawLiveSubject(c){
    if(S.src === 'cam' || S.src === 'upload') drawArchSubject(c);
    else drawAvatar(c);
  }

  /* ---------- 스탬프 ---------- */
  function drawStamp(c){
    if(!S.stamp) return;
    c.save();
    c.font = 'italic 700 46px Georgia, "Times New Roman", serif';
    c.textAlign = 'right'; c.textBaseline = 'alphabetic';
    try{ c.letterSpacing = '3px'; }catch(e){}
    const x = W - 44, y = H - 46;
    c.lineWidth = 6; c.strokeStyle = 'rgba(70,30,5,.55)';
    c.strokeText('PARIS 2026', x, y);
    c.fillStyle = '#ffa23c';
    c.fillText('PARIS 2026', x, y);
    c.restore();
  }

  function ensureSubject(){
    if(!subjectCanvas){
      subjectCanvas = document.createElement('canvas');
      subjectCanvas.width = W; subjectCanvas.height = H;
      sctx = subjectCanvas.getContext('2d');
    }
    return subjectCanvas;
  }

  /* ---------- 찍힌 사진(폴라로이드) 렌더링 ---------- */
  function renderPolaroid(c){
    if(!photoCanvas){
      photoCanvas = document.createElement('canvas');
      photoCanvas.width = W; photoCanvas.height = H;
      pctx = photoCanvas.getContext('2d');
    }
    pctx.setTransform(1, 0, 0, 1, 0, 0);
    pctx.clearRect(0, 0, W, H);
    const canFilter = (typeof pctx.filter === 'string');
    pctx.save();
    if(canFilter) pctx.filter = FILTERS[S.filter].css;
    pctx.drawImage(bdCanvas, 0, 0);
    pctx.drawImage(subjectCanvas, 0, 0);
    pctx.restore();
    if(S.stamp) drawStamp(pctx);

    c.save();
    // 따뜻한 종이 바탕
    const bg = c.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#fdf6ea'); bg.addColorStop(1, '#f2e5d0');
    c.fillStyle = bg; c.fillRect(0, 0, W, H);
    // 폴라로이드 흰 프레임 (그림자 포함)
    const fx = 40, fy = 34, fw = W - fx * 2, fh = H - fy - 116;   // 820 × 975
    c.save();
    c.shadowColor = 'rgba(70,45,20,.32)'; c.shadowBlur = 26; c.shadowOffsetY = 12;
    c.fillStyle = '#fffdf8';
    rr(c, fx - 22, fy - 22, fw + 44, H - 2 * (fy - 22), 26); c.fill();
    c.restore();
    // 사진 (찍은 순간 그대로 · 필터 입힘)
    c.save();
    rr(c, fx, fy, fw, fh, 12); c.clip();
    const s = Math.max(fw / W, fh / H);
    const dw = W * s, dh = H * s;
    c.drawImage(photoCanvas, fx + (fw - dw) / 2, fy + (fh - dh) / 2, dw, dh);
    c.restore();
    c.strokeStyle = 'rgba(120,90,60,.16)'; c.lineWidth = 3;
    rr(c, fx, fy, fw, fh, 12); c.stroke();
    // 아래 여백 캡션
    c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    try{ c.letterSpacing = '2px'; }catch(e){}
    c.fillStyle = '#6b4f3a';
    c.font = '40px Jua, "Apple SD Gothic Neo", sans-serif';
    c.fillText('루시의 파리 스냅', W / 2, H - 62);
    c.fillStyle = '#b07a3a';
    c.font = 'italic 700 27px Georgia, "Times New Roman", serif';
    c.fillText('Paris · 2026', W / 2, H - 24);
    try{ c.letterSpacing = '0px'; }catch(e){}
    c.restore();
  }

  function render(){
    if(bdDirty || !bdImg){ renderBackdrop(); }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, W, H);
    if(S.frozen && subjectCanvas){
      renderPolaroid(ctx);
      canvas.style.filter = 'none';
    } else {
      ctx.drawImage(bdCanvas, 0, 0);
      drawLiveSubject(ctx);
      drawStamp(ctx);
      canvas.style.filter = FILTERS[S.filter].css;
    }
    dirty = false;
  }

  function loop(){
    if(!active) return;
    let live = false;
    if(!S.frozen && S.src === 'cam' && video && video.readyState >= 2 && video.videoWidth) live = true;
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
    const wasFrozen = S.frozen;
    if(wasFrozen) clearShot(false);
    if(S.src === 'cam' && src !== 'cam') stopCam();
    if(src === S.src){
      syncSourceChips();
      if(src === 'cam') startCam();
      else { dirty = true; if(wasFrozen) LP.sfx.popSoft(); }
      return;
    }
    S.src = src;
    syncSourceChips();
    if(src === 'cam'){
      startCam();
    } else {
      dirty = true;
      LP.sfx.popSoft();
    }
  }
  function startCam(){
    if(!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia){
      LP.toast('이 브라우저에서는 카메라를 못 써요. 캐릭터로 찍어 봐요! 👧');
      S.src = 'avatar-lucy'; syncSourceChips(); dirty = true;
      return Promise.resolve(false);
    }
    LP.toast('📷 카메라를 켜는 중...');
    return navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 960 } }, audio: false
    }).then(stream => {
      stopCam();
      camStream = stream;
      video.srcObject = stream;
      video.muted = true;
      return video.play().catch(() => {});
    }).then(() => {
      S.src = 'cam'; syncSourceChips(); dirty = true;
      LP.sfx.popSoft();
      LP.toast('📷 카메라 켜짐! 포즈를 잡아 보세요 ✨');
      return true;
    }).catch(err => {
      console.warn('camera failed', err);
      stopCam();
      S.src = 'avatar-lucy'; syncSourceChips(); dirty = true;
      LP.toast('카메라를 쓸 수 없어요 😢 캐릭터나 사진으로 찍어 봐요!');
      return false;
    });
  }
  function onFile(e){
    const f = e.target.files && e.target.files[0];
    if(!f) return;
    // 이전 업로드 URL은 새 사진이 준비될 때까지 살려 둔다 (조기 해제로 사진이 사라지는 문제 방지)
    const url = URL.createObjectURL(f);
    const im = new Image();
    im.onload = () => {
      // 사진을 캔버스에 미리 복사해 두어 URL/메모리 문제와 무관하게 유지
      const uc = document.createElement('canvas');
      uc.width = W; uc.height = H;
      drawCover(uc.getContext('2d'), im, 0, 0, W, H, 0.42);
      uploadImg = uc;
      if(uploadUrl){ try{ URL.revokeObjectURL(uploadUrl); }catch(err){} }
      uploadUrl = url;
      if(S.frozen) clearShot(false);
      if(S.src === 'cam') stopCam();
      S.src = 'upload';
      syncSourceChips();
      dirty = true;
      LP.sfx.popSoft();
      LP.toast('🖼️ 사진을 배경 앞에 세웠어요!');
    };
    im.onerror = () => {
      LP.toast('사진을 열 수 없어요 😢');
      try{ URL.revokeObjectURL(url); }catch(err){}
    };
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
  function setShootLabel(){
    if(!shootBtn) return;
    shootBtn.textContent = S.frozen ? '🔄 다시 찍기' : '📸 찍기';
    shootBtn.classList.toggle('retake', S.frozen);
  }
  function clearShot(silent){
    S.frozen = false;
    S.shotTaken = false;
    if(sctx){ sctx.setTransform(1, 0, 0, 1, 0, 0); sctx.clearRect(0, 0, W, H); }
    if(saveBtn) saveBtn.disabled = true;
    if(printBtn) printBtn.disabled = true;
    setShootLabel();
    try{ sessionStorage.removeItem(STORE_KEY); }catch(e){}
    dirty = true;
    if(!silent) LP.sfx.tick();
  }
  function shoot(){
    if(S.shooting) return;
    if(S.frozen){
      // 다시 찍기: 얼어붙은 사진을 풀고 새 촬영으로
      clearShot(true);
      if(S.src === 'cam'){
        startCam().then(ok => { if(ok) countdown(); });
      } else {
        countdown();
      }
      return;
    }
    countdown();
  }
  function countdown(){
    S.shooting = true;
    shootBtn.disabled = true;
    let n = 3;
    countEl.hidden = false; countEl.textContent = String(n);
    beep(660, .1, .14);
    clearInterval(countdownIv);
    countdownIv = setInterval(() => {
      n--;
      if(n > 0){
        countEl.textContent = String(n);
        beep(660, .1, .14);
      } else {
        clearInterval(countdownIv); countdownIv = null;
        countEl.hidden = true;
        doCapture();
      }
    }, 420);
  }
  function doCapture(){
    if(S.src === 'cam' && !(video && video.readyState >= 2 && video.videoWidth)){
      S.shooting = false;
      shootBtn.disabled = false;
      LP.toast('📷 카메라 화면을 아직 못 읽었어요. 잠시 뒤 다시 찍어 주세요!');
      return;
    }
    if(bdDirty || !bdImg) renderBackdrop();
    // 1) 찍는 순간의 인물을 사진 레이어에 얼려 둔다 (배경·필터는 따로 합성)
    const sc = ensureSubject();
    sctx.setTransform(1, 0, 0, 1, 0, 0);
    sctx.clearRect(0, 0, W, H);
    drawLiveSubject(sctx);
    // 2) 카메라는 끄고, 사진은 폴라로이드로 고정
    if(S.src === 'cam') stopCam();
    S.frozen = true;
    S.shotTaken = true;
    S.shooting = false;
    shootBtn.disabled = false;
    saveBtn.disabled = false;
    printBtn.disabled = false;
    setShootLabel();
    dirty = true;
    render();
    persist();
    // 3) 셔터 연출
    flashEl.classList.remove('go');
    void flashEl.offsetWidth;
    flashEl.classList.add('go');
    LP.sfx.shutter();
    markEl.hidden = false;
    clearTimeout(doCapture._t);
    doCapture._t = setTimeout(() => { markEl.hidden = true; }, 1500);
  }

  /* ---------- 사진 유지(새로고침 대비) ---------- */
  function persist(){
    try{
      if(!subjectCanvas) return;
      const data = subjectCanvas.toDataURL('image/png');
      sessionStorage.setItem(STORE_KEY, JSON.stringify({
        subject: data, bg: S.bg, bokeh: S.bokeh, filter: S.filter, stamp: S.stamp, src: S.src
      }));
    }catch(e){ /* 저장 공간 부족 등은 무시 */ }
  }
  function restore(){
    let raw = null;
    try{ raw = sessionStorage.getItem(STORE_KEY); }catch(e){}
    if(!raw) return;
    try{
      const d = JSON.parse(raw);
      if(!d || !d.subject) return;
      if(BGS[d.bg]) S.bg = d.bg;
      if(FILTERS[d.filter]) S.filter = d.filter;
      if(typeof d.bokeh === 'number') S.bokeh = LP.clamp(d.bokeh, 0, 100);
      S.stamp = d.stamp !== false;
      S.src = (d.src === 'cam' || d.src === 'upload') ? 'avatar-lucy' : (d.src || 'avatar-lucy');
      const im = new Image();
      im.onload = () => {
        const sc = ensureSubject();
        sctx.setTransform(1, 0, 0, 1, 0, 0);
        sctx.clearRect(0, 0, W, H);
        sctx.drawImage(im, 0, 0, W, H);
        S.frozen = true; S.shotTaken = true;
        saveBtn.disabled = false; printBtn.disabled = false;
        setShootLabel();
        dirty = true;
        if(active) render();
      };
      im.src = d.subject;
    }catch(e){ console.warn(e); }
  }
  function syncAllUI(){
    syncSourceChips();
    document.querySelectorAll('#snap-bg .chip').forEach(c => c.classList.toggle('on', c.dataset.bg === S.bg));
    document.querySelectorAll('#snap-filter .fchip[data-filter]').forEach(c => c.classList.toggle('on', c.dataset.filter === S.filter));
    const stampBtn = LP.$('snap-stamp-btn');
    if(stampBtn){ stampBtn.classList.toggle('on', S.stamp); stampBtn.setAttribute('aria-pressed', String(S.stamp)); }
    const bk = LP.$('snap-bokeh');
    if(bk) bk.value = String(S.bokeh);
    const out = LP.$('snap-bokeh-out');
    if(out) out.textContent = String(S.bokeh);
    setShootLabel();
  }

  function buildExportCanvas(){
    render();
    const ex = document.createElement('canvas');
    ex.width = W; ex.height = H;
    const c = ex.getContext('2d');
    c.fillStyle = '#fffdf8'; c.fillRect(0, 0, W, H);
    if(S.frozen){
      c.drawImage(canvas, 0, 0);
    } else {
      c.save();
      if(typeof c.filter === 'string') c.filter = FILTERS[S.filter].css;
      c.drawImage(canvas, 0, 0);
      c.restore();
    }
    return ex;
  }
  function saveSnap(){
    const ex = buildExportCanvas();
    LP.downloadCanvas(ex, 'paris-snap_' + LP.fileStamp() + '.png');
    LP.sfx.sparkle();
    if(S.frozen) LP.toast('💾 찍은 사진을 저장했어요! 사진은 그대로 남아 있어요 📸', 1800);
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

    restore();
    syncAllUI();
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
      dirty = true; bdDirty = true;
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(loop);
    },
    leave(){
      active = false;
      cancelAnimationFrame(rafId);
      if(S.src === 'cam' && !S.frozen){ stopCam(); S.src = 'avatar-lucy'; syncSourceChips(); dirty = true; }
    },
    state: S,
    debug: { render, buildExportCanvas, setSource, setBg, setBokeh, setFilter, clearShot, shoot, doCapture, captureSubjectNow: doCapture }
  };

  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
