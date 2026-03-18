export default class RegisterPresenter {
  #view;
  #api;

  constructor({ view, api }) {
    this.#view = view;
    this.#api = api;
  }

  async register({ name, email, password }) {
    if (!name || !email || !password) {
      this.#view.showError('Semua kolom harus diisi.');
      return;
    }
    if (password.length < 8) {
      this.#view.showError('Password minimal 8 karakter.');
      return;
    }

    this.#view.showLoading();
    try {
      const result = await this.#api.register({ name, email, password });
      if (result.error) {
        this.#view.showError(result.message);
        return;
      }
      this.#view.showSuccess('Registrasi berhasil! Silakan login.');
      setTimeout(() => {
        window.location.hash = '#/login';
      }, 1000);
    } catch (error) {
      this.#view.showError('Terjadi kesalahan jaringan. Coba lagi.');
    }
  }
}
