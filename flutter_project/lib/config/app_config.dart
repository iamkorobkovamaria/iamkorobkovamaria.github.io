class AppConfig {
  const AppConfig._();

  static const String studentsCollection = 'students_masha';

  // Public Web Push VAPID key from Firebase Console:
  // Project settings -> Cloud Messaging -> Web Push certificates.
  // Can also be supplied with --dart-define=FIREBASE_VAPID_KEY=...
  static const String firebaseVapidKey = String.fromEnvironment(
    'FIREBASE_VAPID_KEY',
    defaultValue: 'BFzLVswe4Vt49xekHUE_PgaB6iAi4CRURpKt7URLP2UkCDoro7F0rPKP9Piz-VooJG6mTakfvhZPE8CGT-1w8b0',
  );
}
