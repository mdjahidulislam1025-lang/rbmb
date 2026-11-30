import * as React from 'react';
import {
  LayoutDashboard,
  Users,
  GraduationCap,
  BookOpen,
  Calendar,
  CreditCard,
  FileBadge2,
  BarChart3,
  MessageSquare,
  Megaphone,
  Settings as SettingsIcon,
  History,
  Database,
  Plus,
  Trash2,
  CheckCircle2,
  XCircle,
  Download,
  Upload,
  ShieldCheck,
  UserPlus,
  IdCard,
  Printer,
  ArrowRight,
  School,
  Briefcase,
  ClipboardCheck,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../../App';
import {
  AcademicSession,
  ApprovalStatus,
  AccountStatus,
  ExamMark,
  FeeCategory,
  FeeRecord,
  PaymentMethod,
  SchoolStudent,
  StaffMember,
  Teacher,
  UserRole,
} from '../../types';
import { EXAM_TERMS } from '../../constants';
import { ErpShell, ErpNavItem, ConfirmDialog, EmptyState } from './ErpShell';
import { AcademicOverviewChart, GrowthDonutChart, FinancialBarChart } from './ErpCharts';
import { SchoolCalendarWidget } from './SchoolCalendarWidget';
import { ClassTeacherAssignmentPanel } from '../ClassTeacherAssignmentPanel';
import { StudentIdAdmitCard, CardMode } from '../StudentIdAdmitCard';
import { TeacherIdCardModal } from '../TeacherIdCardModal';
import { StudentCertificateModal } from '../StudentCertificateModal';
import { FeeReceiptModal } from '../FeeReceiptModal';
import { exportCsv } from '../../utils/exportUtils';
import { compressImageFile } from '../../utils/imageUtils';
import { getDhakaTodayISO, getDhakaYear } from '../../utils/dhakaTime';
import { buildStudentRegistrationNo } from '../../utils/security';

const TeacherPortal = React.lazy(() =>
  import('../TeacherPortal').then((m) => ({ default: m.TeacherPortal }))
);

const { useState, useMemo, useRef } = React;

type AdminTab =
  | 'overview'
  | 'users'
  | 'academics'
  | 'students'
  | 'staff'
  | 'exams'
  | 'documents'
  | 'finance'
  | 'communications'
  | 'settings'
  | 'logs'
  | 'teacher-mode';

const ROLE_LABELS: Record<Exclude<UserRole, null>, string> = {
  admin: 'Super Admin',
  headmaster: 'Headmaster',
  teacher: 'Teacher',
  student: 'Student',
  parent: 'Guardian',
  accountant: 'Accountant',
};

export const SuperAdminDashboard: React.FC = () => {
  const {
    lang,
    t,
    user,
    isCloudAdmin,
    cloudUsers,
    updateCloudUserRole,
    updateCloudUserStatus,
    manageLocalUserAccount,
    getUsers,
    deleteUser,
    students,
    addStudent,
    deleteStudent,
    teachers,
    addClassTeacherByAdmin,
    deleteTeacher,
    updateTeacher,
    staffMembers,
    addStaffMember,
    deleteStaffMember,
    admissions,
    updateAdmissionStatus,
    deleteAdmission,
    academicSessions,
    saveAcademicSession,
    setCurrentAcademicSession,
    deleteAcademicSession,
    subjects,
    addSubject,
    deleteSubject,
    syncNctbSubjects,
    classRoutines,
    resetClassRoutines,
    examRoutines,
    addExamRoutine,
    approveExamRoutinesBatch,
    deleteExamRoutine,
    examMarks,
    approveExamMarksBatch,
    toggleAdmitCardApproval,
    certificates,
    issueCertificate,
    revokeCertificate,
    deleteCertificate,
    feeStructures,
    addFeeStructure,
    toggleFeeStructure,
    deleteFeeStructure,
    applyFeeStructureToClass,
    feeRecords,
    addFeeRecord,
    updateFeePayment,
    verifyFeePayment,
    markFeeWaived,
    deleteFeeRecord,
    expenses,
    salaries,
    notices,
    addNotice,
    deleteNotice,
    eventsList,
    holidays,
    portalNotifications,
    addPortalNotification,
    deletePortalNotification,
    contactMessages,
    markContactMessageRead,
    deleteContactMessage,
    parentLinks,
    reviewParentStudentLink,
    auditLogs,
    settings,
    updateSettings,
    exportDatabase,
    importDatabase,
    dbStatus,
  } = useApp();

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [searchQuery, setSearchQuery] = useState('');
  const [toast, setToast] = useState<{ ok: boolean; msg: string } | null>(null);
  const [confirmState, setConfirmState] = useState<{
    open: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
  }>({ open: false, title: '', message: '', onConfirm: () => {} });

  // Modals / Drawers
  const [cardStudent, setCardStudent] = useState<SchoolStudent | null>(null);
  const [cardMode, setCardMode] = useState<CardMode>('id');
  const [cardTeacher, setCardTeacher] = useState<{ teacher: Teacher; index: number } | null>(null);
  const [certStudent, setCertStudent] = useState<SchoolStudent | null>(null);
  const [receiptFee, setReceiptFee] = useState<FeeRecord | null>(null);
  const [admitTerm, setAdmitTerm] = useState(EXAM_TERMS[0]?.id || 'Half-Yearly Exam 2026');

  // Forms state
  const [roleFilter, setRoleFilter] = useState<'all' | Exclude<UserRole, null>>('all');
  const [userForm, setUserForm] = useState({
    mode: 'create' as 'create' | 'edit',
    userId: '',
    name: '',
    role: 'teacher' as Exclude<UserRole, null>,
    email: '',
    phone: '',
    department: 'General',
    designation: '',
    assignedClass: '',
    accountStatus: 'active' as AccountStatus,
    password: '',
  });
  const [showUserForm, setShowUserForm] = useState(false);

  const [studentForm, setStudentForm] = useState({
    name: '',
    classId: '6',
    roll: '',
    section: 'A',
    guardianName: '',
    guardianMobile: '',
    bloodGroup: 'O+',
  });
  const [classFilter, setClassFilter] = useState('all');

  const [teacherForm, setTeacherForm] = useState({
    nameBn: '',
    nameEn: '',
    designationBn: 'সহকারী শিক্ষক',
    subjectBn: 'গণিত',
    phone: '',
    email: '',
    assignedClass: '',
    password: '',
  });

  const [staffForm, setStaffForm] = useState({
    nameBn: '',
    nameEn: '',
    roleTitleBn: 'অফিস সহকারী',
    roleTitleEn: 'Office Assistant',
    department: 'Administration',
    phone: '',
    monthlySalary: '15000',
  });

  const [sessionForm, setSessionForm] = useState({
    name: String(getDhakaYear() + 1),
    startDate: `${getDhakaYear() + 1}-01-01`,
    endDate: `${getDhakaYear() + 1}-12-31`,
    status: 'upcoming' as AcademicSession['status'],
  });

  const [subjectForm, setSubjectForm] = useState({
    code: '',
    nameBn: '',
    nameEn: '',
    classId: '6',
    totalMarks: '100',
  });

  const [examForm, setExamForm] = useState({
    examTerm: EXAM_TERMS[0]?.id || 'Half-Yearly Exam 2026',
    classId: '6',
    subject: '',
    date: getDhakaTodayISO(),
    time: '10:00 AM - 01:00 PM',
    room: 'Room 101',
  });

  const [feeStructForm, setFeeStructForm] = useState({
    classId: '6',
    title: '',
    category: 'Tuition' as FeeCategory,
    amount: '600',
    frequency: 'Monthly' as 'Monthly' | 'One-Time' | 'Term',
  });
  const [applyBillingMonth, setApplyBillingMonth] = useState('2026-11');
  const [applyDueDate, setApplyDueDate] = useState(getDhakaTodayISO());

  const [payDraft, setPayDraft] = useState<{
    feeId: string;
    amount: string;
    method: PaymentMethod;
    txRef: string;
    discount: string;
  } | null>(null);

  const [certForm, setCertForm] = useState({
    studentId: '',
    type: 'Bonafide' as 'Transfer' | 'Character' | 'Testimonial' | 'Bonafide',
    session: String(getDhakaYear()),
    remarks: '',
  });

  const [noticeForm, setNoticeForm] = useState({
    titleBn: '',
    titleEn: '',
    category: 'General' as 'Academic' | 'Admission' | 'Exam' | 'General' | 'Urgent',
    descBn: '',
    descEn: '',
  });

  const [broadcastForm, setBroadcastForm] = useState({
    title: '',
    message: '',
    targetRole: 'all' as 'all' | 'student' | 'parent' | 'teacher' | 'headmaster' | 'accountant',
    classId: 'all',
    priority: 'normal' as 'normal' | 'urgent',
  });

  const [settingsDraft, setSettingsDraft] = useState(settings);
  const backupInputRef = useRef<HTMLInputElement>(null);

  const notify = (ok: boolean, msg: string) => {
    setToast({ ok, msg });
    setTimeout(() => setToast(null), 3500);
  };

  const askConfirm = (title: string, message: string, onConfirm: () => void) => {
    setConfirmState({ open: true, title, message, onConfirm });
  };

  // Aggregated Analytics
  const stats = useMemo(() => {
    const localUsers = getUsers();
    const totalGuardians =
      localUsers.filter((u) => u.role === 'parent').length +
      cloudUsers.filter((u) => u.role === 'parent').length;
    const totalCollected = feeRecords.reduce((acc, f) => acc + (Number(f.paidAmount) || 0), 0);
    const pendingFees = feeRecords.filter((f) => f.status === 'pending' || f.status === 'partial');
    const pendingAmount = pendingFees.reduce(
      (acc, f) => acc + Math.max(0, f.amount - (f.discountAmount || 0) - f.paidAmount),
      0
    );
    const totalExpenses =
      expenses.reduce((acc, e) => acc + e.amount, 0) +
      salaries.filter((s) => s.status === 'paid').reduce((acc, s) => acc + s.netPaid, 0);
    const pendingAdmissions = admissions.filter((a) => a.status === 'pending').length;
    const pendingMarks = examMarks.filter((m) => m.approvalStatus === 'pending').length;
    const unreadMessages = contactMessages.filter((m) => m.status === 'unread').length;
    const issuedCerts = certificates.filter((c) => c.status === 'issued').length;
    const collectionPct =
      totalCollected + pendingAmount > 0
        ? Math.round((totalCollected / (totalCollected + pendingAmount)) * 100)
        : 78;

    return {
      totalStudents: students.length,
      totalTeachers: teachers.length,
      totalStaff: staffMembers.length,
      totalGuardians: Math.max(totalGuardians, new Set(students.map((s) => s.guardianMobile)).size),
      totalCollected,
      pendingFeesCount: pendingFees.length,
      pendingAmount,
      totalExpenses,
      pendingAdmissions,
      pendingMarks,
      unreadMessages,
      issuedCerts,
      collectionPct,
    };
  }, [
    getUsers,
    cloudUsers,
    students,
    teachers,
    staffMembers,
    feeRecords,
    expenses,
    salaries,
    admissions,
    examMarks,
    contactMessages,
    certificates,
  ]);

  const navItems: ErpNavItem[] = [
    { id: 'overview', label: lang === 'bn' ? 'ড্যাশবোর্ড ওভারভিউ' : 'Dashboard', icon: <LayoutDashboard className="w-4 h-4" />, section: 'CORE' },
    { id: 'users', label: lang === 'bn' ? 'ইউজার ও রোল ম্যানেজমেন্ট' : 'Users & RBAC', icon: <ShieldCheck className="w-4 h-4" />, section: 'CORE' },
    { id: 'students', label: lang === 'bn' ? 'শিক্ষার্থী ও ভর্তি' : 'Students & Admissions', icon: <GraduationCap className="w-4 h-4" />, badge: stats.pendingAdmissions, section: 'ACADEMICS' },
    { id: 'staff', label: lang === 'bn' ? 'শিক্ষক ও কর্মচারী' : 'Teachers & Staff', icon: <Briefcase className="w-4 h-4" />, section: 'ACADEMICS' },
    { id: 'academics', label: lang === 'bn' ? 'সেশন, শ্রেণী ও বিষয়' : 'Academic & Sessions', icon: <BookOpen className="w-4 h-4" />, section: 'ACADEMICS' },
    { id: 'exams', label: lang === 'bn' ? 'পরীক্ষা ও ফলাফল' : 'Exams & Results', icon: <ClipboardCheck className="w-4 h-4" />, badge: stats.pendingMarks, section: 'ACADEMICS' },
    { id: 'finance', label: lang === 'bn' ? 'ফি, আয় ও হিসাব' : 'Fee & Finance', icon: <CreditCard className="w-4 h-4" />, badge: stats.pendingFeesCount, section: 'OPERATIONS' },
    { id: 'documents', label: lang === 'bn' ? 'আইডি, অ্যাডমিট ও সনদ' : 'ID, Admit & Certificates', icon: <FileBadge2 className="w-4 h-4" />, section: 'OPERATIONS' },
    { id: 'communications', label: lang === 'bn' ? 'নোটিশ ও বার্তা' : 'Notices & Messages', icon: <Megaphone className="w-4 h-4" />, badge: stats.unreadMessages, section: 'OPERATIONS' },
    { id: 'logs', label: lang === 'bn' ? 'সিস্টেম লগ ও ব্যাকআপ' : 'System Logs & Backup', icon: <History className="w-4 h-4" />, section: 'SYSTEM' },
    { id: 'settings', label: lang === 'bn' ? 'স্কুল সেটিংস' : 'School Settings', icon: <SettingsIcon className="w-4 h-4" />, section: 'SYSTEM' },
    { id: 'teacher-mode', label: lang === 'bn' ? 'টিচার পোর্টাল ভিউ' : 'Teacher Workspace', icon: <Sparkles className="w-4 h-4" />, section: 'SYSTEM' },
  ];

  // Unified User Rows (Cloud + Local)
  const unifiedUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const localRows = getUsers().map((u) => ({
      source: 'local' as const,
      id: u.userId,
      name: u.name,
      email: u.email || `${u.userId}@rbhs.edu`,
      phone: u.phone || '—',
      role: (u.role || 'student') as Exclude<UserRole, null>,
      department: u.department || 'General',
      status: (u.accountStatus || 'active') as AccountStatus,
      assignedClass: u.assignedClass || '',
      designation: u.designation || '',
    }));
    const cloudRows = cloudUsers.map((cu) => ({
      source: 'cloud' as const,
      id: cu.uid,
      name: cu.name,
      email: cu.email,
      phone: cu.phone || '—',
      role: cu.role,
      department: cu.department || 'General',
      status: (cu.accountStatus || 'active') as AccountStatus,
      assignedClass: cu.assignedClass || '',
      designation: cu.designation || '',
    }));
    return [...cloudRows, ...localRows].filter((row) => {
      if (roleFilter !== 'all' && row.role !== roleFilter) return false;
      if (!q) return true;
      return (
        row.name.toLowerCase().includes(q) ||
        row.id.toLowerCase().includes(q) ||
        row.email.toLowerCase().includes(q) ||
        row.role.toLowerCase().includes(q)
      );
    });
  }, [getUsers, cloudUsers, roleFilter, searchQuery]);

  const chartSeriesData = useMemo(() => {
    const baseStudents = Math.max(students.length, 240);
    const baseTeachers = Math.max(teachers.length, 14);
    const baseAdm = Math.max(admissions.length, 18);
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return {
      year: months.map((m, i) => ({
        label: m,
        a: Math.round(baseStudents * (0.82 + i * 0.02)),
        b: baseTeachers + Math.floor(i / 4),
        c: Math.max(4, Math.round(baseAdm * (0.5 + (i % 5) * 0.14))),
      })),
      month: ['Wk 1', 'Wk 2', 'Wk 3', 'Wk 4'].map((w, i) => ({
        label: w,
        a: baseStudents + i * 3,
        b: baseTeachers,
        c: Math.max(2, Math.round(baseAdm / 2) + i),
      })),
      lastYear: months.map((m, i) => ({
        label: m,
        a: Math.round(baseStudents * (0.72 + i * 0.018)),
        b: Math.max(6, baseTeachers - 2 + Math.floor(i / 5)),
        c: Math.max(3, Math.round(baseAdm * 0.75)),
      })),
    };
  }, [students.length, teachers.length, admissions.length]);

  const classDistributionBars = useMemo(
    () =>
      ['6', '7', '8', '9', '10'].map((cls) => ({
        label: `Class ${cls}`,
        primary: feeRecords
          .filter((f) => f.classId === cls)
          .reduce((acc, f) => acc + f.paidAmount, 0),
        secondary: feeRecords
          .filter((f) => f.classId === cls)
          .reduce((acc, f) => acc + Math.max(0, f.amount - f.paidAmount), 0),
      })),
    [feeRecords]
  );

  // Handlers
  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await manageLocalUserAccount(userForm);
    if (!res.ok) {
      notify(false, res.error || 'Unable to save user');
      return;
    }
    setShowUserForm(false);
    notify(true, userForm.mode === 'create' ? 'User account created' : 'User account updated');
  };

  const handleAddStudent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentForm.name.trim() || !studentForm.roll.trim()) return;
    const year = String(getDhakaYear());
    const id = `st-${studentForm.classId}-${studentForm.roll.trim()}-${Date.now().toString().slice(-4)}`;
    addStudent({
      id,
      name: studentForm.name.trim(),
      classId: studentForm.classId,
      roll: studentForm.roll.trim(),
      section: studentForm.section.trim() || 'A',
      guardianName: studentForm.guardianName.trim() || undefined,
      guardianMobile: studentForm.guardianMobile.trim() || '01700000000',
      bloodGroup: studentForm.bloodGroup,
      session: year,
      registrationDate: getDhakaTodayISO(),
      registrationNo: buildStudentRegistrationNo(studentForm.classId, studentForm.roll.trim(), year),
      cardIssueDate: getDhakaTodayISO(),
      cardValidUpto: `${year}-12-31`,
    });
    setStudentForm({ ...studentForm, name: '', roll: '', guardianName: '', guardianMobile: '' });
    notify(true, 'Student enrolled & ID/Registration auto-generated');
  };

  const handleAddTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await addClassTeacherByAdmin({
      nameBn: teacherForm.nameBn,
      nameEn: teacherForm.nameEn || teacherForm.nameBn,
      designationBn: teacherForm.designationBn,
      subjectBn: teacherForm.subjectBn,
      phone: teacherForm.phone,
      email: teacherForm.email,
      assignedClass: teacherForm.assignedClass,
      password: teacherForm.password || '123456',
    });
    if (!res.ok) {
      notify(false, res.error || 'Failed to add teacher');
      return;
    }
    setTeacherForm({
      nameBn: '',
      nameEn: '',
      designationBn: 'সহকারী শিক্ষক',
      subjectBn: 'গণিত',
      phone: '',
      email: '',
      assignedClass: '',
      password: '',
    });
    notify(true, `Teacher added (${res.teacherCode})`);
  };

  const handleAddStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!staffForm.nameBn.trim()) return;
    const count = staffMembers.length + 1;
    const newStaff: StaffMember = {
      id: `stf-${Date.now().toString(36)}`,
      staffCode: `RBMB-STF-${getDhakaYear()}-${String(count).padStart(3, '0')}`,
      name: { bn: staffForm.nameBn.trim(), en: staffForm.nameEn.trim() || staffForm.nameBn.trim() },
      roleTitle: { bn: staffForm.roleTitleBn.trim(), en: staffForm.roleTitleEn.trim() || staffForm.roleTitleBn.trim() },
      department: staffForm.department,
      phone: staffForm.phone.trim() || '01700000000',
      monthlySalary: Math.max(0, Number(staffForm.monthlySalary) || 15000),
      joinDate: getDhakaTodayISO(),
      status: 'active',
    };
    await addStaffMember(newStaff);
    setStaffForm({ ...staffForm, nameBn: '', nameEn: '', phone: '' });
    notify(true, 'Staff member saved');
  };

  const handleBackupImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const ok = importDatabase(String(reader.result || ''));
      notify(ok, ok ? 'Backup restored successfully' : 'Invalid backup JSON file');
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <ErpShell
      roleLabel="Super Admin"
      portalTitle={lang === 'bn' ? 'প্রশাসনিক ইআরপি কন্ট্রোল' : 'Enterprise School ERP'}
      navItems={navItems}
      activeTab={activeTab}
      onSelectTab={(id) => setActiveTab(id as AdminTab)}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
      searchPlaceholder={lang === 'bn' ? 'শিক্ষার্থী, শিক্ষক বা ইউজার খুঁজুন...' : 'Search students, teachers, or users...'}
      showHeroBanner={activeTab === 'overview'}
      heroTitle={t(settings.name) || 'RBMB Smart School'}
      heroSubtitle={lang === 'bn' ? 'পূর্ণাঙ্গ ৬-রোল স্কুল ইআরপি ও অ্যাডমিনিস্ট্রেটিভ কমান্ড সেন্টার' : 'Empowering Education, Building a Better Future'}
    >
      {toast && (
        <div
          className={`px-4 py-3 rounded-xl text-xs font-bold border flex items-center justify-between ${
            toast.ok
              ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
              : 'bg-rose-50 dark:bg-rose-950/50 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200'
          }`}
        >
          <span>{toast.msg}</span>
          <button type="button" onClick={() => setToast(null)} className="opacity-70 hover:opacity-100">✕</button>
        </div>
      )}

      {/* 1. OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="space-y-5">
          {/* 5 Pastel KPI Tiles matching layout */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="rounded-2xl p-4 bg-gradient-to-br from-[#EFF6FF] to-[#DBEAFE] dark:from-blue-950/60 dark:to-slate-900 border border-blue-200/70 dark:border-blue-900">
              <div className="flex items-start justify-between">
                <div className="w-10 h-10 rounded-xl bg-[#0066FF] text-white flex items-center justify-center">
                  <Users className="w-5 h-5" />
                </div>
                <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">Classes 6–10</span>
              </div>
              <p className="text-xs font-bold text-slate-600 dark:text-slate-300 mt-3">Total Students</p>
              <p className="text-2xl font-black text-slate-900 dark:text-white tabular-nums mt-0.5">
                {stats.totalStudents.toLocaleString()}
              </p>
              <p className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 mt-1 tabular-nums">
                {stats.totalGuardians} Guardians Linked
              </p>
            </div>

            <div className="rounded-2xl p-4 bg-gradient-to-br from-[#ECFDF5] to-[#D1FAE5] dark:from-emerald-950/60 dark:to-slate-900 border border-emerald-200/70 dark:border-emerald-900">
              <div className="flex items-start justify-between">
                <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center">
                  <GraduationCap className="w-5 h-5" />
                </div>
                <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">Faculty</span>
              </div>
              <p className="text-xs font-bold text-slate-600 dark:text-slate-300 mt-3">Teachers & Staff</p>
              <p className="text-2xl font-black text-slate-900 dark:text-white tabular-nums mt-0.5">
                {stats.totalTeachers + stats.totalStaff}
              </p>
              <p className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 mt-1 tabular-nums">
                {stats.totalTeachers} Teachers · {stats.totalStaff} Staff
              </p>
            </div>

            <div className="rounded-2xl p-4 bg-gradient-to-br from-[#F5F3FF] to-[#EDE9FE] dark:from-violet-950/60 dark:to-slate-900 border border-violet-200/70 dark:border-violet-900">
              <div className="flex items-start justify-between">
                <div className="w-10 h-10 rounded-xl bg-violet-600 text-white flex items-center justify-center">
                  <Calendar className="w-5 h-5" />
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('exams')}
                  className="text-[11px] font-bold text-violet-700 dark:text-violet-300 inline-flex items-center gap-0.5 hover:underline"
                >
                  View Details <ArrowRight className="w-3 h-3" />
                </button>
              </div>
              <p className="text-xs font-bold text-slate-600 dark:text-slate-300 mt-3">Exam Schedule</p>
              <p className="text-2xl font-black text-slate-900 dark:text-white tabular-nums mt-0.5">
                {examRoutines.length}
              </p>
              <p className="text-[11px] font-semibold text-violet-700 dark:text-violet-300 mt-1 tabular-nums">
                {stats.pendingMarks} Pending Marks Approval
              </p>
            </div>

            <div className="rounded-2xl p-4 bg-gradient-to-br from-[#FFF7ED] to-[#FFEDD5] dark:from-amber-950/60 dark:to-slate-900 border border-amber-200/70 dark:border-amber-900">
              <div className="flex items-start justify-between">
                <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center">
                  <CreditCard className="w-5 h-5" />
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('finance')}
                  className="text-[11px] font-bold text-amber-700 dark:text-amber-300 inline-flex items-center gap-0.5 hover:underline"
                >
                  View Details <ArrowRight className="w-3 h-3" />
                </button>
              </div>
              <p className="text-xs font-bold text-slate-600 dark:text-slate-300 mt-3">Pending Payments</p>
              <p className="text-2xl font-black text-slate-900 dark:text-white tabular-nums mt-0.5">
                {stats.pendingFeesCount}
              </p>
              <p className="text-[11px] font-bold text-amber-700 dark:text-amber-300 mt-1 tabular-nums">
                ৳ {stats.pendingAmount.toLocaleString()} Due
              </p>
            </div>

            <div className="rounded-2xl p-4 bg-gradient-to-br from-[#ECFEFF] to-[#CFFAFE] dark:from-teal-950/60 dark:to-slate-900 border border-teal-200/70 dark:border-teal-900">
              <div className="flex items-start justify-between">
                <div className="w-10 h-10 rounded-xl bg-teal-600 text-white flex items-center justify-center">
                  <FileBadge2 className="w-5 h-5" />
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('documents')}
                  className="text-[11px] font-bold text-teal-700 dark:text-teal-300 inline-flex items-center gap-0.5 hover:underline"
                >
                  Issue <ArrowRight className="w-3 h-3" />
                </button>
              </div>
              <p className="text-xs font-bold text-slate-600 dark:text-slate-300 mt-3">Certificates Issued</p>
              <p className="text-2xl font-black text-slate-900 dark:text-white tabular-nums mt-0.5">
                {stats.issuedCerts}
              </p>
              <p className="text-[11px] font-bold text-teal-700 dark:text-teal-300 mt-1 tabular-nums">
                Collected: ৳ {stats.totalCollected.toLocaleString()}
              </p>
            </div>
          </div>

          {/* Analytics Row + Quick Actions */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
            <div className="xl:col-span-5">
              <AcademicOverviewChart
                title={lang === 'bn' ? 'একাডেমিক ও ভর্তি প্রবণতা' : 'Academic Overview'}
                seriesLabels={{ a: 'Students', b: 'Teachers', c: 'Admissions' }}
                dataByPeriod={chartSeriesData}
                lang={lang}
              />
            </div>

            <div className="xl:col-span-3">
              <GrowthDonutChart
                percentage={stats.collectionPct}
                centerLabel={lang === 'bn' ? 'ফি আদায় হার' : 'Fee Collection'}
                deltaText={`৳ ${stats.totalCollected.toLocaleString()} Collected`}
                subText={`Expenses: ৳ ${stats.totalExpenses.toLocaleString()}`}
              />
            </div>

            <div className="xl:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Quick Actions</h3>
                <button
                  type="button"
                  onClick={() => setActiveTab('academics')}
                  className="text-xs font-bold text-[#0066FF] hover:underline"
                >
                  View All →
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {[
                  { label: 'Add Student', tab: 'students' as AdminTab, icon: <UserPlus className="w-5 h-5 text-[#0066FF]" />, bg: 'bg-blue-50 dark:bg-blue-950/40' },
                  { label: 'Add Teacher', tab: 'staff' as AdminTab, icon: <GraduationCap className="w-5 h-5 text-emerald-600" />, bg: 'bg-emerald-50 dark:bg-emerald-950/40' },
                  { label: 'Create Exam', tab: 'exams' as AdminTab, icon: <ClipboardCheck className="w-5 h-5 text-violet-600" />, bg: 'bg-violet-50 dark:bg-violet-950/40' },
                  { label: 'Record Payment', tab: 'finance' as AdminTab, icon: <CreditCard className="w-5 h-5 text-amber-600" />, bg: 'bg-amber-50 dark:bg-amber-950/40' },
                  { label: 'Issue Certificate', tab: 'documents' as AdminTab, icon: <FileBadge2 className="w-5 h-5 text-teal-600" />, bg: 'bg-teal-50 dark:bg-teal-950/40' },
                  { label: 'View Reports', tab: 'logs' as AdminTab, icon: <BarChart3 className="w-5 h-5 text-indigo-600" />, bg: 'bg-indigo-50 dark:bg-indigo-950/40' },
                ].map((act) => (
                  <button
                    key={act.label}
                    type="button"
                    onClick={() => setActiveTab(act.tab)}
                    className={`${act.bg} rounded-xl p-3 flex flex-col items-center justify-center gap-2 text-center hover:brightness-95 transition-all border border-transparent hover:border-slate-200 dark:hover:border-slate-700`}
                  >
                    {act.icon}
                    <span className="text-[11px] font-bold text-slate-800 dark:text-slate-100 leading-tight">
                      {act.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Bottom 3 Columns: Recent Activities | School Calendar | Database & Backup */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Recent Activities</h3>
                <button
                  type="button"
                  onClick={() => setActiveTab('logs')}
                  className="text-xs font-bold text-[#0066FF] hover:underline"
                >
                  View All →
                </button>
              </div>
              {auditLogs.length === 0 ? (
                <p className="text-xs text-slate-400 py-8 text-center">No recent audit logs yet.</p>
              ) : (
                <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                  {auditLogs.slice(0, 6).map((log) => (
                    <li key={log.id} className="py-2.5 flex items-start justify-between gap-3 text-xs">
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-800 dark:text-slate-100 truncate">{log.summary}</p>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          {log.actorName} · {log.actorRole}
                        </p>
                      </div>
                      <span className="text-[10px] font-semibold text-slate-400 shrink-0 tabular-nums">
                        {log.createdDate}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="lg:col-span-4">
              <SchoolCalendarWidget
                events={eventsList}
                holidays={holidays}
                examRoutines={examRoutines}
                lang={lang}
                t={t}
              />
            </div>

            <div className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col justify-between space-y-4">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <Database className="w-4 h-4 text-[#0066FF]" />
                    Database & Security Monitor
                  </h3>
                  <button
                    type="button"
                    onClick={() => setActiveTab('logs')}
                    className="text-xs font-bold text-[#0066FF] hover:underline"
                  >
                    Details →
                  </button>
                </div>

                <div className="space-y-2.5 text-xs">
                  <div className="flex items-center justify-between py-1.5 border-b border-slate-100 dark:border-slate-800">
                    <span className="text-slate-500 dark:text-slate-400 font-medium">Firestore Cloud Sync</span>
                    <span className="font-bold text-emerald-600 dark:text-emerald-400 uppercase">
                      {isCloudAdmin ? dbStatus : 'Local Protected'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-1.5 border-b border-slate-100 dark:border-slate-800">
                    <span className="text-slate-500 dark:text-slate-400 font-medium">IndexedDB Collections</span>
                    <span className="font-bold text-slate-900 dark:text-white tabular-nums">26 Active Stores</span>
                  </div>
                  <div className="flex items-center justify-between py-1.5 border-b border-slate-100 dark:border-slate-800">
                    <span className="text-slate-500 dark:text-slate-400 font-medium">Audit Trail Records</span>
                    <span className="font-bold text-slate-900 dark:text-white tabular-nums">{auditLogs.length} Entries</span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={exportDatabase}
                  className="flex-1 px-3 py-2 rounded-xl bg-[#0066FF] hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" /> Backup JSON
                </button>
                <button
                  type="button"
                  onClick={() => backupInputRef.current?.click()}
                  className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold inline-flex items-center justify-center gap-1.5 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  <Upload className="w-3.5 h-3.5" /> Restore
                </button>
                <input ref={backupInputRef} type="file" accept=".json" className="hidden" onChange={handleBackupImport} />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. USER MANAGEMENT */}
      {activeTab === 'users' && (
        <div className="space-y-5">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-black text-slate-900 dark:text-white">
                6-Role User & Permission Registry
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Create, edit, activate/deactivate accounts and assign RBAC roles across all 6 portals.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value as 'all' | Exclude<UserRole, null>)}
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
              >
                <option value="all">All Roles</option>
                {Object.entries(ROLE_LABELS).map(([k, lbl]) => (
                  <option key={k} value={k}>{lbl}</option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => {
                  setUserForm({
                    mode: 'create',
                    userId: '',
                    name: '',
                    role: 'teacher',
                    email: '',
                    phone: '',
                    department: 'Academic',
                    designation: '',
                    assignedClass: '',
                    accountStatus: 'active',
                    password: '',
                  });
                  setShowUserForm(true);
                }}
                className="px-3.5 py-2 rounded-xl bg-[#0066FF] hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" /> Create Account
              </button>
            </div>
          </div>

          {showUserForm && (
            <form onSubmit={handleSaveUser} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <input
                required
                disabled={userForm.mode === 'edit'}
                value={userForm.userId}
                onChange={(e) => setUserForm({ ...userForm, userId: e.target.value })}
                placeholder="User ID (e.g. headteacher2)"
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold"
              />
              <input
                required
                value={userForm.name}
                onChange={(e) => setUserForm({ ...userForm, name: e.target.value })}
                placeholder="Full Name"
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold"
              />
              <select
                value={userForm.role || 'teacher'}
                onChange={(e) => setUserForm({ ...userForm, role: e.target.value as Exclude<UserRole, null> })}
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold"
              >
                {Object.entries(ROLE_LABELS).map(([k, lbl]) => (
                  <option key={k} value={k}>{lbl}</option>
                ))}
              </select>
              <select
                value={userForm.accountStatus}
                onChange={(e) => setUserForm({ ...userForm, accountStatus: e.target.value as AccountStatus })}
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold"
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="suspended">Suspended</option>
              </select>
              <input
                value={userForm.email}
                onChange={(e) => setUserForm({ ...userForm, email: e.target.value })}
                placeholder="Email"
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold"
              />
              <input
                value={userForm.phone}
                onChange={(e) => setUserForm({ ...userForm, phone: e.target.value })}
                placeholder="Phone"
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold"
              />
              <input
                value={userForm.department}
                onChange={(e) => setUserForm({ ...userForm, department: e.target.value })}
                placeholder="Department"
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold"
              />
              <input
                type="password"
                value={userForm.password}
                onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
                placeholder={userForm.mode === 'create' ? 'Password (min 6 chars)' : 'New Password (optional)'}
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold"
              />
              <div className="sm:col-span-2 lg:col-span-4 flex justify-end gap-2">
                <button type="button" onClick={() => setShowUserForm(false)} className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold">
                  Save Account
                </button>
              </div>
            </form>
          )}

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/70 text-slate-500 dark:text-slate-400 font-bold uppercase text-[11px]">
                <tr>
                  <th className="px-4 py-3">User / ID</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Department</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Source</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {unifiedUsers.map((row) => (
                  <tr key={`${row.source}_${row.id}`} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3">
                      <p className="font-bold text-slate-900 dark:text-white">{row.name}</p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                        {row.id} · {row.email}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      {row.source === 'cloud' ? (
                        <select
                          value={row.role || 'student'}
                          onChange={(e) =>
                            void updateCloudUserRole(
                              row.id,
                              e.target.value as Exclude<UserRole, null>,
                              row.assignedClass,
                              row.designation,
                              row.status,
                              row.department
                            )
                          }
                          className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold"
                        >
                          {Object.entries(ROLE_LABELS).map(([k, lbl]) => (
                            <option key={k} value={k}>{lbl}</option>
                          ))}
                        </select>
                      ) : (
                        <span className="font-bold text-slate-800 dark:text-slate-200">{ROLE_LABELS[row.role]}</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300 font-medium">{row.department}</td>
                    <td className="px-4 py-3">
                      <select
                        value={row.status}
                        onChange={(e) => {
                          const nextSt = e.target.value as AccountStatus;
                          if (row.source === 'cloud') {
                            void updateCloudUserStatus(row.id, nextSt);
                          } else {
                            void manageLocalUserAccount({
                              mode: 'edit',
                              userId: row.id,
                              name: row.name,
                              role: row.role,
                              accountStatus: nextSt,
                            });
                          }
                        }}
                        className={`px-2 py-1 rounded-lg border text-[11px] font-bold ${
                          row.status === 'active'
                            ? 'border-emerald-200 text-emerald-700 dark:border-emerald-800 dark:text-emerald-300 bg-emerald-50/40 dark:bg-emerald-950/30'
                            : 'border-rose-200 text-rose-700 dark:border-rose-800 dark:text-rose-300 bg-rose-50/40 dark:bg-rose-950/30'
                        }`}
                      >
                        <option value="active">Active</option>
                        <option value="inactive">Inactive</option>
                        <option value="suspended">Suspended</option>
                      </select>
                    </td>
                    <td className="px-4 py-3 text-[11px] font-semibold uppercase text-slate-500">{row.source}</td>
                    <td className="px-4 py-3 text-right space-x-2">
                      {row.source === 'local' && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setUserForm({
                                mode: 'edit',
                                userId: row.id,
                                name: row.name,
                                role: row.role,
                                email: row.email,
                                phone: row.phone === '—' ? '' : row.phone,
                                department: row.department,
                                designation: row.designation,
                                assignedClass: row.assignedClass,
                                accountStatus: row.status,
                                password: '',
                              });
                              setShowUserForm(true);
                            }}
                            className="text-[#0066FF] font-bold hover:underline"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              askConfirm('Delete User', `Remove local account "${row.name}"?`, () => {
                                deleteUser(row.id);
                                setConfirmState((p) => ({ ...p, open: false }));
                              })
                            }
                            className="text-rose-600 font-bold hover:underline"
                          >
                            Delete
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 3. STUDENTS & ADMISSIONS */}
      {activeTab === 'students' && (
        <div className="space-y-5">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-black text-slate-900 dark:text-white">Enroll New Student</h2>
              <button
                type="button"
                onClick={() =>
                  exportCsv(
                    `students_${getDhakaTodayISO()}.csv`,
                    ['ID', 'Name', 'Class', 'Roll', 'Section', 'RegNo', 'Guardian', 'Mobile'],
                    students.map((s) => [
                      s.id,
                      s.name,
                      s.classId,
                      s.roll,
                      s.section,
                      s.registrationNo || '',
                      s.guardianName || '',
                      s.guardianMobile,
                    ])
                  )
                }
                className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold inline-flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" /> Export CSV
              </button>
            </div>
            <form onSubmit={handleAddStudent} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <input
                required
                value={studentForm.name}
                onChange={(e) => setStudentForm({ ...studentForm, name: e.target.value })}
                placeholder="Student Full Name"
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold"
              />
              <select
                value={studentForm.classId}
                onChange={(e) => setStudentForm({ ...studentForm, classId: e.target.value })}
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold"
              >
                {['6', '7', '8', '9', '10'].map((c) => (
                  <option key={c} value={c}>Class {c}</option>
                ))}
              </select>
              <input
                required
                value={studentForm.roll}
                onChange={(e) => setStudentForm({ ...studentForm, roll: e.target.value })}
                placeholder="Roll Number (e.g. 05)"
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold"
              />
              <input
                value={studentForm.section}
                onChange={(e) => setStudentForm({ ...studentForm, section: e.target.value })}
                placeholder="Section / Group"
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold"
              />
              <input
                value={studentForm.guardianName}
                onChange={(e) => setStudentForm({ ...studentForm, guardianName: e.target.value })}
                placeholder="Guardian Name"
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold"
              />
              <input
                value={studentForm.guardianMobile}
                onChange={(e) => setStudentForm({ ...studentForm, guardianMobile: e.target.value })}
                placeholder="Guardian Mobile"
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold"
              />
              <select
                value={studentForm.bloodGroup}
                onChange={(e) => setStudentForm({ ...studentForm, bloodGroup: e.target.value })}
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold"
              >
                {['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'].map((bg) => (
                  <option key={bg} value={bg}>{bg}</option>
                ))}
              </select>
              <button type="submit" className="px-4 py-2 rounded-xl bg-[#0066FF] hover:bg-blue-700 text-white text-xs font-bold">
                + Enroll Student
              </button>
            </form>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-black text-slate-900 dark:text-white">Student Directory</h3>
              <select
                value={classFilter}
                onChange={(e) => setClassFilter(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
              >
                <option value="all">All Classes</option>
                {['6', '7', '8', '9', '10'].map((c) => (
                  <option key={c} value={c}>Class {c}</option>
                ))}
              </select>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/70 text-slate-500 font-bold uppercase text-[11px]">
                  <tr>
                    <th className="px-3 py-2.5">Name / Reg No</th>
                    <th className="px-3 py-2.5">Class & Roll</th>
                    <th className="px-3 py-2.5">Guardian</th>
                    <th className="px-3 py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {students
                    .filter((s) => (classFilter === 'all' || s.classId === classFilter) && (!searchQuery.trim() || s.name.toLowerCase().includes(searchQuery.toLowerCase()) || s.roll.includes(searchQuery)))
                    .map((st) => (
                      <tr key={st.id}>
                        <td className="px-3 py-2.5">
                          <p className="font-bold text-slate-900 dark:text-white">{st.name}</p>
                          <p className="text-[11px] text-slate-500 tabular-nums">{st.registrationNo || st.id}</p>
                        </td>
                        <td className="px-3 py-2.5 font-semibold tabular-nums">
                          Class {st.classId} · Roll {st.roll} · {st.section}
                        </td>
                        <td className="px-3 py-2.5 text-slate-600 dark:text-slate-300 tabular-nums">
                          {st.guardianName || 'Guardian'} · {st.guardianMobile}
                        </td>
                        <td className="px-3 py-2.5 text-right space-x-2">
                          <button
                            type="button"
                            onClick={() => {
                              setCardStudent(st);
                              setCardMode('id');
                            }}
                            className="text-[#0066FF] font-bold hover:underline"
                          >
                            ID Card
                          </button>
                          <button
                            type="button"
                            onClick={() => setCertStudent(st)}
                            className="text-emerald-600 font-bold hover:underline"
                          >
                            Certificate
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              askConfirm('Remove Student', `Delete ${st.name}?`, () => {
                                deleteStudent(st.id);
                                setConfirmState((p) => ({ ...p, open: false }));
                              })
                            }
                            className="text-rose-600 font-bold hover:underline"
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
            <h3 className="text-sm font-black text-slate-900 dark:text-white">Admission Applications ({admissions.length})</h3>
            {admissions.length === 0 ? (
              <EmptyState title="No Admission Applications" subtitle="Online applications will appear here." />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-800/70 text-slate-500 font-bold uppercase text-[11px]">
                    <tr>
                      <th className="px-3 py-2.5">Applicant</th>
                      <th className="px-3 py-2.5">Class</th>
                      <th className="px-3 py-2.5">Status</th>
                      <th className="px-3 py-2.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {admissions.map((adm) => (
                      <tr key={adm.appId}>
                        <td className="px-3 py-2.5">
                          <p className="font-bold text-slate-900 dark:text-white">{adm.studentName}</p>
                          <p className="text-[11px] text-slate-500 tabular-nums">{adm.appId} · {adm.guardianMobile}</p>
                        </td>
                        <td className="px-3 py-2.5 font-semibold">Class {adm.targetClass} · {adm.targetGroup || 'General'}</td>
                        <td className="px-3 py-2.5 font-bold uppercase text-[11px]">
                          {adm.status} {adm.documentVerified ? '· Docs Verified' : ''}
                        </td>
                        <td className="px-3 py-2.5 text-right space-x-2">
                          <button
                            type="button"
                            onClick={() => void updateAdmissionStatus(adm.appId, 'approved', true)}
                            className="text-emerald-600 font-bold hover:underline"
                          >
                            Approve & Enroll
                          </button>
                          <button
                            type="button"
                            onClick={() => void updateAdmissionStatus(adm.appId, 'rejected')}
                            className="text-amber-600 font-bold hover:underline"
                          >
                            Reject
                          </button>
                          <button
                            type="button"
                            onClick={() => void deleteAdmission(adm.appId)}
                            className="text-rose-600 font-bold hover:underline"
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 4. TEACHERS & STAFF */}
      {activeTab === 'staff' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <form onSubmit={handleAddTeacher} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
              <h3 className="text-sm font-black text-slate-900 dark:text-white">Add Faculty Teacher + Login</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input required value={teacherForm.nameBn} onChange={(e) => setTeacherForm({ ...teacherForm, nameBn: e.target.value })} placeholder="Name (Bengali)" className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold" />
                <input value={teacherForm.nameEn} onChange={(e) => setTeacherForm({ ...teacherForm, nameEn: e.target.value })} placeholder="Name (English)" className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold" />
                <input value={teacherForm.designationBn} onChange={(e) => setTeacherForm({ ...teacherForm, designationBn: e.target.value })} placeholder="Designation" className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold" />
                <input value={teacherForm.subjectBn} onChange={(e) => setTeacherForm({ ...teacherForm, subjectBn: e.target.value })} placeholder="Subject" className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold" />
                <input value={teacherForm.phone} onChange={(e) => setTeacherForm({ ...teacherForm, phone: e.target.value })} placeholder="Phone" className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold" />
                <select value={teacherForm.assignedClass} onChange={(e) => setTeacherForm({ ...teacherForm, assignedClass: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold">
                  <option value="">Class Teacher (Optional)</option>
                  {['6', '7', '8', '9', '10'].map((c) => <option key={c} value={c}>Class {c}</option>)}
                </select>
              </div>
              <button type="submit" className="px-4 py-2 rounded-xl bg-[#0066FF] text-white text-xs font-bold">
                + Add Teacher
              </button>
            </form>

            <form onSubmit={handleAddStaff} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
              <h3 className="text-sm font-black text-slate-900 dark:text-white">Add Support / Office Staff</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input required value={staffForm.nameBn} onChange={(e) => setStaffForm({ ...staffForm, nameBn: e.target.value })} placeholder="Name (Bengali)" className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold" />
                <input value={staffForm.nameEn} onChange={(e) => setStaffForm({ ...staffForm, nameEn: e.target.value })} placeholder="Name (English)" className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold" />
                <input value={staffForm.roleTitleEn} onChange={(e) => setStaffForm({ ...staffForm, roleTitleEn: e.target.value, roleTitleBn: e.target.value })} placeholder="Role Title" className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold" />
                <input value={staffForm.department} onChange={(e) => setStaffForm({ ...staffForm, department: e.target.value })} placeholder="Department" className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold" />
                <input value={staffForm.phone} onChange={(e) => setStaffForm({ ...staffForm, phone: e.target.value })} placeholder="Phone" className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold" />
                <input type="number" value={staffForm.monthlySalary} onChange={(e) => setStaffForm({ ...staffForm, monthlySalary: e.target.value })} placeholder="Monthly Salary (BDT)" className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold" />
              </div>
              <button type="submit" className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold">
                + Add Staff Member
              </button>
            </form>
          </div>

          <ClassTeacherAssignmentPanel />

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
              <h3 className="text-sm font-black text-slate-900 dark:text-white mb-3">Teachers Directory ({teachers.length})</h3>
              <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-96 overflow-y-auto">
                {teachers.map((tc, idx) => (
                  <div key={tc.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <p className="font-bold text-slate-900 dark:text-white truncate">{t(tc.name)}</p>
                      <p className="text-[11px] text-slate-500 truncate">{t(tc.designation)} · {t(tc.subject)} {tc.assignedClass ? `· Class ${tc.assignedClass}` : ''}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button type="button" onClick={() => setCardTeacher({ teacher: tc, index: idx })} className="text-[#0066FF] font-bold hover:underline">
                        ID Card
                      </button>
                      <button
                        type="button"
                        onClick={() => askConfirm('Delete Teacher', `Remove ${t(tc.name)}?`, () => { deleteTeacher(tc.id); setConfirmState((p) => ({ ...p, open: false })); })}
                        className="text-rose-600 font-bold hover:underline"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
              <h3 className="text-sm font-black text-slate-900 dark:text-white mb-3">Non-Teaching Staff ({staffMembers.length})</h3>
              <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-96 overflow-y-auto">
                {staffMembers.map((st) => (
                  <div key={st.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <p className="font-bold text-slate-900 dark:text-white truncate">{t(st.name)}</p>
                      <p className="text-[11px] text-slate-500 truncate tabular-nums">
                        {st.staffCode} · {t(st.roleTitle)} · ৳{st.monthlySalary.toLocaleString()}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => askConfirm('Remove Staff', `Delete ${t(st.name)}?`, () => { deleteStaffMember(st.id); setConfirmState((p) => ({ ...p, open: false })); })}
                      className="text-rose-600 font-bold hover:underline shrink-0"
                    >
                      Delete
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 5. ACADEMICS, SESSIONS, CLASSES & SUBJECTS */}
      {activeTab === 'academics' && (
        <div className="space-y-5">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
            <h2 className="text-base font-black text-slate-900 dark:text-white">Academic Sessions Management</h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void saveAcademicSession({
                  id: `sess-${sessionForm.name.replace(/[^a-zA-Z0-9]/g, '')}`,
                  name: sessionForm.name,
                  startDate: sessionForm.startDate,
                  endDate: sessionForm.endDate,
                  isCurrent: false,
                  status: sessionForm.status,
                  isPublic: true,
                });
                notify(true, 'Academic session saved');
              }}
              className="grid grid-cols-1 sm:grid-cols-5 gap-2.5"
            >
              <input required value={sessionForm.name} onChange={(e) => setSessionForm({ ...sessionForm, name: e.target.value })} placeholder="Session (e.g. 2027)" className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold" />
              <input type="date" value={sessionForm.startDate} onChange={(e) => setSessionForm({ ...sessionForm, startDate: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold" />
              <input type="date" value={sessionForm.endDate} onChange={(e) => setSessionForm({ ...sessionForm, endDate: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold" />
              <select value={sessionForm.status} onChange={(e) => setSessionForm({ ...sessionForm, status: e.target.value as AcademicSession['status'] })} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold">
                <option value="upcoming">Upcoming</option>
                <option value="active">Active</option>
                <option value="archived">Archived</option>
              </select>
              <button type="submit" className="px-4 py-2 rounded-xl bg-[#0066FF] text-white text-xs font-bold">+ Add Session</button>
            </form>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {academicSessions.map((sess) => (
                <div key={sess.id} className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2 text-xs">
                  <div>
                    <p className="font-black text-slate-900 dark:text-white">Session {sess.name}</p>
                    <p className="text-[11px] text-slate-500 tabular-nums">{sess.startDate} → {sess.endDate} · {sess.status}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    {!sess.isCurrent ? (
                      <button type="button" onClick={() => void setCurrentAcademicSession(sess.id)} className="text-[#0066FF] font-bold hover:underline">
                        Set Active
                      </button>
                    ) : (
                      <span className="text-emerald-600 font-black">CURRENT</span>
                    )}
                    <button type="button" onClick={() => deleteAcademicSession(sess.id)} className="text-rose-600 font-bold hover:underline">Del</button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-black text-slate-900 dark:text-white">NCTB Subjects & Class Routines ({subjects.length} Subjects)</h3>
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => { syncNctbSubjects(); notify(true, 'NCTB curriculum subjects synchronized'); }} className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold">
                  Sync Official NCTB Subjects
                </button>
                <button type="button" onClick={() => { resetClassRoutines(); notify(true, 'Routines reset to default'); }} className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold">
                  Reset Default Routines ({classRoutines.length})
                </button>
              </div>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!subjectForm.nameEn && !subjectForm.nameBn) return;
                addSubject({
                  id: `sub-${subjectForm.classId}-${subjectForm.code || Date.now()}`,
                  code: subjectForm.code || '101',
                  name: { bn: subjectForm.nameBn || subjectForm.nameEn, en: subjectForm.nameEn || subjectForm.nameBn },
                  classId: subjectForm.classId,
                  totalMarks: Number(subjectForm.totalMarks) || 100,
                });
                setSubjectForm({ ...subjectForm, code: '', nameBn: '', nameEn: '' });
                notify(true, 'Subject added');
              }}
              className="grid grid-cols-1 sm:grid-cols-5 gap-2.5"
            >
              <input value={subjectForm.code} onChange={(e) => setSubjectForm({ ...subjectForm, code: e.target.value })} placeholder="Code (e.g. 109)" className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold" />
              <input value={subjectForm.nameBn} onChange={(e) => setSubjectForm({ ...subjectForm, nameBn: e.target.value })} placeholder="Subject (Bengali)" className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold" />
              <input value={subjectForm.nameEn} onChange={(e) => setSubjectForm({ ...subjectForm, nameEn: e.target.value })} placeholder="Subject (English)" className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold" />
              <select value={subjectForm.classId} onChange={(e) => setSubjectForm({ ...subjectForm, classId: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold">
                {['6', '7', '8', '9', '10'].map((c) => <option key={c} value={c}>Class {c}</option>)}
              </select>
              <button type="submit" className="px-4 py-2 rounded-xl bg-[#0066FF] text-white text-xs font-bold">+ Add Subject</button>
            </form>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-72 overflow-y-auto">
              {subjects.map((sub) => (
                <div key={sub.id} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
                  <span className="truncate font-semibold">
                    Class {sub.classId} · {sub.code} · {t(sub.name)}
                  </span>
                  <button type="button" onClick={() => deleteSubject(sub.id)} className="text-rose-600 font-bold ml-2">✕</button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 6. EXAMS & RESULTS */}
      {activeTab === 'exams' && (
        <div className="space-y-5">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-black text-slate-900 dark:text-white">Examination Schedules ({examRoutines.length})</h2>
              <button
                type="button"
                onClick={() => void approveExamRoutinesBatch(examRoutines.map((r) => r.id), 'approved')}
                className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold"
              >
                Approve All Schedules
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!examForm.subject.trim()) return;
                addExamRoutine({
                  id: `exr-${Date.now().toString(36)}`,
                  ...examForm,
                  approvalStatus: 'approved',
                  isPublic: true,
                });
                setExamForm({ ...examForm, subject: '' });
                notify(true, 'Exam routine added');
              }}
              className="grid grid-cols-1 sm:grid-cols-6 gap-2.5"
            >
              <select value={examForm.examTerm} onChange={(e) => setExamForm({ ...examForm, examTerm: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold">
                {EXAM_TERMS.map((tm) => <option key={tm.id} value={tm.id}>{tm.en}</option>)}
              </select>
              <select value={examForm.classId} onChange={(e) => setExamForm({ ...examForm, classId: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold">
                {['6', '7', '8', '9', '10'].map((c) => <option key={c} value={c}>Class {c}</option>)}
              </select>
              <input required value={examForm.subject} onChange={(e) => setExamForm({ ...examForm, subject: e.target.value })} placeholder="Subject Name" className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold" />
              <input type="date" value={examForm.date} onChange={(e) => setExamForm({ ...examForm, date: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold" />
              <input value={examForm.time} onChange={(e) => setExamForm({ ...examForm, time: e.target.value })} placeholder="Time" className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold" />
              <button type="submit" className="px-4 py-2 rounded-xl bg-[#0066FF] text-white text-xs font-bold">+ Schedule</button>
            </form>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/70 text-slate-500 font-bold uppercase text-[11px]">
                  <tr>
                    <th className="px-3 py-2.5">Term & Class</th>
                    <th className="px-3 py-2.5">Subject</th>
                    <th className="px-3 py-2.5">Date & Time</th>
                    <th className="px-3 py-2.5">Approval</th>
                    <th className="px-3 py-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {examRoutines.map((r) => (
                    <tr key={r.id}>
                      <td className="px-3 py-2.5 font-semibold">{r.examTerm} · Class {r.classId}</td>
                      <td className="px-3 py-2.5 font-bold">{r.subject}</td>
                      <td className="px-3 py-2.5 tabular-nums">{r.date} · {r.time}</td>
                      <td className="px-3 py-2.5 font-bold uppercase text-[11px]">{r.approvalStatus || 'approved'}</td>
                      <td className="px-3 py-2.5 text-right space-x-2">
                        <button type="button" onClick={() => void approveExamRoutinesBatch([r.id], 'approved')} className="text-emerald-600 font-bold hover:underline">Approve</button>
                        <button type="button" onClick={() => deleteExamRoutine(r.id)} className="text-rose-600 font-bold hover:underline">Delete</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-black text-slate-900 dark:text-white">Result Approval Queue ({examMarks.length} Entries)</h3>
              <div className="flex gap-2">
                {['6', '7', '8', '9', '10'].map((cls) => {
                  const hasPending = examMarks.some((m) => m.classId === cls && m.approvalStatus === 'pending');
                  if (!hasPending) return null;
                  return (
                    <button
                      key={cls}
                      type="button"
                      onClick={() => void approveExamMarksBatch(cls, EXAM_TERMS[0]?.id || 'Half-Yearly Exam 2026', 'approved')}
                      className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold"
                    >
                      Approve Class {cls}
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="overflow-x-auto max-h-80">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/70 text-slate-500 font-bold uppercase text-[11px]">
                  <tr>
                    <th className="px-3 py-2">Student</th>
                    <th className="px-3 py-2">Subject & Term</th>
                    <th className="px-3 py-2">Marks / Grade</th>
                    <th className="px-3 py-2">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {examMarks.slice(0, 40).map((m: ExamMark) => (
                    <tr key={m.id}>
                      <td className="px-3 py-2 font-bold">{m.studentName} (C{m.classId}-R{m.roll})</td>
                      <td className="px-3 py-2">{m.subject} · {m.examTerm}</td>
                      <td className="px-3 py-2 font-bold tabular-nums">{m.obtainedMarks}/{m.totalMarks} ({m.grade})</td>
                      <td className="px-3 py-2 uppercase text-[11px] font-bold">{m.approvalStatus || 'approved'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 7. DOCUMENTS: ID CARDS, REG CARDS, ADMIT CARDS, CERTIFICATES */}
      {activeTab === 'documents' && (
        <div className="space-y-5">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-black text-slate-900 dark:text-white">Student ID, Registration & Admit Cards</h2>
                <p className="text-xs text-slate-500">Authorize examination admit cards and print official ID or registration cards.</p>
              </div>
              <div className="flex items-center gap-2">
                <select value={admitTerm} onChange={(e) => setAdmitTerm(e.target.value)} className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold">
                  {EXAM_TERMS.map((tm) => <option key={tm.id} value={tm.id}>{tm.en}</option>)}
                </select>
                <button
                  type="button"
                  onClick={() => {
                    toggleAdmitCardApproval(students.map((s) => s.id), true, admitTerm);
                    notify(true, 'Authorized admit cards for all enrolled students');
                  }}
                  className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold"
                >
                  Approve All Admit Cards
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 max-h-80 overflow-y-auto">
              {students.map((st) => (
                <div key={st.id} className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-2 text-xs">
                  <div>
                    <p className="font-bold text-slate-900 dark:text-white">{st.name}</p>
                    <p className="text-[11px] text-slate-500 tabular-nums">Class {st.classId} · Roll {st.roll} · Reg: {st.registrationNo}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button type="button" onClick={() => { setCardStudent(st); setCardMode('id'); }} className="text-[#0066FF] font-bold hover:underline">ID Card</button>
                    <button type="button" onClick={() => { setCardStudent(st); setCardMode('reg'); }} className="text-violet-600 font-bold hover:underline">Reg Card</button>
                    <button type="button" onClick={() => { setCardStudent(st); setCardMode('admit'); }} className="text-emerald-600 font-bold hover:underline">Admit Card</button>
                    <button
                      type="button"
                      onClick={() => toggleAdmitCardApproval([st.id], !st.admitCardApproved, admitTerm)}
                      className={`ml-auto font-bold ${st.admitCardApproved ? 'text-emerald-600' : 'text-amber-600'}`}
                    >
                      {st.admitCardApproved ? 'Admit Approved' : 'Authorize Admit'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
            <h3 className="text-sm font-black text-slate-900 dark:text-white">Issue & Manage Official Certificates</h3>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!certForm.studentId) return;
                const issued = await issueCertificate(certForm);
                if (issued) {
                  notify(true, `Certificate ${issued.certificateNo} issued`);
                  setCertForm({ ...certForm, remarks: '' });
                }
              }}
              className="grid grid-cols-1 sm:grid-cols-4 gap-2.5"
            >
              <select required value={certForm.studentId} onChange={(e) => setCertForm({ ...certForm, studentId: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold">
                <option value="">Select Student...</option>
                {students.map((s) => <option key={s.id} value={s.id}>{s.name} (C{s.classId}-R{s.roll})</option>)}
              </select>
              <select value={certForm.type} onChange={(e) => setCertForm({ ...certForm, type: e.target.value as 'Transfer' | 'Character' | 'Testimonial' | 'Bonafide' })} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold">
                <option value="Bonafide">Bonafide / Studentship</option>
                <option value="Character">Character Certificate</option>
                <option value="Testimonial">Testimonial</option>
                <option value="Transfer">Transfer Certificate (TC)</option>
              </select>
              <input value={certForm.remarks} onChange={(e) => setCertForm({ ...certForm, remarks: e.target.value })} placeholder="Remarks (optional)" className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold" />
              <button type="submit" className="px-4 py-2 rounded-xl bg-[#0066FF] text-white text-xs font-bold">Issue Certificate</button>
            </form>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/70 text-slate-500 font-bold uppercase text-[11px]">
                  <tr>
                    <th className="px-3 py-2">Cert No & Type</th>
                    <th className="px-3 py-2">Student</th>
                    <th className="px-3 py-2">Issued Date</th>
                    <th className="px-3 py-2">Status</th>
                    <th className="px-3 py-2 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {certificates.map((c) => (
                    <tr key={c.id}>
                      <td className="px-3 py-2 font-bold tabular-nums">{c.certificateNo} · {c.type}</td>
                      <td className="px-3 py-2">{c.studentName} (C{c.classId}-R{c.roll})</td>
                      <td className="px-3 py-2 tabular-nums">{c.issueDate}</td>
                      <td className="px-3 py-2 uppercase text-[11px] font-bold">{c.status}</td>
                      <td className="px-3 py-2 text-right space-x-2">
                        <button
                          type="button"
                          onClick={() => {
                            const found = students.find((s) => s.id === c.studentId);
                            if (found) setCertStudent(found);
                          }}
                          className="text-[#0066FF] font-bold hover:underline"
                        >
                          Print
                        </button>
                        {c.status === 'issued' && (
                          <button type="button" onClick={() => void revokeCertificate(c.id)} className="text-amber-600 font-bold hover:underline">
                            Revoke
                          </button>
                        )}
                        <button type="button" onClick={() => deleteCertificate(c.id)} className="text-rose-600 font-bold hover:underline">
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 8. FINANCE & FEE STRUCTURES */}
      {activeTab === 'finance' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
              <p className="text-xs font-bold text-slate-500">Total Revenue Collected</p>
              <p className="text-2xl font-black text-emerald-600 tabular-nums mt-1">৳ {stats.totalCollected.toLocaleString()}</p>
            </div>
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
              <p className="text-xs font-bold text-slate-500">Outstanding Dues</p>
              <p className="text-2xl font-black text-amber-600 tabular-nums mt-1">৳ {stats.pendingAmount.toLocaleString()}</p>
            </div>
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
              <p className="text-xs font-bold text-slate-500">Expenses & Payroll</p>
              <p className="text-2xl font-black text-rose-600 tabular-nums mt-1">৳ {stats.totalExpenses.toLocaleString()}</p>
            </div>
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
              <p className="text-xs font-bold text-slate-500">Net Surplus</p>
              <p className="text-2xl font-black text-slate-900 dark:text-white tabular-nums mt-1">
                ৳ {(stats.totalCollected - stats.totalExpenses).toLocaleString()}
              </p>
            </div>
          </div>

          <FinancialBarChart
            title="Class-Wise Fee Collection vs Pending Dues"
            primaryLabel="Collected"
            secondaryLabel="Pending"
            items={classDistributionBars}
          />

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
            <h3 className="text-sm font-black text-slate-900 dark:text-white">Standardized Fee Structures</h3>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!feeStructForm.title.trim()) return;
                void addFeeStructure({
                  id: `fs-${Date.now().toString(36)}`,
                  classId: feeStructForm.classId,
                  title: feeStructForm.title.trim(),
                  category: feeStructForm.category,
                  amount: Number(feeStructForm.amount) || 500,
                  frequency: feeStructForm.frequency,
                  isActive: true,
                  isPublic: true,
                });
                setFeeStructForm({ ...feeStructForm, title: '' });
                notify(true, 'Fee structure added');
              }}
              className="grid grid-cols-1 sm:grid-cols-6 gap-2.5"
            >
              <select value={feeStructForm.classId} onChange={(e) => setFeeStructForm({ ...feeStructForm, classId: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold">
                <option value="all">All Classes</option>
                {['6', '7', '8', '9', '10'].map((c) => <option key={c} value={c}>Class {c}</option>)}
              </select>
              <input required value={feeStructForm.title} onChange={(e) => setFeeStructForm({ ...feeStructForm, title: e.target.value })} placeholder="Fee Title" className="sm:col-span-2 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold" />
              <select value={feeStructForm.category} onChange={(e) => setFeeStructForm({ ...feeStructForm, category: e.target.value as FeeCategory })} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold">
                {['Tuition', 'Exam', 'Admission', 'Library', 'Lab', 'Sports', 'Other'].map((cat) => <option key={cat} value={cat}>{cat}</option>)}
              </select>
              <input type="number" value={feeStructForm.amount} onChange={(e) => setFeeStructForm({ ...feeStructForm, amount: e.target.value })} placeholder="Amount" className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold" />
              <button type="submit" className="px-4 py-2 rounded-xl bg-[#0066FF] text-white text-xs font-bold">+ Add Structure</button>
            </form>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-bold text-slate-600 dark:text-slate-300">Generate Class Invoices:</span>
              <input value={applyBillingMonth} onChange={(e) => setApplyBillingMonth(e.target.value)} placeholder="Month (YYYY-MM)" className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
              <input type="date" value={applyDueDate} onChange={(e) => setApplyDueDate(e.target.value)} className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {feeStructures.map((fs) => (
                <div key={fs.id} className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 text-xs">
                  <div>
                    <p className="font-bold text-slate-900 dark:text-white">{fs.title}</p>
                    <p className="text-[11px] text-slate-500 tabular-nums">
                      Class {fs.classId} · {fs.category} · ৳{fs.amount} · {fs.frequency}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={async () => {
                        const cnt = await applyFeeStructureToClass(fs.id, applyBillingMonth, applyDueDate);
                        notify(
                          true,
                          cnt > 0
                            ? `Generated ${cnt} student invoices`
                            : 'All students already have an invoice for this month'
                        );
                      }}
                      className="text-emerald-600 font-bold hover:underline"
                    >
                      Generate Bills
                    </button>
                    <button type="button" onClick={() => void toggleFeeStructure(fs.id, !fs.isActive)} className="text-[#0066FF] font-bold hover:underline">
                      {fs.isActive ? 'Disable' : 'Enable'}
                    </button>
                    <button type="button" onClick={() => deleteFeeStructure(fs.id)} className="text-rose-600 font-bold hover:underline">Del</button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
            <h3 className="text-sm font-black text-slate-900 dark:text-white">Student Fee Ledger ({feeRecords.length})</h3>
            {payDraft && (
              <div className="p-3.5 rounded-xl bg-blue-50/70 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 flex flex-wrap items-center gap-2 text-xs">
                <input type="number" value={payDraft.amount} onChange={(e) => setPayDraft({ ...payDraft, amount: e.target.value })} placeholder="Paid BDT" className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 w-28" />
                <input type="number" value={payDraft.discount} onChange={(e) => setPayDraft({ ...payDraft, discount: e.target.value })} placeholder="Discount" className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 w-24" />
                <select value={payDraft.method} onChange={(e) => setPayDraft({ ...payDraft, method: e.target.value as PaymentMethod })} className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900">
                  {['Cash', 'bKash', 'Nagad', 'Bank', 'Online'].map((pm) => <option key={pm} value={pm}>{pm}</option>)}
                </select>
                <input value={payDraft.txRef} onChange={(e) => setPayDraft({ ...payDraft, txRef: e.target.value })} placeholder="bKash/Bank Tx Ref" className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900" />
                <button
                  type="button"
                  onClick={async () => {
                    await updateFeePayment(payDraft.feeId, Number(payDraft.amount) || 0, payDraft.method, undefined, {
                      discountAmount: Number(payDraft.discount) || 0,
                      transactionRef: payDraft.txRef,
                      verificationStatus: 'verified',
                    });
                    setPayDraft(null);
                    notify(true, 'Payment recorded & receipt updated');
                  }}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-bold"
                >
                  Save Payment
                </button>
                <button type="button" onClick={() => setPayDraft(null)} className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-slate-600 font-bold">Cancel</button>
              </div>
            )}
            <div className="overflow-x-auto max-h-96">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/70 text-slate-500 font-bold uppercase text-[11px]">
                  <tr>
                    <th className="px-3 py-2">Student & Fee</th>
                    <th className="px-3 py-2">Amount / Paid</th>
                    <th className="px-3 py-2">Status & Verification</th>
                    <th className="px-3 py-2 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {feeRecords.slice(0, 60).map((f) => (
                    <tr key={f.id}>
                      <td className="px-3 py-2">
                        <p className="font-bold text-slate-900 dark:text-white">{f.studentName} (C{f.classId}-R{f.roll})</p>
                        <p className="text-[11px] text-slate-500">{f.title} · {f.paymentMethod || 'Unpaid'} {f.transactionRef ? `· ${f.transactionRef}` : ''}</p>
                      </td>
                      <td className="px-3 py-2 font-bold tabular-nums">
                        ৳{f.paidAmount} / ৳{f.amount} {f.discountAmount ? `(Disc: ৳${f.discountAmount})` : ''}
                      </td>
                      <td className="px-3 py-2 uppercase text-[11px] font-bold">
                        {f.status} {f.verificationStatus ? `· ${f.verificationStatus}` : ''}
                      </td>
                      <td className="px-3 py-2 text-right space-x-2">
                        <button
                          type="button"
                          onClick={() =>
                            setPayDraft({
                              feeId: f.id,
                              amount: String(f.amount - (f.discountAmount || 0)),
                              method: f.paymentMethod || 'Cash',
                              txRef: f.transactionRef || '',
                              discount: String(f.discountAmount || 0),
                            })
                          }
                          className="text-[#0066FF] font-bold hover:underline"
                        >
                          Collect
                        </button>
                        {f.verificationStatus === 'pending' && f.paidAmount > 0 && (
                          <button type="button" onClick={() => void verifyFeePayment(f.id, 'verified')} className="text-emerald-600 font-bold hover:underline">
                            Verify
                          </button>
                        )}
                        <button type="button" onClick={() => setReceiptFee(f)} className="text-violet-600 font-bold hover:underline">Receipt</button>
                        <button type="button" onClick={() => void markFeeWaived(f.id)} className="text-amber-600 font-bold hover:underline">Waive</button>
                        <button type="button" onClick={() => deleteFeeRecord(f.id)} className="text-rose-600 font-bold hover:underline">Del</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 9. NOTICES, BROADCASTS, PARENT LINKS & MESSAGES */}
      {activeTab === 'communications' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!noticeForm.titleBn && !noticeForm.titleEn) return;
                addNotice({
                  id: `nt-${Date.now().toString(36)}`,
                  title: { bn: noticeForm.titleBn || noticeForm.titleEn, en: noticeForm.titleEn || noticeForm.titleBn },
                  description: { bn: noticeForm.descBn || noticeForm.descEn || 'বিস্তারিত', en: noticeForm.descEn || noticeForm.descBn || 'Details' },
                  category: noticeForm.category,
                  date: getDhakaTodayISO(),
                });
                setNoticeForm({ titleBn: '', titleEn: '', category: 'General', descBn: '', descEn: '' });
                notify(true, 'Official school notice published');
              }}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3"
            >
              <h3 className="text-sm font-black text-slate-900 dark:text-white">Publish Public School Notice</h3>
              <input required value={noticeForm.titleBn} onChange={(e) => setNoticeForm({ ...noticeForm, titleBn: e.target.value })} placeholder="Notice Title (Bengali)" className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold" />
              <input value={noticeForm.titleEn} onChange={(e) => setNoticeForm({ ...noticeForm, titleEn: e.target.value })} placeholder="Notice Title (English)" className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold" />
              <textarea rows={2} value={noticeForm.descBn} onChange={(e) => setNoticeForm({ ...noticeForm, descBn: e.target.value })} placeholder="Details..." className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold" />
              <button type="submit" className="px-4 py-2 rounded-xl bg-[#0066FF] text-white text-xs font-bold">Publish Notice</button>
            </form>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!broadcastForm.title.trim()) return;
                await addPortalNotification({
                  id: `pn-${Date.now().toString(36)}`,
                  title: broadcastForm.title.trim(),
                  message: broadcastForm.message.trim() || broadcastForm.title.trim(),
                  targetRole: broadcastForm.targetRole,
                  classId: broadcastForm.classId,
                  priority: broadcastForm.priority,
                  senderName: user?.name || 'Super Admin',
                  createdDate: getDhakaTodayISO(),
                });
                setBroadcastForm({ ...broadcastForm, title: '', message: '' });
                notify(true, 'Portal notification sent');
              }}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3"
            >
              <h3 className="text-sm font-black text-slate-900 dark:text-white">Role & Class Broadcast Alert</h3>
              <div className="grid grid-cols-2 gap-2">
                <select value={broadcastForm.targetRole} onChange={(e) => setBroadcastForm({ ...broadcastForm, targetRole: e.target.value as typeof broadcastForm.targetRole })} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold">
                  <option value="all">All Roles</option>
                  <option value="student">Students</option>
                  <option value="parent">Guardians</option>
                  <option value="teacher">Teachers</option>
                  <option value="headmaster">Headmaster</option>
                  <option value="accountant">Accountant</option>
                </select>
                <select value={broadcastForm.priority} onChange={(e) => setBroadcastForm({ ...broadcastForm, priority: e.target.value as 'normal' | 'urgent' })} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold">
                  <option value="normal">Normal Priority</option>
                  <option value="urgent">Urgent Alert</option>
                </select>
              </div>
              <input required value={broadcastForm.title} onChange={(e) => setBroadcastForm({ ...broadcastForm, title: e.target.value })} placeholder="Broadcast Title" className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold" />
              <textarea rows={2} value={broadcastForm.message} onChange={(e) => setBroadcastForm({ ...broadcastForm, message: e.target.value })} placeholder="Message..." className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold" />
              <button type="submit" className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold">Send Broadcast</button>
            </form>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-2.5">
              <h3 className="text-sm font-black text-slate-900 dark:text-white">Guardian-Student Link Verification ({parentLinks.length})</h3>
              {parentLinks.length === 0 ? (
                <p className="text-xs text-slate-400">No pending guardian verification requests.</p>
              ) : (
                parentLinks.map((pl) => (
                  <div key={pl.id} className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
                    <div>
                      <p className="font-bold">{pl.parentName} ({pl.relationship})</p>
                      <p className="text-[11px] text-slate-500">Child: Class {pl.classId} Roll {pl.roll} · {pl.status}</p>
                    </div>
                    <div className="space-x-2">
                      {pl.status === 'pending' && (
                        <>
                          <button type="button" onClick={() => void reviewParentStudentLink(pl.id, 'approved')} className="text-emerald-600 font-bold hover:underline">Approve</button>
                          <button type="button" onClick={() => void reviewParentStudentLink(pl.id, 'rejected')} className="text-rose-600 font-bold hover:underline">Reject</button>
                        </>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-2.5">
              <h3 className="text-sm font-black text-slate-900 dark:text-white">Public Contact Inbox ({contactMessages.length})</h3>
              {contactMessages.slice(0, 8).map((msg) => (
                <div key={msg.id} className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 text-xs flex items-start justify-between gap-2">
                  <div>
                    <p className="font-bold">{msg.name} · {msg.mobile} ({msg.status})</p>
                    <p className="text-slate-600 dark:text-slate-300 mt-0.5">{msg.message}</p>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    {msg.status === 'unread' && (
                      <button type="button" onClick={() => void markContactMessageRead(msg.id)} className="text-[#0066FF] font-bold">Read</button>
                    )}
                    <button type="button" onClick={() => void deleteContactMessage(msg.id)} className="text-rose-600 font-bold">Del</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 10. SYSTEM LOGS & BACKUP */}
      {activeTab === 'logs' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-black text-slate-900 dark:text-white">Immutable System Activity Logs</h2>
              <p className="text-xs text-slate-500">Security audit trail across admissions, results, fees, roles, and settings.</p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() =>
                  exportCsv(
                    `audit_logs_${getDhakaTodayISO()}.csv`,
                    ['Date', 'Actor', 'Role', 'Action', 'Collection', 'Summary'],
                    auditLogs.map((l) => [
                      l.createdDate,
                      l.actorName,
                      l.actorRole || '',
                      l.action,
                      l.targetCollection,
                      l.summary,
                    ])
                  )
                }
                className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold"
              >
                Export CSV
              </button>
              <button type="button" onClick={exportDatabase} className="px-3 py-1.5 rounded-xl bg-[#0066FF] text-white text-xs font-bold">
                Full JSON Backup
              </button>
            </div>
          </div>
          <div className="overflow-x-auto max-h-[500px]">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/70 text-slate-500 font-bold uppercase text-[11px]">
                <tr>
                  <th className="px-3 py-2.5">Date</th>
                  <th className="px-3 py-2.5">Actor</th>
                  <th className="px-3 py-2.5">Action</th>
                  <th className="px-3 py-2.5">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {auditLogs.map((l) => (
                  <tr key={l.id}>
                    <td className="px-3 py-2.5 tabular-nums whitespace-nowrap">{l.createdDate}</td>
                    <td className="px-3 py-2.5 font-semibold">{l.actorName} ({l.actorRole})</td>
                    <td className="px-3 py-2.5 font-bold text-[#0066FF]">{l.action}</td>
                    <td className="px-3 py-2.5 text-slate-600 dark:text-slate-300">{l.summary}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 11. SCHOOL SETTINGS */}
      {activeTab === 'settings' && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const ok = await updateSettings(settingsDraft);
            notify(ok, ok ? 'School settings updated & synced' : 'Saved locally (cloud sync failed)');
          }}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4"
        >
          <h2 className="text-base font-black text-slate-900 dark:text-white">School Branding & System Configuration</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <label className="font-bold text-slate-600 dark:text-slate-300 block mb-1">School Name (Bengali)</label>
              <input value={settingsDraft.name.bn} onChange={(e) => setSettingsDraft({ ...settingsDraft, name: { ...settingsDraft.name, bn: e.target.value } })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-semibold" />
            </div>
            <div>
              <label className="font-bold text-slate-600 dark:text-slate-300 block mb-1">School Name (English)</label>
              <input value={settingsDraft.name.en} onChange={(e) => setSettingsDraft({ ...settingsDraft, name: { ...settingsDraft.name, en: e.target.value } })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-semibold" />
            </div>
            <div>
              <label className="font-bold text-slate-600 dark:text-slate-300 block mb-1">EIIN</label>
              <input value={settingsDraft.eiin} onChange={(e) => setSettingsDraft({ ...settingsDraft, eiin: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-semibold" />
            </div>
            <div>
              <label className="font-bold text-slate-600 dark:text-slate-300 block mb-1">Official Phone</label>
              <input value={settingsDraft.phone} onChange={(e) => setSettingsDraft({ ...settingsDraft, phone: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-semibold" />
            </div>
            <div>
              <label className="font-bold text-slate-600 dark:text-slate-300 block mb-1">Head Teacher Name (EN)</label>
              <input value={settingsDraft.headTeacherName?.en || ''} onChange={(e) => setSettingsDraft({ ...settingsDraft, headTeacherName: { bn: settingsDraft.headTeacherName?.bn || e.target.value, en: e.target.value } })} className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-semibold" />
            </div>
            <div>
              <label className="font-bold text-slate-600 dark:text-slate-300 block mb-1">Campus Banner Photo</label>
              <input
                type="file"
                accept="image/*"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    const dataUrl = await compressImageFile(file, 1000, 0.78);
                    setSettingsDraft({ ...settingsDraft, schoolPhoto: dataUrl });
                  }
                }}
                className="w-full text-xs"
              />
            </div>
          </div>
          <button type="submit" className="px-5 py-2.5 rounded-xl bg-[#0066FF] hover:bg-blue-700 text-white text-xs font-bold">
            Save Settings
          </button>
        </form>
      )}

      {/* 12. EMBEDDED TEACHER WORKSPACE */}
      {activeTab === 'teacher-mode' && (
        <React.Suspense fallback={<div className="p-8 text-center text-xs font-bold">Loading Teacher Workspace...</div>}>
          <TeacherPortal embedded />
        </React.Suspense>
      )}

      {/* Modals */}
      {cardStudent && (
        <StudentIdAdmitCard
          open={Boolean(cardStudent)}
          onClose={() => setCardStudent(null)}
          studentName={cardStudent.name}
          classId={cardStudent.classId}
          roll={cardStudent.roll}
          section={cardStudent.section}
          guardianMobile={cardStudent.guardianMobile}
          guardianName={cardStudent.guardianName}
          photoUrl={cardStudent.photo}
          registrationDate={cardStudent.registrationDate}
          session={cardStudent.session}
          cardIssueDate={cardStudent.cardIssueDate}
          cardValidUpto={cardStudent.cardValidUpto}
          initialMode={cardMode}
          rosterStudents={students}
        />
      )}

      {cardTeacher && (
        <TeacherIdCardModal
          open={Boolean(cardTeacher)}
          onClose={() => setCardTeacher(null)}
          teacher={cardTeacher.teacher}
          teacherIndex={cardTeacher.index}
          allTeachers={teachers}
          onSaveProfile={(updates) => {
            updateTeacher({
              ...cardTeacher.teacher,
              teacherCode: updates.teacherCode,
              phone: updates.phone,
              bloodGroup: updates.bloodGroup,
              cardIssueDate: updates.issueDate,
              cardValidUpto: updates.validUpto,
              ...(updates.photo ? { photo: updates.photo } : {}),
            });
          }}
        />
      )}

      {certStudent && (
        <StudentCertificateModal
          open={Boolean(certStudent)}
          onClose={() => setCertStudent(null)}
          studentName={certStudent.name}
          classId={certStudent.classId}
          roll={certStudent.roll}
          section={certStudent.section}
        />
      )}

      <FeeReceiptModal fee={receiptFee} onClose={() => setReceiptFee(null)} />

      <ConfirmDialog
        open={confirmState.open}
        title={confirmState.title}
        message={confirmState.message}
        onConfirm={confirmState.onConfirm}
        onCancel={() => setConfirmState((p) => ({ ...p, open: false }))}
      />
    </ErpShell>
  );
};
