import routes from '../routes/routes';
import { getActiveRoute } from '../routes/url-parser';
import { isLoggedIn, removeToken, getUserName } from '../data/auth-model';
import { transitionPage } from '../utils/view-transition';
import DbHelper from '../data/db-helper';
import * as api from '../data/api';
import CONFIG from '../config';
import PushNotificationManager from '../utils/push-notification';

class App {
  #content = null;
  #drawerButton = null;
  #navigationDrawer = null;
  #currentPage = null;
  #pushManager = null;

  constructor({ navigationDrawer, drawerButton, content }) {
    this.#content = content;
    this.#drawerButton = drawerButton;
    this.#navigationDrawer = navigationDrawer;
    this.#pushManager = new PushNotificationManager();

    this.#setupDrawer();
    this.#setupOfflineSync();
  }

  #setupDrawer() {
    this.#drawerButton.addEventListener('click', () => {
      this.#navigationDrawer.classList.toggle('open');
    });

    const closeDrawerBtn = document.getElementById('close-drawer-button');
    if (closeDrawerBtn) {
      closeDrawerBtn.addEventListener('click', () => {
        this.#navigationDrawer.classList.remove('open');
      });
    }

    document.body.addEventListener('click', (event) => {
      if (
        !this.#navigationDrawer.contains(event.target) &&
        !this.#drawerButton.contains(event.target)
      ) {
        this.#navigationDrawer.classList.remove('open');
      }

      this.#navigationDrawer.querySelectorAll('a').forEach((link) => {
        if (link.contains(event.target)) {
          this.#navigationDrawer.classList.remove('open');
        }
      });
    });
  }

  #updateNavigation() {
    const navList = document.getElementById('nav-list');
    const url = getActiveRoute();

    const getLinkClass = (path) => {
      const baseClass = "block w-full py-2 px-3 text-sm font-medium rounded-lg transition-all duration-200 lg:inline-block lg:w-auto lg:p-0 lg:rounded-none lg:relative lg:after:content-[''] lg:after:absolute lg:after:bottom-[-4px] lg:after:left-0 lg:after:h-[2px] lg:after:bg-zinc-950 lg:after:transition-all lg:after:duration-300";
      const activeClass = "text-zinc-950 lg:after:w-full";
      const inactiveClass = "text-zinc-500 hover:text-zinc-900 lg:after:w-0";
      
      return `${baseClass} ${url === path ? activeClass : inactiveClass}`;
    };

    if (isLoggedIn()) {
      const userName = getUserName();
      navList.innerHTML = `
        <li class="lg:hidden px-4 pt-4 pb-2 text-[10px] font-bold text-zinc-400 uppercase tracking-[0.2em]">Menu</li>
        <li><a href="#/" class="${getLinkClass('/')}">Beranda</a></li>
        <li><a href="#/add" class="${getLinkClass('/add')}">Tambah Cerita</a></li>
        <li><a href="#/saved" class="${getLinkClass('/saved')}">Tersimpan</a></li>
        
        <!-- Push Notification Toggle -->
        <li class="px-3 py-2 border-t border-zinc-100 mt-2 pt-4 lg:p-0 lg:border-none lg:mt-0 lg:ml-4">
          <button id="push-notification-btn" class="flex items-center gap-2 group cursor-pointer w-full text-left lg:w-auto">
            <div id="push-icon-container" class="w-6 h-6 rounded-full bg-zinc-100 flex items-center justify-center text-zinc-500 group-hover:bg-zinc-200 transition-colors">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="w-3.5 h-3.5">
                <path stroke-linecap="round" stroke-linejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7a6.75 6.75 0 00-13.5 0v.7c0 3.54 -2.317 6.315 -5.186 7.21a23.848 23.848 0 005.454 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" />
              </svg>
            </div>
            <span id="push-status-text" class="text-xs font-semibold text-zinc-500 group-hover:text-zinc-900 transition-colors">Notifikasi Mati</span>
          </button>
        </li>

        <li class="px-3 py-2 text-sm font-semibold text-zinc-900 lg:p-0 lg:ml-4 flex items-center gap-2" aria-label="User: ${userName}">
          <div class="w-6 h-6 rounded-full bg-zinc-900 text-white text-[10px] flex items-center justify-center">${userName.charAt(0).toUpperCase()}</div>
          <span class="truncate max-w-[100px]">${userName}</span>
        </li>
        <li class="mt-auto lg:mt-0 lg:ml-2"><a href="#/login" id="logout-btn" role="button" class="block w-full py-2 px-3 text-red-500 text-sm font-medium rounded-lg hover:bg-red-50 lg:inline-block lg:w-auto lg:p-2 lg:rounded-md transition-colors text-left cursor-pointer">Keluar</a></li>
      `;

      this.#setupPushNotification();

      const logoutBtn = document.getElementById('logout-btn');
      logoutBtn.addEventListener('click', (e) => {
        e.preventDefault();
        removeToken();
        window.location.hash = '#/login';
      });
    } else {
      navList.innerHTML = `
        <li class="lg:hidden px-4 pt-4 pb-2 text-[10px] font-bold text-zinc-400 uppercase tracking-[0.2em]">Akun</li>
        <li><a href="#/login" class="${getLinkClass('/login')}">Masuk</a></li>
        <li><a href="#/register" class="${getLinkClass('/register')}">Daftar</a></li>
      `;
    }
  }

  async renderPage() {
    const url = getActiveRoute();
    const page = routes[url];

    // Update navigation first
    this.#updateNavigation();

    // Auth guard
    const publicRoutes = ['/login', '/register'];
    if (!isLoggedIn() && !publicRoutes.includes(url)) {
      window.location.hash = '#/login';
      return;
    }

    if (isLoggedIn() && publicRoutes.includes(url)) {
      window.location.hash = '#/';
      return;
    }

    if (!page) {
      this.#content.innerHTML = `
        <section class="container flex flex-col items-center justify-center py-20 text-center animate-fade-in">
          <h1 class="text-6xl font-black text-zinc-200 mb-4">404</h1>
          <h2 class="text-xl font-bold text-zinc-900 mb-2">Halaman Tidak Ditemukan</h2>
          <p class="text-zinc-500 mb-8 max-w-md">Maaf, halaman yang Anda cari tidak tersedia atau telah dipindahkan.</p>
          <a href="#/" class="btn btn-primary px-8">Kembali ke Beranda</a>
        </section>
      `;
      return;
    }

    if (this.#currentPage && typeof this.#currentPage.destroy === 'function') {
      this.#currentPage.destroy();
    }

    const content = this.#content;
    await transitionPage(async () => {
      content.innerHTML = await page.render();
    });

    await page.afterRender();
    this.#currentPage = page;
    this.#updateNavigation(); // Sync active state again
  }

  async #setupPushNotification() {
    const pushBtn = document.getElementById('push-notification-btn');
    if (!pushBtn) return;

    const updateUI = (isSubscribed) => {
      const iconContainer = document.getElementById('push-icon-container');
      const statusText = document.getElementById('push-status-text');
      
      if (isSubscribed) {
        iconContainer.classList.replace('bg-zinc-100', 'bg-emerald-100');
        iconContainer.classList.replace('text-zinc-500', 'text-emerald-600');
        statusText.textContent = 'Notifikasi Aktif';
        statusText.classList.replace('text-zinc-500', 'text-emerald-600');
      } else {
        iconContainer.classList.replace('bg-emerald-100', 'bg-zinc-100');
        iconContainer.classList.replace('text-emerald-600', 'text-zinc-500');
        statusText.textContent = 'Notifikasi Mati';
        statusText.classList.replace('text-emerald-600', 'text-zinc-500');
      }
    };

    if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
      pushBtn.style.display = 'none';
      return;
    }

    const registration = await navigator.serviceWorker.ready;
    let subscription = await registration.pushManager.getSubscription();
    updateUI(!!subscription);

    pushBtn.addEventListener('click', async () => {
      try {
        pushBtn.disabled = true;
        if (subscription) {
          await api.unsubscribePush(subscription.endpoint);
          await subscription.unsubscribe();
          subscription = null;
        } else {
          // Explicitly request permission first
          const permission = await Notification.requestPermission();
          if (permission !== 'granted') {
            throw new Error('Izin notifikasi diblokir atau tidak diberikan.');
          }

          subscription = await registration.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: this.#urlBase64ToUint8Array(CONFIG.VAPID_PUBLIC_KEY),
          });
          
          // Remove expirationTime because Dicoding API rejects it
          const subJson = subscription.toJSON();
          if ('expirationTime' in subJson) {
            delete subJson.expirationTime;
          }
          
          const result = await api.subscribePush(subJson);
        }
        updateUI(!!subscription);
      } catch (error) {
        console.error('Push notification error:', error);
        alert('Gagal mengatur notifikasi: ' + error.message);
      } finally {
        pushBtn.disabled = false;
      }
    });
  }

  #urlBase64ToUint8Array(base64String) {
    const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
    const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);
    for (let i = 0; i < rawData.length; ++i) {
      outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
  }

  #setupOfflineSync() {
    window.addEventListener('online', () => {
      this.#syncStories();
    });

    // Also try sync on load if online
    if (navigator.onLine) {
       this.#syncStories();
    }
  }

  async #syncStories() {
    if (!isLoggedIn()) return;
    
    const stories = await DbHelper.getAllStories();
    if (stories.length === 0) return;

    console.log(`Menyinkronkan ${stories.length} draf cerita...`);

    for (const story of stories) {
       try {
         // Convert base64 back to file if needed
         let photo = story.photo;
         if (photo && photo.startsWith('data:')) {
           photo = await this.#base64ToFile(photo, 'sync-photo.jpg');
         }

         const result = await api.addStory({
           description: story.description,
           photo: photo,
           lat: story.lat,
           lon: story.lon
         });

         if (result && !result.error) {
           await DbHelper.deleteStory(story.id);
           console.log('Sinkronisasi berhasil untuk:', story.id);
         }
       } catch (err) {
         console.error('Gagal menyinkronkan cerita:', err);
       }
    }
  }

  async #base64ToFile(base64, filename) {
    const res = await fetch(base64);
    const blob = await res.blob();
    return new File([blob], filename, { type: 'image/jpeg' });
  }
}

export default App;
