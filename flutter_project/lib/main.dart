import 'package:firebase_core/firebase_core.dart';
import 'package:flutter/material.dart';
import 'package:sentry_flutter/sentry_flutter.dart';

import 'firebase_options.dart';
import 'models/app_user.dart';
import 'models/student.dart';
import 'pages/push_notifications_page.dart';
import 'services/auth_service.dart';
import 'services/push_service.dart';
import 'services/student_repository.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();

  await SentryFlutter.init(
    (options) {
      options.dsn = const String.fromEnvironment(
        'SENTRY_DSN',
        defaultValue:
            'https://bced8a3800d04f7892c77eb5db8c0734@app.glitchtip.com/30520',
      );
      options.environment = 'masha';
      options.tracesSampleRate = 0.01;
      options.enableAutoSessionTracking = false;
    },
    appRunner: () async {
      try {
        await Firebase.initializeApp(
          options: DefaultFirebaseOptions.currentPlatform,
        );
        runApp(
          CollegeApp(
            authService: FirebaseAuthService(),
            studentRepository: FirestoreStudentRepository(),
          ),
        );
      } catch (error, stackTrace) {
        debugPrint('Firebase initialization failed: $error');
        debugPrintStack(stackTrace: stackTrace);
        await Sentry.captureException(error, stackTrace: stackTrace);
        runApp(FirebaseSetupApp(error: error.toString()));
      }
    },
  );
}

class CollegeApp extends StatelessWidget {
  const CollegeApp({
    required this.authService,
    required this.studentRepository,
    this.pushService = const FirebasePushService(),
    super.key,
  });

  final AuthService authService;
  final StudentRepository studentRepository;
  final PushTokenProvider pushService;

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'College App',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        colorScheme: ColorScheme.fromSeed(seedColor: const Color(0xFF4F46E5)),
        useMaterial3: true,
      ),
      home: AuthGate(
        authService: authService,
        studentRepository: studentRepository,
        pushService: pushService,
      ),
    );
  }
}

class FirebaseSetupApp extends StatelessWidget {
  const FirebaseSetupApp({required this.error, super.key});

  final String error;

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Настройка Firebase',
      home: Scaffold(
        appBar: AppBar(title: const Text('Настройка Firebase')),
        body: Padding(
          padding: const EdgeInsets.all(24),
          child: Center(
            child: Text(
              'Не удалось подключиться к Firebase.\n'
              'Проверьте конфигурацию приложения и настройки Firebase Console.\n\n'
              'Подробности: $error',
              textAlign: TextAlign.center,
            ),
          ),
        ),
      ),
    );
  }
}

class AuthGate extends StatelessWidget {
  const AuthGate({
    required this.authService,
    required this.studentRepository,
    required this.pushService,
    super.key,
  });

  final AuthService authService;
  final StudentRepository studentRepository;
  final PushTokenProvider pushService;

  @override
  Widget build(BuildContext context) {
    return StreamBuilder<AppUser?>(
      stream: authService.authStateChanges,
      builder: (context, snapshot) {
        if (snapshot.connectionState == ConnectionState.waiting) {
          return const LoadingPage(message: 'Проверяем вход…');
        }
        if (snapshot.hasError) {
          return ErrorPage(message: 'Ошибка авторизации: ${snapshot.error}');
        }
        final user = snapshot.data;
        if (user == null) {
          return SignInPage(authService: authService);
        }
        return StudentsPage(
          user: user,
          authService: authService,
          studentRepository: studentRepository,
          pushService: pushService,
        );
      },
    );
  }
}

class SignInPage extends StatefulWidget {
  const SignInPage({required this.authService, super.key});

  final AuthService authService;

  @override
  State<SignInPage> createState() => _SignInPageState();
}

class _SignInPageState extends State<SignInPage> {
  bool _isSigningIn = false;
  String? _errorMessage;

