const admin = require("firebase-admin");

function initializeFirebaseAdmin() {
    if (admin.apps.length) return admin;

    const rawServiceAccount = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
    if (rawServiceAccount) {
        let serviceAccount;
        try {
            serviceAccount = JSON.parse(rawServiceAccount);
        } catch (error) {
            throw new Error("FIREBASE_SERVICE_ACCOUNT_JSON must contain valid JSON.");
        }
        admin.initializeApp({
            credential: admin.credential.cert(serviceAccount)
        });
        return admin;
    }

    if (process.env.GOOGLE_APPLICATION_CREDENTIALS) {
        admin.initializeApp({
            credential: admin.credential.applicationDefault()
        });
        return admin;
    }

    return null;
}

function getAdmin() {
    return initializeFirebaseAdmin();
}

module.exports = { admin, getAdmin };
