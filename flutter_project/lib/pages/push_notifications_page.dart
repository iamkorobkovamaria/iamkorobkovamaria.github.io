import 'dart:async';

import 'package:firebase_messaging/firebase_messaging.dart';
import 'package:flutter/material.dart';

import '../services/push_service.dart';

class PushNotificationsPage extends StatefulWidget {
  const PushNotificationsPage({
    this.pushService = const FirebasePushService(),
    super.key,
  });

  final PushTokenProvider pushService;

  @override
  State<PushNotificationsPage> createState() => _PushNotificationsPageState();
}

class _PushNotificationsPageState extends State<PushNotificationsPage> {
  late final Future<PushTokenResult> _tokenFuture;
  StreamSubscription<RemoteMessage>? _messageSubscription;
  String? _lastMessage;

  @override
  void initState() {
    super.initState();
    _tokenFuture = widget.pushService.requestToken();

    try {
      _messageSubscription = widget.pushService.onMessage.listen(
        (message) {
          if (!mounted) return;
          final title =
              message.notification?.title ??
              message.data['title'] ??
              'Уведомление';
          final body = message.notification?.body ?? message.data['body'] ?? '';
          setState(() {
            _lastMessage = body.isEmpty ? title : '$title — $body';
          });
        },
        onError: (_) {},
      );
    } catch (_) {
      _messageSubscription = null;
    }
  }

  @override
  void dispose() {
    _messageSubscription?.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);

    return Scaffold(
      appBar: AppBar(title: const Text('Push-уведомления')),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Text(
            'Firebase Cloud Messaging',
            style: theme.textTheme.titleLarge,
          ),
          const SizedBox(height: 8),
          const Text(
            'Разрешите уведомления, чтобы получить FCM-токен устройства. '
            'Для веб-версии нужен VAPID-ключ и файл '
            'firebase-messaging-sw.js в корне сайта.',
          ),
          const SizedBox(height: 16),
          FutureBuilder<PushTokenResult>(
            future: _tokenFuture,
            builder: (context, snapshot) {
              if (snapshot.connectionState == ConnectionState.waiting) {
                return const Center(
                  child: Padding(
                    padding: EdgeInsets.all(24),
                    child: CircularProgressIndicator(),
                  ),
                );
              }

              if (snapshot.hasError) {
                return Card(
                  child: Padding(
                    padding: const EdgeInsets.all(16),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'Не удалось получить FCM-токен',
                          style: theme.textTheme.titleMedium,
                        ),
                        const SizedBox(height: 8),
                        Text('${snapshot.error}'),
                        const SizedBox(height: 8),
                        const Text(
                          'Для Android нужен google-services.json и реальный '
                          'appId. Для Web — VAPID public key.',
                        ),
                      ],
                    ),
                  ),
                );
              }

              final result = snapshot.data!;
              return Card(
                child: Padding(
                  padding: const EdgeInsets.all(16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      Text(
                        'FCM-токен устройства',
                        style: theme.textTheme.titleMedium,
                      ),
                      const SizedBox(height: 8),
                      SelectableText(
                        result.token,
                        style: const TextStyle(
                          fontFamily: 'monospace',
                          fontSize: 13,
                        ),
                      ),
                      const SizedBox(height: 8),
                      Text('Разрешение: ${result.permission}'),
                    ],
                  ),
                ),
              );
            },
          ),
          if (_lastMessage case final message?) ...[
            const SizedBox(height: 16),
            Card(
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: Text('Последнее сообщение: $message'),
              ),
            ),
          ],
        ],
      ),
    );
  }
}
