// ===== 화면 왼쪽 위 '앱 설치' 버튼 =====
// - 크롬/엣지/삼성인터넷: 버튼을 누르면 바로 설치 창이 뜹니다.
// - 아이폰 사파리 등 설치 창을 지원하지 않는 브라우저: 설치 방법 안내를 보여줍니다.
// - 이미 설치된 앱으로 열었을 때는 버튼이 보이지 않습니다.
(function () {
  let deferredPrompt = null;
  let btn, tip;

  const isInstalled = () =>
    window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: fullscreen)').matches ||
    window.navigator.standalone === true;

  const isIOS = () =>
    /iphone|ipad|ipod/i.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

  // 브라우저가 설치 가능하다고 알려주면, 그 신호를 저장해 두었다가 버튼에서 사용
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    if (btn) btn.hidden = false;
  });

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    if (btn) btn.hidden = true;
    hideTip();
  });

  function showTip() {
    if (!tip) {
      tip = document.createElement('div');
      tip.className = 'install-tip';
      tip.setAttribute('role', 'dialog');
      tip.addEventListener('click', (e) => e.stopPropagation());
      document.body.appendChild(tip);
    }
    tip.innerHTML = isIOS()
      ? '<b>홈 화면에 설치하기</b><br>사파리 아래쪽 <b>공유 버튼</b>(□↑)을 누른 뒤<br><b>“홈 화면에 추가”</b>를 선택하세요.'
      : '<b>앱으로 설치하기</b><br>브라우저 메뉴(⋮ 또는 ≡)에서<br><b>“앱 설치”</b> 또는 <b>“홈 화면에 추가”</b>를 선택하세요.';
    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'install-tip-close';
    close.textContent = '닫기';
    close.addEventListener('click', hideTip);
    tip.appendChild(close);
    tip.hidden = false;
  }

  function hideTip() { if (tip) tip.hidden = true; }

  window.addEventListener('load', () => {
    if (isInstalled()) return;

    btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'install-btn';
    btn.textContent = '⬇ 앱 설치';
    btn.addEventListener('click', async (e) => {
      e.stopPropagation();
      if (deferredPrompt) {
        deferredPrompt.prompt();
        const choice = await deferredPrompt.userChoice.catch(() => null);
        deferredPrompt = null;
        if (choice && choice.outcome === 'accepted') btn.hidden = true;
      } else if (tip && !tip.hidden) {
        hideTip();
      } else {
        showTip();
      }
    });
    document.body.appendChild(btn);
    document.addEventListener('click', hideTip);
  });
})();
