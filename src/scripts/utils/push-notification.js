import CONFIG from '../config.js';

/**
 * PushNotificationManager handles push notification subscription and management
 */
class PushNotificationManager {
  constructor() {
    this.STORAGE_KEY = 'push-subscription-state';
  }

  /**
   * Check if push notifications are supported in the browser
   * @returns {boolean} True if supported, false otherwise
   */
  isSupported() {
    return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  }

  /**
   * Request notification permission from the user
   * @returns {Promise<NotificationPermission>} The permission state (granted, denied, or default)
   */
  async requestPermission() {
    if (!this.isSupported()) {
      throw new Error('Push notifications are not supported in this browser');
    }

    const permission = await Notification.requestPermission();
    return permission;
  }

  /**
   * Subscribe to push notifications
   * @returns {Promise<PushSubscription>} The push subscription object
   */
  async subscribe() {
    if (!this.isSupported()) {
      throw new Error('Push notifications are not supported in this browser');
    }

    // Request permission first
    const permission = await this.requestPermission();
    if (permission !== 'granted') {
      throw new Error('Notification permission not granted');
    }

    // Get service worker registration
    const registration = await navigator.serviceWorker.ready;

    // Check if already subscribed
    let subscription = await registration.pushManager.getSubscription();
    
    if (!subscription) {
      // Convert VAPID key to Uint8Array
      const vapidPublicKey = CONFIG.VAPID_PUBLIC_KEY;
      const convertedVapidKey = this._urlBase64ToUint8Array(vapidPublicKey);

      // Subscribe to push notifications
      subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: convertedVapidKey,
      });
    }

    // Store subscription state in localStorage
    this._setSubscriptionState(true);

    // Send subscription to server (if needed)
    await this._sendSubscriptionToServer(subscription);

    return subscription;
  }

  /**
   * Unsubscribe from push notifications
   * @returns {Promise<void>}
   */
  async unsubscribe() {
    if (!this.isSupported()) {
      throw new Error('Push notifications are not supported in this browser');
    }

    const registration = await navigator.serviceWorker.ready;
    const subscription = await registration.pushManager.getSubscription();

    if (subscription) {
      await subscription.unsubscribe();
      
      // Remove subscription from server (if needed)
      await this._removeSubscriptionFromServer(subscription);
    }

    // Update subscription state in localStorage
    this._setSubscriptionState(false);
  }

  /**
   * Get the current subscription state
   * @returns {Promise<boolean>} True if subscribed, false otherwise
   */
  async getSubscriptionState() {
    if (!this.isSupported()) {
      return false;
    }

    try {
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.getSubscription();
      
      // Update localStorage to match actual subscription state
      const isSubscribed = subscription !== null;
      this._setSubscriptionState(isSubscribed);
      
      return isSubscribed;
    } catch (error) {
      console.error('Error getting subscription state:', error);
      return false;
    }
  }

  /**
   * Convert VAPID key from base64 to Uint8Array
   * @private
   * @param {string} base64String - The base64 encoded VAPID key
   * @returns {Uint8Array} The converted key
   */
  _urlBase64ToUint8Array(base64String) {
    const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
    const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);

    for (let i = 0; i < rawData.length; ++i) {
      outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
  }

  /**
   * Store subscription state in localStorage
   * @private
   * @param {boolean} isSubscribed - The subscription state
   */
  _setSubscriptionState(isSubscribed) {
    localStorage.setItem(this.STORAGE_KEY, JSON.stringify(isSubscribed));
  }

  /**
   * Get subscription state from localStorage
   * @private
   * @returns {boolean} The stored subscription state
   */
  _getStoredSubscriptionState() {
    const stored = localStorage.getItem(this.STORAGE_KEY);
    return stored ? JSON.parse(stored) : false;
  }

  /**
   * Send subscription to server
   * @private
   * @param {PushSubscription} subscription - The push subscription
   * @returns {Promise<void>}
   */
  async _sendSubscriptionToServer(subscription) {
    // This would send the subscription to your backend
    // For now, we'll just log it
    console.log('Subscription to send to server:', JSON.stringify(subscription));
    
    // Example implementation:
    // await fetch(`${CONFIG.BASE_URL}/push/subscribe`, {
    //   method: 'POST',
    //   headers: { 'Content-Type': 'application/json' },
    //   body: JSON.stringify(subscription)
    // });
  }

  /**
   * Remove subscription from server
   * @private
   * @param {PushSubscription} subscription - The push subscription
   * @returns {Promise<void>}
   */
  async _removeSubscriptionFromServer(subscription) {
    // This would remove the subscription from your backend
    console.log('Subscription to remove from server:', JSON.stringify(subscription));
    
    // Example implementation:
    // await fetch(`${CONFIG.BASE_URL}/push/unsubscribe`, {
    //   method: 'POST',
    //   headers: { 'Content-Type': 'application/json' },
    //   body: JSON.stringify(subscription)
    // });
  }
}

export default PushNotificationManager;
