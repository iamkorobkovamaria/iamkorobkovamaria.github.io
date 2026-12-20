# Привет, Вы открыли README файл, поставьте 5 пж, я старалась)

## Причины, по которым мне нужно поставить 5:
- Я умная
- Красивая
- Ну пожалуйста
---

## Лабораторная: Firebase Auth, Firestore, Flutter Web, GitHub Actions и Java Android

Проект использует общий Firebase-проект с основным сайтом, но данные разделены:
здесь коллекция Cloud Firestore `students_masha`, поэтому записи не пересекаются
с коллекцией `students` основного сайта. Старые страницы Supabase и Realtime
Database тоже используют отдельные таблицы и узлы `students_masha`.

## Быстрые ссылки

| Что | Адрес |
|---|---|
| Главная страница | https://iamkorobkovamaria.github.io/ |
| Вход через Google/GitHub | https://iamkorobkovamaria.github.io/auth.html |
| Firestore после входа | https://iamkorobkovamaria.github.io/firestore.html |
| Push-уведомления (FCM) | https://iamkorobkovamaria.github.io/push.html |
| Flutter Web | https://iamkorobkovamaria.github.io/flutter/ |
| GitHub Actions | https://github.com/iamkorobkovamaria/iamkorobkovamaria.github.io/actions |
| Releases с APK | https://github.com/iamkorobkovamaria/iamkorobkovamaria.github.io/releases |

## Структура

```text
.
├── index.html                  # главная страница (GitHub Pages)
├── auth.html                   # вход через Google и GitHub
├── register.html               # регистрация через Google и GitHub
├── firestore.html              # чтение и запись Firestore после входа
├── push.html                   # web push: FCM-токен и service worker
├── firebase-messaging-sw.js    # service worker Firebase Cloud Messaging
├── firestore.rules             # правила доступа Cloud Firestore
├── supabase.html               # дополнительная страница: Supabase
├── supabase-realtime.html      # дополнительная страница: Supabase Realtime
├── firebase.html               # дополнительная страница: Realtime Database
├── firebase-realtime.html      # дополнительная страница: Realtime Database
├── css/demo.css
├── js/
│   ├── auth.js                 # Firebase Auth: Google, GitHub, роли
│   ├── profile.js              # профиль и выход из аккаунта
│   ├── firestore.js            # Firestore: чтение, добавление, удаление
│   ├── firestore-data.js       # валидация полей студента
│   ├── firebase-config.js      # конфигурация Firebase
│   ├── push-config.js          # публичный VAPID-ключ для web push
│   ├── push.js                 # FCM getToken, service worker, токен в Firestore
│   ├── ui.js                   # общие функции интерфейса
│   └── ...                     # логика страниц Supabase и Firebase
├── tools/
│   ├── send_push.js            # отправка FCM из Node.js
│   ├── send_push.py            # отправка FCM из Python
│   └── requirements.txt        # зависимости Python
├── flutter_project/            # приложение Flutter
├── Java_приложение_Маши/       # Android-приложение на Java
└── .github/workflows/
    ├── flutter-web-pages.yml   # Flutter Web + GitHub Pages
    ├── android-release.yml     # Flutter APK + GitHub Release
    └── java-android.yml        # Java Android: тесты и debug APK
```

Сущность — студент: `name`, `specialty`, `grad_year`.

## 1. Web: вход и Firestore

### Авторизация

На странице `auth.html` доступны кнопки **Google** и **GitHub**. Используется
Firebase Authentication и `signInWithPopup`. После входа показываются имя,
почта, UID и роль пользователя; кнопка выхода завершает сессию через
`signOut()`.

Дополнительно роли `admin` и `viewer` сохраняются в Realtime Database по пути
`roles/{uid}`. Первый пользователь получает роль `admin`, последующие — `viewer`.
Подробные ответы по авторизации, ролям и проверочный список — в `LAB2.md`.

### Чтение и запись после входа

Страница `firestore.html` работает с коллекцией Cloud Firestore
`students_masha`.

- Пока пользователь не вошёл, список скрыт, а добавление и чтение недоступны.
- После входа можно читать список и добавлять записи.
- При добавлении записываются поля `name`, `specialty`, `grad_year`,
  `ownerUid` и `createdAt`.
- Удалять запись может только пользователь, чей `uid` совпадает с `ownerUid`.
- Правила доступа находятся в `firestore.rules`: чтение разрешено только
  авторизованным, создание — с валидацией полей, изменение и удаление — владельцу.

Проверить можно на сайте:

