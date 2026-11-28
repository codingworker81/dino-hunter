// 설치 안내와 서비스워커 등록·업데이트 처리
export function setupPwa() {
  const installBtn = document.getElementById('install-btn');
  const iosHint = document.getElementById('ios-hint');
  const isStandalone =
    window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);

  let deferredPrompt = null;
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    installBtn.hidden = false;
  });
  installBtn.addEventListener('click', async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    deferredPrompt = null;
    installBtn.hidden = true;
  });
  window.addEventListener('appinstalled', () => {
    installBtn.hidden = true;
  });
  if (isIOS && !isStandalone) iosHint.hidden = false;

  if (!('serviceWorker' in navigator)) return;

  // 첫 설치 때의 controllerchange로는 리로드하지 않는다.
  const hadController = !!navigator.serviceWorker.controller;
  let reloaded = false;

  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || reloaded) return;
    reloaded = true;
    document.getElementById('update-toast').hidden = false;
    location.reload();
  });

  navigator.serviceWorker
    .register('./sw.js')
    .then((reg) => {
      const activate = (worker) => worker && worker.postMessage({ type: 'SKIP_WAITING' });

      if (reg.waiting && navigator.serviceWorker.controller) activate(reg.waiting);

      reg.addEventListener('updatefound', () => {
        const nw = reg.installing;
        if (!nw) return;
        nw.addEventListener('statechange', () => {
          if (nw.state === 'installed' && navigator.serviceWorker.controller) activate(nw);
        });
      });

      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') reg.update().catch(() => {});
      });
    })
    .catch((err) => console.warn('SW 등록 실패', err));
}
