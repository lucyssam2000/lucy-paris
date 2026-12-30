/* =========================================================
   🇫🇷 루시의 파리 에어비앤비 — main.js
   시작!
   ========================================================= */
(function(){
  'use strict';
  const LP = window.LP;
  function boot(){
    LP.init();          // 상단바 음악/효과음 버튼 · 내비 · 이미지 미리 불러오기
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
