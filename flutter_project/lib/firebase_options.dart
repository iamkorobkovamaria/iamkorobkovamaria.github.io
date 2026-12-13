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

  // For Android, replace with values from google-services.json / Firebase console.
  static const android = FirebaseOptions(
    apiKey: 'AIzaSyCRXhx_Zh_ILoyfPUhaRC848qtQo2vw4rQ',
    appId: '1:193708445957:android:REPLACE_WITH_ANDROID_APP_ID',
    messagingSenderId: '193708445957',
    projectId: 'college-7ceff',
    databaseURL:
        'https://college-7ceff-default-rtdb.europe-west1.firebasedatabase.app',
    storageBucket: 'college-7ceff.firebasestorage.app',
  );
}
