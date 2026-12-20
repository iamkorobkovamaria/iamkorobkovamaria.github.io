// ===========================
// Firebase configuration
// ===========================
// Values from Firebase Console -> Project settings -> Your apps -> Web app
// -> SDK setup and configuration.
//
// After creating Realtime Database, put its URL into databaseURL below.
//
// These values are not secret: access to data is restricted by rules.
(function (root) {
    root.FIREBASE_CONFIG = {
        apiKey: 'AIzaSyCRXhx_Zh_ILoyfPUhaRC848qtQo2vw4rQ',
        authDomain: 'college-7ceff.firebaseapp.com',
        databaseURL: 'https://college-7ceff-default-rtdb.europe-west1.firebasedatabase.app',
        projectId: 'college-7ceff',
        storageBucket: 'college-7ceff.firebasestorage.app',
        messagingSenderId: '193708445957',
        appId: '1:193708445957:web:94e467ef70b0c9d8b6276c'
    };

    /**
     * Checks that the configuration contains real values.
     */
    root.isFirebaseConfigured = function () {
        var config = root.FIREBASE_CONFIG || {};
        var required = ['apiKey', 'databaseURL', 'projectId'];

        for (var i = 0; i < required.length; i += 1) {
            var value = config[required[i]] || '';
            if (!value || value.indexOf('ВАШ') !== -1) return false;
        }

        return String(config.databaseURL).indexOf('https://') === 0;
    };
})(typeof self !== 'undefined' ? self : globalThis);
