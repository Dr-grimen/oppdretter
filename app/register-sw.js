/* Offline support is optional. A blocked worker must never block the app. */
(() => {
  'use strict';
  if (!('serviceWorker' in navigator) || !window.isSecureContext) return;
  const base = new URL('./', window.location.href);
  window.addEventListener('load', async () => {
    try {
      const registration = await navigator.serviceWorker.register(new URL('sw.js', base), {
        scope: base.pathname,
        updateViaCache: 'none',
      });
      const announce = () => {
        if (!registration.waiting) return;
        document.documentElement.dataset.updateAvailable = 'true';
        window.dispatchEvent(new CustomEvent('oppdretter:update'));
      };
      // Appen treng ein måte å be den ventande utgåva ta over. Utan dette gjekk
      // Oppdater-knappen i ring: sida lasta på nytt, men den gamle utgåva heldt
      // fram med å styre fana, og meldinga kom att.
      window.oppdretterOppdater = () => {
        if (!registration.waiting) { window.location.reload(); return; }
        let lasta = false;
        navigator.serviceWorker.addEventListener('controllerchange', () => {
          if (lasta) return;
          lasta = true;
          window.location.reload();
        });
        registration.waiting.postMessage({ type: 'SKIP_WAITING' });
        // Svarar ikkje arbeidaren, lastar vi likevel etter to sekund.
        setTimeout(() => { if (!lasta) { lasta = true; window.location.reload(); } }, 2000);
      };
      announce();
      registration.addEventListener('updatefound', () => {
        registration.installing?.addEventListener('statechange', announce);
      });
      window.addEventListener('online', () => { registration.update().catch(() => {}); });
    } catch {
      // Private mode, browser policy or lack of storage can disable offline use.
      // The connected app still works normally.
    }
  }, { once: true });
})();
