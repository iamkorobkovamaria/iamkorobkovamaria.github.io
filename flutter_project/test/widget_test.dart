import 'dart:async';

import 'package:firebase_messaging/firebase_messaging.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:college_app/main.dart';
import 'package:college_app/models/app_user.dart';
import 'package:college_app/models/student.dart';
import 'package:college_app/services/auth_service.dart';
import 'package:college_app/services/push_service.dart';
import 'package:college_app/services/student_repository.dart';

class FakeAuthService implements AuthService {
  final StreamController<AppUser?> _changes =
      StreamController<AppUser?>.broadcast(sync: true);
  AppUser? _user;
  int googleSignInCalls = 0;

  @override
  Stream<AppUser?> get authStateChanges => Stream<AppUser?>.multi((controller) {
    controller.add(_user);
    final subscription = _changes.stream.listen(controller.add);
    controller.onCancel = subscription.cancel;
  });

  @override
  Future<void> signInWithGoogle() async {
    googleSignInCalls++;
    emit(
      const AppUser(
        uid: 'user-1',
        name: 'Михаил',
        email: 'mikhail@example.test',
      ),
    );
  }

  @override
  Future<void> signInWithGitHub() async {
    emit(
      const AppUser(
        uid: 'user-1',
        name: 'Михаил',
        email: 'mikhail@example.test',
      ),
    );
  }

  @override
  Future<void> signOut() async => emit(null);

  void emit(AppUser? user) {
    _user = user;
    _changes.add(user);
  }

  Future<void> dispose() => _changes.close();
}

class FakeStudentRepository implements StudentRepository {
  final StreamController<List<Student>> _changes =
      StreamController<List<Student>>.broadcast(sync: true);
  final List<Student> students = [];
  int _nextId = 0;

  @override
  Stream<List<Student>> watchStudents() =>
      Stream<List<Student>>.multi((controller) {
        controller.add(List.unmodifiable(students));
        final subscription = _changes.stream.listen(controller.add);
        controller.onCancel = subscription.cancel;
      });

  @override
  Future<void> addStudent({
    required String name,
    required String specialty,
    required int graduationYear,
    required String ownerUid,
  }) async {
    students.add(
      Student(
        id: 'student-${_nextId++}',
        name: name,
        specialty: specialty,
        graduationYear: graduationYear,
        ownerUid: ownerUid,
      ),
    );
    _changes.add(List.unmodifiable(students));
  }

  @override
  Future<void> deleteStudent(String id) async {
    students.removeWhere((student) => student.id == id);
    _changes.add(List.unmodifiable(students));
  }

  Future<void> dispose() => _changes.close();
}

class FakePushTokenProvider implements PushTokenProvider {
  @override
  Stream<RemoteMessage> get onMessage => const Stream.empty();

  @override
  Future<PushTokenResult> requestToken() async {
    return const PushTokenResult(
      token: 'test-fcm-token',
      permission: 'authorized',
    );
  }
}

void main() {
  late FakeAuthService authService;
  late FakeStudentRepository studentRepository;

  setUp(() {
    authService = FakeAuthService();
    studentRepository = FakeStudentRepository();
  });

  tearDown(() async {
    await authService.dispose();
    await studentRepository.dispose();
  });

  Future<void> pumpApp(
    WidgetTester tester, {
    PushTokenProvider pushService = const FirebasePushService(),
  }) async {
    await tester.pumpWidget(
      CollegeApp(
        authService: authService,
        studentRepository: studentRepository,
        pushService: pushService,
      ),
    );
    await tester.pumpAndSettle();
  }

  testWidgets('requires sign-in before showing the student data', (
    tester,
  ) async {
    await pumpApp(tester);

    expect(find.text('Войти через Google'), findsOneWidget);
    expect(find.text('Данные из Firestore'), findsNothing);
  });

  testWidgets('Google sign-in opens the authenticated student screen', (
    tester,
  ) async {
    await pumpApp(tester);

    await tester.tap(find.text('Войти через Google'));
    await tester.pumpAndSettle();

    expect(authService.googleSignInCalls, 1);
    expect(find.text('Данные из Firestore'), findsOneWidget);
    expect(find.text('Михаил'), findsOneWidget);
  });

  testWidgets('adds a student through the authenticated form', (tester) async {
    authService.emit(
      const AppUser(
        uid: 'user-1',
        name: 'Михаил',
        email: 'mikhail@example.test',
      ),
    );
    await pumpApp(tester);

    await tester.enterText(find.widgetWithText(TextField, 'Имя'), 'Иван');
    await tester.enterText(
      find.widgetWithText(TextField, 'Специальность'),
      'Информатика',
    );
    await tester.enterText(
      find.widgetWithText(TextField, 'Год выпуска'),
      '2027',
    );
    await tester.tap(find.text('Добавить в Firestore'));
    await tester.pumpAndSettle();

    expect(studentRepository.students, hasLength(1));
    expect(find.text('Иван'), findsOneWidget);
    expect(find.text('Информатика · выпуск 2027'), findsOneWidget);
  });

  testWidgets('shows an error when the year is not an integer', (tester) async {
    authService.emit(
      const AppUser(
        uid: 'user-1',
        name: 'Михаил',
        email: 'mikhail@example.test',
      ),
    );
    await pumpApp(tester);

    await tester.enterText(find.widgetWithText(TextField, 'Имя'), 'Иван');
    await tester.enterText(
      find.widgetWithText(TextField, 'Специальность'),
      'Информатика',
    );
    await tester.enterText(
      find.widgetWithText(TextField, 'Год выпуска'),
      '2027.5',
    );
    await tester.tap(find.text('Добавить в Firestore'));
    await tester.pump();

    expect(
      find.text('Заполните все поля, год должен быть от 1900 до 2100'),
      findsOneWidget,
    );
    expect(studentRepository.students, isEmpty);
  });

  testWidgets('signs out and hides the database screen', (tester) async {
    authService.emit(
      const AppUser(
        uid: 'user-1',
        name: 'Михаил',
        email: 'mikhail@example.test',
      ),
    );
    await pumpApp(tester);

    await tester.tap(find.byTooltip('Выйти'));
    await tester.pumpAndSettle();

    expect(find.text('Войти через Google'), findsOneWidget);
    expect(find.text('Данные из Firestore'), findsNothing);
  });

  testWidgets('opens push notifications page and shows FCM token', (
    tester,
  ) async {
    authService.emit(
      const AppUser(
        uid: 'user-1',
        name: 'Михаил',
        email: 'mikhail@example.test',
      ),
    );
    await pumpApp(tester, pushService: FakePushTokenProvider());

    await tester.tap(find.byTooltip('Push-уведомления'));
    await tester.pumpAndSettle();

    expect(find.text('Firebase Cloud Messaging'), findsOneWidget);
    expect(find.text('FCM-токен устройства'), findsOneWidget);
    expect(find.text('Разрешение: authorized'), findsOneWidget);
    expect(find.byType(SelectableText), findsOneWidget);
  });
}
