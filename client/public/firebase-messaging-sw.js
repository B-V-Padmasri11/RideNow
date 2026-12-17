
importScripts(
  'https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js'
);

importScripts(
  'https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js'
);

firebase.initializeApp({
  apiKey: "AIzaSyAcDB3W6fM7QKTEtzuordZX2Ps7HiR4tr8",
  authDomain: "ridenow-52da6.firebaseapp.com",
  projectId: "ridenow-52da6",
  storageBucket: "ridenow-52da6.firebasestorage.app",
  messagingSenderId: "315512055858",
  appId: "1:315512055858:web:bd0009d452e0dfd325742b"
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  const title = payload.data?.title || 'RideNow';

  const options = {
    body: payload.data?.body || 'You have a new RideNow update.',
    icon: '/favicon.ico',
    data: payload.data || {}
  };

  self.registration.showNotification(title, options);
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  event.waitUntil(
    clients.openWindow('/')
  );
});
