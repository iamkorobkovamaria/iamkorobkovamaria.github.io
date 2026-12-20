/* global importScripts, firebase, clients */
'use strict';

importScripts('https://www.gstatic.com/firebasejs/11.0.2/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/11.0.2/firebase-messaging-compat.js');
importScripts('js/firebase-config.js');

if (!self.FIREBASE_CONFIG) {
    console.error('Firebase config is missing in firebase-messaging-sw.js');
} else {
    if (!firebase.apps.length) {
        firebase.initializeApp(self.FIREBASE_CONFIG);
    }

    const messaging = firebase.messaging();

    // Notifications with a "notification" payload are displayed by FCM
    // automatically. Data-only messages are displayed here.
    messaging.onBackgroundMessage(function (payload) {
        if (payload && payload.notification) {
            return undefined;
        }

        const data = (payload && payload.data) || {};
        const title = data.title || 'Уведомление';
        const body = data.body || '';
        const url = data.url || data.link || self.registration.scope;

        return self.registration.showNotification(title, {
            body: body,
            data: { url: url }
        });
    });
}

self.addEventListener('notificationclick', function (event) {
    event.notification.close();

    const data = event.notification.data || {};
    const targetUrl = data.url || self.registration.scope;

    event.waitUntil(
        clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (clientList) {
            for (let i = 0; i < clientList.length; i += 1) {
                const client = clientList[i];
                if ('focus' in client) {
                    if (typeof client.navigate === 'function' && client.url !== targetUrl) {
                        return client.navigate(targetUrl).then(function (navigatedClient) {
                            return navigatedClient && 'focus' in navigatedClient
                                ? navigatedClient.focus()
                                : navigatedClient;
                        });
                    }
                    return client.focus();
                }
            }

            if (clients.openWindow) {
                return clients.openWindow(targetUrl);
            }

            return undefined;
        })
    );
});
