import RegisterPresenter from './register-presenter';
import * as api from '../../data/api';

export default class RegisterPage {
  #presenter = null;

  async render() {
    return `
      <section class="min-h-[calc(100vh-64px)] flex justify-center items-center py-12 px-4 bg-slate-50" aria-label="Register">
        <div class="w-full max-w-[400px] bg-white p-8 rounded border border-slate-200 shadow-sm">
          <div class="text-center mb-8">
            <h1 class="text-2xl font-bold text-slate-900 tracking-tight mb-2">Buat Akun</h1>
            <p class="text-slate-500 text-sm">Bergabunglah untuk berbagi cerita</p>
          </div>

          <div id="register-message" class="transition-all duration-200" role="alert" aria-live="polite"></div>

          <form id="register-form" class="flex flex-col gap-4" novalidate>
            <div class="form-group flex flex-col gap-1.5">
              <label for="register-name" class="text-slate-700 text-sm font-medium">Nama Lengkap</label>
              <input type="text" id="register-name" name="name" placeholder="John Doe" required class="rounded border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:ring-slate-500 w-full" />
            </div>

            <div class="form-group flex flex-col gap-1.5">
              <label for="register-email" class="text-slate-700 text-sm font-medium">Email</label>
              <input type="email" id="register-email" name="email" placeholder="nama@email.com" required class="rounded border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:ring-slate-500 w-full" />
            </div>

            <div class="form-group flex flex-col gap-1.5">
              <label for="register-password" class="text-slate-700 text-sm font-medium">Password</label>
              <input type="password" id="register-password" name="password" placeholder="Minimal 8 karakter" minlength="8" required class="rounded border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:ring-slate-500 w-full" />
            </div>

            <button type="submit" class="w-full bg-slate-900 text-white font-medium text-sm mt-4 rounded py-2.5 hover:bg-slate-800 transition-colors focus:ring-2 focus:ring-offset-2 focus:ring-slate-900" id="register-submit">Daftar</button>
          </form>

          <p class="text-center mt-6 text-sm text-slate-500">
            Sudah punya akun? <a href="#/login" class="text-slate-900 font-medium hover:underline">Masuk sekarang</a>
          </p>
        </div>
      </section>
    `;
  }

  async afterRender() {
    this.#presenter = new RegisterPresenter({
      view: this,
      api,
    });

    const form = document.getElementById('register-form');
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = document.getElementById('register-name').value.trim();
      const email = document.getElementById('register-email').value.trim();
      const password = document.getElementById('register-password').value;
      await this.#presenter.register({ name, email, password });
    });
  }

  showLoading() {
    const msg = document.getElementById('register-message');
    msg.className = 'text-xs font-semibold text-center p-3 rounded-xl bg-zinc-900 text-white mb-6 animate-pulse';
    msg.textContent = 'Memproses pendaftaran...';
    document.getElementById('register-submit').disabled = true;
    document.getElementById('register-submit').classList.add('opacity-50', 'cursor-not-allowed');
  }

  showError(message) {
    const msg = document.getElementById('register-message');
    msg.className = 'text-xs font-semibold text-center p-3 rounded-xl bg-red-50 text-red-600 border border-red-100 mb-6';
    msg.textContent = message;
    const submitBtn = document.getElementById('register-submit');
    submitBtn.disabled = false;
    submitBtn.classList.remove('opacity-50', 'cursor-not-allowed');
  }

  showSuccess(message) {
    const msg = document.getElementById('register-message');
    msg.className = 'text-xs font-semibold text-center p-3 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-100 mb-6';
    msg.textContent = message;
  }
}
