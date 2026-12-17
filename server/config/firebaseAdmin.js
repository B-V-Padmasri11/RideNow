import { initializeApp, cert, getApps } from 'firebase-admin/app';

import serviceAccount from './serviceAccountKey.json' with {
  type: 'json'
};

const firebaseAdmin =
  getApps().length > 0
    ? getApps()[0]
    : initializeApp({
        credential: cert(serviceAccount)
      });

export default firebaseAdmin;