1. Открыть https://iamkorobkovamaria.github.io/firestore.html.
2. Войти через Google или GitHub.
3. Добавить студента и убедиться, что запись появилась в списке.
4. Удалить свою запись.

### Дополнительные страницы

Страницы `supabase.html`, `supabase-realtime.html`, `firebase.html` и
`firebase-realtime.html` оставлены как отдельные учебные примеры работы с
Supabase и Firebase Realtime Database. Они используют открытые правила только
для демонстрации с вымышленными данными. Основной сценарий с авторизацией и
закрытыми правилами — это `auth.html` + `firestore.html`.

Публичные ключи Firebase находятся в `js/firebase-config.js`. Они не являются
секретом: доступ ограничивают правила Firestore. Ключ `service_role` Supabase
нельзя добавлять в репозиторий или передавать третьим лицам.

## 2. Flutter-приложение

Приложение `College App` использует:

- Firebase Authentication: вход через Google и GitHub;
- Cloud Firestore: коллекция `students_masha`;
- поля записи: `name`, `specialty`, `grad_year`, `ownerUid`, `createdAt`;
- удаление записи владельцем.

Идентификатор Android-приложения — `com.example.college_app_masha`, поэтому оно
устанавливается рядом с основным College App и не заменяет его.

### Flutter Web

Flutter Web собирается командой:

```bash
cd flutter_project
flutter pub get
flutter build web --release --base-href /flutter/
```

Готовая версия публикуется на GitHub Pages по адресу
https://iamkorobkovamaria.github.io/flutter/ через workflow
`.github/workflows/flutter-web-pages.yml`.

- `FutureBuilder` на странице `PushNotificationsPage` получает FCM-токен, а
  `Navigator.push` открывает её по кнопке с колокольчиком в AppBar.
- Входящие foreground-сообщения показываются в карточке «Последнее сообщение».

### Flutter Android

Android-приложение зарегистрировано в Firebase Console (проект `college-7ceff`,
пакет `com.example.college_app_masha`):

- `flutter_project/android/app/google-services.json` добавлен;
- в `flutter_project/lib/firebase_options.dart` указан реальный Android `appId`
  и Android API key;
- в Firebase добавлен SHA-1 debug-ключа (`~/.android/debug.keystore`);
- Gradle подключает `com.google.gms.google-services`, если найден
  `google-services.json`.

Осталось при необходимости: добавить SHA-1/SHA-256 release-ключа (если нужна
Google-авторизация в release APK) и проверить вход Google/GitHub, Firestore и FCM
на эмуляторе или устройстве. Flutter Web использует web-конфигурацию и доступен
на сайте.

### Проверки Flutter

```bash
cd flutter_project
dart analyze
flutter test
```

APK из GitHub Releases: https://github.com/iamkorobkovamaria/iamkorobkovamaria.github.io/releases

## 3. Java Android

Проект `Java_приложение_Маши` — отдельное нативное Android-приложение на Java.

- `EditText` для ввода текста.
- `FloatingActionButton` увеличивает счётчик.
- Результат показывается как `Нажатий: N` или `Текст (N)`.
- Логика вынесена в `CounterModel`, покрыта unit-тестами `CounterModelTest`.
- Идентификатор приложения — `ru.maria.collegejava`.
- Кнопка «Получить FCM-токен» и `CollegeMessagingService` для push-уведомлений.
  Android-пакет `ru.maria.collegejava` зарегистрирован в Firebase, `app/google-services.json`
  добавлен, `FirebasePushConfig` использует реальные `appId` и API key;
  добавлен SHA-1 debug-ключа.

Команды:

```bash
cd Java_приложение_Маши
./gradlew testDebugUnitTest
./gradlew assembleDebug
```

Workflow `java-android.yml` запускает тесты, собирает debug APK и загружает его
в артефакты GitHub Actions. Release-подпись и публикация в RuStore для этого
проекта пока не настраивались: для учебной демонстрации достаточно debug APK.

## 4. Push-уведомления (Firebase Cloud Messaging)

Веб-страница: https://iamkorobkovamaria.github.io/push.html

Что подключено:

- `firebase-messaging-sw.js` — service worker FCM для фоновых уведомлений;
- `js/push.js` — регистрация worker через `navigator.serviceWorker.register`,
  запрос разрешения, `getToken({ vapidKey })`, показ foreground-сообщений и
  сохранение токена в Firestore (`push_tokens`);
- `js/push-config.js` — публичный VAPID public key;
- `tools/send_push.js` (Node.js) и `tools/send_push.py` (Python) — отправка через
  FCM HTTP v1 и Firebase Admin SDK;
