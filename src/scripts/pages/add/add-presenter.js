import DbHelper from '../../data/db-helper';

export default class AddPresenter {
  #view;
  #api;

  constructor({ view, api }) {
    this.#view = view;
    this.#api = api;
  }

  async addStory({ description, photo, lat, lon }) {
    if (!description) {
      this.#view.showError('Deskripsi harus diisi.');
      return;
    }
    if (!photo) {
      this.#view.showError('Foto harus dipilih atau diambil dari kamera.');
      return;
    }
    if (lat === '' || lon === '') {
      this.#view.showError('Pilih lokasi pada peta.');
      return;
    }

    this.#view.showLoading();
    
    // Check if definitely offline
    const isOffline = !navigator.onLine;
    let compressedPhoto = photo;

    try {
      compressedPhoto = await this.#compressImage(photo);
      
      if (isOffline) {
        throw new Error('OFFLINE_DRAFT');
      }

      const result = await this.#api.addStory({ description, photo: compressedPhoto, lat: parseFloat(lat), lon: parseFloat(lon) });
      if (result.error) {
        this.#view.showError(result.message);
        return;
      }
      this.#view.showSuccess('Cerita berhasil ditambahkan!');
      setTimeout(() => {
        window.location.hash = '#/';
      }, 1000);
    } catch (error) {
      const isNetworkError = error.message === 'OFFLINE_DRAFT' || 
                             error.message.includes('Failed to fetch') || 
                             error.message.includes('NetworkError');
      
      if (isNetworkError) {
        try {
          const photoBase64 = await this.#fileToBase64(compressedPhoto);
          await DbHelper.putStory({
            id: 'draft-' + Date.now(),
            description,
            photo: photoBase64,
            lat: parseFloat(lat),
            lon: parseFloat(lon),
            createdAt: new Date().toISOString()
          });
          
          this.#view.showSuccess('Sedang offline. Cerita disimpan sebagai draf dan otomatis dikirim saat online kembali!');
          setTimeout(() => {
            window.location.hash = '#/';
          }, 2000);
        } catch (dbError) {
          this.#view.showError('Gagal menyimpan draf cerita secara lokal.');
        }
      } else {
        this.#view.showError(error.message || 'Gagal mengirim cerita. Coba lagi.');
      }
    }
  }

  #fileToBase64(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result);
      reader.onerror = error => reject(error);
    });
  }

  async #compressImage(file) {
    return new Promise((resolve, reject) => {
      const MAX_WIDTH = 1000;
      const MAX_HEIGHT = 1000;
      const reader = new FileReader();

      reader.readAsDataURL(file);
      reader.onload = (event) => {
        const img = new Image();
        img.src = event.target.result;
        img.onload = () => {
          let width = img.width;
          let height = img.height;

          if (width > height) {
            if (width > MAX_WIDTH) {
              height = Math.round(height * (MAX_WIDTH / width));
              width = MAX_WIDTH;
            }
          } else {
            if (height > MAX_HEIGHT) {
              width = Math.round(width * (MAX_HEIGHT / height));
              height = MAX_HEIGHT;
            }
          }

          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, width, height);

          canvas.toBlob((blob) => {
            const compressedFile = new File([blob], file.name, {
              type: 'image/jpeg',
              lastModified: Date.now(),
            });
            resolve(compressedFile);
          }, 'image/jpeg', 0.8);
        };
        img.onerror = (error) => reject(error);
      };
      reader.onerror = (error) => reject(error);
    });
  }
}
