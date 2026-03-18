import AddPresenter from './add-presenter';
import DbHelper from '../../data/db-helper';
import * as api from '../../data/api';

export default class AddPage {
  #presenter = null;
  #map = null;
  #marker = null;
  #stream = null;
  #capturedBlob = null;

  async render() {
    return `
      <section class="max-w-[800px] mx-auto pb-12 pt-8 px-4" aria-label="Tambah Cerita Baru">
        <div class="mb-8 border-b border-slate-200 pb-4">
          <h1 class="text-2xl font-bold tracking-tight text-slate-900">Tambahkan Cerita</h1>
          <p class="text-slate-500 text-sm mt-1">Unggah momen dan tandai lokasinya di peta.</p>
        </div>

        <div id="add-message" class="text-sm font-medium text-center transition-all duration-200" role="alert" aria-live="polite"></div>

        <form id="add-form" class="flex flex-col gap-8 bg-white p-6 md:p-8 rounded border border-slate-200 shadow-sm" novalidate>
          <div class="form-group flex flex-col gap-2">
            <label for="add-description" class="text-slate-700 font-medium text-sm">Deskripsi Cerita</label>
            <textarea id="add-description" name="description" rows="4" placeholder="Apa yang terjadi..." required class="min-h-[120px] resize-y rounded border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:ring-slate-500 w-full"></textarea>
          </div>

          <div class="form-group flex flex-col gap-2">
            <label for="add-photo" class="text-slate-700 font-medium text-sm">Pilih Foto</label>
            <input type="file" id="add-photo" name="photo" accept="image/*" class="w-full text-sm text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:text-sm file:font-semibold file:bg-slate-50 file:text-slate-700 hover:file:bg-slate-100 cursor-pointer" />
          </div>

          <div class="form-group flex flex-col gap-2 mt-2">
            <label class="text-slate-700 font-medium text-sm">Atau Foto Dari Kamera</label>
            <div class="flex flex-wrap gap-2 mt-1">
              <button type="button" id="btn-open-camera" class="bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm font-medium py-1.5 px-3 rounded transition-colors flex-[1_1_100%] sm:flex-none border border-slate-200" aria-label="Buka kamera">
                Buka Kamera
              </button>
              <button type="button" id="btn-capture-camera" class="bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium py-1.5 px-3 rounded transition-colors hidden flex-[1_1_100%] sm:flex-none" aria-label="Ambil foto dari kamera">
                Ambil Foto
              </button>
              <button type="button" id="btn-close-camera" class="bg-slate-100 hover:bg-slate-200 text-red-600 text-sm font-medium py-1.5 px-3 rounded transition-colors hidden flex-[1_1_100%] sm:flex-none border border-slate-200" aria-label="Tutup kamera">
                Tutup Kamera
              </button>
            </div>
            
            <div id="media-preview-container" class="hidden mt-4">
              <video id="camera-video" class="w-full max-h-[300px] rounded border border-slate-200 bg-black object-cover hidden" autoplay playsinline aria-label="Preview kamera"></video>
              <canvas id="camera-canvas" class="hidden"></canvas>
              <img id="camera-result" class="w-full max-h-[300px] rounded border border-emerald-500 object-cover hidden" alt="Foto yang diambil dari kamera" />
              <div id="upload-preview" class="w-full max-h-[300px] rounded border border-slate-200 overflow-hidden hidden">
                <img id="photo-preview-img" class="w-full h-full object-cover" alt="Preview foto pilihan" />
              </div>
            </div>
          </div>

          <div class="form-group flex flex-col gap-2 pt-2 border-t border-slate-100">
            <span class="text-slate-700 font-medium text-sm mb-1">Lokasi pada Peta</span>
            <div id="add-map" class="h-[250px] md:h-[350px] rounded border border-slate-200 z-0 bg-slate-50" role="img" aria-label="Peta untuk memilih lokasi"></div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-2">
              <div class="form-group flex flex-col gap-1.5">
                <label for="add-lat" class="text-slate-500 text-xs font-semibold uppercase tracking-wider">Latitude</label>
                <input type="text" id="add-lat" name="lat" placeholder="Klik area peta" readonly class="rounded border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm w-full focus:outline-none" />
              </div>
              <div class="form-group flex flex-col gap-1.5">
                <label for="add-lon" class="text-slate-500 text-xs font-semibold uppercase tracking-wider">Longitude</label>
                <input type="text" id="add-lon" name="lon" placeholder="Klik area peta" readonly class="rounded border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm w-full focus:outline-none" />
              </div>
            </div>
          </div>

          <button type="submit" class="w-full sm:w-auto self-start mt-2 bg-slate-900 text-white font-medium text-sm rounded px-6 py-2.5 hover:bg-slate-800 transition-colors focus:ring-2 focus:ring-offset-2 focus:ring-slate-900" id="add-submit">Kirim Cerita</button>
        </form>
      </section>
    `;
  }

  async afterRender() {
    this.#presenter = new AddPresenter({ view: this, api });
    this.#initMap();
    this.#setupCamera();
    this.#setupForm();
  }

