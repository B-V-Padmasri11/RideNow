
import { initializeApp, getApps } from 'firebase/app';

import {
  getMessaging,
  getToken,
  onMessage
} from 'firebase/messaging';

const firebaseConfig = {
  apiKey: "AIzaSyAcDB3W6fM7QKTEtzuordZX2Ps7HiR4tr8",
  authDomain: "ridenow-52da6.firebaseapp.com",
  projectId: "ridenow-52da6",
  storageBucket: "ridenow-52da6.firebasestorage.app",
  messagingSenderId: "315512055858",
  appId: "1:315512055858:web:bd0009d452e0dfd325742b"
};

const app = getApps().length
  ? getApps()[0]
  : initializeApp(firebaseConfig);

export const messaging = getMessaging(app);

const vapidKey =
  "BBDgI1Bwl2R4ApavtsvnxytgwBAH2dOYJihpPSkcLWGIR36AWC6x55XW4DJCDb-fNBE59tyB9h6KmQh0aoqmg34";

export async function getFCMToken() {
  try {
    if (!('Notification' in window)) {
      throw new Error('Notifications are not supported');
    }

    const permission = await Notification.requestPermission();

    if (permission !== 'granted') {
      throw new Error('Notification permission not granted');
    }

    const registration = await navigator.serviceWorker.register(
      '/firebase-messaging-sw.js'
    );

    await navigator.serviceWorker.ready;

    const token = await getToken(messaging, {
      vapidKey,
      serviceWorkerRegistration: registration
    });

    if (!token) {
      throw new Error('FCM token was not generated');
    }

    console.log('FCM token generated successfully');

    return token;
  } catch (error) {
    console.error('FCM Token Error:', error);
    return null;
  }
}

export function listenForMessages(callback) {
  return onMessage(messaging, callback);
}

export default app;
