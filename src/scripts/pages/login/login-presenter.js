export default class LoginPresenter {
  #view;
  #api;
  #authModel;

  constructor({ view, api, authModel }) {
    this.#view = view;
    this.#api = api;
    this.#authModel = authModel;
  }

  async login({ email, password }) {
    if (!email || !password) {
      this.#view.showError('Email dan password harus diisi.');
      return;
    }

    this.#view.showLoading();
    try {
      const result = await this.#api.login({ email, password });
      if (result.error) {
        this.#view.showError(result.message);
        return;
      }
      this.#authModel.setToken(result.loginResult.token);
      this.#authModel.setUserName(result.loginResult.name);
      this.#view.showSuccess('Login berhasil! Mengarahkan...');
      setTimeout(() => {
        window.location.hash = '#/';
      }, 500);
    } catch (error) {
      this.#view.showError('Terjadi kesalahan jaringan. Coba lagi.');
    }
  }
}
