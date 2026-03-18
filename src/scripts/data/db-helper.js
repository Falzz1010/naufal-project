import { openDB } from 'idb';

const DATABASE_NAME = 'story-app-db';
const DATABASE_VERSION = 2; // Bump version for new store
const OBJECT_STORE_NAME = 'stories'; // For offline drafts
const SAVED_STORE_NAME = 'saved-stories'; // For bookmarked stories

const dbPromise = openDB(DATABASE_NAME, DATABASE_VERSION, {
  upgrade(db, oldVersion) {
    if (oldVersion < 1) {
      if (!db.objectStoreNames.contains(OBJECT_STORE_NAME)) {
        db.createObjectStore(OBJECT_STORE_NAME, { keyPath: 'id', autoIncrement: true });
      }
    }
    if (oldVersion < 2) {
      if (!db.objectStoreNames.contains(SAVED_STORE_NAME)) {
        const savedStore = db.createObjectStore(SAVED_STORE_NAME, { keyPath: 'id' });
        savedStore.createIndex('name', 'name', { unique: false });
        savedStore.createIndex('createdAt', 'createdAt', { unique: false });
      }
    }
  },
});

const DbHelper = {
  // Offline Drafts API
  async putStory(story) {
    return (await dbPromise).put(OBJECT_STORE_NAME, story);
  },
  async getAllStories() {
    return (await dbPromise).getAll(OBJECT_STORE_NAME);
  },
  async deleteStory(id) {
    return (await dbPromise).delete(OBJECT_STORE_NAME, id);
  },
  async clearStories() {
    return (await dbPromise).clear(OBJECT_STORE_NAME);
  },

  // Saved Stories API
  async saveStory(story) {
    return (await dbPromise).put(SAVED_STORE_NAME, story);
  },
  async getSavedStories() {
    return (await dbPromise).getAll(SAVED_STORE_NAME);
  },
  async deleteSavedStory(id) {
    return (await dbPromise).delete(SAVED_STORE_NAME, id);
  },
  async isStorySaved(id) {
    const story = await (await dbPromise).get(SAVED_STORE_NAME, id);
    return !!story;
  },
  async getSavedStory(id) {
    return (await dbPromise).get(SAVED_STORE_NAME, id);
  }
};

export default DbHelper;
