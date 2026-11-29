
export type Language = 'bn' | 'en';
export type ThemeMode = 'light' | 'dark';
export type UserRole = 'student' | 'teacher' | 'parent' | 'admin' | 'headmaster' | 'accountant';
export type AccountStatus = 'active' | 'inactive' | 'suspended';

export interface LocalizedString {
  bn: string;
  en: string;
}

export type AdmissionPortalMode = 'auto' | 'open' | 'closed';

export interface AdmissionScheduleConfig {
  mode: AdmissionPortalMode;
  startDate: string;
  deadlineDate: string;
  examDate: string;
  resultDate: string;
  feeAmount: number;
  sessionYear?: string;
  autoRollYearly?: boolean;
  noticeNote?: string;
}

export interface SchoolSettings {
  name: LocalizedString;
  shortName?: string;
  tagline?: LocalizedString;
  eiin: string;
  phone: string;
  email: string;
  location: LocalizedString;
  schoolPhoto: string;
  headTeacherName?: LocalizedString;
  headTeacherMessage?: LocalizedString;
  headTeacherPhoto?: string;
  latitude?: number;
  longitude?: number;
  admissionSchedule?: AdmissionScheduleConfig;
}

export interface Notice {
  id: string;
  title: LocalizedString;
  date: string;
  category: 'General' | 'Admission' | 'Exam' | 'Holiday';
  description: LocalizedString;
  pdfUrl?: string;
  isPublic?: boolean;
}

export interface NewsArticle {
  id: string;
  title: LocalizedString;
  summary: LocalizedString;
  content: LocalizedString;
  category: 'Academic' | 'Achievement' | 'Campus' | 'Community';
  date: string;
  imageUrl?: string;
  author?: string;
  isPublic?: boolean;
}

export interface CampusEvent {
  id: string;
  title: LocalizedString;
  description: LocalizedString;
  date: string;
  time: string;
  location: LocalizedString;
  category: 'Cultural' | 'Sports' | 'Science' | 'Academic';
  isPublic?: boolean;
}

export interface Teacher {
  id: string;
  name: LocalizedString;
  designation: LocalizedString;
  subject: LocalizedString;
  qualification: LocalizedString;
  photo: string;
  teacherCode?: string;
  phone?: string;
  bloodGroup?: string;
  department?: string;
  monthlySalary?: number;
  assignedClass?: string;
  teachingClasses?: string[];
  teachingSubjects?: string[];
  cardIssueDate?: string;
  cardValidUpto?: string;
  isPublic?: boolean;
}

export interface ClassRoutine {
  classId: string;
  className: LocalizedString;
  schedule: {
    day: LocalizedString;
    periods: {
      time: string;
      subject: LocalizedString;
      teacher: LocalizedString;
    }[];
  }[];
  isPublic?: boolean;
}

export type ApprovalStatus = 'pending' | 'approved' | 'rejected';

export interface ExamRoutineItem {
  id: string;
  examTerm: string;
  classId: string;
  subject: string;
  date: string;
  time: string;
  room?: string;
  approvalStatus?: ApprovalStatus;
  approvedBy?: string;
  approvedAt?: string;
  isPublic?: boolean;
}

export type StudyGroup = 'Common' | 'Science' | 'Humanities' | 'Business Studies';

export interface SchoolSubject {
  id: string;
  code: string;
  name: LocalizedString;
  classId: string;
  group?: StudyGroup | 'All';
  totalMarks: number;
  teacherName?: string;
  isPublic?: boolean;
}

export interface SyllabusItem {
  classId: string;
  className: LocalizedString;
  subjects: {
    name: LocalizedString;
    code: string;
    group?: StudyGroup | 'All';
    pdfUrl: string;
  }[];
}

export type LibraryCategory =
  | 'Textbook'
  | 'StudyMaterial'
  | 'Notes'
  | 'ChapterPDF'
  | 'BoardQuestion'
  | 'ModelTest'
  | 'Practical'
  | 'MathSolution'
  | 'EnglishGrammar'
  | 'ICT';

export interface EBook {
  id: string;
  title: LocalizedString;
  classId: string;
  className: LocalizedString;
  subject: string;
  category?: LibraryCategory;
  description?: LocalizedString;
  coverUrl: string;
  downloadUrl: string;
  isPublic?: boolean;
}

export interface GalleryItem {
  id: string;
  url: string;
  caption: LocalizedString;
  mediaType?: 'image' | 'video';
  videoUrl?: string;
  category?: 'Campus' | 'Sports' | 'Cultural' | 'Lab' | 'Tour';
  isPublic?: boolean;
}

