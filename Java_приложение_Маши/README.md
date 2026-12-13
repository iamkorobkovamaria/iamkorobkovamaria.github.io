# Java Android App (Maria)

Простое нативное Android-приложение на Java (отдельно от Flutter-проекта).

- Поле `EditText` принимает текст.
- Кнопка `FloatingActionButton` увеличивает счётчик нажатий.
- Если поле пустое, приложение показывает `Нажатий: N`.
- Если текст введён, приложение показывает `Текст (N)`.

Сборка и тесты из этой папки:

```sh
./gradlew testDebugUnitTest
./gradlew assembleDebug
```

APK: `app/build/outputs/apk/debug/app-debug.apk`.
