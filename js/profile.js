// ===========================
// Профиль в шапке: показывает "Войти" или имя пользователя + "Выйти"
// Также показывает кнопку выхода внизу страницы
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
            render(user, auth);
            renderBottom(user, auth);
            bindLogoutActions(user, auth);
        });
    }

    function bindLogoutActions(user, auth) {
        var actions = document.querySelectorAll('.logout-action');
        for (var i = 0; i < actions.length; i++) {
            actions[i].style.display = user ? '' : 'none';
            actions[i].onclick = function () {
                auth.signOut();
            };
        }
    }

    function render(user, auth) {
        var badge = document.getElementById('profile-badge');
        if (!badge) return;

        badge.textContent = '';

        if (user) {
            var nameLink = document.createElement('a');
            nameLink.id = 'profile-link';
            nameLink.href = 'auth.html';
            nameLink.title = 'Открыть профиль';
            nameLink.textContent = user.displayName || user.email || 'Профиль';

            var logoutBtn = document.createElement('button');
            logoutBtn.type = 'button';
            logoutBtn.className = 'profile-logout-btn';
            logoutBtn.textContent = 'Выйти';
            logoutBtn.style.marginLeft = '0.5rem';
            logoutBtn.style.padding = '0.45rem 0.9rem';
            logoutBtn.style.borderRadius = '999px';
            logoutBtn.style.border = '1px solid rgba(255,255,255,0.35)';
            logoutBtn.style.background = 'rgba(255,255,255,0.18)';
            logoutBtn.style.color = '#fff';
            logoutBtn.style.cursor = 'pointer';
            logoutBtn.style.fontWeight = '600';
            logoutBtn.addEventListener('click', function () {
                auth.signOut();
            });

            badge.appendChild(nameLink);
            badge.appendChild(logoutBtn);
            badge.classList.add('logged-in');
        } else {
            var loginLink = document.createElement('a');
            loginLink.id = 'profile-link';
            loginLink.href = 'auth.html';
            loginLink.title = 'Войти в аккаунт';
            loginLink.textContent = 'Войти';
            badge.appendChild(loginLink);
            badge.classList.remove('logged-in');
        }
    }

    function renderBottom(user, auth) {
        var existing = document.getElementById('logout-bottom-bar');
        if (!user) {
            if (existing) existing.remove();
            return;
        }

        var bar = existing || document.createElement('div');
        bar.id = 'logout-bottom-bar';
        bar.style.position = 'fixed';
        bar.style.left = '16px';
        bar.style.bottom = '16px';
        bar.style.zIndex = '9999';

        bar.textContent = '';

        var btn = document.createElement('button');
        btn.type = 'button';
        btn.textContent = 'Выйти из аккаунта';
        btn.style.padding = '0.75rem 1rem';
        btn.style.borderRadius = '10px';
        btn.style.border = 'none';
        btn.style.background = '#d9534f';
        btn.style.color = '#fff';
        btn.style.cursor = 'pointer';
        btn.style.fontWeight = '600';
        btn.style.boxShadow = '0 4px 12px rgba(0,0,0,0.2)';
        btn.addEventListener('click', function () {
            auth.signOut();
        });

        bar.appendChild(btn);

        if (!existing) {
            document.body.appendChild(bar);
        }
    }

    document.addEventListener('DOMContentLoaded', init);
})();
