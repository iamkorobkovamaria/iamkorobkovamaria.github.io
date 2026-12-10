// ===========================
// Профиль в шапке: показывает "Войти" или имя пользователя
// ===========================
(function () {
    'use strict';

    function init() {
        if (typeof window.firebase === 'undefined') return;
        if (!window.firebase.apps.length) {
            window.firebase.initializeApp(window.FIREBASE_CONFIG);
        }
        var auth = window.firebase.auth();
        auth.onAuthStateChanged(function (user) {
            render(user);
        });
    }

    function render(user) {
        var link = document.getElementById('profile-link');
        var nameEl = document.getElementById('profile-name');
        var badge = document.getElementById('profile-badge');
        if (!badge) return;

        if (user) {
            if (link) {
                link.textContent = user.displayName || user.email || 'Профиль';
                link.href = 'auth.html';
                link.title = 'Открыть профиль';
            }
            if (nameEl) nameEl.textContent = user.displayName || user.email || 'Профиль';
            badge.classList.add('logged-in');
        } else {
            if (link) {
                link.textContent = 'Войти';
                link.href = 'auth.html';
                link.title = 'Войти в аккаунт';
            }
            if (nameEl) nameEl.textContent = '';
            badge.classList.remove('logged-in');
        }
    }

    document.addEventListener('DOMContentLoaded', init);
})();
