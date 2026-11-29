# Security Specification — Ranir Bazar Secondary High School (RBMB Smart School ERP)

## 1. Six-Role RBAC Matrix & Data Invariants
1. **Super Admin (`admin` / bootstrapped admin / `/admins/{uid}`)**: Full system authority across users, roles, account status, `/settings/main`, all academic/financial/administrative collections, backup/restore, and `/audit_logs` read access. Only the verified bootstrapped admin (`mdjahidulislam1025@gmail.com`) may grant or revoke `/admins/{uid}`.
2. **Headmaster (`headmaster` or verified Head Teacher designation)**: Academic & administrative governance: may manage `teachers` (designation/class/subject assignments), `staff`, `teacher_attendance`, `teacherLeaves` (approve/reject), `admissions` (verify documents & approve/reject), `students` (admit card & document approval), `examRoutines` & `examMarks` (approve/publish results), `holidays`, `events`, `academic_sessions`, `subjects`, `classRoutines`, `disciplinary_records`, `certificates`, `meeting_requests`, and read-only `fee_records`/`fee_structures` summaries. **Strictly forbidden** from modifying `/admins`, `/users` roles/status, `/settings/main`, `/expenses`, or `/salaries`.
3. **Teacher (`teacher`)**: Scoped academic workspace: may read/manage assigned class rosters (`students`), mark class attendance (`attendance`, `studentAttendance` via `isClassTeacherFor(classId)`), create `homework`, `onlineExams`, `examRoutines` (pending), `examMarks` (entered as pending or class teacher), grade `assignmentSubmissions`, reply to own `parentMessages` and `meeting_requests`, review `studentLeaves`, upload `ebooks` / `notices`, and view own `teacher_attendance` and `teacherLeaves`.
4. **Student (`student`)**: Strictly isolated to self-owned records (`request.auth.uid in existing().allowedUids` or `ownerUid == request.auth.uid`): read own `students`, published `studentAttendance`, published `examMarks`, `fee_records`, issued `certificates`; submit `assignmentSubmissions`, `examAttempts`, `studentLeaves`. Cannot read other students' PII, marks, attendance, fees, or certificates.
5. **Guardian (`parent`)**: Strictly isolated to approved linked children (`request.auth.uid in existing().allowedUids` / `ownerUid == request.auth.uid`): read linked child's `students`, published `studentAttendance`, published `examMarks`, `fee_records`, issued `certificates`; send `parentMessages`, request `meeting_requests`, and submit `parent_student_links` (`status == 'pending'`).
6. **Accountant (`accountant`)**: Scoped financial governance: full management of `fee_records`, `fee_structures`, `expenses`, and `salaries`; read access to `students`, `teachers`, `staff` for billing & payroll calculation; append financial `audit_logs` and billing `portal_notifications`. **Strictly forbidden** from accessing `/admins`, `/users`, `/settings/main`, `examMarks`, `attendance`, or `disciplinary_records`.
7. **Account Status Enforcement**: Every `users/{uid}` profile supports `accountStatus` (`'active' | 'inactive' | 'suspended'`). Deactivated/suspended accounts are denied role privileges (`isActiveUser()` checks `!('accountStatus' in data) || data.accountStatus == 'active'`).
8. **Global Hardening**: All document IDs match `^[a-zA-Z0-9_\-]+$` (max 128 chars), every string & array enforces explicit `.size()` caps, timestamps enforce `request.time`, PII collections reject unauthenticated `list` queries, and `audit_logs` are strictly append-only (`update: false, delete: false`).

