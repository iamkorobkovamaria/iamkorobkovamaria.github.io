# CHANGELOG проекта «Мобильная разработка» (Маша)

## 2026-12-13

- Firebase Realtime Database, Supabase и Firestore переведены на коллекцию `students_masha`.
- Добавлена страница `firestore.html` и `js/firestore.js` с входом Google/GitHub и работой с Firestore после входа.
- Добавлены `firestore.rules` (три коллекции), `firebase.json`, `package.json`, тест `tests/firestore-data.test.js`.
- Flutter-приложение переведено на Firebase Auth + Firestore, добавлены `lib/models`, `lib/services`, `lib/config`, GIF-загрузка и виджет-тесты.
- Добавлена web-платформа Flutter и workflow `flutter-web-pages.yml` для GitHub Pages.
- Добавлено отдельное Java Android-приложение `Java_приложение_Маши` со счётчиком и unit-тестами.
