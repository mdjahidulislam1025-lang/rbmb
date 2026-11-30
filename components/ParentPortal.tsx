import * as React from 'react';
import * as RouterDom from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  ClipboardCheck,
  Award,
  TrendingUp,
  Bell,
  Calendar,
  MessageSquare,
  Send,
  CheckCircle2,
  BookOpen,
  BookOpenCheck,
  ShieldCheck,
  Clock,
  XCircle,
  Receipt,
  Printer,
  Download,
  Megaphone,
  IdCard,
  CalendarDays,
  CalendarClock,
} from 'lucide-react';
import { useApp } from '../App';
import { FeeRecord, SchoolStudent } from '../types';
import { calculateOverallGpa, phonesMatch, buildStudentRegistrationNo, normalizeStudentRegistrationNo } from '../utils/security';
import { getDhakaTodayISO, getDhakaYear } from '../utils/dhakaTime';
import { exportCsv } from '../utils/exportUtils';
import { dedupeStudentFees, normalizeRollKey } from '../utils/feeDedupe';
import { AcademicReportCard } from './AcademicReportCard';
import { FeeReceiptModal } from './FeeReceiptModal';
import { StudentIdAdmitCard } from './StudentIdAdmitCard';
import { ErpShell, ErpNavItem, EmptyState } from './erp/ErpShell';
import { AcademicOverviewChart } from './erp/ErpCharts';

const { useState, useMemo } = React;
const { Link } = RouterDom;

type ParentTab =
  | 'overview'
  | 'results'
  | 'attendance'
  | 'homework'
  | 'fees'
  | 'routine'
  | 'holidays'
  | 'notices'
  | 'messages';

