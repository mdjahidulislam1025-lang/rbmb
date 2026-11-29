import * as React from 'react';
import {
  LayoutDashboard,
  ClipboardCheck,
  Calendar,
  BookOpen,
  FileCheck2,
  UserCheck,
  Bell,
  Award,
  Wallet,
  Download,
  CheckCircle2,
  XCircle,
  Plus,
  Trash2,
  ShieldAlert,
  Printer,
  Users,
  GraduationCap,
  Clock,
  FileText,
} from 'lucide-react';
import { useApp } from '../../App';
import { ErpShell, ErpNavItem, EmptyState } from './ErpShell';
import { AcademicOverviewChart, GrowthDonutChart } from './ErpCharts';
import { SchoolCalendarWidget } from './SchoolCalendarWidget';
import { ClassTeacherAssignmentPanel } from '../ClassTeacherAssignmentPanel';
import { StudentCertificateModal } from '../StudentCertificateModal';
import {
  CertificateType,
  DisciplinaryRecord,
  StaffMember,
  TeacherAttendanceRecord,
} from '../../types';
import { getDhakaTodayISO, getDhakaNoticeStamp } from '../../utils/dhakaTime';
import { exportCsv } from '../../utils/exportUtils';
import { calculateOverallGpa } from '../../utils/security';

const { useState, useMemo, useEffect } = React;

type HeadmasterTab =
  | 'overview'
  | 'attendance'
  | 'academics'
  | 'exams'
  | 'admissions'
  | 'notices'
  | 'certificates';

