// CSS imports
import '../styles/styles.css';

import App from './pages/app';

let deferredPrompt;

// Setup Install PWA Button UI
function setupPwaInstallButton() {
  const installContainer = document.createElement('div');
  installContainer.className = 'fixed bottom-20 lg:bottom-4 right-4 z-[2000] hidden transition-all duration-300 transform translate-y-2 opacity-0 [&.show]:translate-y-0 [&.show]:opacity-100';
  installContainer.innerHTML = `
    <button id="install-app-btn" class="bg-indigo-600 text-white px-4 py-3 rounded-full shadow-lg font-bold flex items-center gap-2 hover:bg-indigo-700 transition-colors focus:ring-4 focus:ring-indigo-200">
      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor" class="w-5 h-5">
        <path stroke-linecap="round" stroke-linejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
      </svg>
      Install App
    </button>
  `;
  document.body.appendChild(installContainer);

  const btn = installContainer.querySelector('#install-app-btn');
  btn.addEventListener('click', async () => {
    if (!deferredPrompt) return;
    installContainer.classList.remove('show');
    setTimeout(() => installContainer.classList.add('hidden'), 300);
    
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    console.log(`User response to the install prompt: ${outcome}`);
    deferredPrompt = null;
  });

  return installContainer;
}

const installContainer = setupPwaInstallButton();

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredPrompt = e;
  installContainer.classList.remove('hidden');
  setTimeout(() => installContainer.classList.add('show'), 50);
});

window.addEventListener('appinstalled', () => {
  deferredPrompt = null;
  installContainer.classList.remove('show');
  setTimeout(() => installContainer.classList.add('hidden'), 300);
  console.log('PWA was installed');
});

  // Register Service Worker for PWA
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js').then((registration) => {
        console.log('SW registered: ', registration);
      }).catch((registrationError) => {
        console.log('SW registration failed: ', registrationError);
      });
    });
  }

document.addEventListener('DOMContentLoaded', async () => {
  const app = new App({
    content: document.querySelector('#main-content'),
    drawerButton: document.querySelector('#drawer-button'),
    navigationDrawer: document.querySelector('#navigation-drawer'),
  });
  await app.renderPage();

  window.addEventListener('hashchange', async () => {
    await app.renderPage();
  });

  // Skip to content — prevent hash conflict with SPA router
  const mainContent = document.querySelector('#main-content');
  const skipLink = document.querySelector('.skip-to-content');
  skipLink.addEventListener('click', function (event) {
    event.preventDefault();
    skipLink.blur();
    mainContent.focus();
    mainContent.scrollIntoView();
  });
});
