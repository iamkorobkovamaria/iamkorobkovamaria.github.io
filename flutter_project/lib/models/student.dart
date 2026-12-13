class Student {
  const Student({
    required this.id,
    required this.name,
    required this.specialty,
    required this.graduationYear,
    required this.ownerUid,
  });

  final String id;
  final String name;
  final String specialty;
  final int graduationYear;
  final String ownerUid;
}
