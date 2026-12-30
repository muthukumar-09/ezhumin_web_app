const fs = require('fs');
const path = require('path');
const { initializeApp, getApps, cert } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');

const SERVICE_ACCOUNT_PATH = path.join(__dirname, '..', '..', 'firebase-service-account.json');
const FIRESTORE_DB_ID = process.env.FIRESTORE_DATABASE_ID || 'ezhumin';

let dbInstance = null;

function initFirebase() {
    if (dbInstance) return dbInstance;

    let app;
    if (getApps().length === 0) {
        let parsed;
        if (process.env.FIREBASE_SERVICE_ACCOUNT_JSON) {
            parsed = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON);
        } else if (fs.existsSync(SERVICE_ACCOUNT_PATH)) {
            parsed = JSON.parse(fs.readFileSync(SERVICE_ACCOUNT_PATH, 'utf8'));
        } else {
            throw new Error('Missing firebase-service-account.json (or FIREBASE_SERVICE_ACCOUNT_JSON env var).');
        }
        app = initializeApp({ credential: cert(parsed) });
    } else {
        app = getApps()[0];
    }

    dbInstance = getFirestore(app, FIRESTORE_DB_ID);
    dbInstance.settings({ ignoreUndefinedProperties: true });
    console.log(`[Firebase] Connected to Cloud Firestore database: "${FIRESTORE_DB_ID}"`);
    return dbInstance;
}

function getDb() {
    return dbInstance || initFirebase();
}

module.exports = { initFirebase, getDb, FIRESTORE_DB_ID };
