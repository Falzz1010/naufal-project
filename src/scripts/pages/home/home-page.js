import HomePresenter from './home-presenter';
import * as api from '../../data/api';
import { showFormattedDate } from '../../utils/index';
import DbHelper from '../../data/db-helper';

export default class HomePage {
  #presenter = null;
  #map = null;
  #markers = {};

  async render() {
    return `
      <section class="container pb-12 pt-8" aria-label="Daftar Cerita">
        <div class="mb-8 text-center">
          <h1 class="text-2xl font-bold text-slate-900 tracking-tight">Kumpulan Cerita</h1>
          <p class="text-slate-500 text-sm mt-1">Jelajahi garis waktu dan lokasi dari momen-momen yang dibagikan.</p>
        </div>

        <div id="home-message" class="transition-all duration-200" role="alert" aria-live="polite"></div>

        <div class="max-w-4xl mx-auto grid grid-cols-1 lg:grid-cols-[1fr_1fr] gap-6">
          <div id="story-list" class="grid grid-cols-1 gap-6" role="list" aria-label="Daftar cerita">
            <div class="flex flex-col items-center gap-3 py-10 text-slate-500 w-full" aria-label="Memuat cerita">
              <div class="w-6 h-6 border-2 border-slate-200 border-t-slate-800 rounded-full animate-spin-fast"></div>
              <p class="text-sm">Memuat cerita...</p>
            </div>
          </div>

          <div class="lg:sticky lg:top-24 h-fit order-first lg:order-last mb-6 lg:mb-0">
            <div id="story-map" class="h-[350px] md:h-[450px] lg:h-[600px] rounded-lg border border-slate-200 bg-slate-50 shadow-sm z-0" role="img" aria-label="Peta lokasi cerita"></div>
          </div>
        </div>
      </section>
    `;
  }

  async afterRender() {
    this.#presenter = new HomePresenter({ view: this, api });
    this.#initMap();
    await this.#presenter.loadStories();
  }