  #initMap() {
    const positron = L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; CARTO',
      subdomains: 'abcd',
      maxZoom: 20
    });

    this.#map = L.map('add-map', {
      center: [-2.5, 118],
      zoom: 5,
      layers: [positron],
      zoomControl: false,
    });

    L.control.zoom({ position: 'bottomright' }).addTo(this.#map);

    this.#map.on('click', (e) => {
      const { lat, lng } = e.latlng;
      document.getElementById('add-lat').value = lat.toFixed(6);
      document.getElementById('add-lon').value = lng.toFixed(6);

      const markerIcon = L.divIcon({
        className: 'custom-marker',
        html: `<div class="w-3 h-3 bg-zinc-950 rounded-full border-2 border-white"></div>`,
        iconSize: [20, 20],
        iconAnchor: [10, 10],
      });

      if (this.#marker) {
        this.#marker.setLatLng(e.latlng);
      } else {
        this.#marker = L.marker(e.latlng, { icon: markerIcon }).addTo(this.#map);
      }
    });
  }

  #setupCamera() {
    const video = document.getElementById('camera-video');
    const canvas = document.getElementById('camera-canvas');
    const result = document.getElementById('camera-result');
    const previewContainer = document.getElementById('media-preview-container');
    const btnOpen = document.getElementById('btn-open-camera');
    const btnCapture = document.getElementById('btn-capture-camera');
    const btnClose = document.getElementById('btn-close-camera');

    btnOpen.addEventListener('click', async () => {
      try {
        this.#stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } },
        });
        video.srcObject = this.#stream;
        video.classList.remove('hidden');
        previewContainer.classList.remove('hidden');
        btnCapture.classList.remove('hidden');
        btnClose.classList.remove('hidden');
        btnOpen.classList.add('hidden');
        result.classList.add('hidden');
        document.getElementById('upload-preview').classList.add('hidden');
      } catch (err) {
        this.showError('Tidak dapat mengakses kamera. Pastikan izin diberikan.');
      }
    });

    btnCapture.addEventListener('click', () => {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      canvas.getContext('2d').drawImage(video, 0, 0);

      canvas.toBlob((blob) => {
        this.#capturedBlob = blob;
        result.src = URL.createObjectURL(blob);
        result.classList.remove('hidden');

        this.#stopCamera();
        video.classList.add('hidden');
        btnCapture.classList.add('hidden');
        btnClose.classList.add('hidden');
        btnOpen.classList.remove('hidden');
      }, 'image/jpeg', 0.9);
    });

    btnClose.addEventListener('click', () => {
      this.#stopCamera();
      video.classList.add('hidden');
      if (this.#capturedBlob == null) {
         previewContainer.classList.add('hidden');
      }
      btnCapture.classList.add('hidden');
      btnClose.classList.add('hidden');
      btnOpen.classList.remove('hidden');
    });
  }

  #stopCamera() {
    if (this.#stream) {
      this.#stream.getTracks().forEach((track) => track.stop());
      this.#stream = null;
    }
  }

  #setupForm() {
    const form = document.getElementById('add-form');
    const fileInput = document.getElementById('add-photo');
    const previewContainer = document.getElementById('media-preview-container');
    const uploadPreview = document.getElementById('upload-preview');
    const previewImg = document.getElementById('photo-preview-img');
    const cameraResult = document.getElementById('camera-result');

    fileInput.addEventListener('change', () => {
      const file = fileInput.files[0];
      if (file) {
        this.#capturedBlob = null; // Clear camera capture if file chosen
        cameraResult.classList.add('hidden');
        
        previewImg.src = URL.createObjectURL(file);
        previewContainer.classList.remove('hidden');
        uploadPreview.classList.remove('hidden');
      }
    });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();

      const description = document.getElementById('add-description').value.trim();
      const lat = document.getElementById('add-lat').value;
      const lon = document.getElementById('add-lon').value;

      let photo = null;
      if (this.#capturedBlob) {
        photo = new File([this.#capturedBlob], 'camera-photo.jpg', { type: 'image/jpeg' });
      } else if (fileInput.files[0]) {
        photo = fileInput.files[0];
      }

      if (!navigator.onLine) {
        // Handle offline: save to IndexedDB
        const storyDraft = {
          description,
          photo: photo ? await this.#blobToBase64(photo) : null,
          lat: lat || null,
          lon: lon || null,
          createdAt: new Date().toISOString(),
          isDraft: true
        };
        
        await DbHelper.putStory(storyDraft);
        this.showSuccess('Aplikasi sedang offline. Cerita Anda telah disimpan sebagai draf dan akan disinkronkan saat kembali online.');
        return;
      }

      await this.#presenter.addStory({ description, photo, lat, lon });
    });
  }

  async #blobToBase64(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  }

  showLoading() {
    const msg = document.getElementById('add-message');
    msg.className = 'text-xs font-semibold text-center p-3 rounded-xl bg-zinc-900 text-white mb-6 animate-pulse';
    msg.textContent = 'Menerbitkan cerita Anda...';
    document.getElementById('add-submit').disabled = true;
    document.getElementById('add-submit').classList.add('opacity-50', 'cursor-not-allowed');
  }

  showError(message) {
    const msg = document.getElementById('add-message');
    msg.className = 'text-xs font-semibold text-center p-3 rounded-xl bg-red-50 text-red-600 border border-red-100 mb-6';
    msg.textContent = message;
    const submitBtn = document.getElementById('add-submit');
    submitBtn.disabled = false;
    submitBtn.classList.remove('opacity-50', 'cursor-not-allowed');
  }

  showSuccess(message) {
    const msg = document.getElementById('add-message');
    msg.className = 'text-xs font-semibold text-center p-3 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-100 mb-6';
    msg.textContent = message;
    this.#stopCamera();
    
    // Redirect after delay
    setTimeout(() => {
       window.location.hash = '#/';
    }, 1500);
  }

  // Cleanup when navigating away
  destroy() {
    this.#stopCamera();
  }
}