export interface Holiday {
  id: string;
  title: LocalizedString;
  date: string;
  duration: LocalizedString;
  type: 'National' | 'Religious' | 'Seasonal' | 'Other';
  isPublic?: boolean;
}

export interface AdmissionApplication {
  appId: string;
  studentName: string;
  fatherName: string;
  motherName: string;
  guardianMobile: string;
  targetClass: string;
  targetGroup: string;
  birthDate: string;
  address: string;
  prevSchool?: string;
  bloodGroup?: string;
  documentVerified?: boolean;
  verifiedBy?: string;
  status: 'pending' | 'approved' | 'rejected';
  submittedDate: string;
  ownerUid?: string;
}

export interface AdmissionStatusProjection {
  appId: string;
  targetClass: string;
  targetGroup: string;
  status: 'pending' | 'approved' | 'rejected';
  submittedDate: string;
  mobileLast4?: string;
}

export interface ContactMessage {
  id: string;
  name: string;
  mobile: string;
  email: string;
  message: string;
  status: 'unread' | 'read';
  date: string;
}

export interface UserAccount {
  userId: string;
  name: string;
  email?: string;
  password?: string;
  passwordHash?: string;
  role: UserRole;
  accountStatus?: AccountStatus;
  department?: string;
  photo?: string;
  phone?: string;
  designation?: string;
  subject?: string;
  qualification?: string;
  bloodGroup?: string;
  assignedClass?: string;
  teachingClasses?: string[];
  teachingSubjects?: string[];
  registrationNo?: string;
  guardianName?: string;
  section?: string;
  session?: string;
  relationship?: 'Father' | 'Mother' | 'Guardian';
  linkedStudentId?: string;
  linkedStudentIds?: string[];
  linkedChildClass?: string;
  linkedChildRoll?: string;
  linkedChildName?: string;
}

export interface CloudUserProfile {
  uid: string;
  name: string;
  email: string;
  role: UserRole;
  accountStatus?: AccountStatus;
  department?: string;
  photo?: string;
  phone?: string;
  designation?: string;
  subject?: string;
  qualification?: string;
  bloodGroup?: string;
  assignedClass?: string;
  teachingClasses?: string[];
  teachingSubjects?: string[];
  registrationNo?: string;
  guardianName?: string;
  section?: string;
  session?: string;
  relationship?: 'Father' | 'Mother' | 'Guardian';
  linkedStudentId?: string;
  linkedStudentIds?: string[];
  linkedChildClass?: string;
  linkedChildRoll?: string;
  linkedChildName?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SchoolStudent {
  id: string;
  roll: string;
  name: string;
  classId: string;
  section: string;
  guardianMobile: string;
  guardianName?: string;
  registrationNo?: string;
  bloodGroup?: string;
  email?: string;
  photo?: string;
  registrationDate?: string;
  session?: string;
  cardIssueDate?: string;
  cardValidUpto?: string;
  admitCardApproved?: boolean;
  admitCardTerm?: string;
  admitCardApprovedAt?: string;
  documentApproved?: boolean;
  certificateAuthorized?: boolean;
  studentUid?: string;
  allowedUids?: string[];
}

export type AttendanceStatus = 'present' | 'absent' | 'late';

export interface AttendanceRecord {
  id: string;
  date: string;
  classId: string;
  teacherName: string;
  records: Record<string, AttendanceStatus>;
  isPublished?: boolean;
}

export interface StudentAttendanceRecord {
  id: string;
  date: string;
  classId: string;
  studentId: string;
  studentName: string;
  roll: string;
  status: AttendanceStatus;
  teacherName: string;
  allowedUids?: string[];
  isPublished: boolean;
}

export interface HomeworkItem {
  id: string;
  title: string;
  subject: string;
  classId: string;
  description: string;
  dueDate: string;
  assignedBy: string;
  createdDate: string;
  isPublic?: boolean;
}

export interface AssignmentSubmission {
  id: string;
  homeworkId: string;
  classId: string;
  subject: string;
  studentId: string;
  studentName: string;
  roll: string;
  answerText: string;
  attachmentUrl?: string;
  status: 'submitted' | 'graded';
  marks?: number;
  feedback?: string;
  submittedDate: string;
  ownerUid?: string;
}

export interface ExamMark {
  id: string;
  examTerm: string;
  classId: string;
  subject: string;
  studentId: string;
  studentName: string;
  roll: string;
  totalMarks: number;
  obtainedMarks: number;
  grade: string;
  enteredBy: string;
  approvalStatus?: ApprovalStatus;
  approvedBy?: string;
  approvedAt?: string;
  allowedUids?: string[];
  isPublished?: boolean;
}

export interface ExamQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation?: string;
}

