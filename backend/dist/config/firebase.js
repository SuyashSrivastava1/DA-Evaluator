import admin from 'firebase-admin';
import { config } from './env.js';
let firebaseInitialized = false;
try {
    if (config.firebase.projectId && config.firebase.clientEmail && config.firebase.privateKey) {
        admin.initializeApp({
            credential: admin.credential.cert({
                projectId: config.firebase.projectId,
                clientEmail: config.firebase.clientEmail,
                privateKey: config.firebase.privateKey,
            }),
        });
        firebaseInitialized = true;
        console.log('[Firebase Admin] Initialized with Service Account credentials');
    }
    else if (process.env.GOOGLE_APPLICATION_CREDENTIALS) {
        admin.initializeApp({
            credential: admin.credential.applicationDefault(),
        });
        firebaseInitialized = true;
        console.log('[Firebase Admin] Initialized with Application Default Credentials');
    }
    else if (config.firebase.projectId) {
        admin.initializeApp({
            projectId: config.firebase.projectId,
        });
        firebaseInitialized = true;
        console.log(`[Firebase Admin] Initialized with project ID: ${config.firebase.projectId}`);
    }
    else {
        // Development fallback notice
        console.warn('[Firebase Admin] No Firebase Service Account credentials found. Running in development mode with dev token support.');
    }
}
catch (error) {
    console.warn('[Firebase Admin] Initialization warning:', error.message);
}
export { admin, firebaseInitialized };
