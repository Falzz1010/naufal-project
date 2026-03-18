import SavedPresenter from './saved-presenter';
import { showFormattedDate } from '../../utils/index';

export default class SavedPage {
  #presenter = null;
  #allStories = [];

  async render() {
    return `
      <section class="container pb-12 pt-8" aria-label="Cerita Tersimpan">
        <div class="mb-8 border-b border-slate-200 pb-4">
          <h1 class="text-2xl font-bold text-slate-900 tracking-tight">Cerita Tersimpan</h1>
          <p class="text-slate-500 text-sm mt-1">Daftar cerita yang Anda simpan untuk dibaca kembali (Offline-ready).</p>
        </div>

        <div class="flex flex-col md:flex-row gap-4 mb-6 sticky top-[64px] bg-bg z-10 py-4 border-b border-slate-100">
          <div class="flex-1">
            <label for="search-saved" class="sr-only">Cari cerita tersimpan</label>
            <input type="text" id="search-saved" placeholder="Cari cerita berdasarkan nama atau deskripsi..." class="input-premium w-full shadow-sm" />
          </div>
          <div class="w-full md:w-48 relative">
            <label for="sort-saved" class="sr-only">Urutkan cerita</label>
            <select id="sort-saved" class="input-premium w-full shadow-sm appearance-none bg-white pr-10 cursor-pointer">
              <option value="newest">Terbaru</option>
              <option value="oldest">Terlama</option>
              <option value="az">Nama A-Z</option>
              <option value="za">Nama Z-A</option>
            </select>
            <div class="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-slate-500">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"></path></svg>
            </div>
          </div>
        </div>

        <div id="saved-message" class="transition-all duration-200" role="alert" aria-live="polite"></div>

        <div id="saved-list" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" role="list" aria-label="Daftar cerita tersimpan">
        </div>
      </section>
    `;
  }

  async afterRender() {
    this.#presenter = new SavedPresenter({ view: this });
    await this.#presenter.loadSavedStories();
    this.#setupEventListeners();
  }

  #setupEventListeners() {
    const searchInput = document.getElementById('search-saved');
    const sortSelect = document.getElementById('sort-saved');

    searchInput.addEventListener('input', () => this.#filterAndSort());
    sortSelect.addEventListener('change', () => this.#filterAndSort());
  }

  showLoading() {
    const listContainer = document.getElementById('saved-list');
    listContainer.innerHTML = `
      <div class="col-span-1 md:col-span-2 lg:col-span-3 flex flex-col items-center gap-3 py-20 text-slate-500">
        <div class="w-6 h-6 border-2 border-slate-200 border-t-slate-800 rounded-full animate-spin-fast"></div>
        <p class="text-sm">Memuat cerita tersimpan...</p>
      </div>
    `;
  }

  showError(message) {
    const msgEl = document.getElementById('saved-message');
    msgEl.className = 'p-3.5 bg-red-50 text-red-700 border border-red-200 rounded-lg mb-5 text-sm font-medium';
    msgEl.textContent = message;
    document.getElementById('saved-list').innerHTML = '';
  }

  showEmpty() {
    const listContainer = document.getElementById('saved-list');
    listContainer.innerHTML = `
      <div class="col-span-1 md:col-span-2 lg:col-span-3 text-center py-20 text-slate-500 bg-white border border-slate-200 rounded-xl shadow-sm">
        <svg xmlns="http://www.w3.org/2000/svg" class="h-12 w-12 mx-auto text-slate-300 mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
        </svg>
        <p class="font-medium text-slate-900 mb-1">Belum Ada Cerita</p>
        <p class="text-sm">Cerita yang Anda simpan akan muncul di sini.</p>
        <a href="#/" class="btn btn-secondary mt-4">Jelajahi Beranda</a>
      </div>
    `;
  }

  showStories(stories) {
    this.#allStories = stories;
    if (!stories || stories.length === 0) {
      this.showEmpty();
      return;
    }
    this.#filterAndSort();
  }

  removeStoryFromView(id) {
    this.#allStories = this.#allStories.filter(s => s.id !== id);
    const card = document.querySelector(`article[data-saved-id="${id}"]`);
    if (card) {
      card.classList.add('animate-fade-out');
      setTimeout(() => card.remove(), 200);
    }
  }

  #filterAndSort() {
    const listContainer = document.getElementById('saved-list');
    const query = document.getElementById('search-saved').value.toLowerCase();
    const sortBy = document.getElementById('sort-saved').value;

    let filtered = this.#allStories.filter(story => {
      return story.name.toLowerCase().includes(query) || 
             story.description.toLowerCase().includes(query);
    });

    filtered.sort((a, b) => {
      if (sortBy === 'newest') return new Date(b.createdAt) - new Date(a.createdAt);
      if (sortBy === 'oldest') return new Date(a.createdAt) - new Date(b.createdAt);
      if (sortBy === 'az') return a.name.localeCompare(b.name);
      if (sortBy === 'za') return b.name.localeCompare(a.name);
      return 0;
    });

    if (filtered.length === 0) {
      listContainer.innerHTML = `
        <div class="col-span-1 md:col-span-2 lg:col-span-3 text-center py-10 text-slate-500">
          <p>Tidak ditemukan cerita yang cocok dengan pencarian.</p>
        </div>
      `;
      return;
    }

    listContainer.innerHTML = filtered.map(story => this.#generateCardHtml(story)).join('');

    // Attach delete listeners
    listContainer.querySelectorAll('.btn-delete-saved').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        const id = e.currentTarget.dataset.id;
        if (confirm('Hapus cerita ini dari daftar tersimpan?')) {
          await this.#presenter.deleteSavedStory(id);
        }
      });
    });
  }

  #generateCardHtml(story) {
    return `
      <article class="bg-white rounded-xl border border-zinc-200 overflow-hidden card-lift shadow-premium flex flex-col" 
        data-saved-id="${story.id}">
        <div class="aspect-video w-full bg-zinc-100 overflow-hidden relative group">
          <img
            class="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
            src="${story.photoUrl}"
            alt="Foto cerita oleh ${story.name}"
            loading="lazy"
          />
          <button class="btn-delete-saved absolute top-2 right-2 p-2 bg-white/90 hover:bg-red-50 text-slate-600 hover:text-red-500 rounded-lg shadow-sm backdrop-blur-sm transition-colors opacity-0 group-hover:opacity-100" data-id="${story.id}" aria-label="Hapus dari tersimpan">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="w-5 h-5">
              <path stroke-linecap="round" stroke-linejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
            </svg>
          </button>
        </div>
        <div class="p-5 flex-1 flex flex-col">
          <div class="flex items-center gap-2 mb-3">
            <div class="w-8 h-8 rounded-full bg-zinc-100 flex items-center justify-center text-xs font-bold text-zinc-900 border border-zinc-200 uppercase">${story.name.charAt(0)}</div>
            <div>
              <h2 class="text-sm font-semibold text-zinc-950">${story.name}</h2>
              <time class="text-[11px] font-medium text-zinc-400" datetime="${story.createdAt}">
                ${showFormattedDate(story.createdAt, 'id-ID')}
              </time>
            </div>
          </div>
          <p class="text-sm text-zinc-600 leading-relaxed line-clamp-3 mb-2">${story.description}</p>
        </div>
      </article>
    `;
  }
}
