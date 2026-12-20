# CHANGELOG проекта «Мобильная разработка» (Маша)

## 2026-12-13

- Firebase Realtime Database, Supabase и Firestore переведены на коллекцию `students_masha`.
- Добавлена страница `firestore.html` и `js/firestore.js` с входом Google/GitHub и работой с Firestore после входа.
- Добавлены `firestore.rules` (три коллекции), `firebase.json`, `package.json`, тест `tests/firestore-data.test.js`.
- Flutter-приложение переведено на Firebase Auth + Firestore, добавлены `lib/models`, `lib/services`, `lib/config`, GIF-загрузка и виджет-тесты.
- Добавлена web-платформа Flutter и workflow `flutter-web-pages.yml` для GitHub Pages.
- Добавлено отдельное Java Android-приложение `Java_приложение_Маши` со счётчиком и unit-тестами.

## 2026-12-14

- Firestore Database создана в регионе `europe-west1`; правила для трёх коллекций опубликованы в общем Firebase-проекте `college-7ceff`.
- GlitchTip/Sentry подключён во всех трёх приложениях: web (`@sentry/browser`), Flutter (`sentry_flutter 10.8.0`), Java Android (`io.sentry:sentry-android:8.68.0`).
- Web: добавлен `js/monitoring.js` и локальный `js/sentry.bundle.min.js` (Sentry browser 8.47.0), подключены на всех страницах; environment `masha`.
- Flutter: `SentryFlutter.init` в `main.dart`, DSN через `--dart-define=SENTRY_DSN`, environment `masha`, `tracesSampleRate = 0.01`, `enableAutoSessionTracking = false`.
- Java: Sentry Android auto-init через `AndroidManifest.xml`; Flutter Web и Java debug собраны, `dart analyze` и `flutter test` проходят.

## 2026-12-20

- Добавлен блок web push через Firebase Cloud Messaging: `push.html`, `js/push.js`, `js/push-config.js`, `firebase-messaging-sw.js`, ссылки в навигации.
- `firestore.rules`: добавлена коллекция `push_tokens` с доступом только владельцу; для отправки используется Admin SDK.
- Добавлены скрипты `tools/send_push.js` (Node.js, `firebase-admin`) и `tools/send_push.py` (Python, `firebase-admin`), `.gitignore` для сервисных ключей.
- Flutter: добавлены `firebase_messaging 17.2.0`, `PushNotificationsPage` с `FutureBuilder` и переход через `Navigator.push`; widget-тест на открытие страницы и токен.
- Java: добавлены `firebase-messaging 26.0.3`, `minSdk 24`, кнопка получения FCM-токена, `CollegeMessagingService`; сборки и unit-тесты проходят.
- README и README Java-приложения обновлены.
- Проверки: `npm run test:web`, `node --check`, `python3 -m py_compile`, `dart analyze`, `flutter test` (6/6), `flutter build web`, `flutter build apk --debug`, `./gradlew testDebugUnitTest assembleDebug` проходят.
- Публичный VAPID-ключ прописан в `js/push-config.js` и `AppConfig.firebaseVapidKey`.
- Осталось вручную: добавить JSON сервисного аккаунта (не в git), опубликовать `firestore.rules`; для Android FCM зарегистрировать пакеты и добавить `google-services.json`.