- `firestore.rules` — коллекция `push_tokens`: запись, чтение и удаление только
  владельцем токена; скрипты используют Admin SDK и обходят клиентские правила.

### VAPID и правила Firestore

Публичный VAPID-ключ уже указан в `js/push-config.js` и
`AppConfig.firebaseVapidKey` (его можно переопределить через
`--dart-define=FIREBASE_VAPID_KEY=...`). Правила `firestore.rules` с коллекцией
`push_tokens` опубликованы в Firebase Console.

Если нужно перевыпустить ключ или правила: Firebase Console → Project settings →
Cloud Messaging → Web Push certificates → Generate key pair; затем
`firebase deploy --only firestore:rules` или вставить `firestore.rules` в
Firebase Console → Firestore Database → Rules.

### Проверка на сайте

1. Открыть `push.html`, нажать «Включить push-уведомления» и разрешить
   уведомления в браузере.
2. Скопировать FCM-токен из поля на странице.
3. Firebase Console → Engage → Messaging → Send test message (или новая
   кампания) → вставить токен и отправить сообщение.
4. Чтобы токен сохранился в Firestore для рассылки скриптами, войти через
   `auth.html` до нажатия кнопки.

### Отправка из Node.js

```bash
npm install
export FIREBASE_SERVICE_ACCOUNT=/path/to/serviceAccount.json
npm run push:send -- --all --title "Заголовок" --body "Текст"
# один токен:
node tools/send_push.js --token "FCM_TOKEN" --title "Заголовок" --body "Текст"
```

### Отправка из Python

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r tools/requirements.txt
export FIREBASE_SERVICE_ACCOUNT=/path/to/serviceAccount.json
python3 tools/send_push.py --all --title "Заголовок" --body "Текст"
```

Сервисный аккаунт: Firebase Console → Project settings → Service accounts →
Generate new private key. JSON-ключ не коммитится: он добавлен в `.gitignore`
(`serviceAccount*.json`, `*firebase-adminsdk*.json`). `--all` читает токены из
коллекции `push_tokens`; `--topic` отправляет в тему FCM. Поддерживаются также
`--tokens-file` и несколько `--token`.

### Flutter и Java

- Flutter: кнопка с колокольчиком в AppBar открывает `PushNotificationsPage`
  через `Navigator.push`; `FutureBuilder` запрашивает разрешение и FCM-токен.
- Java: кнопка «Получить FCM-токен» в `MainActivity`; `CollegeMessagingService`
  показывает входящие уведомления. Используется ручная инициализация
  `FirebaseOptions` с реальным `appId` и API key; `google-services.json` лежит в
  `app/google-services.json`.

## 5. GitHub Actions

В репозитории три workflow:

| Workflow | Что делает |
|---|---|
| `flutter-web-pages.yml` | `dart analyze`, `flutter test`, `flutter build web`, публикация сайта и `/flutter/` на GitHub Pages |
| `android-release.yml` | `flutter analyze`, `flutter test`, `flutter build apk --release`, APK в artifact и GitHub Release |
| `java-android.yml` | `./gradlew testDebugUnitTest`, `assembleDebug`, debug APK в artifact |

Flutter-workflow запускаются при каждом push в `main`; Java-workflow — при
изменениях в `Java_приложение_Маши` или самом workflow. `flutter-web-pages.yml`
и `android-release.yml` также можно запустить вручную через вкладку **Actions**.

APK Flutter можно скачать в разделе **Releases** или в артефактах запуска.
Java debug APK доступен в артефактах workflow `Build Java Android app`.

## 6. Локальный запуск сайта

```bash
python3 -m http.server 8000
# открыть http://localhost:8000/
```

Тесты веб-логики:

```bash
npm run test:web
```

## 7. Ограничения и безопасность

- Android-версии Flutter и Java настроены в Firebase с debug SHA-1; для release-сборок
  при необходимости добавьте SHA-1/SHA-256 release-ключа и проверьте работу на
  устройстве. Для реальной отправки через Node.js/Python нужен JSON сервисного
  аккаунта вне репозитория (переменная `FIREBASE_SERVICE_ACCOUNT`).
- Страницы Supabase и Firebase Realtime Database используют открытые правила и
  предназначены только для учебной демонстрации с вымышленными данными.
- Firestore использует авторизацию и правила из `firestore.rules`.
- Пароли, `key.properties`, keystore и `service_role`-ключи не хранятся в
  репозитории.
- Java-приложение подписано debug-ключом; для RuStore нужен отдельный release
  keystore, release-подпись и политика конфиденциальности.
