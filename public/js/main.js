import { VERSION } from './core/version.js?v=0.1.0';

document.getElementById('version-label').textContent = 'v' + VERSION;

// ---- 설치 안내 ----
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

// ---- 서비스워커 등록과 업데이트 ----
if ('serviceWorker' in navigator) {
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

      // 이미 대기 중인 새 SW
      if (reg.waiting && navigator.serviceWorker.controller) activate(reg.waiting);

      reg.addEventListener('updatefound', () => {
        const nw = reg.installing;
        if (!nw) return;
        nw.addEventListener('statechange', () => {
          if (nw.state === 'installed' && navigator.serviceWorker.controller) activate(nw);
        });
      });

      // 앱으로 돌아올 때마다 업데이트 확인
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') reg.update().catch(() => {});
      });
    })
    .catch((err) => console.warn('SW 등록 실패', err));
}
