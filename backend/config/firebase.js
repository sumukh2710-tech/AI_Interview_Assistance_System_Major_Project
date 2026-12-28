const admin = require('firebase-admin');
const { config } = require('./env');

let firebaseApp = null;
let firebaseAuth = null;
let firebaseBucket = null;

function initFirebase() {
  const { projectId, clientEmail, privateKey, storageBucket } = config.firebase;

  if (!projectId || !clientEmail || !privateKey) {
    console.warn(
      '[Firebase] Admin credentials are not configured in backend/.env. Firebase Auth verification and Firebase Storage are inactive until configured.'
    );
    return { app: null, auth: null, bucket: null };
  }

  try {
    if (!admin.apps.length) {
      firebaseApp = admin.initializeApp({
        credential: admin.credential.cert({
          projectId,
          clientEmail,
          privateKey,
        }),
        storageBucket: storageBucket || undefined,
      });
    } else {
      firebaseApp = admin.app();
    }

    firebaseAuth = admin.auth(firebaseApp);
    if (storageBucket) {
      firebaseBucket = admin.storage(firebaseApp).bucket(storageBucket);
    }

    console.log(`[Firebase] Admin SDK initialized for project: ${projectId}`);
    return { app: firebaseApp, auth: firebaseAuth, bucket: firebaseBucket };
  } catch (error) {
    console.error('[Firebase] Initialization failed:', error.message);
    return { app: null, auth: null, bucket: null };
  }
}

function getFirebaseAuth() {
  return firebaseAuth;
}

function getFirebaseBucket() {
  return firebaseBucket;
}

module.exports = { initFirebase, getFirebaseAuth, getFirebaseBucket };
