// Public VAPID key for Firebase Cloud Messaging Web Push.
// Firebase Console -> Project settings -> Cloud Messaging -> Web Push certificates
// -> Generate key pair -> copy the public key (the "key pair" value).
//
// This is a public key, not a secret.
(function (root) {
    root.FIREBASE_PUSH_CONFIG = {
        vapidKey: 'BFzLVswe4Vt49xekHUE_PgaB6iAi4CRURpKt7URLP2UkCDoro7F0rPKP9Piz-VooJG6mTakfvhZPE8CGT-1w8b0'
    };
})(typeof self !== 'undefined' ? self : globalThis);
