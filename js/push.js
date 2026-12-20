// ===========================
// Web push: FCM token, service worker, Firestore token storage
// ===========================
(function () {
    'use strict';

    var messaging = null;
    var auth = null;
    var firestore = null;
    var currentRegistration = null;
    var currentToken = '';
    var currentUser = null;
    var elements = {};

    document.addEventListener('DOMContentLoaded', init);

    function init() {
        elements = {
            notice: document.getElementById('push-config-notice'),
            enable: document.getElementById('enable-push'),
            copy: document.getElementById('copy-token'),
            token: document.getElementById('push-token'),
            status: document.getElementById('push-status'),
            authHint: document.getElementById('push-auth-hint'),
            lastMessage: document.getElementById('last-message')
        };

        if (!window.isFirebaseConfigured || !window.isFirebaseConfigured()) {
            showNotice(
                'Конфигурация Firebase не заполнена. Проверьте js/firebase-config.js.'
            );
            setStatus('Firebase не настроен', 'error');
            disableControls();
            return;
        }

        var vapidKey = getVapidKey();
        if (!vapidKey) {
            showNotice(
                'Не указан VAPID public key. Откройте js/push-config.js и вставьте ключ ' +
                'из Firebase Console: Project settings -> Cloud Messaging -> Web Push certificates.'
            );
            setStatus('Не указан VAPID public key', 'error');
            disableControls();
            return;
        }

        if (
            !('serviceWorker' in navigator) ||
            !('Notification' in window) ||
            typeof window.firebase === 'undefined' ||
            typeof window.firebase.messaging !== 'function'
        ) {
            setStatus(
                'Браузер не поддерживает push-уведомления или Firebase Messaging SDK не загружен.',
                'error'
            );
            disableControls();
            return;
        }

        if (!window.isSecureContext) {
            setStatus('Для push-уведомлений нужен HTTPS или localhost.', 'error');
            disableControls();
            return;
        }

        try {
            if (!window.firebase.apps.length) {
                window.firebase.initializeApp(window.FIREBASE_CONFIG);
            }
            messaging = window.firebase.messaging();
            auth = window.firebase.auth();
            firestore = window.firebase.firestore();
        } catch (error) {
            setStatus('Ошибка инициализации Firebase: ' + error.message, 'error');
            disableControls();
            return;
        }

        auth.onAuthStateChanged(function (user) {
            currentUser = user;
            updateAuthHint();

            if (user && currentToken) {
                saveTokenToFirestore(currentToken, user)
                    .then(function () {
                        setStatus('Токен получен и сохранён в Firestore.', 'ok');
                    })
                    .catch(function (error) {
                        setStatus(
                            'Токен получен, но не сохранён в Firestore: ' + error.message,
                            'error'
                        );
                    });
            }
        });

        messaging.onMessage(function (payload) {
            handleForegroundMessage(payload);
        });

        elements.enable.addEventListener('click', enablePush);
        if (elements.copy) {
            elements.copy.addEventListener('click', copyToken);
        }

        if (Notification.permission === 'denied') {
            setStatus(
                'Уведомления запрещены в настройках браузера. Разрешите их для сайта и обновите страницу.',
                'error'
            );
            elements.enable.disabled = true;
            return;
        }

        setStatus(
            Notification.permission === 'granted'
                ? 'Разрешение на уведомления уже выдано. Нажмите кнопку, чтобы получить токен.'
                : 'Нажмите кнопку и разрешите уведомления в браузере.'
        );
    }

    function getVapidKey() {
        var config = window.FIREBASE_PUSH_CONFIG || {};
        var key = String(config.vapidKey || '').trim();
        if (!key || key.indexOf('REPLACE_WITH') !== -1) {
            return '';
        }
        return key;
    }

    function enablePush() {
        elements.enable.disabled = true;
        setStatus('Регистрируем service worker…');

        navigator.serviceWorker
            .register('/firebase-messaging-sw.js')
            .then(function () {
                return navigator.serviceWorker.ready;
            })
            .then(function (registration) {
                currentRegistration = registration;
                setStatus('Запрашиваем разрешение на уведомления…');
                return Notification.requestPermission().then(function (permission) {
                    if (permission !== 'granted') {
                        throw new Error('Разрешение на уведомления не выдано');
                    }
                    setStatus('Получаем FCM-токен…');
                    return messaging.getToken({
                        vapidKey: getVapidKey(),
                        serviceWorkerRegistration: registration
                    });
                });
            })
            .then(function (token) {
                if (!token) {
                    throw new Error('FCM вернул пустой токен');
                }

                currentToken = token;
                if (elements.token) {
                    elements.token.value = token;
                }
                if (elements.copy) {
                    elements.copy.disabled = false;
                }
                elements.enable.disabled = false;
                elements.enable.textContent = 'Обновить FCM-токен';

                if (currentUser) {
                    return saveTokenToFirestore(token, currentUser)
                        .then(function () {
                            setStatus('Токен получен и сохранён в Firestore.', 'ok');
                        })
                        .catch(function (error) {
                            setStatus(
                                'Токен получен, но не сохранён в Firestore: ' + error.message,
                                'error'
                            );
                        });
                }

                setStatus(
                    'Токен получен. Войдите через auth.html, чтобы сохранить его в Firestore.',
                    'ok'
                );
                return undefined;
            })
            .catch(function (error) {
                elements.enable.disabled = false;
                setStatus('Не удалось включить push: ' + formatError(error), 'error');
            });
    }

    function saveTokenToFirestore(token, user) {
        return firestore.collection('push_tokens').doc(token).set({
            token: token,
            ownerUid: user.uid,
            email: user.email || '',
            platform: 'web',
            updatedAt: window.firebase.firestore.FieldValue.serverTimestamp()
        }, { merge: true });
    }

    function handleForegroundMessage(payload) {
        var notification = (payload && payload.notification) || {};
        var data = (payload && payload.data) || {};
        var title = notification.title || data.title || 'Уведомление';
        var body = notification.body || data.body || '';
        var link =
            (payload && payload.fcmOptions && payload.fcmOptions.link) ||
            data.url ||
            data.link ||
            '';

        if (elements.lastMessage) {
            elements.lastMessage.textContent =
                'Последнее сообщение: ' + title + (body ? ' — ' + body : '');
        }

        if (!currentRegistration) {
            return;
        }

        currentRegistration
            .showNotification(title, {
                body: body,
                data: link ? { url: link } : {}
            })
            .catch(function (error) {
                console.warn('Не удалось показать уведомление:', error);
            });
    }

    function copyToken() {
        if (!elements.token || !elements.token.value) {
            return;
        }

        var token = elements.token.value;
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(token)
                .then(function () {
                    setStatus('Токен скопирован в буфер обмена.', 'ok');
                })
                .catch(function (error) {
                    setStatus('Не удалось скопировать токен: ' + error.message, 'error');
                });
            return;
        }

        elements.token.select();
        try {
            document.execCommand('copy');
            setStatus('Токен скопирован в буфер обмена.', 'ok');
        } catch (error) {
            setStatus('Не удалось скопировать токен: ' + error.message, 'error');
        }
    }

    function updateAuthHint() {
        if (!elements.authHint) {
            return;
        }

        if (currentUser) {
            elements.authHint.textContent =
                'Вы вошли как ' + (currentUser.email || currentUser.uid) +
                '. Токен сохраняется в Firestore (коллекция push_tokens).';
            return;
        }

        elements.authHint.textContent =
            'Войдите через auth.html, чтобы сохранить токен в Firestore для рассылки ' +
            'скриптами. Без входа токен можно использовать для тестового сообщения из Firebase Console.';
    }

    function formatError(error) {
        if (!error) {
            return 'неизвестная ошибка';
        }
        if (error.message) {
            return error.message;
        }
        return String(error);
    }

    function showNotice(message) {
        if (!elements.notice) {
            return;
        }
        elements.notice.hidden = false;
        elements.notice.textContent = message;
    }

    function disableControls() {
        if (elements.enable) {
            elements.enable.disabled = true;
        }
        if (elements.copy) {
            elements.copy.disabled = true;
        }
    }

    function setStatus(message, kind) {
        if (!elements.status) {
            return;
        }
        elements.status.textContent = message;
        elements.status.className = 'status' + (kind ? ' ' + kind : '');
    }
})();
