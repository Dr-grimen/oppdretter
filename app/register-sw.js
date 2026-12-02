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
      // Sida blir henta fra nettet, medan den gamle arbeidaren framleis styrer.
      // Da er sida ALT den nye utgava, og «Ei ny utgave er klar» er ei falsk
      // melding som dekkjer skjermen. Er versjonane like, lat arbeidaren ta
      // over stille; berre ein ekte skilnad fortener eit sporsmal.
      const sideVersjon = () =>
        document.querySelector('meta[name="app-build"]')?.content || null;
      const ventandeVersjon = async () => {
        try {
          const svar = await fetch(new URL('sw.js', base), { cache: 'no-store' });
          const tekst = await svar.text();
          return tekst.match(/VERSION\s*=\s*'([^']+)'/)?.[1] || null;
        } catch { return null; }
      };
      const announce = async () => {
        const ventar = registration.waiting;
        if (!ventar) return;
        const [mi, ventande] = [sideVersjon(), await ventandeVersjon()];
        // Fetchen over tek tid. I mellomtida kan den ventande utgåva ha teke
        // over av seg sjølv, og da er registration.waiting null. Fyrste gongen
        // appen blir installert kasta dette «Cannot read properties of null».
        if (registration.waiting !== ventar) return;
        if (mi && ventande && mi === ventande) {
          ventar.postMessage({ type: 'SKIP_WAITING' });
          return;
        }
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
