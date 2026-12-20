import 'package:firebase_core/firebase_core.dart';
import 'package:flutter/foundation.dart';

class DefaultFirebaseOptions {
  static FirebaseOptions get currentPlatform {
    if (kIsWeb) return web;
    return android;
  }

  static const web = FirebaseOptions(
    apiKey: 'AIzaSyCRXhx_Zh_ILoyfPUhaRC848qtQo2vw4rQ',
    appId: '1:193708445957:web:94e467ef70b0c9d8b6276c',
    messagingSenderId: '193708445957',
    projectId: 'college-7ceff',
    authDomain: 'college-7ceff.firebaseapp.com',
    databaseURL:
        'https://college-7ceff-default-rtdb.europe-west1.firebasedatabase.app',
    storageBucket: 'college-7ceff.firebasestorage.app',
  );

  static const android = FirebaseOptions(
    apiKey: 'AIzaSyCwrjfHisjF7iDU5HF9KoiYhxIw9jYWvhA',
    appId: '1:193708445957:android:4c5a5ddd24a6aee7b6276c',
    messagingSenderId: '193708445957',
    projectId: 'college-7ceff',
    databaseURL:
        'https://college-7ceff-default-rtdb.europe-west1.firebasedatabase.app',
    storageBucket: 'college-7ceff.firebasestorage.app',
  );
}