export const HeadmasterPortal: React.FC = () => {
  const {
    lang,
    t,
    user,
    students,
    teachers,
    staffMembers,
    addStaffMember,
    updateStaffMember,
    attendanceRecords,
    studentAttendance,
    teacherAttendance,
    saveTeacherAttendanceBulk,
    examRoutines,
    approveExamRoutinesBatch,
    examMarks,
    approveExamMarksBatch,
    eventsList,
    addEvent,
    deleteEvent,
    holidays,
    addHoliday,
    classRoutines,
    saveClassRoutine,
    admissions,
    updateAdmissionStatus,
    teacherLeaves,
    updateTeacherLeaveStatus,
    disciplinaryRecords,
    addDisciplinaryRecord,
    updateDisciplinaryRecord,
    notices,
    addNotice,
    deleteNotice,
    addPortalNotification,
    certificates,
    issueCertificate,
    revokeCertificate,
    feeRecords,
  } = useApp();

  const todayIso = getDhakaTodayISO();
  const [activeTab, setActiveTab] = useState<HeadmasterTab>('overview');
  const [searchQuery, setSearchQuery] = useState('');
  const [toast, setToast] = useState<string | null>(null);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2800);
  };

  // --- Attendance State ---
  const [attDate, setAttDate] = useState<string>(todayIso);
  const [facultyDraft, setFacultyDraft] = useState<
    Record<string, { status: TeacherAttendanceRecord['status']; checkInTime: string; remarks: string }>
  >({});

  const facultyDirectory = useMemo(() => {
    const tList = teachers.map((tc) => ({
      id: tc.id,
      name: t(tc.name),
      type: 'teacher' as const,
      designation: t(tc.designation),
    }));
    const sList = staffMembers
      .filter((st) => st.status === 'active')
      .map((st) => ({
        id: st.id,
        name: t(st.name),
        type: 'staff' as const,
        designation: t(st.roleTitle),
      }));
    return [...tList, ...sList];
  }, [teachers, staffMembers, t]);

  useEffect(() => {
    const next: Record<
      string,
      { status: TeacherAttendanceRecord['status']; checkInTime: string; remarks: string }
    > = {};
    facultyDirectory.forEach((person) => {
      const existing = teacherAttendance.find(
        (rec) => rec.date === attDate && rec.personId === person.id
      );
      next[person.id] = {
        status: existing?.status || 'present',
        checkInTime: existing?.checkInTime || '09:00 AM',
        remarks: existing?.remarks || '',
      };
    });
    setFacultyDraft(next);
  }, [attDate, facultyDirectory, teacherAttendance]);

  const handleSaveFacultyAttendance = async () => {
    const recs: TeacherAttendanceRecord[] = facultyDirectory.map((person) => {
      const draft = facultyDraft[person.id] || {
        status: 'present' as const,
        checkInTime: '09:00 AM',
        remarks: '',
      };
      return {
        id: `tatt_${attDate}_${person.id}`,
        date: attDate,
        personId: person.id,
        personName: person.name,
        personType: person.type,
        designation: person.designation,
        status: draft.status,
        checkInTime: draft.checkInTime,
        remarks: draft.remarks,
        recordedBy: user?.name || 'Headmaster',
      };
    });
    await saveTeacherAttendanceBulk(recs);
    notify(
      lang === 'bn'
        ? `${recs.length} জন শিক্ষক ও কর্মচারীর হাজিরা সংরক্ষণ করা হয়েছে।`
        : `Saved attendance for ${recs.length} faculty & staff members.`
    );
  };

  // --- Academics State ---
  const [acadSection, setAcadSection] = useState<'calendar' | 'routines' | 'duties' | 'staff' | 'reports'>('calendar');
  const [eventForm, setEventForm] = useState({
    titleBn: '',
    titleEn: '',
    date: todayIso,
    time: '10:00 AM',
    locationBn: 'বিদ্যালয় প্রাঙ্গণ',
    locationEn: 'School Campus',
    category: 'Academic' as 'Cultural' | 'Sports' | 'Science' | 'Academic',
    descBn: '',
    descEn: '',
  });
  const [holidayForm, setHolidayForm] = useState({
    titleBn: '',
    titleEn: '',
    date: todayIso,
    durationBn: '১ দিন',
    durationEn: '1 Day',
    type: 'National' as 'National' | 'Religious' | 'Seasonal' | 'Other',
  });
  const [routineClassId, setRoutineClassId] = useState<'6' | '7' | '8' | '9' | '10'>('9');
  const [routineDayIdx, setRoutineDayIdx] = useState<number>(0);
  const [periodForm, setPeriodForm] = useState({
    time: '10:00 AM',
    subjectBn: '',
    subjectEn: '',
    teacherBn: '',
    teacherEn: '',
  });
  const [staffForm, setStaffForm] = useState({
    nameBn: '',
    nameEn: '',
    roleBn: '',
    roleEn: '',
    department: 'Administration',
    phone: '',
    monthlySalary: 16000,
    joinDate: todayIso,
  });

  // --- Admissions & Discipline State ---
  const [disciplineForm, setDisciplineForm] = useState({
    studentId: students[0]?.id || '',
    incidentDate: todayIso,
    category: 'Conduct' as DisciplinaryRecord['category'],
    severity: 'low' as DisciplinaryRecord['severity'],
    description: '',
    actionTaken: '',
  });

  // --- Notices State ---
  const [noticeForm, setNoticeForm] = useState({
    titleBn: '',
    titleEn: '',
    category: 'General' as 'General' | 'Admission' | 'Exam' | 'Holiday',
    descBn: '',
    descEn: '',
  });
  const [broadcastForm, setBroadcastForm] = useState({
    title: '',
    message: '',
    targetRole: 'all' as 'all' | 'student' | 'parent' | 'teacher' | 'accountant',
    priority: 'normal' as 'normal' | 'urgent',
  });

  // --- Certificates State ---
  const [certForm, setCertForm] = useState({
    studentId: students[0]?.id || '',
    type: 'Character' as CertificateType,
    session: '2026',
    remarks: '',
  });
  const [certModalStudent, setCertModalStudent] = useState<(typeof students)[number] | null>(null);

  // --- Computed Metrics ---
  const pendingMarksGroups = useMemo(() => {
    const map = new Map<
      string,
      { classId: string; examTerm: string; count: number; pendingCount: number; approvedCount: number }
    >();
    examMarks.forEach((m) => {
      const key = `${m.classId}__${m.examTerm}`;
      const cur = map.get(key) || {
        classId: m.classId,
        examTerm: m.examTerm,
        count: 0,
        pendingCount: 0,
        approvedCount: 0,
      };
      cur.count += 1;
      if (m.approvalStatus === 'approved') cur.approvedCount += 1;
      else if (m.approvalStatus !== 'rejected') cur.pendingCount += 1;
      map.set(key, cur);
    });
    return Array.from(map.values());
  }, [examMarks]);

  const pendingExamSchedules = useMemo(
    () => examRoutines.filter((r) => r.approvalStatus === 'pending'),
    [examRoutines]
  );

  const pendingAdmissions = useMemo(
    () => admissions.filter((a) => a.status === 'pending'),
    [admissions]
  );

  const pendingTeacherLeaves = useMemo(
    () => teacherLeaves.filter((l) => l.status === 'pending'),
    [teacherLeaves]
  );

  const totalPendingApprovals =
    pendingExamSchedules.length +
    pendingMarksGroups.filter((g) => g.pendingCount > 0).length +
    pendingAdmissions.length +
    pendingTeacherLeaves.length;

  const studentAttRatePct = useMemo(() => {
    let total = 0;
    let present = 0;
    if (studentAttendance.length > 0) {
      total = studentAttendance.length;
      present = studentAttendance.filter((a) => a.status === 'present' || a.status === 'late').length;
    } else {
      attendanceRecords.forEach((r) => {
        const vals = Object.values(r.records || {});
        total += vals.length;
        present += vals.filter((v) => v === 'present' || v === 'late').length;
      });
    }
    return total > 0 ? Math.round((present / total) * 100) : 92;
  }, [studentAttendance, attendanceRecords]);

  const facultyPresentToday = useMemo(() => {
    const recs = teacherAttendance.filter((r) => r.date === todayIso);
    if (recs.length === 0) return facultyDirectory.length;
    return recs.filter((r) => r.status === 'present' || r.status === 'late').length;
  }, [teacherAttendance, todayIso, facultyDirectory.length]);

  const classPerformance = useMemo(
    () =>
      ['6', '7', '8', '9', '10'].map((cid) => {
        const clsStudents = students.filter((s) => s.classId === cid);
        const clsMarks = examMarks.filter((m) => m.classId === cid);
        const avgPct =
          clsMarks.length > 0
            ? Math.round(
                clsMarks.reduce(
                  (sum, m) => sum + ((m.totalMarks || 100) > 0 ? (m.obtainedMarks / (m.totalMarks || 100)) * 100 : 0),
                  0
                ) / clsMarks.length
              )
            : 0;
        const passRate =
          clsMarks.length > 0
            ? Math.round((clsMarks.filter((m) => m.grade !== 'F').length / clsMarks.length) * 100)
            : 0;
        const clsAttSheets = attendanceRecords.filter((r) => r.classId === cid);
        let attTotal = 0;
        let attPresent = 0;
        clsAttSheets.forEach((s) => {
          const vals = Object.values(s.records || {});
          attTotal += vals.length;
          attPresent += vals.filter((v) => v === 'present' || v === 'late').length;
        });
        const attPct = attTotal > 0 ? Math.round((attPresent / attTotal) * 100) : 0;
        return {
          classId: cid,
          studentCount: clsStudents.length,
          marksCount: clsMarks.length,
          avgPct,
          passRate,
          attPct,
        };
      }),
    [students, examMarks, attendanceRecords]
  );

  const passRateOverall = useMemo(() => {
    if (examMarks.length === 0) return 94;
    return Math.round((examMarks.filter((m) => m.grade !== 'F').length / examMarks.length) * 100);
  }, [examMarks]);

  const feeSummaryReadOnly = useMemo(() => {
    const billed = feeRecords.reduce((s, f) => s + (f.status === 'waived' ? 0 : f.amount), 0);
    const collected = feeRecords.reduce((s, f) => s + f.paidAmount, 0);
    const due = feeRecords.reduce(
      (s, f) => s + (f.status === 'waived' ? 0 : Math.max(0, f.amount - f.paidAmount)),
      0
    );
    const byClass = ['6', '7', '8', '9', '10'].map((cid) => {
      const rows = feeRecords.filter((f) => f.classId === cid);
      return {
        classId: cid,
        billed: rows.reduce((s, f) => s + (f.status === 'waived' ? 0 : f.amount), 0),
        collected: rows.reduce((s, f) => s + f.paidAmount, 0),
        due: rows.reduce((s, f) => s + (f.status === 'waived' ? 0 : Math.max(0, f.amount - f.paidAmount)), 0),
      };
    });
    return { billed, collected, due, byClass };
  }, [feeRecords]);

  const navItems: ErpNavItem[] = [
    {
      id: 'overview',
      label: lang === 'bn' ? 'প্রধান ড্যাশবোর্ড' : 'Overview',
      icon: <LayoutDashboard className="w-4 h-4" />,
      section: lang === 'bn' ? 'প্রশাসন' : 'Administration',
    },
    {
      id: 'attendance',
      label: lang === 'bn' ? 'উপস্থিতি তদারকি' : 'Attendance Monitor',
      icon: <ClipboardCheck className="w-4 h-4" />,
      section: lang === 'bn' ? 'প্রশাসন' : 'Administration',
    },
    {
      id: 'academics',
      label: lang === 'bn' ? 'একাডেমিক ও রুটিন' : 'Academics & Staff',
      icon: <BookOpen className="w-4 h-4" />,
      section: lang === 'bn' ? 'একাডেমিক' : 'Academic',
    },
    {
      id: 'exams',
      label: lang === 'bn' ? 'পরীক্ষা ও ফলাফল অনুমোদন' : 'Exams & Approvals',
      icon: <FileCheck2 className="w-4 h-4" />,
      badge: pendingExamSchedules.length + pendingMarksGroups.filter((g) => g.pendingCount > 0).length,
      section: lang === 'bn' ? 'একাডেমিক' : 'Academic',
    },
    {
      id: 'admissions',
      label: lang === 'bn' ? 'ভর্তি, ছুটি ও শৃঙ্খলা' : 'Admissions & Discipline',
      icon: <UserCheck className="w-4 h-4" />,
      badge: pendingAdmissions.length + pendingTeacherLeaves.length,
      section: lang === 'bn' ? 'একাডেমিক' : 'Academic',
    },
    {
      id: 'notices',
      label: lang === 'bn' ? 'নোটিশ ও ঘোষণা' : 'Notices & Broadcasts',
      icon: <Bell className="w-4 h-4" />,
      section: lang === 'bn' ? 'যোগাযোগ ও সনদ' : 'Records & Notices',
    },
    {
      id: 'certificates',
      label: lang === 'bn' ? 'সনদপত্র ও ফি সারসংক্ষেপ' : 'Certificates & Fee View',
      icon: <Award className="w-4 h-4" />,
      section: lang === 'bn' ? 'যোগাযোগ ও সনদ' : 'Records & Notices',
    },
  ];

  const activeRoutine = useMemo(
    () => classRoutines.find((r) => r.classId === routineClassId) || classRoutines[0],
    [classRoutines, routineClassId]
  );

  const handleAddPeriod = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRoutine || (!periodForm.subjectBn.trim() && !periodForm.subjectEn.trim())) return;
    const updatedSchedule = activeRoutine.schedule.map((d, idx) =>
      idx === routineDayIdx
        ? {
            ...d,
            periods: [
              ...d.periods,
              {
                time: periodForm.time.trim() || '10:00 AM',
                subject: {
                  bn: periodForm.subjectBn.trim() || periodForm.subjectEn.trim(),
                  en: periodForm.subjectEn.trim() || periodForm.subjectBn.trim(),
                },
                teacher: {
                  bn: periodForm.teacherBn.trim() || periodForm.teacherEn.trim() || 'শিক্ষক',
                  en: periodForm.teacherEn.trim() || periodForm.teacherBn.trim() || 'Teacher',
                },
              },
            ],
          }
        : d
    );
    saveClassRoutine({ ...activeRoutine, schedule: updatedSchedule });
    setPeriodForm({ time: '11:00 AM', subjectBn: '', subjectEn: '', teacherBn: '', teacherEn: '' });
    notify(lang === 'bn' ? 'নতুন পিরিয়ড রুটিনে যুক্ত হয়েছে!' : 'Class period added to routine!');
  };

  const handleRemovePeriod = (dayIdx: number, pIdx: number) => {
    if (!activeRoutine) return;
    const updatedSchedule = activeRoutine.schedule.map((d, idx) =>
      idx === dayIdx ? { ...d, periods: d.periods.filter((_, i) => i !== pIdx) } : d
    );
    saveClassRoutine({ ...activeRoutine, schedule: updatedSchedule });
    notify(lang === 'bn' ? 'পিরিয়ড সরানো হয়েছে।' : 'Period removed from routine.');
  };

  const handleAddEventSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!eventForm.titleEn.trim() && !eventForm.titleBn.trim()) return;
    addEvent({
      id: `evt-${Date.now()}`,
      title: {
        bn: eventForm.titleBn.trim() || eventForm.titleEn.trim(),
        en: eventForm.titleEn.trim() || eventForm.titleBn.trim(),
      },
      description: {
        bn: eventForm.descBn.trim() || eventForm.descEn.trim() || 'বিদ্যালয় ইভেন্ট',
        en: eventForm.descEn.trim() || eventForm.descBn.trim() || 'School event',
      },
      date: eventForm.date,
      time: eventForm.time,
      location: {
        bn: eventForm.locationBn.trim() || 'বিদ্যালয় প্রাঙ্গণ',
        en: eventForm.locationEn.trim() || 'School Campus',
      },
      category: eventForm.category,
      isPublic: true,
    });
    setEventForm((p) => ({ ...p, titleBn: '', titleEn: '', descBn: '', descEn: '' }));
    notify(lang === 'bn' ? 'স্কুল ইভেন্ট যুক্ত হয়েছে।' : 'School event published.');
  };

  const handleAddHolidaySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!holidayForm.titleEn.trim() && !holidayForm.titleBn.trim()) return;
    addHoliday({
      id: `hol-${Date.now()}`,
      title: {
        bn: holidayForm.titleBn.trim() || holidayForm.titleEn.trim(),
        en: holidayForm.titleEn.trim() || holidayForm.titleBn.trim(),
      },
      date: holidayForm.date,
      duration: { bn: holidayForm.durationBn, en: holidayForm.durationEn },
      type: holidayForm.type,
      isPublic: true,
    });
    setHolidayForm((p) => ({ ...p, titleBn: '', titleEn: '' }));
    notify(lang === 'bn' ? 'ছুটির দিন ক্যালেন্ডারে যুক্ত হয়েছে।' : 'Holiday added to calendar.');
  };

  const handleAddStaffSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!staffForm.nameEn.trim() && !staffForm.nameBn.trim()) return;
    const member: StaffMember = {
      id: `stf-${Date.now()}`,
      staffCode: `RBMB-STF-${new Date().getFullYear()}-${String(staffMembers.length + 1).padStart(3, '0')}`,
      name: {
        bn: staffForm.nameBn.trim() || staffForm.nameEn.trim(),
        en: staffForm.nameEn.trim() || staffForm.nameBn.trim(),
      },
      roleTitle: {
        bn: staffForm.roleBn.trim() || staffForm.roleEn.trim() || 'অফিস স্টাফ',
        en: staffForm.roleEn.trim() || staffForm.roleBn.trim() || 'Support Staff',
      },
      department: staffForm.department.trim() || 'Administration',
      phone: staffForm.phone.trim() || '01700-000000',
      monthlySalary: Math.max(0, Number(staffForm.monthlySalary) || 0),
      joinDate: staffForm.joinDate,
      status: 'active',
    };
    await addStaffMember(member);
    setStaffForm({
      nameBn: '',
      nameEn: '',
      roleBn: '',
      roleEn: '',
      department: 'Administration',
      phone: '',
      monthlySalary: 16000,
      joinDate: todayIso,
    });
    notify(lang === 'bn' ? 'নতুন কর্মচারী যুক্ত হয়েছে।' : 'Staff member added.');
  };

  const handleAddDiscipline = async (e: React.FormEvent) => {
    e.preventDefault();
    const st = students.find((s) => s.id === disciplineForm.studentId);
    if (!st || !disciplineForm.description.trim()) return;
    await addDisciplinaryRecord({
      id: `disc-${Date.now()}`,
      studentId: st.id,
      studentName: st.name,
      classId: st.classId,
      roll: st.roll,
      incidentDate: disciplineForm.incidentDate,
      category: disciplineForm.category,
      severity: disciplineForm.severity,
      description: disciplineForm.description.trim(),
      actionTaken: disciplineForm.actionTaken.trim(),
      status: 'open',
      reportedBy: user?.name || 'Headmaster',
    });
    setDisciplineForm((p) => ({ ...p, description: '', actionTaken: '' }));
    notify(lang === 'bn' ? 'শৃঙ্খলা রেকর্ড সংরক্ষণ করা হয়েছে।' : 'Disciplinary record saved.');
  };

  const handlePublishNotice = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noticeForm.titleBn.trim() && !noticeForm.titleEn.trim()) return;
    addNotice({
      id: `not-${Date.now()}`,
      title: {
        bn: noticeForm.titleBn.trim() || noticeForm.titleEn.trim(),
        en: noticeForm.titleEn.trim() || noticeForm.titleBn.trim(),
      },
      date: getDhakaNoticeStamp(),
      category: noticeForm.category,
      description: {
        bn: noticeForm.descBn.trim() || noticeForm.descEn.trim(),
        en: noticeForm.descEn.trim() || noticeForm.descBn.trim(),
      },
      isPublic: true,
    });
    setNoticeForm({ titleBn: '', titleEn: '', category: 'General', descBn: '', descEn: '' });
    notify(lang === 'bn' ? 'স্কুল নোটিশ প্রকাশিত হয়েছে।' : 'School notice published.');
  };

  const handleSendBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!broadcastForm.title.trim() || !broadcastForm.message.trim()) return;
    await addPortalNotification({
      id: `pn-${Date.now()}`,
      title: broadcastForm.title.trim(),
      message: broadcastForm.message.trim(),
      targetRole: broadcastForm.targetRole,
      priority: broadcastForm.priority,
      senderName: user?.name || 'Headmaster',
      createdDate: todayIso,
    });
    setBroadcastForm((p) => ({ ...p, title: '', message: '' }));
    notify(lang === 'bn' ? 'পোর্টাল ঘোষণা পাঠানো হয়েছে।' : 'Targeted notification sent.');
  };

  const handleIssueCertificate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!certForm.studentId) return;
    const issued = await issueCertificate({
      studentId: certForm.studentId,
      type: certForm.type,
      session: certForm.session,
      remarks: certForm.remarks.trim(),
    });
    if (issued) {
      setCertForm((p) => ({ ...p, remarks: '' }));
      notify(
        lang === 'bn'
          ? `সনদপত্র ${issued.certificateNo} ইস্যু করা হয়েছে!`
          : `Certificate ${issued.certificateNo} issued!`
      );
    }
  };

  return (
    <ErpShell
      roleLabel={lang === 'bn' ? 'প্রধান শিক্ষক পোর্টাল' : 'Headmaster'}
      portalTitle={lang === 'bn' ? 'একাডেমিক ও প্রশাসনিক নিয়ন্ত্রণ' : 'Academic Administration'}
      navItems={navItems}
      activeTab={activeTab}
      onSelectTab={(id) => setActiveTab(id as HeadmasterTab)}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
      searchPlaceholder={lang === 'bn' ? 'শিক্ষার্থী, শিক্ষক বা রেকর্ড খুঁজুন...' : 'Search students, faculty, notices...'}
      showHeroBanner={activeTab === 'overview'}
      heroTitle={lang === 'bn' ? 'প্রধান শিক্ষকের প্রশাসনিক ড্যাশবোর্ড' : 'Headmaster Administration Console'}
      heroSubtitle={
        lang === 'bn'
          ? 'পাঠদান, পরীক্ষা অনুমোদন, উপস্থিতি তদারকি ও প্রাতিষ্ঠানিক মানোন্নয়ন'
          : 'Academic Oversight, Exam Approvals, Faculty Attendance & Student Welfare'
      }
    >
      {toast && (
        <div className="fixed bottom-6 right-6 z-[220] bg-[#0A1E45] text-white px-4 py-3 rounded-xl shadow-xl text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* 1. OVERVIEW TAB */}
      {activeTab === 'overview' && (
        <div className="space-y-5">
          {/* 4 Pastel KPI Tiles */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="rounded-2xl p-5 bg-[#EFF6FF] dark:bg-blue-950/30 border border-blue-200/70 dark:border-blue-900">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-blue-700 dark:text-blue-300">
                  {lang === 'bn' ? 'মোট শিক্ষার্থী' : 'Total Students'}
                </span>
                <GraduationCap className="w-5 h-5 text-blue-600" />
              </div>
              <p className="text-2xl font-black text-slate-900 dark:text-white mt-2 tabular-nums">
                {students.length.toLocaleString()}
              </p>
              <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 mt-1">
                {lang === 'bn' ? '৬ষ্ঠ থেকে ১০ম শ্রেণী' : 'Classes 6 to 10 Enrolled'}
              </p>
            </div>

            <div className="rounded-2xl p-5 bg-[#ECFDF5] dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-900">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300">
                  {lang === 'bn' ? 'শিক্ষক ও স্টাফ উপস্থিতি' : 'Faculty & Staff Today'}
                </span>
                <Users className="w-5 h-5 text-emerald-600" />
              </div>
              <p className="text-2xl font-black text-slate-900 dark:text-white mt-2 tabular-nums">
                {facultyPresentToday} / {facultyDirectory.length}
              </p>
              <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 mt-1">
                {teachers.length} {lang === 'bn' ? 'শিক্ষক' : 'Teachers'} · {staffMembers.length}{' '}
                {lang === 'bn' ? 'স্টাফ' : 'Staff'}
              </p>
            </div>

            <div className="rounded-2xl p-5 bg-[#F5F3FF] dark:bg-purple-950/30 border border-purple-200/70 dark:border-purple-900">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-purple-700 dark:text-purple-300">
                  {lang === 'bn' ? 'শিক্ষার্থীর গড় উপস্থিতি' : 'Student Attendance Rate'}
                </span>
                <ClipboardCheck className="w-5 h-5 text-purple-600" />
              </div>
              <p className="text-2xl font-black text-slate-900 dark:text-white mt-2 tabular-nums">
                {studentAttRatePct}%
              </p>
              <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 mt-1">
                {attendanceRecords.length} {lang === 'bn' ? 'টি শ্রেণীর হাজিরা শিট' : 'class attendance sheets'}
              </p>
            </div>

            <div className="rounded-2xl p-5 bg-[#FFF7ED] dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-900">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-amber-700 dark:text-amber-300">
                  {lang === 'bn' ? 'অনুমোদনের অপেক্ষায়' : 'Pending Approvals'}
                </span>
                <Clock className="w-5 h-5 text-amber-600" />
              </div>
              <p className="text-2xl font-black text-slate-900 dark:text-white mt-2 tabular-nums">
                {totalPendingApprovals}
              </p>
              <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 mt-1">
                {lang === 'bn' ? 'পরীক্ষা, ভর্তি ও ছুটি আবেদন' : 'Exams, Admissions & Leaves'}
              </p>
            </div>
          </div>

          {/* Analytics Row */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div className="lg:col-span-2">
              <AcademicOverviewChart
                title={
                  lang === 'bn'
                    ? 'শ্রেণীভিত্তিক একাডেমিক অগ্রগতি ও উপস্থিতি'
                    : 'Class-wise Academic & Attendance Overview'
                }
                lang={lang}
                seriesLabels={{
                  a: lang === 'bn' ? 'গড় নম্বর %' : 'Avg Score %',
                  b: lang === 'bn' ? 'পাশের হার %' : 'Pass Rate %',
                  c: lang === 'bn' ? 'উপস্থিতি %' : 'Attendance %',
                }}
                dataByPeriod={{
                  year: classPerformance.map((cp) => ({
                    label: `Class ${cp.classId}`,
                    a: cp.avgPct || 76,
                    b: cp.passRate || 92,
                    c: cp.attPct || 90,
                  })),
                  month: classPerformance.map((cp) => ({
                    label: `Class ${cp.classId}`,
                    a: Math.min(100, (cp.avgPct || 75) + 3),
                    b: Math.min(100, (cp.passRate || 90) + 2),
                    c: Math.min(100, (cp.attPct || 89) + 3),
                  })),
                  lastYear: classPerformance.map((cp) => ({
                    label: `Class ${cp.classId}`,
                    a: Math.max(55, (cp.avgPct || 75) - 4),
                    b: Math.max(70, (cp.passRate || 90) - 3),
                    c: Math.max(75, (cp.attPct || 89) - 2),
                  })),
                }}
              />
            </div>

            <GrowthDonutChart
              percentage={passRateOverall}
              centerLabel={lang === 'bn' ? 'সামগ্রিক পাশের হার' : 'Overall Pass Rate'}
              deltaText={`${studentAttRatePct}% ${lang === 'bn' ? 'উপস্থিতি' : 'Attendance'}`}
              subText={lang === 'bn' ? 'বার্ষিক মূল্যায়ন সূচক' : 'Academic Performance Index'}
            />
          </div>

          {/* Calendar & Quick Actions */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  {lang === 'bn' ? 'শ্রেণীভিত্তিক শিক্ষার্থী ও ফলাফল সারসংক্ষেপ' : 'Class-wise Academic Snapshot'}
                </h3>
                <button
                  type="button"
                  onClick={() =>
                    exportCsv(
                      'RBMB-Headmaster-Class-Report',
                      ['Class', 'Students', 'Marks Entries', 'Avg Score %', 'Pass Rate %', 'Attendance %'],
                      classPerformance.map((c) => [
                        `Class ${c.classId}`,
                        c.studentCount,
                        c.marksCount,
                        c.avgPct,
                        c.passRate,
                        c.attPct,
                      ])
                    )
                  }
                  className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold inline-flex items-center gap-1.5 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{lang === 'bn' ? 'রিপোর্ট ডাউনলোড' : 'Export Report'}</span>
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-800 text-[11px] font-bold uppercase text-slate-500 border-b border-slate-200 dark:border-slate-700">
                    <tr>
                      <th className="px-4 py-3">{lang === 'bn' ? 'শ্রেণী' : 'Class'}</th>
                      <th className="px-4 py-3 tabular-nums">{lang === 'bn' ? 'শিক্ষার্থী' : 'Students'}</th>
                      <th className="px-4 py-3 tabular-nums">{lang === 'bn' ? 'গড় নম্বর' : 'Avg Score'}</th>
                      <th className="px-4 py-3 tabular-nums">{lang === 'bn' ? 'পাশের হার' : 'Pass Rate'}</th>
                      <th className="px-4 py-3 tabular-nums">{lang === 'bn' ? 'উপস্থিতি' : 'Attendance'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {classPerformance.map((cp) => (
                      <tr key={cp.classId} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50">
                        <td className="px-4 py-3 font-bold text-slate-900 dark:text-white">
                          {lang === 'bn' ? `${cp.classId}ম শ্রেণী` : `Class ${cp.classId}`}
                        </td>
                        <td className="px-4 py-3 font-semibold tabular-nums">{cp.studentCount}</td>
                        <td className="px-4 py-3 font-semibold tabular-nums">{cp.avgPct}%</td>
                        <td className="px-4 py-3 font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                          {cp.passRate}%
                        </td>
                        <td className="px-4 py-3 font-semibold tabular-nums">{cp.attPct}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="pt-2 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {[
                  { tab: 'exams' as const, label: lang === 'bn' ? 'ফলাফল অনুমোদন' : 'Approve Results', tone: 'bg-[#EFF6FF] text-blue-700 dark:bg-blue-950/50 dark:text-blue-300' },
                  { tab: 'attendance' as const, label: lang === 'bn' ? 'শিক্ষক হাজিরা' : 'Faculty Attendance', tone: 'bg-[#ECFDF5] text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300' },
                  { tab: 'admissions' as const, label: lang === 'bn' ? 'ভর্তি যাচাই' : 'Verify Admissions', tone: 'bg-[#FFF7ED] text-amber-700 dark:bg-amber-950/50 dark:text-amber-300' },
                  { tab: 'notices' as const, label: lang === 'bn' ? 'নোটিশ প্রকাশ' : 'Publish Notice', tone: 'bg-[#F5F3FF] text-purple-700 dark:bg-purple-950/50 dark:text-purple-300' },
                ].map((act) => (
                  <button
                    key={act.tab}
                    type="button"
                    onClick={() => setActiveTab(act.tab)}
                    className={`px-3 py-2.5 rounded-xl text-xs font-bold text-center transition-opacity hover:opacity-90 ${act.tone}`}
                  >
                    {act.label}
                  </button>
                ))}
              </div>
            </div>

            <SchoolCalendarWidget
              events={eventsList}
              holidays={holidays}
              examRoutines={examRoutines}
              lang={lang}
              t={t}
            />
          </div>
        </div>
      )}

      {/* 2. ATTENDANCE MONITOR TAB */}
      {activeTab === 'attendance' && (
        <div className="space-y-5">
          {/* Interactive Faculty & Staff Attendance Marker */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-black text-slate-900 dark:text-white">
                  {lang === 'bn' ? 'শিক্ষক ও কর্মচারীদের দৈনিক হাজিরা' : 'Faculty & Staff Daily Attendance'}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {lang === 'bn'
                    ? 'প্রধান শিক্ষক কর্তৃক দৈনিক শিক্ষক ও অফিস স্টাফের উপস্থিতি সংরক্ষণ'
                    : 'Record daily attendance and arrival times for teachers and support staff'}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="date"
                  value={attDate}
                  onChange={(e) => setAttDate(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold"
                />
                <button
                  type="button"
                  onClick={handleSaveFacultyAttendance}
                  className="px-4 py-2 rounded-xl bg-[#0066FF] hover:bg-blue-700 text-white text-xs font-bold"
                >
                  {lang === 'bn' ? 'হাজিরা সেভ করুন' : 'Save Attendance'}
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800 text-[11px] font-bold uppercase text-slate-500 border-b border-slate-200 dark:border-slate-700">
                  <tr>
                    <th className="px-4 py-3">{lang === 'bn' ? 'নাম ও পদবি' : 'Name & Designation'}</th>
                    <th className="px-4 py-3">{lang === 'bn' ? 'ধরণ' : 'Category'}</th>
                    <th className="px-4 py-3">{lang === 'bn' ? 'অবস্থা' : 'Status'}</th>
                    <th className="px-4 py-3">{lang === 'bn' ? 'আগমন সময়' : 'Check-in'}</th>
                    <th className="px-4 py-3">{lang === 'bn' ? 'মন্তব্য' : 'Remarks'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {facultyDirectory.map((person) => {
                    const row = facultyDraft[person.id] || {
                      status: 'present' as const,
                      checkInTime: '09:00 AM',
                      remarks: '',
                    };
                    return (
                      <tr key={person.id}>
                        <td className="px-4 py-3">
                          <p className="font-bold text-slate-900 dark:text-white">{person.name}</p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">{person.designation}</p>
                        </td>
                        <td className="px-4 py-3 font-semibold capitalize text-slate-600 dark:text-slate-300">
                          {person.type}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-1">
                            {(['present', 'late', 'leave', 'absent'] as const).map((st) => (
                              <button
                                key={st}
                                type="button"
                                onClick={() =>
                                  setFacultyDraft((prev) => ({
                                    ...prev,
                                    [person.id]: { ...row, status: st },
                                  }))
                                }
                                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold capitalize border ${
                                  row.status === st
                                    ? st === 'present'
                                      ? 'bg-emerald-600 text-white border-emerald-600'
                                      : st === 'late'
                                      ? 'bg-amber-500 text-white border-amber-500'
                                      : st === 'leave'
                                      ? 'bg-blue-600 text-white border-blue-600'
                                      : 'bg-rose-600 text-white border-rose-600'
                                    : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                                }`}
                              >
                                {st}
                              </button>
                            ))}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <input
                            type="text"
                            value={row.checkInTime}
                            onChange={(e) =>
                              setFacultyDraft((prev) => ({
                                ...prev,
                                [person.id]: { ...row, checkInTime: e.target.value },
                              }))
                            }
                            className="w-28 px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold tabular-nums"
                          />
                        </td>
                        <td className="px-4 py-3">
                          <input
                            type="text"
                            value={row.remarks}
                            placeholder={lang === 'bn' ? 'ঐচ্ছিক নোট' : 'Optional note'}
                            onChange={(e) =>
                              setFacultyDraft((prev) => ({
                                ...prev,
                                [person.id]: { ...row, remarks: e.target.value },
                              }))
                            }
                            className="w-40 px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Student Daily Attendance Summary by Class */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {lang === 'bn' ? 'শ্রেণীভিত্তিক শিক্ষার্থী উপস্থিতির সারসংক্ষেপ' : 'Student Attendance Summary by Class'}
              </h3>
              <span className="text-xs font-bold text-slate-500 tabular-nums">
                {attendanceRecords.length} {lang === 'bn' ? 'টি শিট সংরক্ষিত' : 'sheets recorded'}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {classPerformance.map((cp) => (
                <div
                  key={cp.classId}
                  className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-1"
                >
                  <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
                    {lang === 'bn' ? `${cp.classId}ম শ্রেণী` : `Class ${cp.classId}`}
                  </p>
                  <p className="text-2xl font-black text-slate-900 dark:text-white tabular-nums">{cp.attPct}%</p>
                  <p className="text-[11px] font-semibold text-slate-500 tabular-nums">
                    {cp.studentCount} {lang === 'bn' ? 'জন শিক্ষার্থী' : 'students'}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 3. ACADEMICS, ROUTINES, DUTIES & STAFF TAB */}
      {activeTab === 'academics' && (
        <div className="space-y-5">
          <div className="flex flex-wrap gap-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-2">
            {(
              [
                { id: 'calendar', label: lang === 'bn' ? 'ইভেন্ট ও ছুটি ক্যালেন্ডার' : 'Events & Holidays' },
                { id: 'routines', label: lang === 'bn' ? 'ক্লাস রুটিন ব্যবস্থাপনা' : 'Class Routines' },
                { id: 'duties', label: lang === 'bn' ? 'শ্রেণী শিক্ষক ও দায়িত্ব' : 'Teacher Duties' },
                { id: 'staff', label: lang === 'bn' ? 'সহায়ক স্টাফ তালিকা' : 'Support Staff' },
                { id: 'reports', label: lang === 'bn' ? 'একাডেমিক রিপোর্ট' : 'Academic Reports' },
              ] as const
            ).map((sub) => (
              <button
                key={sub.id}
                type="button"
                onClick={() => setAcadSection(sub.id)}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
                  acadSection === sub.id
                    ? 'bg-[#0066FF] text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {sub.label}
              </button>
            ))}
          </div>

          {acadSection === 'calendar' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <form
                onSubmit={handleAddEventSubmit}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3"
              >
                <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-[#0066FF]" />
                  {lang === 'bn' ? 'নতুন স্কুল ইভেন্ট যুক্ত করুন' : 'Schedule School Event'}
                </h3>
                <div className="grid sm:grid-cols-2 gap-2.5">
                  <input
                    required
                    value={eventForm.titleEn}
                    onChange={(e) => setEventForm((p) => ({ ...p, titleEn: e.target.value }))}
                    placeholder="Event Title (English)"
                    className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold"
                  />
                  <input
                    value={eventForm.titleBn}
                    onChange={(e) => setEventForm((p) => ({ ...p, titleBn: e.target.value }))}
                    placeholder="ইভেন্টের শিরোনাম (বাংলা)"
                    className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold"
                  />
                  <input
                    type="date"
                    value={eventForm.date}
                    onChange={(e) => setEventForm((p) => ({ ...p, date: e.target.value }))}
                    className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold"
                  />
                  <input
                    value={eventForm.time}
                    onChange={(e) => setEventForm((p) => ({ ...p, time: e.target.value }))}
                    placeholder="10:00 AM"
                    className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold"
                  />
                </div>
                <select
                  value={eventForm.category}
                  onChange={(e) => setEventForm((p) => ({ ...p, category: e.target.value as typeof eventForm.category }))}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold"
                >
                  <option value="Academic">Academic</option>
                  <option value="Cultural">Cultural</option>
                  <option value="Sports">Sports</option>
                  <option value="Science">Science</option>
                </select>
                <textarea
                  rows={2}
                  value={eventForm.descEn}
                  onChange={(e) => setEventForm((p) => ({ ...p, descEn: e.target.value }))}
                  placeholder="Event summary..."
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
                />
                <button type="submit" className="px-4 py-2 rounded-xl bg-[#0066FF] text-white text-xs font-bold inline-flex items-center gap-1.5">
                  <Plus className="w-3.5 h-3.5" />
                  {lang === 'bn' ? 'ইভেন্ট প্রকাশ করুন' : 'Publish Event'}
                </button>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2 max-h-56 overflow-y-auto">
                  {eventsList.map((ev) => (
                    <div key={ev.id} className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 text-xs">
                      <div className="min-w-0">
                        <p className="font-bold text-slate-900 dark:text-white truncate">{t(ev.title)}</p>
                        <p className="text-[11px] text-slate-500 tabular-nums">{ev.date} · {ev.category}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => deleteEvent(ev.id)}
                        className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                        aria-label="Delete event"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </form>

              <form
                onSubmit={handleAddHolidaySubmit}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3"
              >
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  {lang === 'bn' ? 'একাডেমিক ছুটির দিন যুক্ত করুন' : 'Add Academic Calendar Holiday'}
                </h3>
                <div className="grid sm:grid-cols-2 gap-2.5">
                  <input
                    required
                    value={holidayForm.titleEn}
                    onChange={(e) => setHolidayForm((p) => ({ ...p, titleEn: e.target.value }))}
                    placeholder="Holiday Title (EN)"
                    className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold"
                  />
                  <input
                    value={holidayForm.titleBn}
                    onChange={(e) => setHolidayForm((p) => ({ ...p, titleBn: e.target.value }))}
                    placeholder="ছুটির শিরোনাম (বাংলা)"
                    className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold"
                  />
                  <input
                    type="date"
                    value={holidayForm.date}
                    onChange={(e) => setHolidayForm((p) => ({ ...p, date: e.target.value }))}
                    className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold"
                  />
                  <select
                    value={holidayForm.type}
                    onChange={(e) => setHolidayForm((p) => ({ ...p, type: e.target.value as typeof holidayForm.type }))}
                    className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold"
                  >
                    <option value="National">National</option>
                    <option value="Religious">Religious</option>
                    <option value="Seasonal">Seasonal</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <button type="submit" className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5">
                  <Plus className="w-3.5 h-3.5" />
                  {lang === 'bn' ? 'ছুটি যোগ করুন' : 'Add Holiday'}
                </button>
                <div className="pt-2">
                  <SchoolCalendarWidget
                    events={eventsList}
                    holidays={holidays}
                    examRoutines={examRoutines}
                    lang={lang}
                    t={t}
                  />
                </div>
              </form>
            </div>
          )}

          {acadSection === 'routines' && activeRoutine && (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  {lang === 'bn' ? 'শ্রেণীভিত্তিক ক্লাস রুটিন ব্যবস্থাপনা' : 'Class Routine Manager'}
                </h3>
                <div className="flex gap-1.5">
                  {(['6', '7', '8', '9', '10'] as const).map((cid) => (
                    <button
                      key={cid}
                      type="button"
                      onClick={() => setRoutineClassId(cid)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold ${
                        routineClassId === cid
                          ? 'bg-[#0066FF] text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      {lang === 'bn' ? `${cid}ম` : `Class ${cid}`}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {activeRoutine.schedule.map((d, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setRoutineDayIdx(idx)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                      routineDayIdx === idx
                        ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {t(d.day)}
                  </button>
                ))}
              </div>

              <form onSubmit={handleAddPeriod} className="grid sm:grid-cols-5 gap-2.5 bg-slate-50 dark:bg-slate-800/60 p-4 rounded-xl">
                <input
                  value={periodForm.time}
                  onChange={(e) => setPeriodForm((p) => ({ ...p, time: e.target.value }))}
                  placeholder="10:00 AM"
                  className="px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold"
                />
                <input
                  value={periodForm.subjectEn}
                  onChange={(e) => setPeriodForm((p) => ({ ...p, subjectEn: e.target.value }))}
                  placeholder="Subject (EN)"
                  className="px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold"
                />
                <input
                  value={periodForm.subjectBn}
                  onChange={(e) => setPeriodForm((p) => ({ ...p, subjectBn: e.target.value }))}
                  placeholder="বিষয় (বাংলা)"
                  className="px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold"
                />
                <input
                  value={periodForm.teacherEn}
                  onChange={(e) => setPeriodForm((p) => ({ ...p, teacherEn: e.target.value }))}
                  placeholder="Teacher Name"
                  className="px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold"
                />
                <button type="submit" className="px-4 py-2 rounded-lg bg-[#0066FF] text-white text-xs font-bold">
                  {lang === 'bn' ? '+ পিরিয়ড যোগ' : '+ Add Period'}
                </button>
              </form>

              <div className="space-y-2">
                {(activeRoutine.schedule[routineDayIdx]?.periods || []).map((period, pIdx) => (
                  <div
                    key={pIdx}
                    className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-200 dark:border-slate-700 text-xs"
                  >
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="font-bold text-[#0066FF] tabular-nums">{period.time}</span>
                      <span className="font-bold text-slate-900 dark:text-white">{t(period.subject)}</span>
                      <span className="text-slate-500 dark:text-slate-400">{t(period.teacher)}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemovePeriod(routineDayIdx, pIdx)}
                      className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {acadSection === 'duties' && (
            <ClassTeacherAssignmentPanel allowAddNew={false} onNotify={notify} />
          )}

          {acadSection === 'staff' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              <form
                onSubmit={handleAddStaffSubmit}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3"
              >
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  {lang === 'bn' ? 'নতুন কর্মচারী যুক্ত করুন' : 'Add Support Staff'}
                </h3>
                <input
                  required
                  value={staffForm.nameEn}
                  onChange={(e) => setStaffForm((p) => ({ ...p, nameEn: e.target.value }))}
                  placeholder="Full Name (English)"
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
                />
                <input
                  value={staffForm.nameBn}
                  onChange={(e) => setStaffForm((p) => ({ ...p, nameBn: e.target.value }))}
                  placeholder="নাম (বাংলা)"
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
                />
                <input
                  required
                  value={staffForm.roleEn}
                  onChange={(e) => setStaffForm((p) => ({ ...p, roleEn: e.target.value }))}
                  placeholder="Role Title (e.g. Office Assistant)"
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
                />
                <input
                  value={staffForm.department}
                  onChange={(e) => setStaffForm((p) => ({ ...p, department: e.target.value }))}
                  placeholder="Department"
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
                />
                <input
                  required
                  value={staffForm.phone}
                  onChange={(e) => setStaffForm((p) => ({ ...p, phone: e.target.value }))}
                  placeholder="Mobile (017...)"
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
                />
                <button type="submit" className="w-full py-2.5 rounded-xl bg-[#0066FF] text-white text-xs font-bold">
                  {lang === 'bn' ? 'স্টাফ যুক্ত করুন' : 'Save Staff Profile'}
                </button>
              </form>

              <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    {lang === 'bn' ? 'সহায়ক স্টাফ ডিরেক্টরি' : 'Support Staff Directory'}
                  </h3>
                  <span className="text-xs font-bold text-slate-500 tabular-nums">{staffMembers.length}</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 dark:bg-slate-800 text-[11px] font-bold uppercase text-slate-500">
                      <tr>
                        <th className="px-4 py-3">Code</th>
                        <th className="px-4 py-3">Name</th>
                        <th className="px-4 py-3">Role</th>
                        <th className="px-4 py-3">Phone</th>
                        <th className="px-4 py-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {staffMembers.map((st) => (
                        <tr key={st.id}>
                          <td className="px-4 py-3 font-bold text-slate-500 tabular-nums">{st.staffCode}</td>
                          <td className="px-4 py-3 font-bold text-slate-900 dark:text-white">{t(st.name)}</td>
                          <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{t(st.roleTitle)}</td>
                          <td className="px-4 py-3 tabular-nums">{st.phone}</td>
                          <td className="px-4 py-3">
                            <button
                              type="button"
                              onClick={() =>
                                updateStaffMember({
                                  ...st,
                                  status: st.status === 'active' ? 'inactive' : 'active',
                                })
                              }
                              className={`text-[11px] font-bold uppercase ${
                                st.status === 'active' ? 'text-emerald-600' : 'text-slate-400'
                              }`}
                            >
                              {st.status}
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

          {acadSection === 'reports' && (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-black text-slate-900 dark:text-white">
                    {lang === 'bn' ? 'প্রাতিষ্ঠানিক একাডেমিক মূল্যায়ন রিপোর্ট' : 'Official Academic Report Summary'}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {lang === 'bn' ? 'শ্রেণীভিত্তিক ছাত্র সংখ্যা, পাশের হার ও উপস্থিতির পূর্ণ বিবরণ' : 'Class-level enrollment, exam pass rate, and attendance analytics'}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold inline-flex items-center gap-1.5"
                  >
                    <Printer className="w-3.5 h-3.5" /> Print
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      exportCsv(
                        'RBMB-Academic-Report',
                        ['Class', 'Students', 'Exam Marks Entries', 'Avg Score %', 'Pass Rate %', 'Attendance %'],
                        classPerformance.map((cp) => [
                          `Class ${cp.classId}`,
                          cp.studentCount,
                          cp.marksCount,
                          cp.avgPct,
                          cp.passRate,
                          cp.attPct,
                        ])
                      )
                    }
                    className="px-4 py-2 rounded-xl bg-[#0066FF] text-white text-xs font-bold inline-flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" /> CSV
                  </button>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-800 text-[11px] font-bold uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Class</th>
                      <th className="px-4 py-3 tabular-nums">Enrolled</th>
                      <th className="px-4 py-3 tabular-nums">Marks Recorded</th>
                      <th className="px-4 py-3 tabular-nums">Avg Score</th>
                      <th className="px-4 py-3 tabular-nums">Pass Rate</th>
                      <th className="px-4 py-3 tabular-nums">Attendance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {classPerformance.map((cp) => (
                      <tr key={cp.classId}>
                        <td className="px-4 py-3 font-bold">Class {cp.classId}</td>
                        <td className="px-4 py-3 tabular-nums">{cp.studentCount}</td>
                        <td className="px-4 py-3 tabular-nums">{cp.marksCount}</td>
                        <td className="px-4 py-3 tabular-nums">{cp.avgPct}%</td>
                        <td className="px-4 py-3 font-bold text-emerald-600 tabular-nums">{cp.passRate}%</td>
                        <td className="px-4 py-3 tabular-nums">{cp.attPct}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 4. EXAM SCHEDULES & RESULT APPROVALS TAB */}
      {activeTab === 'exams' && (
        <div className="space-y-5">
          {/* Exam Schedules Approval */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-black text-slate-900 dark:text-white">
                  {lang === 'bn' ? 'পরীক্ষার সময়সূচি অনুমোদন' : 'Examination Schedule Approvals'}
                </h2>
                <p className="text-xs text-slate-500">
                  {pendingExamSchedules.length} {lang === 'bn' ? 'টি রুটিন অনুমোদনের অপেক্ষায়' : 'pending schedule(s)'}
                </p>
              </div>
              {pendingExamSchedules.length > 0 && (
                <button
                  type="button"
                  onClick={async () => {
                    await approveExamRoutinesBatch(
                      pendingExamSchedules.map((r) => r.id),
                      'approved'
                    );
                    notify(lang === 'bn' ? 'সকল পরীক্ষার সময়সূচি অনুমোদিত হয়েছে!' : 'All pending schedules approved!');
                  }}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {lang === 'bn' ? 'সবগুলো অনুমোদন করুন' : 'Approve All Schedules'}
                </button>
              )}
            </div>

            {examRoutines.length === 0 ? (
              <EmptyState title={lang === 'bn' ? 'কোনো পরীক্ষার রুটিন পাওয়া যায়নি' : 'No exam schedules found'} />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-800 text-[11px] font-bold uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Term</th>
                      <th className="px-4 py-3">Class</th>
                      <th className="px-4 py-3">Subject</th>
                      <th className="px-4 py-3 tabular-nums">Date & Time</th>
                      <th className="px-4 py-3">Approval</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {examRoutines.slice(0, 30).map((r) => {
                      const status = r.approvalStatus || 'approved';
                      return (
                        <tr key={r.id}>
                          <td className="px-4 py-3 font-semibold">{r.examTerm}</td>
                          <td className="px-4 py-3 font-bold">Class {r.classId}</td>
                          <td className="px-4 py-3 font-bold text-slate-900 dark:text-white">{r.subject}</td>
                          <td className="px-4 py-3 tabular-nums text-slate-500">
                            {r.date} · {r.time}
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`text-[11px] font-bold uppercase ${
                                status === 'approved'
                                  ? 'text-emerald-600'
                                  : status === 'rejected'
                                  ? 'text-rose-600'
                                  : 'text-amber-600'
                              }`}
                            >
                              {status}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right space-x-2">
                            <button
                              type="button"
                              onClick={async () => {
                                await approveExamRoutinesBatch([r.id], 'approved');
                                notify(lang === 'bn' ? 'রুটিন অনুমোদিত হয়েছে।' : 'Schedule approved.');
                              }}
                              className="text-xs font-bold text-emerald-600 hover:underline"
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                await approveExamRoutinesBatch([r.id], 'rejected');
                                notify(lang === 'bn' ? 'রুটিন বাতিল করা হয়েছে।' : 'Schedule rejected.');
                              }}
                              className="text-xs font-bold text-rose-600 hover:underline"
                            >
                              Reject
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Submitted Marks Batch Approval */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
            <h2 className="text-base font-black text-slate-900 dark:text-white">
              {lang === 'bn' ? 'শিক্ষক কর্তৃক দাখিলকৃত ফলাফল অনুমোদন' : 'Exam Results Review & Approval Queue'}
            </h2>
            {pendingMarksGroups.length === 0 ? (
              <EmptyState title={lang === 'bn' ? 'এখনো কোনো নম্বর এন্ট্রি নেই' : 'No exam mark batches submitted yet'} />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-800 text-[11px] font-bold uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Class</th>
                      <th className="px-4 py-3">Exam Term</th>
                      <th className="px-4 py-3 tabular-nums">Entries</th>
                      <th className="px-4 py-3 tabular-nums">Pending</th>
                      <th className="px-4 py-3 tabular-nums">Class Avg GPA</th>
                      <th className="px-4 py-3 text-right">Decision</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {pendingMarksGroups.map((grp) => {
                      const batchMarks = examMarks.filter(
                        (m) => m.classId === grp.classId && m.examTerm === grp.examTerm
                      );
                      const gpa = calculateOverallGpa(batchMarks);
                      return (
                        <tr key={`${grp.classId}-${grp.examTerm}`}>
                          <td className="px-4 py-3 font-bold">Class {grp.classId}</td>
                          <td className="px-4 py-3 font-semibold">{grp.examTerm}</td>
                          <td className="px-4 py-3 tabular-nums">{grp.count}</td>
                          <td className="px-4 py-3 tabular-nums font-bold text-amber-600">{grp.pendingCount}</td>
                          <td className="px-4 py-3 tabular-nums font-bold text-slate-900 dark:text-white">
                            {gpa.gpa} ({gpa.averagePct}%)
                          </td>
                          <td className="px-4 py-3 text-right space-x-2">
                            <button
                              type="button"
                              onClick={async () => {
                                await approveExamMarksBatch(grp.classId, grp.examTerm, 'approved');
                                notify(
                                  lang === 'bn'
                                    ? `শ্রেণী ${grp.classId} (${grp.examTerm}) ফলাফল অনুমোদিত হয়েছে!`
                                    : `Approved Class ${grp.classId} ${grp.examTerm} results!`
                                );
                              }}
                              className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-[11px] font-bold"
                            >
                              {lang === 'bn' ? 'অনুমোদন' : 'Approve'}
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                await approveExamMarksBatch(grp.classId, grp.examTerm, 'rejected');
                                notify(
                                  lang === 'bn'
                                    ? `শ্রেণী ${grp.classId} (${grp.examTerm}) ফলাফল ফেরত পাঠানো হয়েছে।`
                                    : `Returned Class ${grp.classId} ${grp.examTerm} results for revision.`
                                );
                              }}
                              className="px-3 py-1.5 rounded-lg border border-rose-200 dark:border-rose-900 text-rose-600 text-[11px] font-bold"
                            >
                              {lang === 'bn' ? 'ফেরত দিন' : 'Return'}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 5. ADMISSIONS, TEACHER LEAVES & DISCIPLINARY RECORDS TAB */}
      {activeTab === 'admissions' && (
        <div className="space-y-5">
          {/* Admissions Review */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
            <h2 className="text-base font-black text-slate-900 dark:text-white">
              {lang === 'bn' ? 'ভর্তি আবেদন ও ডকুমেন্ট যাচাই' : 'Admission Applications & Document Verification'}
            </h2>
            {admissions.length === 0 ? (
              <EmptyState title={lang === 'bn' ? 'কোনো ভর্তি আবেদন নেই' : 'No admission applications yet'} />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-800 text-[11px] font-bold uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-3">App ID</th>
                      <th className="px-4 py-3">Applicant</th>
                      <th className="px-4 py-3">Class / Group</th>
                      <th className="px-4 py-3">Docs Verified</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {admissions.map((ad) => (
                      <tr key={ad.appId}>
                        <td className="px-4 py-3 font-bold tabular-nums">{ad.appId}</td>
                        <td className="px-4 py-3">
                          <p className="font-bold text-slate-900 dark:text-white">{ad.studentName}</p>
                          <p className="text-[11px] text-slate-500">{ad.guardianMobile}</p>
                        </td>
                        <td className="px-4 py-3">
                          Class {ad.targetClass} · {ad.targetGroup}
                        </td>
                        <td className="px-4 py-3">
                          <span className={`font-bold ${ad.documentVerified ? 'text-emerald-600' : 'text-amber-600'}`}>
                            {ad.documentVerified ? 'Verified' : 'Unverified'}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-bold uppercase">{ad.status}</td>
                        <td className="px-4 py-3 text-right space-x-2">
                          <button
                            type="button"
                            onClick={async () => {
                              await updateAdmissionStatus(ad.appId, 'approved', true);
                              notify(lang === 'bn' ? 'ডকুমেন্ট যাচাই ও ভর্তি অনুমোদিত!' : 'Documents verified & admission approved!');
                            }}
                            className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-bold"
                          >
                            Verify & Approve
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              await updateAdmissionStatus(ad.appId, 'rejected', false);
                              notify(lang === 'bn' ? 'আবেদন প্রত্যাখ্যাত।' : 'Application rejected.');
                            }}
                            className="px-2.5 py-1 rounded-lg border border-rose-200 text-rose-600 text-[11px] font-bold"
                          >
                            Reject
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Teacher Leave Approvals */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              {lang === 'bn' ? 'শিক্ষকদের ছুটির আবেদন অনুমোদন' : 'Teacher Leave Approvals'}
            </h3>
            {teacherLeaves.length === 0 ? (
              <p className="text-xs text-slate-500">{lang === 'bn' ? 'কোনো ছুটির আবেদন নেই।' : 'No teacher leave requests.'}</p>
            ) : (
              <div className="space-y-2.5">
                {teacherLeaves.map((lv) => (
                  <div
                    key={lv.id}
                    className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-xs"
                  >
                    <div>
                      <p className="font-bold text-slate-900 dark:text-white">
                        {lv.teacherName} · {lv.leaveType}
                      </p>
                      <p className="text-slate-500 tabular-nums">
                        {lv.startDate} to {lv.endDate} — {lv.reason}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold uppercase text-[11px]">{lv.status}</span>
                      {lv.status === 'pending' && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              updateTeacherLeaveStatus(lv.id, 'approved', 'Approved by Headmaster');
                              notify(lang === 'bn' ? 'ছুটি অনুমোদিত।' : 'Leave approved.');
                            }}
                            className="px-3 py-1 rounded-lg bg-emerald-600 text-white font-bold"
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              updateTeacherLeaveStatus(lv.id, 'rejected', 'Declined by Headmaster');
                              notify(lang === 'bn' ? 'ছুটি নামঞ্জুর।' : 'Leave declined.');
                            }}
                            className="px-3 py-1 rounded-lg border border-rose-200 text-rose-600 font-bold"
                          >
                            Decline
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Disciplinary Records */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <form
              onSubmit={handleAddDiscipline}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3"
            >
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-amber-600" />
                {lang === 'bn' ? 'শৃঙ্খলা ও আচরণ রেকর্ড' : 'Log Disciplinary Record'}
              </h3>
              <select
                value={disciplineForm.studentId}
                onChange={(e) => setDisciplineForm((p) => ({ ...p, studentId: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold"
              >
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} (Class {s.classId} · #{s.roll})
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={disciplineForm.category}
                  onChange={(e) =>
                    setDisciplineForm((p) => ({ ...p, category: e.target.value as DisciplinaryRecord['category'] }))
                  }
                  className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold"
                >
                  <option value="Conduct">Conduct</option>
                  <option value="Attendance">Attendance</option>
                  <option value="Academic">Academic</option>
                  <option value="DressCode">DressCode</option>
                  <option value="Other">Other</option>
                </select>
                <select
                  value={disciplineForm.severity}
                  onChange={(e) =>
                    setDisciplineForm((p) => ({ ...p, severity: e.target.value as DisciplinaryRecord['severity'] }))
                  }
                  className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>
              <textarea
                required
                rows={2}
                value={disciplineForm.description}
                onChange={(e) => setDisciplineForm((p) => ({ ...p, description: e.target.value }))}
                placeholder={lang === 'bn' ? 'ঘটনার বিবরণ...' : 'Incident description...'}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
              />
              <input
                value={disciplineForm.actionTaken}
                onChange={(e) => setDisciplineForm((p) => ({ ...p, actionTaken: e.target.value }))}
                placeholder={lang === 'bn' ? 'গৃহীত পদক্ষেপ / পরামর্শ' : 'Action taken / counseling'}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
              />
              <button type="submit" className="w-full py-2.5 rounded-xl bg-[#0066FF] text-white text-xs font-bold">
                {lang === 'bn' ? 'রেকর্ড সংরক্ষণ' : 'Save Record'}
              </button>
            </form>

            <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {lang === 'bn' ? 'শিক্ষার্থীদের শৃঙ্খলা তালিকা' : 'Student Disciplinary Log'}
              </h3>
              {disciplinaryRecords.length === 0 ? (
                <p className="text-xs text-slate-500 py-6 text-center">
                  {lang === 'bn' ? 'কোনো শৃঙ্খলা অভিযোগ নেই।' : 'No disciplinary records logged.'}
                </p>
              ) : (
                <div className="space-y-2.5">
                  {disciplinaryRecords.map((rec) => (
                    <div
                      key={rec.id}
                      className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-3 text-xs"
                    >
                      <div className="space-y-0.5 max-w-xl">
                        <p className="font-bold text-slate-900 dark:text-white">
                          {rec.studentName} (Class {rec.classId} · Roll {rec.roll}) · {rec.category}
                        </p>
                        <p className="text-slate-600 dark:text-slate-300">{rec.description}</p>
                        {rec.actionTaken && (
                          <p className="text-[11px] text-slate-500">Action: {rec.actionTaken}</p>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <span
                          className={`text-[11px] font-bold uppercase ${
                            rec.status === 'resolved'
                              ? 'text-emerald-600'
                              : rec.status === 'reviewed'
                              ? 'text-blue-600'
                              : 'text-amber-600'
                          }`}
                        >
                          {rec.status}
                        </span>
                        {rec.status !== 'resolved' && (
                          <button
                            type="button"
                            onClick={async () => {
                              const nextStatus = rec.status === 'open' ? 'reviewed' : 'resolved';
                              await updateDisciplinaryRecord(rec.id, { status: nextStatus });
                              notify(`Marked as ${nextStatus}.`);
                            }}
                            className="px-2.5 py-1 rounded-lg bg-[#0066FF] text-white text-[11px] font-bold"
                          >
                            {rec.status === 'open' ? 'Mark Reviewed' : 'Resolve'}
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 6. NOTICES & BROADCASTS TAB */}
      {activeTab === 'notices' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <form
            onSubmit={handlePublishNotice}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3"
          >
            <h2 className="text-base font-black text-slate-900 dark:text-white">
              {lang === 'bn' ? 'অফিসিয়াল স্কুল নোটিশ প্রকাশ' : 'Publish Official School Notice'}
            </h2>
            <input
              required
              value={noticeForm.titleEn}
              onChange={(e) => setNoticeForm((p) => ({ ...p, titleEn: e.target.value }))}
              placeholder="Notice Title (English)"
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold"
            />
            <input
              value={noticeForm.titleBn}
              onChange={(e) => setNoticeForm((p) => ({ ...p, titleBn: e.target.value }))}
              placeholder="নোটিশের শিরোনাম (বাংলা)"
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold"
            />
            <select
              value={noticeForm.category}
              onChange={(e) => setNoticeForm((p) => ({ ...p, category: e.target.value as typeof noticeForm.category }))}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold"
            >
              <option value="General">General</option>
              <option value="Exam">Exam</option>
              <option value="Admission">Admission</option>
              <option value="Holiday">Holiday</option>
            </select>
            <textarea
              required
              rows={3}
              value={noticeForm.descEn}
              onChange={(e) => setNoticeForm((p) => ({ ...p, descEn: e.target.value }))}
              placeholder="Notice description (English)..."
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
            />
            <textarea
              rows={2}
              value={noticeForm.descBn}
              onChange={(e) => setNoticeForm((p) => ({ ...p, descBn: e.target.value }))}
              placeholder="নোটিশের বিস্তারিত (বাংলা)..."
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
            />
            <button type="submit" className="px-4 py-2.5 rounded-xl bg-[#0066FF] text-white text-xs font-bold">
              {lang === 'bn' ? 'নোটিশ প্রকাশ করুন' : 'Publish Notice'}
            </button>

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2 max-h-56 overflow-y-auto">
              {notices.slice(0, 8).map((n) => (
                <div key={n.id} className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 text-xs">
                  <div className="min-w-0">
                    <p className="font-bold text-slate-900 dark:text-white truncate">{t(n.title)}</p>
                    <p className="text-[11px] text-slate-500 tabular-nums">{n.date} · {n.category}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteNotice(n.id)}
                    className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </form>

          <form
            onSubmit={handleSendBroadcast}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3"
          >
            <h2 className="text-base font-black text-slate-900 dark:text-white">
              {lang === 'bn' ? 'পোর্টাল জরুরি বার্তা পাঠান' : 'Targeted Role Broadcast'}
            </h2>
            <input
              required
              value={broadcastForm.title}
              onChange={(e) => setBroadcastForm((p) => ({ ...p, title: e.target.value }))}
              placeholder="Broadcast Title"
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={broadcastForm.targetRole}
                onChange={(e) =>
                  setBroadcastForm((p) => ({ ...p, targetRole: e.target.value as typeof broadcastForm.targetRole }))
                }
                className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold"
              >
                <option value="all">All Roles</option>
                <option value="teacher">Teachers</option>
                <option value="student">Students</option>
                <option value="parent">Guardians</option>
                <option value="accountant">Accountants</option>
              </select>
              <select
                value={broadcastForm.priority}
                onChange={(e) =>
                  setBroadcastForm((p) => ({ ...p, priority: e.target.value as typeof broadcastForm.priority }))
                }
                className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold"
              >
                <option value="normal">Normal Priority</option>
                <option value="urgent">Urgent Alert</option>
              </select>
            </div>
            <textarea
              required
              rows={4}
              value={broadcastForm.message}
              onChange={(e) => setBroadcastForm((p) => ({ ...p, message: e.target.value }))}
              placeholder="Announcement details..."
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
            />
            <button type="submit" className="px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold">
              {lang === 'bn' ? 'বার্তা পাঠান' : 'Send Broadcast'}
            </button>
          </form>
        </div>
      )}

      {/* 7. CERTIFICATES & READ-ONLY FEE SUMMARY TAB */}
      {activeTab === 'certificates' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <form
              onSubmit={handleIssueCertificate}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3"
            >
              <h2 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
                <Award className="w-4 h-4 text-[#0066FF]" />
                {lang === 'bn' ? 'সনদপত্র ইস্যু করুন' : 'Issue Official Certificate'}
              </h2>
              <select
                value={certForm.studentId}
                onChange={(e) => setCertForm((p) => ({ ...p, studentId: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold"
              >
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} (Class {s.classId} · #{s.roll})
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={certForm.type}
                  onChange={(e) => setCertForm((p) => ({ ...p, type: e.target.value as CertificateType }))}
                  className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold"
                >
                  <option value="Character">Character</option>
                  <option value="Transfer">Transfer</option>
                  <option value="Testimonial">Testimonial</option>
                  <option value="Bonafide">Bonafide</option>
                </select>
                <input
                  value={certForm.session}
                  onChange={(e) => setCertForm((p) => ({ ...p, session: e.target.value }))}
                  placeholder="2026"
                  className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold tabular-nums"
                />
              </div>
              <input
                value={certForm.remarks}
                onChange={(e) => setCertForm((p) => ({ ...p, remarks: e.target.value }))}
                placeholder="Remarks (optional)"
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
              />
              <button type="submit" className="w-full py-2.5 rounded-xl bg-[#0066FF] text-white text-xs font-bold">
                {lang === 'bn' ? 'সনদ ইস্যু করুন' : 'Issue Certificate'}
              </button>
            </form>

            <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  {lang === 'bn' ? 'ইস্যুকৃত সনদপত্রের তালিকা' : 'Issued Certificates Register'}
                </h3>
                <span className="text-xs font-bold text-slate-500 tabular-nums">{certificates.length}</span>
              </div>
              {certificates.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500">
                  {lang === 'bn' ? 'এখনো কোনো সনদ ইস্যু করা হয়নি।' : 'No certificates issued yet.'}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 dark:bg-slate-800 text-[11px] font-bold uppercase text-slate-500">
                      <tr>
                        <th className="px-4 py-3">Cert No</th>
                        <th className="px-4 py-3">Student</th>
                        <th className="px-4 py-3">Type</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {certificates.map((c) => {
                        const matchedSt = students.find((s) => s.id === c.studentId);
                        return (
                          <tr key={c.id}>
                            <td className="px-4 py-3 font-bold tabular-nums">{c.certificateNo}</td>
                            <td className="px-4 py-3 font-semibold">
                              {c.studentName} (C{c.classId} · #{c.roll})
                            </td>
                            <td className="px-4 py-3">{c.type}</td>
                            <td className="px-4 py-3">
                              <span className={`font-bold uppercase ${c.status === 'issued' ? 'text-emerald-600' : 'text-rose-600'}`}>
                                {c.status}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-right space-x-2">
                              {matchedSt && c.status === 'issued' && (
                                <button
                                  type="button"
                                  onClick={() => setCertModalStudent(matchedSt)}
                                  className="text-xs font-bold text-[#0066FF] hover:underline"
                                >
                                  Print
                                </button>
                              )}
                              {c.status === 'issued' && (
                                <button
                                  type="button"
                                  onClick={async () => {
                                    await revokeCertificate(c.id);
                                    notify('Certificate revoked.');
                                  }}
                                  className="text-xs font-bold text-rose-600 hover:underline"
                                >
                                  Revoke
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>

          {/* Read-only Fee Collection Summary */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Wallet className="w-4 h-4 text-emerald-600" />
                  {lang === 'bn' ? 'ফি আদায়ের সারসংক্ষেপ (শুধুমাত্র দেখার জন্য)' : 'Fee Collection Summary (Read-Only)'}
                </h3>
                <p className="text-xs text-slate-500">
                  {lang === 'bn' ? 'হিসাব বিভাগের সরাসরি লেনদেন এখান থেকে পরিবর্তনযোগ্য নয়' : 'Financial overview visible to Headmaster without edit privileges'}
                </p>
              </div>
              <div className="flex gap-4 text-xs tabular-nums">
                <div>
                  <span className="text-slate-500">Collected: </span>
                  <span className="font-black text-emerald-600">৳{feeSummaryReadOnly.collected.toLocaleString()}</span>
                </div>
                <div>
                  <span className="text-slate-500">Due: </span>
                  <span className="font-black text-amber-600">৳{feeSummaryReadOnly.due.toLocaleString()}</span>
                </div>
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {feeSummaryReadOnly.byClass.map((row) => (
                <div key={row.classId} className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-xs tabular-nums">
                  <p className="font-bold text-slate-900 dark:text-white">Class {row.classId}</p>
                  <p className="text-emerald-600 font-bold mt-1">Paid: ৳{row.collected.toLocaleString()}</p>
                  <p className="text-amber-600 font-semibold">Due: ৳{row.due.toLocaleString()}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {certModalStudent && (
        <StudentCertificateModal
          open={Boolean(certModalStudent)}
          onClose={() => setCertModalStudent(null)}
          studentName={certModalStudent.name}
          classId={certModalStudent.classId}
          roll={certModalStudent.roll}
          section={certModalStudent.section}
        />
      )}
    </ErpShell>
  );
};

export default HeadmasterPortal;
