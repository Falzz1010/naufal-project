export default class HomePresenter {
  #view;
  #api;

  constructor({ view, api }) {
    this.#view = view;
    this.#api = api;
  }

  async loadStories() {
    this.#view.showLoading();
    try {
      const result = await this.#api.getStories({ location: 1, size: 50 });
      if (result.error) {
        this.#view.showError(result.message);
        return;
      }
      this.#view.showStories(result.listStory);
    } catch (error) {
      this.#view.showError('Gagal memuat cerita. Periksa koneksi Anda.');
    }
  }
}