export interface OnlineExam {
  id: string;
  title: LocalizedString;
  classId: string;
  subject: string;
  chapter: string;
  durationMinutes: number;
  mode: 'exam' | 'practice';
  questions: ExamQuestion[];
  createdBy: string;
  date: string;
  isPublic?: boolean;
}

export interface ExamAttempt {
  id: string;
  examId: string;
  examTitle: string;
  subject: string;
  classId: string;
  studentId: string;
  studentName: string;
  roll: string;
  score: number;
  totalQuestions: number;
  percentage: number;
  answers: Record<string, number>;
  timeSpentSeconds: number;
  submittedAt: string;
  ownerUid?: string;
}

export interface ParentMessage {
  id: string;
  parentName: string;
  studentName: string;
  classId: string;
  roll: string;
  teacherName: string;
  teacherId?: string;
  teacherCode?: string;
  recipientUid?: string;
  subject: string;
  message: string;
  reply?: string;
  repliedBy?: string;
  status: 'open' | 'replied';
  createdDate: string;
  ownerUid?: string;
}

export interface AlumniProfile {
  id: string;
  name: string;
  batchYear: string;
  currentRole: string;
  organization: string;
  city?: string;
  message: string;
  photo?: string;
  status: 'pending' | 'approved';
  isPublic?: boolean;
  ownerUid?: string;
}

export interface TeacherLeave {
  id: string;
  teacherId: string;
  teacherName: string;
  leaveType: 'Casual' | 'Sick' | 'Earned' | 'Emergency';
  startDate: string;
  endDate: string;
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
  adminRemark?: string;
  submittedDate: string;
  ownerUid?: string;
}

export interface StudentLeave {
  id: string;
  studentId: string;
  studentName: string;
  roll: string;
  classId: string;
  leaveType: 'Sick' | 'Family' | 'Emergency' | 'Other';
  startDate: string;
  endDate: string;
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
  reviewedBy?: string;
  teacherRemark?: string;
  submittedDate: string;
  ownerUid?: string;
}

export interface ParentStudentLink {
  id: string;
  parentUid: string;
  parentEmail: string;
  parentName: string;
  studentId?: string;
  studentName?: string;
  classId: string;
  roll: string;
  relationship: 'Father' | 'Mother' | 'Guardian';
  status: 'pending' | 'approved' | 'rejected';
  approvedBy?: string;
  submittedDate: string;
}

export type FeeCategory = 'Tuition' | 'Exam' | 'Admission' | 'Library' | 'Lab' | 'Sports' | 'Other';
export type FeeStatus = 'pending' | 'partial' | 'paid' | 'waived';
export type PaymentMethod = 'Cash' | 'bKash' | 'Nagad' | 'Bank' | 'Online';

export interface FeeRecord {
  id: string;
  studentId: string;
  studentName: string;
  classId: string;
  roll: string;
  title: string;
  category: FeeCategory;
  billingMonth?: string;
  amount: number;
  discountAmount?: number;
  discountReason?: string;
  paidAmount: number;
  dueDate: string;
  status: FeeStatus;
  paymentMethod?: PaymentMethod;
  transactionRef?: string;
  verificationStatus?: 'pending' | 'verified' | 'rejected';
  verifiedBy?: string;
  receiptNo?: string;
  paidDate?: string;
  recordedBy: string;
  allowedUids?: string[];
}

export interface FeeStructureItem {
  id: string;
  classId: string;
  title: string;
  category: FeeCategory;
  amount: number;
  frequency: 'Monthly' | 'One-Time' | 'Term';
  isActive: boolean;
  isPublic?: boolean;
}

export interface AcademicSession {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
  status: 'active' | 'archived' | 'upcoming';
  isPublic?: boolean;
}

export interface StaffMember {
  id: string;
  staffCode: string;
  name: LocalizedString;
  roleTitle: LocalizedString;
  department: string;
  phone: string;
  email?: string;
  bloodGroup?: string;
  monthlySalary: number;
  joinDate: string;
  cardIssueDate?: string;
  cardValidUpto?: string;
  photo?: string;
  status: 'active' | 'inactive';
}

