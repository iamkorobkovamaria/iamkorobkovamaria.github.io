(function () {
    'use strict';

    var COLLECTION = 'students_masha';
    var auth = null;
    var firestore = null;
    var user = null;
    var elements = {};

    document.addEventListener('DOMContentLoaded', init);

    function init() {
        elements = {
            signInPanel: document.getElementById('sign-in-panel'),
            databasePanel: document.getElementById('database-panel'),
            authStatus: document.getElementById('auth-status'),
            signedInUser: document.getElementById('signed-in-user'),
            databaseStatus: document.getElementById('database-status'),
            name: document.getElementById('student-name'),
            specialty: document.getElementById('student-specialty'),
            year: document.getElementById('student-year'),
            list: document.getElementById('student-list'),
            empty: document.getElementById('empty-list'),
            add: document.getElementById('add-student'),
            reload: document.getElementById('reload-students'),
            logout: document.getElementById('logout')
        };

        if (typeof window.firebase === 'undefined') {
            setStatus(elements.authStatus, 'Firebase SDK не загрузился.', 'error');
            return;
        }
        if (!window.isFirebaseConfigured()) {
            setStatus(
                elements.authStatus,
                'Проверьте конфигурацию Firebase в js/firebase-config.js.',
                'error'
            );
            return;
        }

        try {
            if (!window.firebase.apps.length) {
                window.firebase.initializeApp(window.FIREBASE_CONFIG);
            }
            auth = window.firebase.auth();
            firestore = window.firebase.firestore();
        } catch (error) {
            setStatus(elements.authStatus, 'Ошибка инициализации: ' + error.message, 'error');
            return;
        }

        document.getElementById('login-google').addEventListener('click', function () {
            signIn(new window.firebase.auth.GoogleAuthProvider());
        });
        document.getElementById('login-github').addEventListener('click', function () {
            signIn(new window.firebase.auth.GithubAuthProvider());
        });
        elements.logout.addEventListener('click', function () {
            auth.signOut().catch(showAuthError);
        });
        elements.add.addEventListener('click', addStudent);
        elements.reload.addEventListener('click', loadStudents);

        auth.onAuthStateChanged(function (nextUser) {
            user = nextUser;
            elements.signInPanel.hidden = Boolean(user);
            elements.databasePanel.hidden = !user;

            if (!user) {
                elements.list.replaceChildren();
                elements.empty.hidden = true;
                setStatus(elements.authStatus, 'Войдите, чтобы читать и записывать данные.');
                return;
            }

            elements.signedInUser.textContent =
                'Вы вошли как ' + (user.displayName || user.email || 'пользователь');
            loadStudents();
        }, showAuthError);
    }

    function signIn(provider) {
        setStatus(elements.authStatus, 'Открываем окно авторизации…');
        auth.signInWithPopup(provider).catch(showAuthError);
    }

    function addStudent() {
        if (!user) {
            setStatus(elements.authStatus, 'Сначала войдите в аккаунт.', 'error');
            return;
        }

        var parsed = window.FirestoreData.parseStudent(
            elements.name.value,
            elements.specialty.value,
            elements.year.value
        );
        if (parsed.error) {
            setStatus(elements.databaseStatus, parsed.error, 'error');
            return;
        }

        setBusy(true);
        setStatus(elements.databaseStatus, 'Сохраняем запись…');
        firestore.collection(COLLECTION).add({
            name: parsed.value.name,
            specialty: parsed.value.specialty,
            grad_year: parsed.value.grad_year,
            ownerUid: user.uid,
            createdAt: window.firebase.firestore.FieldValue.serverTimestamp()
        }).then(function () {
            elements.name.value = '';
            elements.specialty.value = '';
            elements.year.value = '';
            setStatus(elements.databaseStatus, 'Запись добавлена.', 'ok');
            return loadStudents();
        }).catch(function (error) {
            setStatus(elements.databaseStatus, 'Ошибка записи: ' + error.message, 'error');
        }).finally(function () {
            setBusy(false);
        });
    }

    function loadStudents() {
        if (!user) return Promise.resolve();

        setStatus(elements.databaseStatus, 'Загружаем записи…');
        elements.reload.disabled = true;
        return firestore.collection(COLLECTION)
            .orderBy('createdAt', 'desc')
            .get()
            .then(function (snapshot) {
                renderStudents(snapshot.docs);
                setStatus(
                    elements.databaseStatus,
                    'Загружено записей: ' + snapshot.size,
                    'ok'
                );
            })
            .catch(function (error) {
                setStatus(elements.databaseStatus, 'Ошибка чтения: ' + error.message, 'error');
            })
            .finally(function () {
                elements.reload.disabled = false;
            });
    }

    function renderStudents(documents) {
        elements.list.replaceChildren();
        elements.empty.hidden = documents.length > 0;

        documents.forEach(function (docSnapshot) {
            var data = docSnapshot.data();
            var item = document.createElement('li');
            var text = document.createElement('span');
            text.textContent = [
                data.name || '',
                data.specialty || '',
                data.grad_year ? 'выпуск ' + data.grad_year : ''
            ].filter(Boolean).join(' · ');
            item.appendChild(text);

            if (user && data.ownerUid === user.uid) {
                var removeButton = document.createElement('button');
                removeButton.type = 'button';
                removeButton.textContent = 'Удалить';
                removeButton.addEventListener('click', function () {
                    removeStudent(docSnapshot.id);
                });
                item.appendChild(removeButton);
            }

            elements.list.appendChild(item);
        });
    }

    function removeStudent(id) {
        if (!user) return;
        setBusy(true);
        setStatus(elements.databaseStatus, 'Удаляем запись…');
        firestore.collection(COLLECTION).doc(id).delete()
            .then(loadStudents)
            .catch(function (error) {
                setStatus(elements.databaseStatus, 'Ошибка удаления: ' + error.message, 'error');
            })
            .finally(function () {
                setBusy(false);
            });
    }

    function setBusy(busy) {
        elements.add.disabled = busy;
        elements.reload.disabled = busy;
    }

    function showAuthError(error) {
        setStatus(
            elements.authStatus,
            'Ошибка авторизации: ' + (error && error.message ? error.message : error),
            'error'
        );
    }

    function setStatus(element, message, kind) {
        if (!element) return;
        element.textContent = message;
        element.className = 'status' + (kind ? ' ' + kind : '');
    }
})();
