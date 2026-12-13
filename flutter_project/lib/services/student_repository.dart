import 'package:cloud_firestore/cloud_firestore.dart';

import '../config/app_config.dart';
import '../models/student.dart';

abstract interface class StudentRepository {
  Stream<List<Student>> watchStudents();

  Future<void> addStudent({
    required String name,
    required String specialty,
    required int graduationYear,
    required String ownerUid,
  });

  Future<void> deleteStudent(String id);
}

class FirestoreStudentRepository implements StudentRepository {
  FirestoreStudentRepository({FirebaseFirestore? firestore})
    : _firestore = firestore ?? FirebaseFirestore.instance;

  final FirebaseFirestore _firestore;

  CollectionReference<Map<String, dynamic>> get _students =>
      _firestore.collection(AppConfig.studentsCollection);

  @override
  Stream<List<Student>> watchStudents() {
    return _students
        .orderBy('createdAt', descending: true)
        .snapshots()
        .map(
          (snapshot) => snapshot.docs.map((document) {
            final data = document.data();
            return Student(
              id: document.id,
              name: data['name'] as String? ?? '',
              specialty: data['specialty'] as String? ?? '',
              graduationYear: data['grad_year'] as int? ?? 0,
              ownerUid: data['ownerUid'] as String? ?? '',
            );
          }).toList(),
        );
  }

  @override
  Future<void> addStudent({
    required String name,
    required String specialty,
    required int graduationYear,
    required String ownerUid,
  }) {
    return _students.add({
      'name': name,
      'specialty': specialty,
      'grad_year': graduationYear,
      'ownerUid': ownerUid,
      'createdAt': FieldValue.serverTimestamp(),
    });
  }

  @override
  Future<void> deleteStudent(String id) => _students.doc(id).delete();
}