export interface TeacherAttendanceRecord {
  id: string;
  date: string;
  personId: string;
  personName: string;
  personType: 'teacher' | 'staff';
  designation?: string;
  status: 'present' | 'absent' | 'late' | 'leave';
  checkInTime?: string;
  remarks?: string;
  recordedBy: string;
}

export interface DisciplinaryRecord {
  id: string;
  studentId: string;
  studentName: string;
  classId: string;
  roll: string;
  incidentDate: string;
  category: 'Conduct' | 'Attendance' | 'Academic' | 'DressCode' | 'Other';
  severity: 'low' | 'medium' | 'high';
  description: string;
  actionTaken?: string;
  status: 'open' | 'reviewed' | 'resolved';
  reportedBy: string;
  reviewedBy?: string;
}

export type ExpenseCategory = 'Utilities' | 'Maintenance' | 'Supplies' | 'Events' | 'Transport' | 'Equipment' | 'Other';

export interface ExpenseRecord {
  id: string;
  title: string;
  category: ExpenseCategory;
  amount: number;
  expenseDate: string;
  vendor?: string;
  paymentMethod: PaymentMethod;
  voucherNo?: string;
  approvedBy?: string;
  description?: string;
  recordedBy: string;
}

export interface SalaryRecord {
  id: string;
  staffId: string;
  staffName: string;
  staffRole: 'teacher' | 'staff';
  designation: string;
  billingMonth: string;
  baseSalary: number;
  bonus?: number;
  deduction?: number;
  netPaid: number;
  status: 'pending' | 'paid';
  paymentMethod?: PaymentMethod;
  paidDate?: string;
  voucherNo?: string;
  recordedBy: string;
}

export type CertificateType = 'Transfer' | 'Character' | 'Testimonial' | 'Bonafide';

export interface CertificateRecord {
  id: string;
  certificateNo: string;
  type: CertificateType;
  studentId: string;
  studentName: string;
  classId: string;
  roll: string;
  registrationNo: string;
  session: string;
  issueDate: string;
  authorizedBy: string;
  status: 'pending' | 'issued' | 'revoked';
  remarks?: string;
  allowedUids?: string[];
}

export interface MeetingRequest {
  id: string;
  ownerUid?: string;
  parentName: string;
  studentId?: string;
  studentName: string;
  classId: string;
  roll: string;
  teacherId?: string;
  teacherName: string;
  preferredDate: string;
  preferredTime: string;
  topic: string;
  status: 'pending' | 'approved' | 'completed' | 'declined';
  replyNote?: string;
  createdDate: string;
}

export interface PortalNotification {
  id: string;
  title: string;
  message: string;
  targetRole: 'all' | 'student' | 'parent' | 'teacher' | 'headmaster' | 'accountant';
  classId?: string;
  priority: 'normal' | 'urgent';
  senderName: string;
  createdDate: string;
}

export type AuditAction =
  | 'ROLE_CHANGED'
  | 'ACCOUNT_STATUS_CHANGED'
  | 'ADMISSION_STATUS_UPDATED'
  | 'ADMISSION_DELETED'
  | 'PARENT_LINK_REVIEWED'
  | 'MARKS_SAVED'
  | 'MARKS_DELETED'
  | 'RESULT_APPROVED'
  | 'EXAM_SCHEDULE_APPROVED'
  | 'ATTENDANCE_SAVED'
  | 'TEACHER_ATTENDANCE_SAVED'
  | 'SETTINGS_UPDATED'
  | 'TEACHER_LEAVE_REVIEWED'
  | 'STUDENT_LEAVE_REVIEWED'
  | 'ALUMNI_REVIEWED'
  | 'FEE_CREATED'
  | 'FEE_UPDATED'
  | 'FEE_DELETED'
  | 'FEE_STRUCTURE_UPDATED'
  | 'EXPENSE_CREATED'
  | 'SALARY_PAID'
  | 'CERTIFICATE_ISSUED'
  | 'DISCIPLINE_UPDATED'
  | 'SESSION_UPDATED'
  | 'STAFF_UPDATED'
  | 'MEETING_UPDATED'
  | 'NOTIFICATION_SENT'
  | 'ROUTINE_UPDATED'
  | 'RECORD_DELETED';

export interface AuditLog {
  id: string;
  actorUid: string;
  actorName: string;
  actorEmail: string;
  actorRole: UserRole;
  action: AuditAction;
  targetCollection: string;
  targetId: string;
  summary: string;
  createdDate: string;
}