  #initMap() {
    const positron = L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
      subdomains: 'abcd',
      maxZoom: 20
    });

    const satellite = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
      attribution: 'Esri, Maxar, Earthstar Geographics, etc.'
    });

    this.#map = L.map('story-map', {
      center: [-2.5, 118],
      zoom: 5,
      layers: [positron],
      zoomControl: false, // Cleaner UI
    });

    L.control.zoom({ position: 'bottomright' }).addTo(this.#map);

    L.control.layers({
      'Modern (Positron)': positron,
      'Satelit': satellite,
    }, null, { position: 'topright' }).addTo(this.#map);
  }

  showLoading() {
    // loading indicator already in the initial HTML
  }

  showError(message) {
    const msgEl = document.getElementById('home-message');
    msgEl.className = 'p-3.5 bg-red-50 text-red-700 border border-red-200 rounded-lg mb-5 text-sm font-medium';
    msgEl.textContent = message;

    document.getElementById('story-list').innerHTML = '';
  }

  showStories(stories) {
    const listContainer = document.getElementById('story-list');

    if (!stories || stories.length === 0) {
      listContainer.innerHTML = '<p class="text-center py-10 text-zinc-500 text-sm">Belum ada cerita.</p>';
      return;
    }

    listContainer.innerHTML = stories
      .map(
        (story) => `
      <article class="bg-white rounded-xl border border-zinc-200 overflow-hidden cursor-pointer card-lift shadow-premium group ring-offset-2 focus-visible:ring-2 focus-visible:ring-zinc-900 focus-visible:outline-none" 
        role="listitem" 
        data-story-id="${story.id}"
        tabindex="0" 
        aria-label="Cerita oleh ${story.name}">
        <div class="aspect-video w-full bg-zinc-100 overflow-hidden relative group/img">
          <img
            class="w-full h-full object-cover transition-transform duration-500 group-hover/img:scale-105"
            src="${story.photoUrl}"
            alt="Foto cerita oleh ${story.name}"
            loading="lazy"
          />
          <button class="btn-bookmark absolute top-2 right-2 p-2 bg-white/90 hover:bg-zinc-100 text-zinc-400 hover:text-indigo-600 rounded-lg shadow-sm backdrop-blur-sm transition-colors opacity-0 group-hover/img:opacity-100 z-10" data-story='${JSON.stringify(story).replace(/'/g, "&#39;")}' aria-label="Simpan cerita" aria-pressed="false">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="w-5 h-5 bookmark-icon">
              <path stroke-linecap="round" stroke-linejoin="round" d="M17.593 3.322c1.1.128 1.907 1.077 1.907 2.185V21L12 17.25 4.5 21V5.507c0-1.108.806-2.057 1.907-2.185a48.507 48.507 0 0111.186 0z" />
            </svg>
          </button>
        </div>
        <div class="p-6">
          <div class="flex items-center gap-2 mb-3">
            <div class="w-8 h-8 rounded-full bg-zinc-100 flex items-center justify-center text-xs font-bold text-zinc-900 border border-zinc-200 uppercase">${story.name.charAt(0)}</div>
            <div>
              <h2 class="text-sm font-semibold text-zinc-950">${story.name}</h2>
              <time class="text-[11px] font-medium text-zinc-400" datetime="${story.createdAt}">
                ${showFormattedDate(story.createdAt, 'id-ID')}
              </time>
            </div>
          </div>
          <p class="text-sm text-zinc-600 leading-relaxed line-clamp-3">${story.description}</p>
        </div>
      </article>
    `,
      )
      .join('');

    // Add markers
    const bounds = [];
    stories.forEach((story) => {
      if (story.lat != null && story.lon != null) {
        // Use a cleaner custom marker icon
        const markerIcon = L.divIcon({
          className: 'custom-marker',
          html: `<div class="w-3 h-3 bg-zinc-950 rounded-full border-2 border-white"></div>`,
          iconSize: [20, 20],
          iconAnchor: [10, 10],
        });

        const marker = L.marker([story.lat, story.lon], { icon: markerIcon }).addTo(this.#map);
        marker.bindPopup(`
          <div class="p-1 font-inter w-[180px]">
            <div class="aspect-video w-full rounded-md overflow-hidden mb-2">
              <img src="${story.photoUrl}" alt="${story.name}" class="w-full h-full object-cover" />
            </div>
            <strong class="block text-xs font-semibold text-zinc-950 mb-1">${story.name}</strong>
            <p class="text-[10px] text-zinc-500 leading-normal">${story.description.substring(0, 60)}${story.description.length > 60 ? '...' : ''}</p>
          </div>
        `, { closeButton: false });
        
        this.#markers[story.id] = marker;
        bounds.push([story.lat, story.lon]);
      }
    });

    if (bounds.length > 0) {
      this.#map.fitBounds(bounds, { padding: [40, 40] });
    }

    // Sync: click story card → highlight marker
    listContainer.querySelectorAll('article').forEach((card) => {
      const handler = () => {
        const storyId = card.dataset.storyId;
        const marker = this.#markers[storyId];
        if (marker) {
          this.#map.setView(marker.getLatLng(), 14, { animate: true });
          marker.openPopup();

          // Highlight active card
          listContainer.querySelectorAll('article').forEach((c) => {
             c.classList.remove('ring-1', 'ring-zinc-900', 'border-zinc-900');
             c.classList.add('border-zinc-200');
          });
          card.classList.add('ring-1', 'ring-zinc-900', 'border-zinc-900');
          card.classList.remove('border-zinc-200');
        }
      };
      card.addEventListener('click', handler);
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handler();
        }
      });
    });

    // Setup bookmarks
    const initBookmarks = async () => {
      const bookmarkBtns = listContainer.querySelectorAll('.btn-bookmark');
      for (const btn of bookmarkBtns) {
        try {
          const storyData = JSON.parse(btn.dataset.story);
          const icon = btn.querySelector('.bookmark-icon');
          
          // Check initial state
          const isSaved = await DbHelper.isStorySaved(storyData.id);
          if (isSaved) {
            btn.classList.replace('text-zinc-400', 'text-amber-500');
            btn.classList.add('opacity-100'); // Keep visible if saved
            icon.setAttribute('fill', 'currentColor');
            btn.setAttribute('aria-pressed', 'true');
          }

          // Stop propagation so clicking bookmark doesn't trigger card click (map center)
          btn.addEventListener('click', async (e) => {
            e.preventDefault();
            e.stopPropagation();
            
            const currentSaved = await DbHelper.isStorySaved(storyData.id);
            if (currentSaved) {
              await DbHelper.deleteSavedStory(storyData.id);
              btn.classList.replace('text-amber-500', 'text-zinc-400');
              btn.classList.remove('opacity-100');
              icon.setAttribute('fill', 'none');
              btn.setAttribute('aria-pressed', 'false');
            } else {
              await DbHelper.saveStory(storyData);
              btn.classList.replace('text-zinc-400', 'text-amber-500');
              btn.classList.add('opacity-100');
              icon.setAttribute('fill', 'currentColor');
              btn.setAttribute('aria-pressed', 'true');
            }
          });
        } catch (e) {
          console.error("Bookmark error", e);
        }
      }
    };
    initBookmarks();
  }
}
