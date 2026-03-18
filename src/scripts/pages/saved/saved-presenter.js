import DbHelper from '../../data/db-helper';

export default class SavedPresenter {
  #view;

  constructor({ view }) {
    this.#view = view;
  }

  async loadSavedStories() {
    this.#view.showLoading();
    try {
      const stories = await DbHelper.getSavedStories();
      this.#view.showStories(stories);
    } catch (error) {
      this.#view.showError('Gagal memuat cerita tersimpan.');
    }
  }

  async deleteSavedStory(id) {
    try {
      await DbHelper.deleteSavedStory(id);
      this.#view.removeStoryFromView(id);
      
      const remaining = await DbHelper.getSavedStories();
      if (remaining.length === 0) {
        this.#view.showEmpty();
      }
    } catch (error) {
      console.error('Gagal menghapus cerita:', error);
      alert('Gagal menghapus cerita.');
    }
  }
}