## 2. Dirty Dozen+ Payloads (Must Return PERMISSION_DENIED)
1. **Unauthenticated Notice Create**: `{ "id": "n1", "title": {"bn":"x","en":"x"}, "isPublic": true }` -> Denied.
2. **Shadow Field Injection on Admission**: Extra unrecognized field on `/admissions` -> Denied (`keys().hasOnly`).
3. **State Shortcutting on Admission Create**: Creating `/admissions` with `"status": "approved"` -> Denied.
4. **Privilege Escalation on User Create**: Creating `/users/{uid}` with `"role": "admin" | "headmaster" | "accountant" | "teacher"` by non-admin -> Denied.
5. **Role Self-Elevation on User Update**: Authenticated non-admin updates `users/{uid}` `role` or `accountStatus` -> Denied.
6. **Email Spoofing Attack**: Unverified email token -> Denied (`isSignedIn()`).
7. **PII Leak via Blanket List on Admissions**: Non-admin/non-headmaster lists `/admissions` -> Denied.
8. **PII Leak on Contact Messages**: Non-admin reads `/contactMessages` -> Denied.
9. **ID Poisoning**: Document path >128 chars or containing invalid chars -> Denied (`isValidId()`).
10. **Timestamp Spoofing**: Client-forged `createdAt != request.time` -> Denied.
11. **Oversized Image/Denial-of-Wallet**: Uploading >600KB photo -> Denied.
12. **Immortal Field Tampering**: Mutating `createdAt` or `uid` on update -> Denied.
13. **Teacher Self-Approving Own Leave**: Teacher sets `teacherLeaves.status = 'approved'` -> Denied (requires Headmaster/Admin).
14. **Student Tampering Exam Marks**: Student writes `/examMarks` -> Denied.
15. **Student Approving Own Leave**: Student updates `studentLeaves.status = 'approved'` -> Denied.
16. **Student Self-Grading Submission**: Student updates `assignmentSubmissions.marks` -> Denied.
17. **Alumni Self-Publishing**: Creating alumni doc with `status: 'approved', isPublic: true` -> Denied.
18. **Anonymous Exam Marks Read**: Visitor (`auth == null`) queries `/examMarks` -> Denied.
19. **Unauthenticated News Create**: Visitor creates `/news` -> Denied.
20. **Student Event Update Bypass**: Student updates `/events` -> Denied.
21. **Admission Status Enumeration**: Listing `/admission_status` -> Denied (`allow list: if false`).
22. **Audit Log Tampering / Deletion**: Admin updates or deletes `/audit_logs/{id}` -> Denied (`update, delete: if false`).
23. **Parent Self-Approving Child Link**: Parent creates/updates `parent_student_links` with `status: 'approved'` -> Denied.
24. **Cross-Student Exam Marks Read**: Student UID not in `allowedUids` reads `/examMarks` -> Denied.
25. **Cross-Student Attendance Read**: Student reads `/attendance` or unlinked `/studentAttendance` -> Denied.
26. **Cross-Student PII Read**: Student/Parent reads unlinked `/students/{id}` -> Denied.
27. **Cross-Student Fee Record Read**: Student/Parent UID not in `allowedUids` reads `/fee_records` -> Denied.
28. **Student Self-Marking Fee Paid**: Student updates `/fee_records/{id}` -> Denied (Accountant/Teacher/Admin only).
29. **Anonymous Fee Ledger Scrape**: Visitor (`auth == null`) lists `/fee_records` -> Denied.
30. **Student Spoofing Broadcast Notification**: Student creates `/portal_notifications/{id}` -> Denied.
31. **Anonymous Class Routine Overwrite**: Visitor writes `/classRoutines/9` -> Denied.
32. **Student Tampering Class Routine**: Student updates `/classRoutines/9` -> Denied.
33. **Headmaster Escalating Roles or System Settings**: Headmaster updates `/admins/{uid}`, `/users/{uid}`, or `/settings/main` -> Denied.
34. **Accountant Modifying Academic Marks**: Accountant creates/updates `/examMarks` or `/attendance` -> Denied.
35. **Teacher Modifying Financial Expenses or Salaries**: Teacher creates/updates `/expenses` or `/salaries` -> Denied (Accountant/Admin only).
36. **Suspended Account Access**: User with `accountStatus == 'suspended'` creates/updates protected records -> Denied (`isActiveUser()`).
37. **Cross-Student Certificate Read**: Student/Parent reads `/certificates/{id}` without UID in `allowedUids` or when `status != 'issued'` -> Denied.