export const ParentPortal: React.FC = () => {
  const {
    lang,
    t,
    user,
    firebaseUser,
    updateUser,
    students,
    attendanceRecords,
    studentAttendance,
    homeworkList,
    assignmentSubmissions,
    examMarks,
    examRoutines,
    classRoutines,
    notices,
    holidays,
    teachers,
    parentMessages,
    sendParentMessage,
    meetingRequests,
    createMeetingRequest,
    parentLinks,
    requestParentStudentLink,
    feeRecords,
    portalNotifications,
    updateStudent,
    settings,
  } = useApp();
  const activeYear = getDhakaYear();
  const todayIso = getDhakaTodayISO();

  const [activeTab, setActiveTab] = useState<ParentTab>('overview');
  const [searchQuery, setSearchQuery] = useState('');
  const [verifyPhoneInput, setVerifyPhoneInput] = useState<string>('');
  const [verifyError, setVerifyError] = useState<string>('');
  const [relationship, setRelationship] = useState<'Father' | 'Mother' | 'Guardian'>(user?.relationship || 'Father');
  const [isRequestingLink, setIsRequestingLink] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [reportCardOpen, setReportCardOpen] = useState(false);
  const [activeReceipt, setActiveReceipt] = useState<FeeRecord | null>(null);
  const [idCardOpen, setIdCardOpen] = useState(false);
  const [selectedChildId, setSelectedChildId] = useState<string>('');

  const [msgForm, setMsgForm] = useState({
    teacherId: teachers[0]?.id || '',
    subject: '',
    message: '',
  });

  const [meetingForm, setMeetingForm] = useState({
    teacherId: teachers[0]?.id || '',
    preferredDate: todayIso,
    preferredTime: '11:30 AM',
    topic: '',
  });

  const notify = (text: string) => {
    setToast(text);
    setTimeout(() => setToast(null), 3000);
  };

  // Resolve ALL children verified for this guardian account
  const linkedChildren = useMemo(() => {
    if (!user) return [] as SchoolStudent[];
    const result: SchoolStudent[] = [];
    const seen = new Set<string>();
    const addIfNew = (st?: SchoolStudent) => {
      if (st && !seen.has(st.id)) {
        seen.add(st.id);
        result.push(st);
      }
    };

    if (user.linkedStudentId) {
      addIfNew(students.find((s) => s.id === user.linkedStudentId));
    }
    if (Array.isArray(user.linkedStudentIds)) {
      user.linkedStudentIds.forEach((sid) => {
        addIfNew(students.find((s) => s.id === sid));
      });
    }
    if (user.linkedChildClass && user.linkedChildRoll) {
      addIfNew(
        students.find(
          (s) => s.classId === user.linkedChildClass && s.roll.trim() === (user.linkedChildRoll || '').trim()
        )
      );
    }
    if (user.phone) {
      students.forEach((s) => {
        if (phonesMatch(user.phone, s.guardianMobile)) {
          addIfNew(s);
        }
      });
    }
    return result;
  }, [students, user]);

  const matchedChild = useMemo(() => {
    if (linkedChildren.length === 0) return undefined;
    if (selectedChildId) {
      const picked = linkedChildren.find((c) => c.id === selectedChildId);
      if (picked) return picked;
    }
    return linkedChildren[0];
  }, [linkedChildren, selectedChildId]);

  const childClass = matchedChild?.classId || user?.linkedChildClass || '';
  const childRoll = matchedChild?.roll || user?.linkedChildRoll || '';
  const hasBoundStudent = Boolean(childClass && childRoll);

  const childRegNo = useMemo(() => {
    if (!hasBoundStudent) return '';
    return (
      normalizeStudentRegistrationNo(
        matchedChild?.registrationNo,
        childClass,
        childRoll,
        matchedChild?.session || String(activeYear)
      ) || buildStudentRegistrationNo(childClass, childRoll, matchedChild?.session || String(activeYear))
    );
  }, [hasBoundStudent, matchedChild, childClass, childRoll, activeYear]);

  const currentLinkRequest = useMemo(() => {
    if (!hasBoundStudent) return null;
    return parentLinks.find((l) => l.classId === childClass && l.roll.trim() === childRoll.trim()) || null;
  }, [parentLinks, hasBoundStudent, childClass, childRoll]);

  const handleVerifyStudentPhoneOnce = async (e: React.FormEvent) => {
    e.preventDefault();
    setVerifyError('');
    if (!user || hasBoundStudent) return;
    const matchedList = students.filter((s) => phonesMatch(verifyPhoneInput, s.guardianMobile));
    if (matchedList.length === 0) {
      setVerifyError(
        lang === 'bn'
          ? 'এই মোবাইল নম্বরের সাথে কোনো নিবন্ধিত শিক্ষার্থীর তথ্য মেলেনি।'
          : 'No registered student found matching this mobile number.'
      );
      return;
    }
    const primary = matchedList[0];
    await updateUser({
      ...user,
      phone: verifyPhoneInput.trim(),
      relationship,
      linkedStudentId: primary.id,
      linkedStudentIds: matchedList.map((s) => s.id),
      linkedChildClass: primary.classId,
      linkedChildRoll: primary.roll,
      linkedChildName: primary.name,
    });
    setSelectedChildId(primary.id);
    if (firebaseUser) {
      for (const child of matchedList) {
        await requestParentStudentLink({
          classId: child.classId,
          roll: child.roll,
          relationship,
        });
      }
    }
    notify(
      lang === 'bn'
        ? matchedList.length > 1
          ? `এই নম্বরে থাকা ${matchedList.length} জন শিক্ষার্থীর প্রোফাইল যাচাই ও সংযুক্ত হয়েছে!`
          : 'সন্তানের প্রোফাইল যাচাই ও সংযুক্ত হয়েছে!'
        : matchedList.length > 1
        ? `${matchedList.length} linked children verified and connected!`
        : 'Child profile verified and locked!'
    );
  };

  const handleRequestVerifiedLink = async () => {
    if (!firebaseUser || !hasBoundStudent) return;
    setIsRequestingLink(true);
    const ok = await requestParentStudentLink({
      classId: childClass,
      roll: childRoll.trim(),
      relationship,
    });
    setIsRequestingLink(false);
    if (ok) {
      notify(
        lang === 'bn'
          ? 'যাচাইয়ের জন্য আবেদন পাঠানো হয়েছে! শিক্ষক অনুমোদন করলে তথ্য দেখতে পাবেন।'
          : 'Verification request submitted! Data unlocks once approved by a teacher.'
      );
    } else {
      notify(lang === 'bn' ? 'আবেদন পাঠানো যায়নি।' : 'Could not submit verification request.');
    }
  };

  const childMarks = useMemo(
    () =>
      hasBoundStudent
        ? examMarks.filter((m) => {
            if (m.classId !== childClass) return false;
            if (matchedChild && m.studentId) {
              return m.studentId === matchedChild.id;
            }
            return m.roll.trim() === childRoll.trim();
          })
        : [],
    [hasBoundStudent, examMarks, childClass, childRoll, matchedChild]
  );

  const gpaStats = useMemo(() => calculateOverallGpa(childMarks), [childMarks]);

  const childAttendance = useMemo(() => {
    if (!hasBoundStudent) return [];
    const byDate = new Map<string, { id: string; date: string; status: string; teacherName: string }>();
    studentAttendance
      .filter((sa) => sa.classId === childClass && sa.roll.trim() === childRoll.trim())
      .forEach((sa) => {
        byDate.set(sa.date, {
          id: sa.id,
          date: sa.date,
          status: sa.status,
          teacherName: sa.teacherName,
        });
      });

    attendanceRecords
      .filter((r) => r.classId === childClass)
      .forEach((sheet) => {
        const st = matchedChild ? sheet.records?.[matchedChild.id] : undefined;
        if (st && !byDate.has(sheet.date)) {
          byDate.set(sheet.date, {
            id: sheet.id,
            date: sheet.date,
            status: st,
            teacherName: sheet.teacherName,
          });
        }
      });

    return Array.from(byDate.values()).sort((a, b) => b.date.localeCompare(a.date));
  }, [hasBoundStudent, studentAttendance, attendanceRecords, childClass, childRoll, matchedChild]);

  const attendancePct = useMemo(() => {
    if (childAttendance.length === 0) return 0;
    const presentOrLate = childAttendance.filter((a) => a.status === 'present' || a.status === 'late').length;
    return Math.round((presentOrLate / childAttendance.length) * 100);
  }, [childAttendance]);

  const childExamRoutine = useMemo(
    () => (hasBoundStudent ? examRoutines.filter((r) => r.classId === childClass) : []),
    [hasBoundStudent, examRoutines, childClass]
  );

  const childClassRoutine = useMemo(
    () => (hasBoundStudent ? classRoutines.find((r) => r.classId === childClass) : undefined),
    [hasBoundStudent, classRoutines, childClass]
  );

  const childHomeworks = useMemo(
    () => (hasBoundStudent ? homeworkList.filter((h) => h.classId === childClass) : []),
    [hasBoundStudent, homeworkList, childClass]
  );

  const myMessages = useMemo(
    () =>
      hasBoundStudent
        ? parentMessages.filter(
            (m) =>
              (m.classId === childClass && m.roll.trim() === childRoll.trim()) ||
              (user?.userId && m.ownerUid === user.userId)
          )
        : [],
    [hasBoundStudent, parentMessages, childClass, childRoll, user]
  );

  const myMeetings = useMemo(
    () =>
      hasBoundStudent
        ? meetingRequests.filter(
            (mr) =>
              (mr.classId === childClass && mr.roll.trim() === childRoll.trim()) ||
              (user?.userId && mr.ownerUid === user.userId)
          )
        : [],
    [hasBoundStudent, meetingRequests, childClass, childRoll, user]
  );

  const childFees = useMemo(() => {
    if (!hasBoundStudent) return [];
    const targetRoll = normalizeRollKey(childRoll);
    const matched = feeRecords.filter(
      (f) => f.classId === childClass && normalizeRollKey(f.roll) === targetRoll
    );
    return dedupeStudentFees(matched).sort((a, b) => b.dueDate.localeCompare(a.dueDate));
  }, [hasBoundStudent, feeRecords, childClass, childRoll]);

  const childFeeSummary = useMemo(() => {
    const billed = childFees.reduce((s, f) => s + f.amount, 0);
    const paid = childFees.reduce((s, f) => s + f.paidAmount, 0);
    const due = childFees.reduce(
      (s, f) =>
        f.status === 'waived'
          ? s
          : s + Math.max(0, f.amount - (f.discountAmount || 0) - f.paidAmount),
      0
    );
    return { billed, paid, due };
  }, [childFees]);

  const guardianAlerts = useMemo(
    () =>
      portalNotifications.filter(
        (n) =>
          (n.targetRole === 'all' || n.targetRole === 'parent') &&
          (!n.classId || n.classId === 'all' || (hasBoundStudent && n.classId === childClass))
      ),
    [portalNotifications, hasBoundStudent, childClass]
  );

  const selectedTeacherObj = useMemo(
    () => teachers.find((tc) => tc.id === msgForm.teacherId) || teachers[0],
    [teachers, msgForm.teacherId]
  );

  const selectedMeetingTeacher = useMemo(
    () => teachers.find((tc) => tc.id === meetingForm.teacherId) || teachers[0],
    [teachers, meetingForm.teacherId]
  );

  const performanceChartData = useMemo(() => {
    const pts = childMarks.slice(0, 8).map((m) => ({
      label: m.subject.slice(0, 8),
      a: m.totalMarks > 0 ? Math.round((m.obtainedMarks / m.totalMarks) * 100) : 0,
      b: 75,
    }));
    const fallback = [{ label: 'Overall', a: gpaStats.averagePct || 0, b: 75 }];
    const series = pts.length > 0 ? pts : fallback;
    return {
      year: series,
      month: series,
      lastYear: series.map((p) => ({ ...p, a: Math.max(0, p.a - 4) })),
    };
  }, [childMarks, gpaStats.averagePct]);

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!hasBoundStudent || !msgForm.subject.trim() || !msgForm.message.trim()) return;
    sendParentMessage({
      id: `pm-${Date.now()}`,
      parentName: user?.name || 'Guardian',
      studentName: matchedChild?.name || user?.linkedChildName || `Roll ${childRoll}`,
      classId: childClass,
      roll: childRoll.trim(),
      teacherId: selectedTeacherObj?.id,
      teacherCode: selectedTeacherObj?.teacherCode,
      teacherName: selectedTeacherObj ? t(selectedTeacherObj.name) : 'Md. Abdul Karim',
      subject: msgForm.subject.trim(),
      message: msgForm.message.trim(),
      status: 'open',
      createdDate: todayIso,
    });
    setMsgForm((prev) => ({ ...prev, subject: '', message: '' }));
    notify(
      lang === 'bn'
        ? 'শুধুমাত্র নির্বাচিত শিক্ষকের নিকট বার্তা পাঠানো হয়েছে!'
        : 'Private message sent exclusively to the selected teacher!'
    );
  };

  const handleRequestMeeting = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hasBoundStudent || !meetingForm.topic.trim()) return;
    await createMeetingRequest({
      id: `mtg-${Date.now()}`,
      ownerUid: user?.userId,
      parentName: user?.name || 'Guardian',
      studentId: matchedChild?.id,
      studentName: matchedChild?.name || user?.linkedChildName || `Roll ${childRoll}`,
      classId: childClass,
      roll: childRoll.trim(),
      teacherId: selectedMeetingTeacher?.id,
      teacherName: selectedMeetingTeacher ? t(selectedMeetingTeacher.name) : 'Class Teacher',
      preferredDate: meetingForm.preferredDate,
      preferredTime: meetingForm.preferredTime,
      topic: meetingForm.topic.trim(),
      status: 'pending',
      createdDate: todayIso,
    });
    setMeetingForm((p) => ({ ...p, topic: '' }));
    notify(lang === 'bn' ? 'শিক্ষকের সাথে সাক্ষাতের অনুরোধ পাঠানো হয়েছে!' : 'Teacher meeting request submitted!');
  };

  const erpNavItems: ErpNavItem[] = [
    { id: 'overview', label: lang === 'bn' ? 'অগ্রগতি ও সারসংক্ষেপ' : 'Child Overview', icon: <LayoutDashboard className="w-4 h-4" />, section: lang === 'bn' ? 'প্রধান' : 'Overview' },
    { id: 'results', label: lang === 'bn' ? 'পরীক্ষার ফলাফল' : 'Exam Results', icon: <Award className="w-4 h-4" />, section: lang === 'bn' ? 'একাডেমিক' : 'Academics' },
    { id: 'attendance', label: lang === 'bn' ? 'দৈনিক উপস্থিতি' : 'Attendance Monitor', icon: <ClipboardCheck className="w-4 h-4" />, section: lang === 'bn' ? 'একাডেমিক' : 'Academics' },
    { id: 'homework', label: lang === 'bn' ? 'হোমওয়ার্ক ও কাজ' : 'Homework Monitor', icon: <BookOpenCheck className="w-4 h-4" />, badge: childHomeworks.length || undefined, section: lang === 'bn' ? 'একাডেমিক' : 'Academics' },
    { id: 'routine', label: lang === 'bn' ? 'ক্লাস ও পরীক্ষার রুটিন' : 'Routine & Exams', icon: <Calendar className="w-4 h-4" />, section: lang === 'bn' ? 'একাডেমিক' : 'Academics' },
    { id: 'fees', label: lang === 'bn' ? 'বেতন ও ফি রশিদ' : 'Fees & Receipts', icon: <Receipt className="w-4 h-4" />, badge: childFeeSummary.due > 0 ? `৳${childFeeSummary.due}` : undefined, section: lang === 'bn' ? 'আর্থিক ও যোগাযোগ' : 'Finance & Info' },
    { id: 'notices', label: lang === 'bn' ? 'ঘোষণা ও নোটিশ' : 'Announcements', icon: <Bell className="w-4 h-4" />, badge: guardianAlerts.length || undefined, section: lang === 'bn' ? 'আর্থিক ও যোগাযোগ' : 'Finance & Info' },
    { id: 'holidays', label: lang === 'bn' ? `ছুটির তালিকা (${activeYear})` : `Holidays (${activeYear})`, icon: <CalendarDays className="w-4 h-4" />, section: lang === 'bn' ? 'আর্থিক ও যোগাযোগ' : 'Finance & Info' },
    { id: 'messages', label: lang === 'bn' ? 'শিক্ষক যোগাযোগ ও সাক্ষাৎ' : 'Teacher & Meetings', icon: <MessageSquare className="w-4 h-4" />, badge: myMeetings.filter((m) => m.status === 'pending').length || undefined, section: lang === 'bn' ? 'আর্থিক ও যোগাযোগ' : 'Finance & Info' },
  ];

  const qLower = searchQuery.trim().toLowerCase();

  return (
    <>
      <ErpShell
        roleLabel={lang === 'bn' ? 'অভিভাবক পোর্টাল' : 'Guardian Portal'}
        portalTitle={matchedChild ? `${matchedChild.name} · Class ${childClass}` : user?.name || 'Parent'}
        navItems={erpNavItems}
        activeTab={activeTab}
        onSelectTab={(id) => setActiveTab(id as ParentTab)}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder={lang === 'bn' ? 'ফলাফল, ফি, হোমওয়ার্ক বা নোটিশ খুঁজুন...' : 'Search marks, fees, homework, notices...'}
        showHeroBanner={activeTab === 'overview'}
        heroTitle={
          hasBoundStudent
            ? `${matchedChild?.name || user?.linkedChildName || `Roll ${childRoll}`} — ${lang === 'bn' ? 'অভিভাবক মনিটরিং' : 'Guardian Monitoring'}`
            : t(settings.name)
        }
        heroSubtitle={
          hasBoundStudent
            ? lang === 'bn'
              ? `${childClass}ম শ্রেণী · রোল ${childRoll} · রেজি: ${childRegNo}`
              : `Class ${childClass} · Roll ${childRoll} · Reg: ${childRegNo}`
            : lang === 'bn'
            ? 'সন্তানের পড়াশোনা, উপস্থিতি, ফি রশিদ এবং শিক্ষকের সাথে সরাসরি যোগাযোগ'
            : 'Monitor child attendance, exam results, fee invoices, and communicate with teachers'
        }
        headerActions={
          hasBoundStudent ? (
            <button
              type="button"
              onClick={() => setIdCardOpen(true)}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 text-xs font-bold text-[#0066FF] dark:text-blue-300"
            >
              <IdCard className="w-3.5 h-3.5" />
              <span>{lang === 'bn' ? 'আইডি কার্ড' : 'Child ID'}</span>
            </button>
          ) : undefined
        }
      >
        {toast && (
          <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[150] bg-slate-900 text-white px-5 py-3 rounded-2xl shadow-2xl flex items-center gap-2 text-xs font-bold">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>{toast}</span>
          </div>
        )}

        {/* Linked Child Verification or Child Switcher */}
        {!hasBoundStudent ? (
          <form
            onSubmit={handleVerifyStudentPhoneOnce}
            className="bg-amber-50 dark:bg-amber-950/40 p-6 rounded-2xl border border-amber-200 dark:border-amber-800 space-y-4"
          >
            <div className="space-y-1">
              <h3 className="text-base font-black text-amber-950 dark:text-amber-200 flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-amber-600" />
                {lang === 'bn' ? 'সন্তানের নিবন্ধিত মোবাইল নম্বর দিয়ে যাচাই করুন' : "Verify with Student's Registered Mobile Number"}
              </h3>
              <p className="text-xs text-amber-800 dark:text-amber-300">
                {lang === 'bn'
                  ? 'অন্য কোনো শিক্ষার্থীর তথ্য সুরক্ষার জন্য শুধুমাত্র শিক্ষার্থীর দেওয়া মোবাইল নম্বর দিয়ে একবার সংযুক্ত হতে হবে।'
                  : "To protect student privacy, enter the exact mobile number registered by your child to view only your child's information."}
              </p>
            </div>
            {verifyError && <p className="text-xs font-bold text-rose-600 dark:text-rose-300">{verifyError}</p>}
            <div className="flex flex-wrap gap-3 items-end">
              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                  {lang === 'bn' ? 'সম্পর্ক' : 'Relationship'}
                </label>
                <select
                  value={relationship}
                  onChange={(e) => setRelationship(e.target.value as 'Father' | 'Mother' | 'Guardian')}
                  className="px-3 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-bold"
                >
                  <option value="Father">{lang === 'bn' ? 'পিতা' : 'Father'}</option>
                  <option value="Mother">{lang === 'bn' ? 'মাতা' : 'Mother'}</option>
                  <option value="Guardian">{lang === 'bn' ? 'অভিভাবক' : 'Guardian'}</option>
                </select>
              </div>
              <div className="flex-1 min-w-[200px]">
                <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                  {lang === 'bn' ? 'শিক্ষার্থীর মোবাইল নম্বর' : 'Student Mobile Number'}
                </label>
                <input
                  required
                  type="tel"
                  value={verifyPhoneInput}
                  onChange={(e) => setVerifyPhoneInput(e.target.value)}
                  placeholder="01712-667788"
                  className="w-full px-4 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-bold"
                />
              </div>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-[#0066FF] hover:bg-blue-700 text-white text-xs font-extrabold"
              >
                {lang === 'bn' ? 'যাচাই ও সংযুক্ত করুন' : 'Verify & Link Child'}
              </button>
            </div>
          </form>
        ) : (
          <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-2xl overflow-hidden bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 flex items-center justify-center shrink-0">
                  {matchedChild?.photo ? (
                    <img src={matchedChild.photo} alt={matchedChild.name} className="w-full h-full object-cover" />
                  ) : (
                    <Users className="w-6 h-6 text-[#0066FF]" />
                  )}
                </div>
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-black text-slate-900 dark:text-white">
                      {matchedChild?.name || user?.linkedChildName || `Roll ${childRoll}`}
                    </h3>
                    <span className="px-2.5 py-0.5 rounded-lg bg-blue-50 dark:bg-blue-950 text-[#0066FF] dark:text-blue-300 text-[11px] font-extrabold">
                      {lang === 'bn' ? `${childClass}ম শ্রেণী` : `Class ${childClass}`} ·{' '}
                      {lang === 'bn' ? `রোল ${childRoll}` : `Roll ${childRoll}`}
                      {matchedChild?.section ? ` (${matchedChild.section})` : ''}
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                    {lang === 'bn' ? 'রেজিস্ট্রেশন নং:' : 'Reg No:'}{' '}
                    <span className="font-bold text-slate-700 dark:text-slate-200">{childRegNo}</span>
                    {(matchedChild?.guardianMobile || user?.phone) && (
                      <> · {matchedChild?.guardianMobile || user?.phone}</>
                    )}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setIdCardOpen(true)}
                  className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-blue-50 dark:hover:bg-slate-700 flex items-center gap-1.5 whitespace-nowrap"
                >
                  <IdCard className="w-3.5 h-3.5 text-[#0066FF]" />
                  {lang === 'bn' ? 'আইডি কার্ড' : 'ID Card'}
                </button>
                <button
                  type="button"
                  onClick={() => setReportCardOpen(true)}
                  className="px-4 py-2 rounded-xl bg-[#0066FF] hover:bg-blue-700 text-white flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Printer className="w-3.5 h-3.5" />
                  {lang === 'bn' ? 'রিপোর্ট কার্ড' : 'Report Card'}
                </button>
              </div>
            </div>

            {linkedChildren.length > 1 && (
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
                <p className="text-[11px] font-extrabold uppercase tracking-wide text-[#0066FF] flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5" />
                  {lang === 'bn'
                    ? `এই মোবাইল নম্বরে নিবন্ধিত সন্তানেরা (${linkedChildren.length} জন):`
                    : `Linked Children on This Number (${linkedChildren.length}):`}
                </p>
                <div className="flex flex-wrap gap-2">
                  {linkedChildren.map((child) => {
                    const isActiveChild = matchedChild?.id === child.id;
                    return (
                      <button
                        key={child.id}
                        type="button"
                        onClick={() => setSelectedChildId(child.id)}
                        className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 border ${
                          isActiveChild
                            ? 'bg-[#0066FF] text-white border-[#0066FF]'
                            : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        <span>{child.name}</span>
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold tabular-nums ${
                            isActiveChild ? 'bg-white/20 text-white' : 'bg-white dark:bg-slate-900 text-slate-500'
                          }`}
                        >
                          {lang === 'bn' ? `${child.classId}ম · রোল ${child.roll}` : `C${child.classId} · #${child.roll}`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {firebaseUser && (
              <div className="flex flex-wrap items-center justify-between gap-3 text-xs font-bold pt-2 border-t border-slate-100 dark:border-slate-800">
                {currentLinkRequest ? (
                  <span
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg uppercase ${
                      currentLinkRequest.status === 'approved'
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                        : currentLinkRequest.status === 'rejected'
                        ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                        : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                    }`}
                  >
                    {currentLinkRequest.status === 'approved' ? (
                      <ShieldCheck className="w-3.5 h-3.5" />
                    ) : currentLinkRequest.status === 'rejected' ? (
                      <XCircle className="w-3.5 h-3.5" />
                    ) : (
                      <Clock className="w-3.5 h-3.5" />
                    )}
                    {lang === 'bn'
                      ? currentLinkRequest.status === 'approved'
                        ? 'ভেরিফায়েড সংযোগ সক্রিয়'
                        : currentLinkRequest.status === 'rejected'
                        ? 'লিংক আবেদন বাতিল হয়েছে'
                        : 'শিক্ষকের অনুমোদনের অপেক্ষায়'
                      : `Link Status: ${currentLinkRequest.status}`}
                  </span>
                ) : (
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="text-slate-500 dark:text-slate-400">
                      {lang === 'bn'
                        ? 'ক্লাউডে ফলাফল ও হাজিরার পূর্ণ অ্যাক্সেস পেতে ভেরিফায়েড লিংক অনুরোধ পাঠান:'
                        : 'Submit a cloud verification request for private marks & attendance:'}
                    </span>
                    <button
                      type="button"
                      disabled={isRequestingLink}
                      onClick={handleRequestVerifiedLink}
                      className="px-3.5 py-1.5 rounded-lg bg-[#0066FF] hover:bg-blue-700 text-white text-[11px] font-bold"
                    >
                      {lang === 'bn' ? 'ভেরিফায়েড লিংক অনুরোধ' : 'Request Verified Link'}
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Overview Tab */}
        {activeTab === 'overview' && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="rounded-2xl bg-[#EEF4FF] dark:bg-blue-950/40 border border-blue-100 dark:border-blue-900 p-5">
                <p className="text-xs font-bold text-slate-600 dark:text-slate-300">{lang === 'bn' ? 'উপস্থিতির হার' : 'Attendance Rate'}</p>
                <p className="text-2xl font-black text-slate-900 dark:text-white mt-1 tabular-nums">{attendancePct}%</p>
                <p className="text-xs font-semibold text-blue-700 dark:text-blue-400 mt-1 tabular-nums">
                  {childAttendance.length} {lang === 'bn' ? 'দিনের রেকর্ড' : 'days recorded'}
                </p>
              </div>
              <div className="rounded-2xl bg-[#ECFDF5] dark:bg-emerald-950/40 border border-emerald-100 dark:border-emerald-900 p-5">
                <p className="text-xs font-bold text-slate-600 dark:text-slate-300">{lang === 'bn' ? 'বর্তমান জিপিএ' : 'Overall GPA'}</p>
                <p className="text-2xl font-black text-slate-900 dark:text-white mt-1 tabular-nums">{gpaStats.gpa}</p>
                <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 mt-1 tabular-nums">
                  {lang === 'bn' ? `গড় নম্বর: ${gpaStats.averagePct}%` : `Avg Score: ${gpaStats.averagePct}%`}
                </p>
              </div>
              <div className="rounded-2xl bg-[#FFF7ED] dark:bg-orange-950/40 border border-orange-100 dark:border-orange-900 p-5">
                <p className="text-xs font-bold text-slate-600 dark:text-slate-300">{lang === 'bn' ? 'বকেয়া ফি' : 'Pending Fees'}</p>
                <p className="text-2xl font-black text-slate-900 dark:text-white mt-1 tabular-nums">৳{childFeeSummary.due.toLocaleString()}</p>
                <p className="text-xs font-semibold text-orange-700 dark:text-orange-400 mt-1 tabular-nums">
                  {lang === 'bn' ? `পরিশোধিত ৳${childFeeSummary.paid.toLocaleString()}` : `Paid ৳${childFeeSummary.paid.toLocaleString()}`}
                </p>
              </div>
              <div className="rounded-2xl bg-[#F3E8FF] dark:bg-purple-950/40 border border-purple-100 dark:border-purple-900 p-5">
                <p className="text-xs font-bold text-slate-600 dark:text-slate-300">{lang === 'bn' ? 'আসন্ন পরীক্ষা ও বার্তা' : 'Exams & Replies'}</p>
                <p className="text-2xl font-black text-slate-900 dark:text-white mt-1 tabular-nums">{childExamRoutine.length}</p>
                <p className="text-xs font-semibold text-purple-700 dark:text-purple-400 mt-1 tabular-nums">
                  {myMessages.filter((m) => m.status === 'replied').length} {lang === 'bn' ? 'টি শিক্ষকের উত্তর' : 'teacher replies'}
                </p>
              </div>
            </div>

            <div className="grid lg:grid-cols-12 gap-5">
              <div className="lg:col-span-7">
                <AcademicOverviewChart
                  title={lang === 'bn' ? 'সন্তানের বিষয়ভিত্তিক পারফরম্যান্স (%)' : 'Child Subject Performance (%)'}
                  seriesLabels={{
                    a: lang === 'bn' ? 'প্রাপ্ত নম্বর (%)' : 'Child Score %',
                    b: lang === 'bn' ? 'টার্গেট বেঞ্চমার্ক (৭৫%)' : 'Target Benchmark (75%)',
                  }}
                  dataByPeriod={performanceChartData}
                  lang={lang}
                />
              </div>

              <div className="lg:col-span-5 bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-[#0066FF]" />
                    {lang === 'bn' ? 'বিষয়ভিত্তিক অগ্রগতি' : 'Subject Mastery'}
                  </h3>
                  <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 tabular-nums">
                    GPA {gpaStats.gpa}
                  </span>
                </div>
                {childMarks.length === 0 ? (
                  <p className="text-xs text-slate-500 py-10 text-center">
                    {lang === 'bn'
                      ? 'এখনো পরীক্ষার ফলাফল প্রকাশিত হয়নি অথবা অভিভাবক লিংক অনুমোদনের অপেক্ষায় রয়েছে।'
                      : 'No published marks available yet (or awaiting verification).'}
                  </p>
                ) : (
                  <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
                    {childMarks.map((m) => {
                      const pct = m.totalMarks > 0 ? Math.round((m.obtainedMarks / m.totalMarks) * 100) : 0;
                      return (
                        <div key={m.id} className="space-y-1">
                          <div className="flex justify-between text-xs font-bold">
                            <span className="text-slate-800 dark:text-slate-200 truncate">
                              {m.subject} ({m.examTerm})
                            </span>
                            <span className="text-[#0066FF] tabular-nums shrink-0">
                              {m.obtainedMarks}/{m.totalMarks} ({m.grade})
                            </span>
                          </div>
                          <div className="h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-md overflow-hidden">
                            <div
                              className={`h-full transition-all ${
                                pct >= 80 ? 'bg-emerald-600' : pct >= 60 ? 'bg-[#0066FF]' : pct >= 33 ? 'bg-amber-500' : 'bg-rose-500'
                              }`}
                              style={{ width: `${Math.min(100, pct)}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Exam Results Tab */}
        {activeTab === 'results' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800">
              <div>
                <h4 className="font-extrabold text-sm">{lang === 'bn' ? 'সন্তানের ফলাফল ও প্রগতি পত্র' : 'Child Academic Transcript'}</h4>
                <p className="text-xs text-slate-500 tabular-nums">
                  GPA {gpaStats.gpa} · {childMarks.length} {lang === 'bn' ? 'টি বিষয়' : 'subjects'}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={childMarks.length === 0}
                  onClick={() =>
                    exportCsv(
                      `RBMB-Child-Marks-Class${childClass}-Roll${childRoll}`,
                      ['Term', 'Subject', 'Obtained', 'Total', 'Grade'],
                      childMarks.map((m) => [m.examTerm, m.subject, m.obtainedMarks, m.totalMarks, m.grade])
                    )
                  }
                  className="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-40"
                >
                  <Download className="w-3.5 h-3.5" /> CSV
                </button>
                <button
                  type="button"
                  onClick={() => setReportCardOpen(true)}
                  className="px-4 py-2 rounded-xl bg-[#0066FF] hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <Printer className="w-3.5 h-3.5" />
                  {lang === 'bn' ? 'রিপোর্ট কার্ড প্রিন্ট' : 'Print Report Card'}
                </button>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
              {childMarks.length === 0 ? (
                <EmptyState
                  title={lang === 'bn' ? 'প্রকাশিত ফলাফল পাওয়া যায়নি।' : 'No published exam results found for this student.'}
                  icon={<Award className="w-6 h-6" />}
                />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 dark:bg-slate-800 text-[11px] font-bold uppercase text-slate-500 border-b border-slate-200 dark:border-slate-700">
                      <tr>
                        <th className="px-6 py-3.5">{lang === 'bn' ? 'পরীক্ষা' : 'Term'}</th>
                        <th className="px-6 py-3.5">{lang === 'bn' ? 'বিষয়' : 'Subject'}</th>
                        <th className="px-6 py-3.5">{lang === 'bn' ? 'প্রাপ্ত নম্বর' : 'Marks'}</th>
                        <th className="px-6 py-3.5 text-right">{lang === 'bn' ? 'গ্রেড' : 'Grade'}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {childMarks
                        .filter((m) => !qLower || m.subject.toLowerCase().includes(qLower) || m.examTerm.toLowerCase().includes(qLower))
                        .map((m) => (
                          <tr key={m.id}>
                            <td className="px-6 py-3.5 text-xs text-slate-500 font-semibold">{m.examTerm}</td>
                            <td className="px-6 py-3.5 font-bold">{m.subject}</td>
                            <td className="px-6 py-3.5 font-semibold tabular-nums">
                              {m.obtainedMarks} / {m.totalMarks}
                            </td>
                            <td className="px-6 py-3.5 text-right">
                              <span className="px-2.5 py-1 rounded-lg bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 text-xs font-extrabold">
                                {m.grade}
                              </span>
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

        {/* Attendance Tab */}
        {activeTab === 'attendance' && (
          <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {lang === 'bn' ? 'দৈনিক উপস্থিতির লগ' : 'Daily Attendance Log'}
              </h3>
              <span className="text-xs font-extrabold text-emerald-600 tabular-nums">{attendancePct}% Present</span>
            </div>
            {childAttendance.length === 0 ? (
              <p className="text-center text-slate-400 font-bold py-6 text-sm">
                {lang === 'bn' ? 'উপস্থিতির কোনো রেকর্ড এখনো পাওয়া যায়নি।' : 'No attendance records found.'}
              </p>
            ) : (
              childAttendance.map((a) => (
                <div key={a.id} className="flex items-center justify-between p-4 rounded-xl bg-slate-50 dark:bg-slate-800/70">
                  <div>
                    <p className="font-bold text-sm tabular-nums">{a.date}</p>
                    <p className="text-xs text-slate-400">{a.teacherName}</p>
                  </div>
                  <span
                    className={`px-3 py-1 rounded-lg text-xs font-extrabold uppercase ${
                      a.status === 'present'
                        ? 'bg-emerald-100 text-emerald-700'
                        : a.status === 'absent'
                        ? 'bg-rose-100 text-rose-700'
                        : 'bg-amber-100 text-amber-700'
                    }`}
                  >
                    {a.status}
                  </span>
                </div>
              ))
            )}
          </div>
        )}

        {/* Homework Monitoring Tab */}
        {activeTab === 'homework' && (
          <div className="space-y-4">
            {childHomeworks.length === 0 ? (
              <EmptyState
                title={lang === 'bn' ? 'সন্তানের শ্রেণীর কোনো হোমওয়ার্ক নেই' : 'No homework assigned for this class yet'}
                icon={<BookOpenCheck className="w-6 h-6" />}
              />
            ) : (
              childHomeworks
                .filter((hw) => !qLower || hw.title.toLowerCase().includes(qLower) || hw.subject.toLowerCase().includes(qLower))
                .map((hw) => {
                  const sub = assignmentSubmissions.find(
                    (s) => s.homeworkId === hw.id && s.roll.trim() === childRoll.trim() && s.classId === childClass
                  );
                  return (
                    <div
                      key={hw.id}
                      className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-950 text-[#0066FF] dark:text-blue-300 text-xs font-extrabold">
                          {hw.subject}
                        </span>
                        <span className="text-xs font-bold text-amber-600 tabular-nums">
                          {lang === 'bn' ? `শেষ তারিখ: ${hw.dueDate}` : `Due: ${hw.dueDate}`}
                        </span>
                      </div>
                      <h4 className="font-bold text-base text-slate-900 dark:text-white">{hw.title}</h4>
                      <p className="text-xs text-slate-600 dark:text-slate-300">{hw.description}</p>
                      <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="text-slate-500">
                          {lang === 'bn' ? `শিক্ষক: ${hw.assignedBy}` : `Assigned by ${hw.assignedBy}`}
                        </span>
                        {sub ? (
                          <span className="px-2.5 py-1 rounded-lg bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 font-bold">
                            {sub.status === 'graded'
                              ? `Graded (${sub.marks ?? '-'})`
                              : lang === 'bn'
                              ? `জমা দেওয়া হয়েছে (${sub.submittedDate})`
                              : `Submitted (${sub.submittedDate})`}
                          </span>
                        ) : (
                          <span className="px-2.5 py-1 rounded-lg bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 font-bold">
                            {lang === 'bn' ? 'এখনো জমা হয়নি' : 'Pending Submission'}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })
            )}
          </div>
        )}

        {/* Fees & Receipts Tab */}
        {activeTab === 'fees' && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800">
                <p className="text-[11px] font-bold uppercase text-slate-400">{lang === 'bn' ? 'মোট বিল' : 'Total Billed'}</p>
                <p className="text-2xl font-black mt-1 tabular-nums">৳{childFeeSummary.billed.toLocaleString()}</p>
              </div>
              <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800">
                <p className="text-[11px] font-bold uppercase text-slate-400">{lang === 'bn' ? 'পরিশোধিত' : 'Total Paid'}</p>
                <p className="text-2xl font-black text-emerald-700 dark:text-emerald-400 mt-1 tabular-nums">৳{childFeeSummary.paid.toLocaleString()}</p>
              </div>
              <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800">
                <p className="text-[11px] font-bold uppercase text-slate-400">{lang === 'bn' ? 'বকেয়া' : 'Balance Due'}</p>
                <p className="text-2xl font-black text-amber-600 dark:text-amber-400 mt-1 tabular-nums">৳{childFeeSummary.due.toLocaleString()}</p>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
              {childFees.length > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40">
                  <div>
                    <p className="text-sm font-black text-slate-900 dark:text-white">
                      {lang === 'bn' ? 'সকল খাতের ফি ও রশিদ' : 'Itemized Fee Ledger'}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {lang === 'bn'
                        ? 'যেকোনো রশিদে ক্লিক করলে প্রতিটি খাতের টাকা ও সর্বমোট হিসাব দেখা যাবে'
                        : 'Click any receipt to view all fee items and grand total breakdown'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveReceipt(childFees[0])}
                    className="px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
                  >
                    <Receipt className="w-3.5 h-3.5" />
                    {lang === 'bn' ? 'সর্বমোট রশিদ দেখুন' : 'Full Fee Receipt'}
                  </button>
                </div>
              )}
              {childFees.length === 0 ? (
                <EmptyState
                  title={lang === 'bn' ? 'কোনো ফি রেকর্ড এখনো পাওয়া যায়নি।' : 'No fee records found for this student.'}
                  icon={<Receipt className="w-6 h-6" />}
                />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 dark:bg-slate-800 text-[11px] font-bold uppercase text-slate-500 border-b border-slate-200 dark:border-slate-700">
                      <tr>
                        <th className="px-5 py-3.5">{lang === 'bn' ? 'বিবরণ' : 'Fee Particular'}</th>
                        <th className="px-5 py-3.5">{lang === 'bn' ? 'শেষ তারিখ' : 'Due Date'}</th>
                        <th className="px-5 py-3.5 text-right tabular-nums">{lang === 'bn' ? 'ধার্যকৃত' : 'Amount'}</th>
                        <th className="px-5 py-3.5 text-right tabular-nums">{lang === 'bn' ? 'পরিশোধিত' : 'Paid'}</th>
                        <th className="px-5 py-3.5">{lang === 'bn' ? 'অবস্থা' : 'Status'}</th>
                        <th className="px-5 py-3.5 text-right">{lang === 'bn' ? 'রশিদ' : 'Receipt'}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {childFees.map((f) => (
                        <tr key={f.id}>
                          <td className="px-5 py-3.5">
                            <p className="font-bold">{f.title}</p>
                            <p className="text-xs text-slate-400">
                              {f.category}
                              {f.billingMonth ? ` · ${f.billingMonth}` : ''}
                            </p>
                          </td>
                          <td className="px-5 py-3.5 text-xs tabular-nums text-slate-500">{f.dueDate}</td>
                          <td className="px-5 py-3.5 text-right font-bold tabular-nums">৳{f.amount.toLocaleString()}</td>
                          <td className="px-5 py-3.5 text-right font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                            ৳{f.paidAmount.toLocaleString()}
                          </td>
                          <td className="px-5 py-3.5">
                            <span
                              className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase ${
                                f.status === 'paid'
                                  ? 'bg-emerald-100 text-emerald-700'
                                  : f.status === 'partial'
                                  ? 'bg-blue-100 text-blue-700'
                                  : f.status === 'waived'
                                  ? 'bg-slate-200 text-slate-700'
                                  : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              {f.status}
                            </span>
                          </td>
                          <td className="px-5 py-3.5 text-right">
                            <button
                              type="button"
                              onClick={() => setActiveReceipt(f)}
                              className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-[#0066FF] hover:text-white text-xs font-bold inline-flex items-center gap-1"
                            >
                              <Receipt className="w-3.5 h-3.5" />
                              {lang === 'bn' ? 'রশিদ' : 'Receipt'}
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

        {/* Routine & Exam Schedule Tab */}
        {activeTab === 'routine' && (
          <div className="space-y-6">
            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-[#0066FF]" />
                  {lang === 'bn' ? `সাপ্তাহিক ক্লাস রুটিন (${childClass}ম শ্রেণী)` : `Weekly Class Timetable (Class ${childClass})`}
                </h3>
                <Link to="/routine" className="text-xs font-bold text-[#0066FF] hover:underline">
                  {lang === 'bn' ? 'সম্পূর্ণ রুটিন দেখুন' : 'Full Routine Page'}
                </Link>
              </div>
              {!childClassRoutine || childClassRoutine.schedule.length === 0 ? (
                <p className="text-xs text-slate-400 py-4">{lang === 'bn' ? 'ক্লাস রুটিন পাওয়া যায়নি।' : 'No class timetable configured yet.'}</p>
              ) : (
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {childClassRoutine.schedule.map((dayObj, idx) => (
                    <div key={idx} className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-2">
                      <p className="text-xs font-black text-[#0066FF] uppercase">{t(dayObj.day)}</p>
                      <div className="space-y-1.5">
                        {dayObj.periods.map((p, pIdx) => (
                          <div key={pIdx} className="text-xs flex items-center justify-between gap-2 bg-white dark:bg-slate-900 px-2.5 py-1.5 rounded-lg">
                            <span className="font-bold truncate">{t(p.subject)}</span>
                            <span className="text-[10px] font-semibold text-slate-400 tabular-nums shrink-0">{p.time}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  {lang === 'bn' ? 'পরীক্ষার সময়সূচি' : 'Examination Schedule'}
                </h3>
              </div>
              {childExamRoutine.length === 0 ? (
                <div className="p-10 text-center text-slate-400 font-bold text-sm">
                  {lang === 'bn' ? 'এই শ্রেণীর পরীক্ষার সময়সূচি এখনো প্রকাশিত হয়নি।' : 'No exam schedule published for this class yet.'}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 dark:bg-slate-800 text-[11px] font-bold uppercase text-slate-500 border-b border-slate-200 dark:border-slate-700">
                      <tr>
                        <th className="px-6 py-3.5">{lang === 'bn' ? 'তারিখ' : 'Date'}</th>
                        <th className="px-6 py-3.5">{lang === 'bn' ? 'বিষয়' : 'Subject'}</th>
                        <th className="px-6 py-3.5">{lang === 'bn' ? 'সময়' : 'Time'}</th>
                        <th className="px-6 py-3.5">{lang === 'bn' ? 'কক্ষ' : 'Room'}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {childExamRoutine.map((r) => (
                        <tr key={r.id}>
                          <td className="px-6 py-3.5 font-bold tabular-nums">{r.date}</td>
                          <td className="px-6 py-3.5 font-extrabold text-[#0066FF]">{r.subject}</td>
                          <td className="px-6 py-3.5 text-xs text-slate-500">{r.time}</td>
                          <td className="px-6 py-3.5 text-xs font-bold">{r.room || '-'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Holidays Tab */}
        {activeTab === 'holidays' && (
          <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4">
            <h3 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
              <CalendarDays className="w-5 h-5 text-[#0066FF]" />
              {lang === 'bn'
                ? `NCTB নির্ধারিত সরকারি ও বিদ্যালয় ছুটির তালিকা (${activeYear})`
                : `NCTB Official Annual Holiday Calendar (${activeYear})`}
            </h3>
            <div className="grid sm:grid-cols-2 gap-3">
              {holidays.map((h) => (
                <div
                  key={h.id}
                  className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-sm font-bold text-slate-900 dark:text-white">{t(h.title)}</p>
                    <p className="text-xs text-slate-500 tabular-nums mt-0.5">
                      {h.date} · {t(h.duration)} · {h.type}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Notices Tab */}
        {activeTab === 'notices' && (
          <div className="space-y-4">
            {guardianAlerts.length > 0 && (
              <div className="space-y-2.5">
                <p className="text-xs font-extrabold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <Megaphone className="w-3.5 h-3.5 text-[#0066FF]" />
                  {lang === 'bn' ? 'অভিভাবকদের জন্য বিশেষ ঘোষণা' : 'Guardian & Class Alerts'}
                </p>
                {guardianAlerts.map((al) => (
                  <div
                    key={al.id}
                    className={`p-5 rounded-2xl border space-y-1 ${
                      al.priority === 'urgent'
                        ? 'bg-amber-50/70 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800'
                        : 'bg-blue-50/60 dark:bg-blue-950/30 border-blue-200 dark:border-blue-800'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                      <span className="font-extrabold uppercase text-[#0066FF] dark:text-blue-400">
                        {al.priority === 'urgent' ? (lang === 'bn' ? 'জরুরি ঘোষণা' : 'Urgent') : lang === 'bn' ? 'অভিভাবক বার্তা' : 'Notice'}
                        {al.classId && al.classId !== 'all' ? ` · Class ${al.classId}` : ''}
                      </span>
                      <span className="tabular-nums">
                        {al.createdDate} · {al.senderName}
                      </span>
                    </div>
                    <h4 className="font-bold text-base text-slate-900 dark:text-white">{al.title}</h4>
                    <p className="text-sm text-slate-600 dark:text-slate-300">{al.message}</p>
                  </div>
                ))}
              </div>
            )}

            <div className="space-y-3">
              {notices.map((n) => (
                <div key={n.id} className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span className="font-bold text-[#0066FF] uppercase">{n.category}</span>
                    <span className="tabular-nums">{n.date}</span>
                  </div>
                  <h4 className="font-bold text-base">{t(n.title)}</h4>
                  <p className="text-sm text-slate-600 dark:text-slate-300">{t(n.description)}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Messages + Teacher Meeting Requests Tab */}
        {activeTab === 'messages' && (
          <div className="space-y-6">
            <div className="grid lg:grid-cols-12 gap-6">
              <form
                onSubmit={handleSendMessage}
                className="lg:col-span-5 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4 h-fit"
              >
                <h4 className="font-extrabold text-base">{lang === 'bn' ? 'শিক্ষকের সাথে যোগাযোগ করুন' : 'Message a Teacher'}</h4>
                <div>
                  <label className="text-xs font-bold text-slate-500">{lang === 'bn' ? 'শিক্ষক নির্বাচন করুন' : 'Select Teacher'}</label>
                  <select
                    value={msgForm.teacherId || teachers[0]?.id || ''}
                    onChange={(e) => setMsgForm((p) => ({ ...p, teacherId: e.target.value }))}
                    className="w-full mt-1 px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-semibold"
                  >
                    {teachers.map((tc) => (
                      <option key={tc.id} value={tc.id}>
                        {t(tc.name)} — {t(tc.subject)}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-500">{lang === 'bn' ? 'বিষয়' : 'Subject'}</label>
                  <input
                    required
                    value={msgForm.subject}
                    onChange={(e) => setMsgForm((p) => ({ ...p, subject: e.target.value }))}
                    placeholder={lang === 'bn' ? 'যেমন: পড়াশোনার অগ্রগতি বা অনুপস্থিতি' : 'e.g. Math performance or leave update'}
                    className="w-full mt-1 px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-500">{lang === 'bn' ? 'বার্তা' : 'Message'}</label>
                  <textarea
                    required
                    rows={3}
                    value={msgForm.message}
                    onChange={(e) => setMsgForm((p) => ({ ...p, message: e.target.value }))}
                    className="w-full mt-1 px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-3 rounded-xl bg-[#0066FF] hover:bg-blue-700 text-white text-xs font-bold flex items-center justify-center gap-2"
                >
                  <Send className="w-4 h-4" />
                  {lang === 'bn' ? 'বার্তা পাঠান' : 'Send Message'}
                </button>
              </form>

              <div className="lg:col-span-7 space-y-3">
                {myMessages.length === 0 ? (
                  <EmptyState
                    title={lang === 'bn' ? 'কোনো বার্তা এখনো পাঠানো হয়নি।' : 'No messages sent yet.'}
                    icon={<MessageSquare className="w-6 h-6" />}
                  />
                ) : (
                  myMessages.map((m) => (
                    <div key={m.id} className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-extrabold text-[#0066FF]">
                          To: {m.teacherName} • {m.subject}
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded-lg font-bold uppercase ${
                            m.status === 'replied' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
                          }`}
                        >
                          {m.status}
                        </span>
                      </div>
                      <p className="text-sm text-slate-700 dark:text-slate-200">{m.message}</p>
                      {m.reply && (
                        <div className="mt-2 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-xs space-y-1">
                          <p className="font-bold text-emerald-800 dark:text-emerald-300">
                            {lang === 'bn' ? 'শিক্ষকের উত্তর:' : 'Teacher Reply:'} ({m.repliedBy || m.teacherName})
                          </p>
                          <p className="text-slate-700 dark:text-slate-200">{m.reply}</p>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Meeting Requests Section */}
            <div className="grid lg:grid-cols-12 gap-6">
              <form
                onSubmit={handleRequestMeeting}
                className="lg:col-span-5 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3 h-fit"
              >
                <h4 className="font-extrabold text-base flex items-center gap-2">
                  <CalendarClock className="w-4 h-4 text-[#0066FF]" />
                  {lang === 'bn' ? 'অভিভাবক–শিক্ষক সাক্ষাতের সময়সূচি' : 'Request Teacher Meeting'}
                </h4>
                <select
                  value={meetingForm.teacherId || teachers[0]?.id || ''}
                  onChange={(e) => setMeetingForm((p) => ({ ...p, teacherId: e.target.value }))}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold"
                >
                  {teachers.map((tc) => (
                    <option key={tc.id} value={tc.id}>
                      {t(tc.name)} ({t(tc.subject)})
                    </option>
                  ))}
                </select>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="date"
                    required
                    value={meetingForm.preferredDate}
                    onChange={(e) => setMeetingForm((p) => ({ ...p, preferredDate: e.target.value }))}
                    className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold"
                  />
                  <input
                    required
                    value={meetingForm.preferredTime}
                    onChange={(e) => setMeetingForm((p) => ({ ...p, preferredTime: e.target.value }))}
                    placeholder="11:30 AM"
                    className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold"
                  />
                </div>
                <input
                  required
                  value={meetingForm.topic}
                  onChange={(e) => setMeetingForm((p) => ({ ...p, topic: e.target.value }))}
                  placeholder={lang === 'bn' ? 'আলোচনার বিষয়...' : 'Meeting agenda / discussion topic...'}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
                />
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                >
                  {lang === 'bn' ? 'সাক্ষাতের অনুরোধ পাঠান' : 'Submit Meeting Request'}
                </button>
              </form>

              <div className="lg:col-span-7 space-y-3">
                {myMeetings.length === 0 ? (
                  <EmptyState
                    title={lang === 'bn' ? 'কোনো সাক্ষাতের অনুরোধ নেই' : 'No teacher meeting requests yet'}
                    icon={<CalendarClock className="w-6 h-6" />}
                  />
                ) : (
                  myMeetings.map((mr) => (
                    <div key={mr.id} className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-slate-900 dark:text-white">
                          {mr.teacherName} · <span className="tabular-nums">{mr.preferredDate} ({mr.preferredTime})</span>
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-md font-extrabold uppercase text-[10px] ${
                            mr.status === 'approved' || mr.status === 'completed'
                              ? 'bg-emerald-100 text-emerald-700'
                              : mr.status === 'declined'
                              ? 'bg-rose-100 text-rose-700'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {mr.status}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300">{mr.topic}</p>
                      {mr.replyNote && (
                        <p className="text-xs font-semibold text-[#0066FF]">{lang === 'bn' ? 'মন্তব্য:' : 'Reply:'} {mr.replyNote}</p>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </ErpShell>

      <AcademicReportCard
        open={reportCardOpen}
        onClose={() => setReportCardOpen(false)}
        studentName={matchedChild?.name || user?.linkedChildName || `Student #${childRoll}`}
        classId={childClass}
        roll={childRoll.trim() || '01'}
        section={matchedChild?.section || 'A'}
        marks={childMarks}
        attendancePct={attendancePct}
      />
      <FeeReceiptModal fee={activeReceipt} onClose={() => setActiveReceipt(null)} />
      <StudentIdAdmitCard
        open={idCardOpen}
        onClose={() => setIdCardOpen(false)}
        studentName={matchedChild?.name || user?.linkedChildName || `Student #${childRoll}`}
        classId={childClass}
        roll={childRoll.trim() || '01'}
        section={matchedChild?.section || 'A'}
        guardianMobile={matchedChild?.guardianMobile || user?.phone}
        guardianName={matchedChild?.guardianName || user?.name}
        photoUrl={matchedChild?.photo}
        registrationDate={matchedChild?.registrationDate}
        session={matchedChild?.session}
        cardIssueDate={matchedChild?.cardIssueDate}
        cardValidUpto={matchedChild?.cardValidUpto}
        initialMode="id"
        allowedModes={['id']}
        onSaveStudentDetails={(updates) => {
          if (matchedChild) {
            updateStudent({
              ...matchedChild,
              guardianName: updates.guardianName ?? matchedChild.guardianName,
              guardianMobile: updates.guardianMobile ?? matchedChild.guardianMobile,
              photo: updates.photo ?? matchedChild.photo,
              registrationDate: updates.registrationDate ?? matchedChild.registrationDate,
              session: updates.session ?? matchedChild.session,
              cardIssueDate: updates.cardIssueDate ?? matchedChild.cardIssueDate,
              cardValidUpto: updates.cardValidUpto ?? matchedChild.cardValidUpto,
            });
          }
          if (user && updates.guardianMobile) {
            void updateUser({ ...user, phone: updates.guardianMobile });
          }
          notify(lang === 'bn' ? 'শিক্ষার্থীর কার্ডের তথ্য ও ছবি সংরক্ষিত হয়েছে!' : 'Child card details saved!');
        }}
      />
    </>
  );
};

export default ParentPortal;