  Future<void> _signIn(Future<void> Function() action) async {
    setState(() {
      _isSigningIn = true;
      _errorMessage = null;
    });
    try {
      await action();
    } catch (error) {
      if (!mounted) return;
      setState(() => _errorMessage = 'Не удалось войти: $error');
    } finally {
      if (mounted) setState(() => _isSigningIn = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('College App')),
      body: Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 420),
          child: Padding(
            padding: const EdgeInsets.all(24),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                const Icon(Icons.school_outlined, size: 64),
                const SizedBox(height: 16),
                Text(
                  'Войдите, чтобы открыть список студентов',
                  textAlign: TextAlign.center,
                  style: Theme.of(context).textTheme.titleLarge,
                ),
                const SizedBox(height: 24),
                FilledButton.icon(
                  onPressed: _isSigningIn
                      ? null
                      : () => _signIn(widget.authService.signInWithGoogle),
                  icon: const Icon(Icons.login),
                  label: const Text('Войти через Google'),
                ),
                const SizedBox(height: 12),
                OutlinedButton.icon(
                  onPressed: _isSigningIn
                      ? null
                      : () => _signIn(widget.authService.signInWithGitHub),
                  icon: const Icon(Icons.code),
                  label: const Text('Войти через GitHub'),
                ),
                if (_isSigningIn) ...[
                  const SizedBox(height: 20),
                  const LoadingIndicator(message: 'Выполняется вход…'),
                ],
                if (_errorMessage case final message?) ...[
                  const SizedBox(height: 16),
                  Text(
                    message,
                    textAlign: TextAlign.center,
                    style: TextStyle(
                      color: Theme.of(context).colorScheme.error,
                    ),
                  ),
                ],
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class StudentsPage extends StatefulWidget {
  const StudentsPage({
    required this.user,
    required this.authService,
    required this.studentRepository,
    required this.pushService,
    super.key,
  });

  final AppUser user;
  final AuthService authService;
  final StudentRepository studentRepository;
  final PushTokenProvider pushService;

  @override
  State<StudentsPage> createState() => _StudentsPageState();
}

class _StudentsPageState extends State<StudentsPage> {
  final _nameController = TextEditingController();
  final _specialtyController = TextEditingController();
  final _yearController = TextEditingController();
  late final Stream<List<Student>> _studentsStream;
  bool _isSaving = false;

  @override
  void initState() {
    super.initState();
    _studentsStream = widget.studentRepository.watchStudents();
  }

  @override
  void dispose() {
    _nameController.dispose();
    _specialtyController.dispose();
    _yearController.dispose();
    super.dispose();
  }

  Future<void> _addStudent() async {
    final name = _nameController.text.trim();
    final specialty = _specialtyController.text.trim();
    final year = int.tryParse(_yearController.text.trim());
    if (name.isEmpty ||
        specialty.isEmpty ||
        year == null ||
        year < 1900 ||
        year > 2100) {
      _showMessage('Заполните все поля, год должен быть от 1900 до 2100');
      return;
    }

    setState(() => _isSaving = true);
    try {
      await widget.studentRepository.addStudent(
        name: name,
        specialty: specialty,
        graduationYear: year,
        ownerUid: widget.user.uid,
      );
      _nameController.clear();
      _specialtyController.clear();
      _yearController.clear();
      _showMessage('Запись добавлена');
    } catch (error) {
      _showMessage('Не удалось записать данные: $error');
    } finally {
      if (mounted) setState(() => _isSaving = false);
    }
  }

  Future<void> _deleteStudent(Student student) async {
    setState(() => _isSaving = true);
    try {
      await widget.studentRepository.deleteStudent(student.id);
      _showMessage('Запись удалена');
    } catch (error) {
      _showMessage('Не удалось удалить запись: $error');
    } finally {
      if (mounted) setState(() => _isSaving = false);
    }
  }

  Future<void> _signOut() async {
    try {
      await widget.authService.signOut();
    } catch (error) {
      _showMessage('Не удалось выйти: $error');
    }
  }

  void _showMessage(String message) {
    if (!mounted) return;
    ScaffoldMessenger.of(context)
      ..hideCurrentSnackBar()
      ..showSnackBar(SnackBar(content: Text(message)));
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Scaffold(
      appBar: AppBar(
        title: const Text('Студенты колледжа'),
        actions: [
          Padding(
            padding: const EdgeInsets.only(right: 8),
            child: Center(child: Text(widget.user.name)),
          ),
          IconButton(
            tooltip: 'Push-уведомления',
            onPressed: () => Navigator.of(context).push(
              MaterialPageRoute<void>(
                builder: (_) => PushNotificationsPage(
                  pushService: widget.pushService,
                ),
              ),
            ),
            icon: const Icon(Icons.notifications_outlined),
          ),
          IconButton(
            tooltip: 'Выйти',
            onPressed: _signOut,
            icon: const Icon(Icons.logout),
          ),
        ],
      ),
      body: Stack(
        children: [
          ListView(
            padding: const EdgeInsets.all(16),
            children: [
              _StudentForm(
                nameController: _nameController,
                specialtyController: _specialtyController,
                yearController: _yearController,
                isSaving: _isSaving,
                onAdd: _addStudent,
              ),
              const SizedBox(height: 16),
              Text('Данные из Firestore', style: theme.textTheme.titleLarge),
              const SizedBox(height: 8),
              StreamBuilder<List<Student>>(
                stream: _studentsStream,
                builder: (context, snapshot) {
                  if (snapshot.connectionState == ConnectionState.waiting) {
                    return const LoadingIndicator(message: 'Загружаем данные…');
                  }
                  if (snapshot.hasError) {
                    return ErrorPage(
                      message: 'Ошибка чтения данных: ${snapshot.error}',
                    );
                  }
                  final students = snapshot.data ?? const <Student>[];
                  if (students.isEmpty) {
                    return const Padding(
                      padding: EdgeInsets.symmetric(vertical: 24),
                      child: Text('Записей пока нет. Добавьте первую запись.'),
                    );
                  }
                  return Column(
                    children: students
                        .map(
                          (student) => Card(
                            child: ListTile(
                              leading: CircleAvatar(
                                child: Text(
                                  student.name.isEmpty
                                      ? '?'
                                      : student.name[0].toUpperCase(),
                                ),
                              ),
                              title: Text(student.name),
                              subtitle: Text(
                                '${student.specialty} · выпуск ${student.graduationYear}',
                              ),
                              trailing: student.ownerUid == widget.user.uid
                                  ? IconButton(
                                      tooltip: 'Удалить свою запись',
                                      onPressed: _isSaving
                                          ? null
                                          : () => _deleteStudent(student),
                                      icon: const Icon(Icons.delete_outline),
                                    )
                                  : null,
                            ),
                          ),
                        )
                        .toList(),
                  );
                },
              ),
            ],
          ),
          if (_isSaving)
            const Positioned.fill(
              child: ColoredBox(
                color: Color(0x66000000),
                child: Center(
                  child: Card(
                    child: Padding(
                      padding: EdgeInsets.all(20),
                      child: LoadingIndicator(message: 'Обновляем данные…'),
                    ),
                  ),
                ),
              ),
            ),
        ],
      ),
    );
  }
}

class _StudentForm extends StatelessWidget {
  const _StudentForm({
    required this.nameController,
    required this.specialtyController,
    required this.yearController,
    required this.isSaving,
    required this.onAdd,
  });

  final TextEditingController nameController;
  final TextEditingController specialtyController;
  final TextEditingController yearController;
  final bool isSaving;
  final VoidCallback onAdd;

  @override
  Widget build(BuildContext context) {
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text(
              'Добавить студента',
              style: Theme.of(context).textTheme.titleMedium,
            ),
            const SizedBox(height: 12),
            TextField(
              controller: nameController,
              decoration: const InputDecoration(
                labelText: 'Имя',
                border: OutlineInputBorder(),
              ),
            ),
            const SizedBox(height: 12),
            TextField(
              controller: specialtyController,
              decoration: const InputDecoration(
                labelText: 'Специальность',
                border: OutlineInputBorder(),
              ),
            ),
            const SizedBox(height: 12),
            TextField(
              controller: yearController,
              keyboardType: TextInputType.number,
              decoration: const InputDecoration(
                labelText: 'Год выпуска',
                border: OutlineInputBorder(),
              ),
            ),
            const SizedBox(height: 12),
            FilledButton.icon(
              onPressed: isSaving ? null : onAdd,
              icon: const Icon(Icons.person_add_alt_1),
              label: const Text('Добавить в Firestore'),
            ),
          ],
        ),
      ),
    );
  }
}

class LoadingPage extends StatelessWidget {
  const LoadingPage({required this.message, super.key});

  final String message;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Center(child: LoadingIndicator(message: message)),
    );
  }
}

class LoadingIndicator extends StatelessWidget {
  const LoadingIndicator({required this.message, super.key});

  final String message;

  @override
  Widget build(BuildContext context) {
    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        Image.asset(
          'assets/loading.gif',
          width: 64,
          height: 64,
          semanticLabel: 'Загрузка',
        ),
        const SizedBox(height: 8),
        Text(message),
      ],
    );
  }
}

class ErrorPage extends StatelessWidget {
  const ErrorPage({required this.message, super.key});

  final String message;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.all(16),
      child: Text(
        message,
        style: TextStyle(color: Theme.of(context).colorScheme.error),
      ),
    );
  }
}
