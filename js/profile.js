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

    document.addEventListener('DOMContentLoaded', init);