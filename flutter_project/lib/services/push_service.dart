import 'package:firebase_messaging/firebase_messaging.dart';
import 'package:flutter/foundation.dart';

import '../config/app_config.dart';

class PushTokenResult {
  const PushTokenResult({required this.token, required this.permission});

  final String token;
  final String permission;
}

abstract interface class PushTokenProvider {
  Future<PushTokenResult> requestToken();

  Stream<RemoteMessage> get onMessage;
}

class FirebasePushService implements PushTokenProvider {
  const FirebasePushService();

  @override
  Stream<RemoteMessage> get onMessage => FirebaseMessaging.onMessage;

  @override
  Future<PushTokenResult> requestToken() async {
    final messaging = FirebaseMessaging.instance;

    final supported = await messaging.isSupported();
    if (!supported) {
      throw StateError('Push-уведомления не поддерживаются на этой платформе');
    }

    final settings = await messaging.requestPermission();
    if (settings.authorizationStatus == AuthorizationStatus.denied) {
      throw StateError('Разрешение на уведомления отклонено');
    }

    String? vapidKey;
    if (kIsWeb) {
      vapidKey = AppConfig.firebaseVapidKey;
      if (vapidKey.isEmpty) {
        throw StateError(
          'Не указан FIREBASE_VAPID_KEY. Передайте его через --dart-define '
          'или укажите в lib/config/app_config.dart',
        );
      }
    }

    // FCM token is still the direct-send target used by the web push page
    // and the Node.js/Python sender scripts.
    // ignore: deprecated_member_use
    final token = await messaging.getToken(
      vapidKey: vapidKey,
      serviceWorkerScriptPath: kIsWeb ? '/firebase-messaging-sw.js' : null,
    );

    if (token == null || token.isEmpty) {
      throw StateError(
        'FCM не вернул токен. Проверьте настройки Firebase и service worker.',
      );
    }

    return PushTokenResult(
      token: token,
      permission: settings.authorizationStatus.name,
    );
  }
}
