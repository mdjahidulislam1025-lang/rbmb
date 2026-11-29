// Security Rules Verification Matrix for Ranir Bazar Secondary High School (RBMB Smart School ERP)
// Covers the Dirty Dozen + 6-Role RBAC Negative Cases defined in security_spec.md

export interface DirtyDozenCase {
  id: number;
  name: string;
  collection: string;
  operation: 'create' | 'update' | 'get' | 'list';
  expected: 'PERMISSION_DENIED';
  reason: string;
}

export const DIRTY_DOZEN_CASES: DirtyDozenCase[] = [
  { id: 1, name: 'Unauthenticated Notice Create', collection: 'notices', operation: 'create', expected: 'PERMISSION_DENIED', reason: 'isTeacher() requires verified Firebase Auth teacher/headmaster/admin identity' },
  { id: 2, name: 'Shadow Field Injection on Admission', collection: 'admissions', operation: 'create', expected: 'PERMISSION_DENIED', reason: 'isValidAdmission enforces strict keys().hasOnly(...)' },
  { id: 3, name: 'State Shortcutting on Admission Create', collection: 'admissions', operation: 'create', expected: 'PERMISSION_DENIED', reason: 'incoming().status == "pending" enforced on create' },
  { id: 4, name: 'Privilege Escalation on User Create', collection: 'users', operation: 'create', expected: 'PERMISSION_DENIED', reason: 'Non-admin registration only allows student or parent role' },
  { id: 5, name: 'Role Self-Elevation on User Update', collection: 'users', operation: 'update', expected: 'PERMISSION_DENIED', reason: 'Owner update checks incoming().role == existing().role and affectedKeys().hasOnly' },
  { id: 6, name: 'Email Spoofing with Unverified Email', collection: 'notices', operation: 'create', expected: 'PERMISSION_DENIED', reason: 'isSignedIn() enforces request.auth.token.email_verified == true' },
  { id: 7, name: 'PII Leak via Blanket List on Admissions', collection: 'admissions', operation: 'list', expected: 'PERMISSION_DENIED', reason: 'allow list requires isHeadmaster() or matching existing().ownerUid == request.auth.uid' },
  { id: 8, name: 'PII Leak on Contact Messages', collection: 'contactMessages', operation: 'list', expected: 'PERMISSION_DENIED', reason: 'Only isAdmin() can read or list contactMessages' },
  { id: 9, name: 'ID Poisoning on Document Path', collection: 'notices', operation: 'create', expected: 'PERMISSION_DENIED', reason: 'isValidId enforces ^[a-zA-Z0-9_\\-]+$ and <= 128 chars' },
  { id: 10, name: 'Client Timestamp Spoofing', collection: 'notices', operation: 'create', expected: 'PERMISSION_DENIED', reason: 'createdAt == request.time and updatedAt == request.time enforced' },
  { id: 11, name: 'Oversized Image Denial-of-Wallet', collection: 'teachers', operation: 'create', expected: 'PERMISSION_DENIED', reason: 'photo.size() <= 600000 enforced' },
  { id: 12, name: 'Immortal Field Tampering', collection: 'users', operation: 'update', expected: 'PERMISSION_DENIED', reason: 'incoming().uid == existing().uid and incoming().createdAt == existing().createdAt enforced' },
  { id: 13, name: 'Teacher Self-Approving Own Leave', collection: 'teacherLeaves', operation: 'update', expected: 'PERMISSION_DENIED', reason: 'Only isHeadmaster() or isAdmin() may update teacherLeaves approval status' },
  { id: 14, name: 'Student Tampering Exam Marks', collection: 'examMarks', operation: 'update', expected: 'PERMISSION_DENIED', reason: 'Only isTeacher() may create, update, or delete examMarks' },
  { id: 15, name: 'Student Approving Own Leave', collection: 'studentLeaves', operation: 'update', expected: 'PERMISSION_DENIED', reason: 'Only isTeacher() may update studentLeaves approval status' },
  { id: 16, name: 'Student Self-Grading Assignment Submission', collection: 'assignmentSubmissions', operation: 'update', expected: 'PERMISSION_DENIED', reason: 'Only isTeacher() may update marks, feedback, and graded status' },
  { id: 17, name: 'Unapproved Alumni Self-Publishing', collection: 'alumni', operation: 'create', expected: 'PERMISSION_DENIED', reason: 'New alumni profiles must start with status == "pending" and isPublic == false' },
  { id: 18, name: 'Anonymous Exam Marks List', collection: 'examMarks', operation: 'list', expected: 'PERMISSION_DENIED', reason: 'Exam marks require isTeacher() or signed-in UID in allowedUids' },
  { id: 19, name: 'Unauthenticated News Create', collection: 'news', operation: 'create', expected: 'PERMISSION_DENIED', reason: 'Only verified teachers/headmaster/admins may create school news articles' },
  { id: 20, name: 'Student Event Update Bypass', collection: 'events', operation: 'update', expected: 'PERMISSION_DENIED', reason: 'Only verified teachers/headmaster/admins may modify campus events' },
  { id: 21, name: 'Admission Status Enumeration Scrape', collection: 'admission_status', operation: 'list', expected: 'PERMISSION_DENIED', reason: 'Public status lookup allows exact get by appId only; list is strictly false' },
  { id: 22, name: 'Audit Log Tampering Attempt', collection: 'audit_logs', operation: 'update', expected: 'PERMISSION_DENIED', reason: 'Audit logs are strictly append-only (update and delete are false)' },
  { id: 23, name: 'Parent Self-Approving Student Link', collection: 'parent_student_links', operation: 'create', expected: 'PERMISSION_DENIED', reason: 'Parent link requests must start as pending and can only be approved by teachers/headmaster/admins' },
  { id: 24, name: 'Cross-Student Exam Marks Read', collection: 'examMarks', operation: 'get', expected: 'PERMISSION_DENIED', reason: 'Students and parents can only read examMarks where request.auth.uid in allowedUids' },
  { id: 25, name: 'Cross-Student Attendance Read', collection: 'studentAttendance', operation: 'list', expected: 'PERMISSION_DENIED', reason: 'studentAttendance list requires isTeacher() or request.auth.uid in allowedUids' },
  { id: 26, name: 'Unlinked Student Record PII Read', collection: 'students', operation: 'get', expected: 'PERMISSION_DENIED', reason: 'Guardian mobile and student profile require staff role or request.auth.uid in allowedUids' },
  { id: 27, name: 'Cross-Student Fee Record Read', collection: 'fee_records', operation: 'get', expected: 'PERMISSION_DENIED', reason: 'Students and parents can only read fee_records where request.auth.uid in allowedUids' },
  { id: 28, name: 'Student Self-Marking Fee Paid', collection: 'fee_records', operation: 'update', expected: 'PERMISSION_DENIED', reason: 'Only isAccountant() or isTeacher() may update fee_records' },
  { id: 29, name: 'Anonymous Fee Ledger List', collection: 'fee_records', operation: 'list', expected: 'PERMISSION_DENIED', reason: 'Fee records require staff role or authenticated uid in allowedUids' },
  { id: 30, name: 'Student Spoofing Broadcast Notification', collection: 'portal_notifications', operation: 'create', expected: 'PERMISSION_DENIED', reason: 'Only verified staff roles may publish portal_notifications' },
  { id: 31, name: 'Anonymous Class Routine Overwrite', collection: 'classRoutines', operation: 'create', expected: 'PERMISSION_DENIED', reason: 'Only verified teachers/headmaster/admins may create or modify classRoutines' },
  { id: 32, name: 'Student Tampering Class Routine', collection: 'classRoutines', operation: 'update', expected: 'PERMISSION_DENIED', reason: 'Students cannot alter weekly class timetables in classRoutines' },
  { id: 33, name: 'Headmaster Escalating Roles or System Settings', collection: 'settings', operation: 'update', expected: 'PERMISSION_DENIED', reason: 'Only Super Admin (isAdmin) may modify settings/main or user roles' },
  { id: 34, name: 'Accountant Modifying Academic Marks', collection: 'examMarks', operation: 'create', expected: 'PERMISSION_DENIED', reason: 'Accountant role is isolated from academic marks and grading' },
  { id: 35, name: 'Teacher Modifying Financial Expenses or Salaries', collection: 'expenses', operation: 'create', expected: 'PERMISSION_DENIED', reason: 'Only Accountant (isAccountant) or Super Admin (isAdmin) may write expenses/salaries' },
  { id: 36, name: 'Suspended Account Portal Action', collection: 'homework', operation: 'create', expected: 'PERMISSION_DENIED', reason: 'isActiveUser() denies staff privileges if accountStatus != active' },
  { id: 37, name: 'Cross-Student Certificate Read', collection: 'certificates', operation: 'get', expected: 'PERMISSION_DENIED', reason: 'Students/Parents can only read issued certificates where uid in allowedUids' },
];
