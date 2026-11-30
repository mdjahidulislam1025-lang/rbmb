import * as React from 'react';
import { Printer, Download, X, Award, User as UserIcon } from 'lucide-react';
import QRCode from 'qrcode';
import { useApp } from '../App';
import { ExamMark } from '../types';
import { calculateGrade, calculateOverallGpa, normalizeStudentRegistrationNo } from '../utils/security';
import { computeClassMeritRanking } from '../utils/meritRoll';
import { exportCsv } from '../utils/exportUtils';
import { getDhakaTodayISO } from '../utils/dhakaTime';

const { useState, useMemo, useEffect } = React;

interface AcademicReportCardProps {
  open: boolean;
  onClose: () => void;
  studentName: string;
  classId: string;
  roll: string;
  section?: string;
  marks: ExamMark[];
  attendancePct?: number;
  photoUrl?: string;
  guardianName?: string;
  registrationNo?: string;
}

const CLASS_NAME_LABEL: Record<string, string> = {
  '6': 'Six (6)',
  '7': 'Seven (7)',
  '8': 'Eight (8)',
  '9': 'Nine (9)',
  '10': 'Ten (10)',
};

const GRADING_SCALE = [
  { range: '80 - 100', grade: 'A+', gpa: '5.00' },
  { range: '70 - 79', grade: 'A', gpa: '4.00' },
  { range: '60 - 69', grade: 'A-', gpa: '3.50' },
  { range: '50 - 59', grade: 'B', gpa: '3.00' },
  { range: '40 - 49', grade: 'C', gpa: '2.00' },
  { range: '33 - 39', grade: 'D', gpa: '1.00' },
  { range: '0 - 32', grade: 'F', gpa: '0.00' },
];

function getLetterGradeFromGpa(gpaNum: number, passedAll: boolean): string {
  if (!passedAll) return 'F';
  if (gpaNum >= 5.0) return 'A+';
  if (gpaNum >= 4.0) return 'A';
  if (gpaNum >= 3.5) return 'A-';
  if (gpaNum >= 3.0) return 'B';
  if (gpaNum >= 2.0) return 'C';
  if (gpaNum >= 1.0) return 'D';
  return 'F';
}

function formatDisplayDate(iso: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec((iso || '').trim());
  if (match) return `${match[3]}-${match[2]}-${match[1]}`;
  return iso;
}

const SchoolCrestSvg: React.FC<{ className?: string }> = ({ className = 'w-14 h-14' }) => (
  <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
    <circle cx="60" cy="60" r="56" fill="#ffffff" stroke="#065f46" strokeWidth="4" />
    <circle cx="60" cy="60" r="47" fill="none" stroke="#16a34a" strokeWidth="1.5" strokeDasharray="3 2" />
    <path
      d="M28 84 C18 68, 19 46, 32 31 M92 84 C102 68, 101 46, 88 31"
      fill="none"
      stroke="#15803d"
      strokeWidth="3.5"
      strokeLinecap="round"
    />
    <path
      d="M39 36 H81 V64 C81 78, 60 88, 60 88 C60 88, 39 78, 39 64 Z"
      fill="#ecfdf5"
      stroke="#065f46"
      strokeWidth="2.5"
    />
    <path
      d="M44 64 Q52 59 60 64 Q68 59 76 64 V75 Q68 70 60 75 Q52 70 44 75 Z"
      fill="#ffffff"
      stroke="#0284c7"
      strokeWidth="2"
    />
    <circle cx="60" cy="48" r="7" fill="#f59e0b" opacity="0.9" />
  </svg>
);

export const AcademicReportCard: React.FC<AcademicReportCardProps> = ({
  open,
  onClose,
  studentName,
  classId,
  roll,
  section = 'A',
  marks,
  photoUrl,
  guardianName,
  registrationNo,
}) => {
  const { lang, t, settings, students, examMarks, studentAttendance, attendanceRecords } = useApp();

  const terms = useMemo(() => Array.from(new Set(marks.map((m) => m.examTerm))), [marks]);
  const [selectedTerm, setSelectedTerm] = useState<string>(() => terms[0] || 'all');
  const [userChoseAll, setUserChoseAll] = useState<boolean>(false);

  useEffect(() => {
    if (terms.length > 0 && !userChoseAll && (selectedTerm === 'all' || !terms.includes(selectedTerm))) {
      setSelectedTerm(terms[0]);
    }
  }, [open, terms, selectedTerm, userChoseAll]);

  const matchedStudent = useMemo(
    () =>
      students.find(
        (s) =>
          s.classId === classId &&
          (s.roll.trim() === roll.trim() || s.name.trim().toLowerCase() === studentName.trim().toLowerCase())
      ),
    [students, classId, roll, studentName]
  );

  const resolvedPhoto = photoUrl || matchedStudent?.photo || '';
  const resolvedGuardian = guardianName || matchedStudent?.guardianName || '—';
  const resolvedMobile = matchedStudent?.guardianMobile || '—';
  const resolvedRegNo =
    registrationNo ||
    normalizeStudentRegistrationNo(
      matchedStudent?.registrationNo,
      classId,
      roll,
      matchedStudent?.session || '2026'
    );

  const filteredMarks = useMemo(
    () => (selectedTerm === 'all' ? marks : marks.filter((m) => m.examTerm === selectedTerm)),
    [marks, selectedTerm]
  );

  // Highest marks per subject across the same class & term
  const highestBySubject = useMemo(() => {
    const map = new Map<string, number>();
    examMarks.forEach((m) => {
      if (m.classId !== classId) return;
      if (selectedTerm !== 'all' && m.examTerm !== selectedTerm) return;
      const key = m.subject.trim().toLowerCase();
      const prev = map.get(key) ?? 0;
      if (m.obtainedMarks > prev) {
        map.set(key, m.obtainedMarks);
      }
    });
    return map;
  }, [examMarks, classId, selectedTerm]);

  const summary = useMemo(() => calculateOverallGpa(filteredMarks), [filteredMarks]);
  const totalObtained = useMemo(() => filteredMarks.reduce((acc, m) => acc + m.obtainedMarks, 0), [filteredMarks]);
  const totalFull = useMemo(() => filteredMarks.reduce((acc, m) => acc + m.totalMarks, 0), [filteredMarks]);

  const failedSubjectsCount = useMemo(
    () => filteredMarks.filter((m) => calculateGrade(m.obtainedMarks, m.totalMarks).grade === 'F').length,
    [filteredMarks]
  );

  const overallGpaNum = Number(summary.gpa) || 0;
  const effectiveGpaStr = failedSubjectsCount > 0 ? '0.00' : summary.gpa;
  const overallLetterGrade = getLetterGradeFromGpa(overallGpaNum, failedSubjectsCount === 0 && filteredMarks.length > 0);

  // Class Position via merit ranking
  const classPosition = useMemo(() => {
    if (filteredMarks.length === 0) return '—';
    const classStudents = students.filter((s) => s.classId === classId);
    const termPool = examMarks.filter(
      (m) => m.classId === classId && (selectedTerm === 'all' || m.examTerm === selectedTerm)
    );
    if (classStudents.length === 0 || termPool.length === 0) return '—';
    const ranked = computeClassMeritRanking(classStudents, termPool);
    const idx = ranked.findIndex((r) =>
      matchedStudent ? r.studentId === matchedStudent.id : r.previousRoll.trim() === roll.trim()
    );
    return idx >= 0 ? String(idx + 1) : '—';
  }, [filteredMarks.length, students, classId, examMarks, selectedTerm, matchedStudent, roll]);

  // Attendance working / present / absent days
  const attendanceStats = useMemo(() => {
    const classDirect = studentAttendance.filter((a) => a.classId === classId);
    if (classDirect.length > 0) {
      const uniqueDates = new Set(classDirect.map((a) => a.date));
      const myRows = classDirect.filter((a) =>
        matchedStudent ? a.studentId === matchedStudent.id || a.roll.trim() === roll.trim() : a.roll.trim() === roll.trim()
      );
      const present = myRows.filter((a) => a.status === 'present' || a.status === 'late').length;
      const absent = myRows.filter((a) => a.status === 'absent').length;
      return {
        workingDays: uniqueDates.size > 0 ? String(uniqueDates.size) : myRows.length > 0 ? String(myRows.length) : '',
        presentDays: myRows.length > 0 ? String(present) : '',
        absentDays: myRows.length > 0 ? String(absent) : '',
      };
    }

    const legacyClass = attendanceRecords.filter((r) => r.classId === classId);
    if (legacyClass.length > 0 && matchedStudent) {
      let present = 0;
      let absent = 0;
      legacyClass.forEach((rec) => {
        const st = rec.records?.[matchedStudent.id];
        if (st === 'present' || st === 'late') present += 1;
        else if (st === 'absent') absent += 1;
      });
      if (present + absent > 0) {
        return {
          workingDays: String(legacyClass.length),
          presentDays: String(present),
          absentDays: String(absent),
        };
      }
    }
    return { workingDays: '', presentDays: '', absentDays: '' };
  }, [studentAttendance, attendanceRecords, classId, matchedStudent, roll]);

  const publishedDate = useMemo(() => {
    const latestApproved = filteredMarks.map((m) => m.approvedAt).filter(Boolean).sort().pop();
    return formatDisplayDate(latestApproved || getDhakaTodayISO());
  }, [filteredMarks]);

  const autoComment = useMemo(() => {
    if (filteredMarks.length === 0) return '';
    if (failedSubjectsCount > 0) {
      return lang === 'bn'
        ? 'দুর্বল বিষয়গুলোতে আরও মনোযোগী হয়ে অনুশীলন চালিয়ে যাওয়ার পরামর্শ দেওয়া হলো।'
        : 'Needs focused revision and extra practice in the failed subject(s).';
    }
    if (overallGpaNum >= 4.5) {
      return lang === 'bn'
        ? 'অসাধারণ একাডেমিক ফলাফল! এই ধারাবাহিকতা বজায় রাখো।'
        : 'Excellent academic performance! Keep up this consistent dedication.';
    }
    if (overallGpaNum >= 3.5) {
      return lang === 'bn'
        ? 'ভালো ফলাফল। আরও নিয়মিত চর্চায় A+ অর্জন সম্ভব।'
        : 'Very good progress. Regular practice will help achieve an even higher GPA.';
    }
    return lang === 'bn'
      ? 'সন্তোষজনক ফলাফল। নিয়মিত শ্রেণি পাঠ ও অনুশীলন চালিয়ে যাও।'
      : 'Satisfactory result. Continue attending classes regularly and revising daily lessons.';
  }, [filteredMarks.length, failedSubjectsCount, overallGpaNum, lang]);

  const [qrDataUrl, setQrDataUrl] = useState<string>('');

  const qrPayload = useMemo(() => {
    const schoolTitle = settings.name?.en || 'RANIR BAZAR MAIDYAMIK BIDYALAY';
    const examLabel = selectedTerm === 'all' ? 'Annual / Consolidated - 2026' : selectedTerm;
    const classLabel = CLASS_NAME_LABEL[classId] || `Class ${classId}`;
    const resultStatus =
      filteredMarks.length === 0 ? 'Pending' : failedSubjectsCount === 0 ? 'Passed' : 'Failed';

    const subjectLines = filteredMarks.map((m) => {
      const highest = highestBySubject.get(m.subject.trim().toLowerCase()) ?? m.obtainedMarks;
      const { grade, gpa } = calculateGrade(m.obtainedMarks, m.totalMarks);
      return `${m.subject}: ${Number(m.obtainedMarks).toFixed(1)}/${m.totalMarks} (Hi:${highest}, ${grade}, GP:${gpa.toFixed(2)})`;
    });

    const lines = [
      `${schoolTitle} (EIIN: ${settings.eiin})`,
      `Exam: ${examLabel}`,
      `Name: ${studentName}`,
      `ID: ${resolvedRegNo} | Class: ${classLabel} | Sec: ${section} | Roll: ${roll}`,
      `Guardian: ${resolvedGuardian} (${resolvedMobile})`,
      `Result: ${resultStatus} | Pos: ${classPosition} | GPA: ${filteredMarks.length > 0 ? effectiveGpaStr : '—'} | Grade: ${overallLetterGrade}`,
      `Total: ${totalObtained.toFixed(1)}/${totalFull} | Failed: ${failedSubjectsCount}`,
      ...(attendanceStats.workingDays
        ? [
            `Attendance: Working ${attendanceStats.workingDays}, Present ${attendanceStats.presentDays || '0'}, Absent ${attendanceStats.absentDays || '0'}`,
          ]
        : []),
      '--- Subjects ---',
      ...subjectLines,
      `Published: ${publishedDate}`,
    ];

    const fullText = lines.join('\n');
    return fullText.length > 2200 ? `${fullText.slice(0, 2190)}\n...` : fullText;
  }, [
    settings.name?.en,
    settings.eiin,
    selectedTerm,
    classId,
    filteredMarks,
    failedSubjectsCount,
    highestBySubject,
    studentName,
    resolvedRegNo,
    section,
    roll,
    resolvedGuardian,
    resolvedMobile,
    classPosition,
    effectiveGpaStr,
    overallLetterGrade,
    totalObtained,
    totalFull,
    attendanceStats.workingDays,
    attendanceStats.presentDays,
    attendanceStats.absentDays,
    publishedDate,
  ]);

  useEffect(() => {
    if (!open) return;
    let active = true;
    QRCode.toDataURL(qrPayload, {
      errorCorrectionLevel: qrPayload.length > 900 ? 'L' : 'M',
      margin: 1,
      width: 240,
      color: { dark: '#0f172a', light: '#ffffff' },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [open, qrPayload]);

  if (!open) return null;

  const handleExportCsv = () => {
    exportCsv(
      `RBMB-Marks-Sheet-Class${classId}-Roll${roll}`,
      ['Term', 'Subject', 'Full Marks', 'Highest Marks', 'Obtained Marks', 'Letter Grade', 'Grade Point'],
      filteredMarks.map((m) => {
        const highest = highestBySubject.get(m.subject.trim().toLowerCase()) ?? m.obtainedMarks;
        const { grade, gpa } = calculateGrade(m.obtainedMarks, m.totalMarks);
        return [m.examTerm, m.subject, m.totalMarks, highest, m.obtainedMarks, grade, gpa.toFixed(2)];
      })
    );
  };

  return (
    <div className="fixed inset-0 z-[220] flex items-center justify-center p-2 sm:p-6 overflow-y-auto">
      <div className="fixed inset-0 bg-slate-950/75 backdrop-blur-sm no-print" onClick={onClose} />

      <div className="relative bg-white dark:bg-slate-900 w-full max-w-4xl rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden my-auto">
        {/* Action Toolbar (Hidden when printing) */}
        <div className="no-print flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700">
          <div className="flex items-center gap-2">
            <Award className="w-5 h-5 text-[#168A7B]" />
            <span className="font-extrabold text-sm text-slate-900 dark:text-white">
              {lang === 'bn' ? 'অফিসিয়াল মার্কস শিট (নম্বরপত্র)' : 'Official Academic Marks Sheet'}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {terms.length > 0 && (
              <select
                value={selectedTerm}
                onChange={(e) => {
                  const val = e.target.value;
                  setUserChoseAll(val === 'all');
                  setSelectedTerm(val);
                }}
                className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-800 dark:text-slate-100"
              >
                <option value="all">{lang === 'bn' ? 'সকল পরীক্ষা' : 'All Terms'}</option>
                {terms.map((tm) => (
                  <option key={tm} value={tm}>
                    {tm}
                  </option>
                ))}
              </select>
            )}
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={filteredMarks.length === 0}
              className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-emerald-500 text-xs font-bold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 disabled:opacity-40"
            >
              <Download className="w-3.5 h-3.5" />
              CSV
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="px-3.5 py-1.5 rounded-lg bg-[#168A7B] hover:bg-emerald-800 text-white text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Printer className="w-3.5 h-3.5" />
              {lang === 'bn' ? 'প্রিন্ট / PDF' : 'Print / PDF'}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-700"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Classic Cream/Ivory Printable Marks Sheet */}
        <div className="p-3 sm:p-5 bg-slate-100 dark:bg-slate-950 print:p-0 print:bg-white">
          <div
            id="printable-report-card"
            className="bg-[#FBF7E2] text-slate-900 border-[3px] border-emerald-900 p-1.5 shadow-inner print:shadow-none"
          >
            <div className="border border-emerald-800/80 p-3.5 sm:p-6 space-y-4">
              {/* Top Institutional Header + Grading Scale */}
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="flex items-start gap-3 flex-1 min-w-0">
                  <div className="shrink-0 pt-0.5">
                    <SchoolCrestSvg className="w-14 h-14 sm:w-16 sm:h-16" />
                  </div>
                  <div className="flex-1 text-center sm:text-left pt-1">
                    <h2 className="text-base sm:text-xl font-black tracking-tight text-slate-900 leading-tight">
                      {settings.name?.en || 'RANIR BAZAR MAIDYAMIK BIDYALAY'}
                    </h2>
                    <p className="text-xs font-bold text-emerald-900 mt-0.5">
                      {settings.name?.bn || 'রাণীর বাজার মাধ্যমিক বিদ্যালয়'}
                    </p>
                    <p className="text-[11px] font-medium text-slate-700 mt-0.5">
                      {settings.location?.en || 'Ranir Bazar, Chauddagram, Cumilla-3550'} · EIIN: {settings.eiin}
                    </p>
                  </div>
                </div>

                {/* Compact Grading Scale Table */}
                <table className="border-collapse border border-slate-800 text-[10px] leading-tight shrink-0 mx-auto sm:mx-0 bg-[#FBF7E2] tabular-nums">
                  <thead>
                    <tr className="bg-[#E5E1CE] font-extrabold text-slate-900">
                      <th className="border border-slate-800 px-2 py-1 text-center">Range</th>
                      <th className="border border-slate-800 px-2 py-1 text-center">Grade</th>
                      <th className="border border-slate-800 px-2 py-1 text-center">GPA</th>
                    </tr>
                  </thead>
                  <tbody>
                    {GRADING_SCALE.map((row) => (
                      <tr key={row.grade}>
                        <td className="border border-slate-800 px-2 py-0.5 text-center font-medium">{row.range}</td>
                        <td className="border border-slate-800 px-2 py-0.5 text-center font-bold">{row.grade}</td>
                        <td className="border border-slate-800 px-2 py-0.5 text-center font-semibold">{row.gpa}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Passport Photo + Centered Marks Sheet Title */}
              <div className="flex items-center justify-between gap-4 -mt-2 sm:-mt-10">
                <div className="w-16 h-20 sm:w-20 sm:h-24 border border-slate-500 bg-white overflow-hidden flex items-center justify-center shrink-0 shadow-xs">
                  {resolvedPhoto ? (
                    <img src={resolvedPhoto} alt={studentName} className="w-full h-full object-cover" />
                  ) : (
                    <div className="flex flex-col items-center justify-center text-slate-400">
                      <UserIcon className="w-8 h-8" />
                      <span className="text-[8px] font-bold uppercase mt-0.5">Photo</span>
                    </div>
                  )}
                </div>

                <div className="flex-1 flex justify-center sm:pr-24">
                  <span className="inline-block bg-[#168A7B] text-white px-6 py-1.5 rounded-md text-sm sm:text-base font-extrabold tracking-wide shadow-sm">
                    Marks Sheet
                  </span>
                </div>
              </div>

              {/* Student & Examination Metadata Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-1 text-xs pt-1">
                <div className="space-y-1">
                  <div className="grid grid-cols-[120px_10px_1fr] items-baseline">
                    <span className="font-semibold text-slate-800">Student&apos;s Name</span>
                    <span className="font-bold">:</span>
                    <span className="font-black uppercase text-slate-950">{studentName}</span>
                  </div>
                  <div className="grid grid-cols-[120px_10px_1fr] items-baseline">
                    <span className="font-semibold text-slate-800">Guardian&apos;s Name</span>
                    <span className="font-bold">:</span>
                    <span className="font-bold uppercase text-slate-900">{resolvedGuardian}</span>
                  </div>
                  <div className="grid grid-cols-[120px_10px_1fr] items-baseline">
                    <span className="font-semibold text-slate-800">Guardian Mobile</span>
                    <span className="font-bold">:</span>
                    <span className="font-bold tabular-nums text-slate-900">{resolvedMobile}</span>
                  </div>
                  <div className="grid grid-cols-[120px_10px_1fr] items-baseline">
                    <span className="font-semibold text-slate-800">Roll No.</span>
                    <span className="font-bold">:</span>
                    <span className="font-black tabular-nums text-slate-950">{roll}</span>
                  </div>
                  <div className="grid grid-cols-[120px_10px_1fr] items-baseline">
                    <span className="font-semibold text-slate-800">Student&apos;s ID</span>
                    <span className="font-bold">:</span>
                    <span className="font-black tabular-nums text-slate-950">{resolvedRegNo}</span>
                  </div>
                  <div className="grid grid-cols-[120px_10px_1fr] items-baseline">
                    <span className="font-semibold text-slate-800">Class</span>
                    <span className="font-bold">:</span>
                    <span className="font-bold text-slate-900">{CLASS_NAME_LABEL[classId] || `Class ${classId}`}</span>
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="grid grid-cols-[95px_10px_1fr] items-baseline">
                    <span className="font-semibold text-slate-800">Exam</span>
                    <span className="font-bold">:</span>
                    <span className="font-black text-slate-950">
                      {selectedTerm === 'all' ? 'Annual / Consolidated - 2026' : selectedTerm}
                    </span>
                  </div>
                  <div className="grid grid-cols-[95px_10px_1fr] items-baseline">
                    <span className="font-semibold text-slate-800">Section</span>
                    <span className="font-bold">:</span>
                    <span className="font-bold text-slate-900">{section}</span>
                  </div>
                  <div className="grid grid-cols-[95px_10px_1fr] items-baseline">
                    <span className="font-semibold text-slate-800">Medium</span>
                    <span className="font-bold">:</span>
                    <span className="font-bold text-slate-900">Bangla</span>
                  </div>
                  <div className="grid grid-cols-[95px_10px_1fr] items-baseline">
                    <span className="font-semibold text-slate-800">Shift</span>
                    <span className="font-bold">:</span>
                    <span className="font-bold text-slate-900">Day</span>
                  </div>
                </div>
              </div>

              {/* Subject-Wise Marks Table */}
              {filteredMarks.length === 0 ? (
                <div className="p-8 text-center border border-slate-700 bg-white/50 text-xs font-bold text-slate-600">
                  {lang === 'bn'
                    ? 'এই পরীক্ষায় এখনো কোনো নম্বর প্রকাশিত হয়নি।'
                    : 'No published marks found for the selected exam term.'}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse border border-slate-800 text-xs tabular-nums">
                    <thead>
                      <tr className="bg-[#D8D6C8] text-slate-950 font-extrabold">
                        <th className="border border-slate-800 px-3 py-2 text-left">Name of Subjects</th>
                        <th className="border border-slate-800 px-2.5 py-2 text-center w-20">Full Marks</th>
                        <th className="border border-slate-800 px-2.5 py-2 text-center w-20">Highest Marks</th>
                        <th className="border border-slate-800 px-2.5 py-2 text-center w-20">Total Marks</th>
                        <th className="border border-slate-800 px-2.5 py-2 text-center w-20">Letter Grade</th>
                        <th className="border border-slate-800 px-2.5 py-2 text-center w-20">Grade Point</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredMarks.map((m) => {
                        const highest = highestBySubject.get(m.subject.trim().toLowerCase()) ?? m.obtainedMarks;
                        const { grade, gpa } = calculateGrade(m.obtainedMarks, m.totalMarks);
                        return (
                          <tr key={m.id} className="bg-[#FBF7E2]/60">
                            <td className="border border-slate-800 px-3 py-1.5 font-semibold text-slate-900">
                              {m.subject}
                            </td>
                            <td className="border border-slate-800 px-2.5 py-1.5 text-center font-medium">
                              {m.totalMarks}
                            </td>
                            <td className="border border-slate-800 px-2.5 py-1.5 text-center font-medium">
                              {highest}
                            </td>
                            <td className="border border-slate-800 px-2.5 py-1.5 text-center font-bold text-slate-950">
                              {Number(m.obtainedMarks).toFixed(1)}
                            </td>
                            <td className="border border-slate-800 px-2.5 py-1.5 text-center font-extrabold">
                              {grade}
                            </td>
                            <td className="border border-slate-800 px-2.5 py-1.5 text-center font-bold">
                              {gpa.toFixed(2)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                    <tfoot>
                      <tr className="bg-[#D7E9CC] font-black text-slate-950">
                        <td className="border border-slate-800 px-3 py-2 text-center">Obtained Marks &amp; GPA</td>
                        <td className="border border-slate-800 px-2.5 py-2 text-center">{totalFull}</td>
                        <td className="border border-slate-800 px-2.5 py-2 text-center">—</td>
                        <td className="border border-slate-800 px-2.5 py-2 text-center">{totalObtained.toFixed(1)}</td>
                        <td className="border border-slate-800 px-2.5 py-2 text-center">{overallLetterGrade}</td>
                        <td className="border border-slate-800 px-2.5 py-2 text-center">{effectiveGpaStr}</td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              )}

              {/* Bottom Result Status + Comments Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-stretch pt-1">
                <div className="sm:col-span-5">
                  <table className="w-full border-collapse border border-slate-800 text-xs tabular-nums">
                    <tbody>
                      <tr>
                        <td className="border border-slate-800 px-2.5 py-1 font-bold text-slate-800 w-36">
                          Result Status
                        </td>
                        <td
                          className={`border border-slate-800 px-2.5 py-1 font-black ${
                            filteredMarks.length === 0
                              ? 'text-slate-600'
                              : failedSubjectsCount === 0
                              ? 'text-emerald-800'
                              : 'text-rose-700'
                          }`}
                        >
                          {filteredMarks.length === 0 ? 'Pending' : failedSubjectsCount === 0 ? 'Passed' : 'Failed'}
                        </td>
                      </tr>
                      <tr>
                        <td className="border border-slate-800 px-2.5 py-1 font-bold text-slate-800">Class Position</td>
                        <td className="border border-slate-800 px-2.5 py-1 font-black">{classPosition}</td>
                      </tr>
                      <tr>
                        <td className="border border-slate-800 px-2.5 py-1 font-bold text-slate-800">GPA</td>
                        <td className="border border-slate-800 px-2.5 py-1 font-black">
                          {filteredMarks.length > 0 ? effectiveGpaStr : '—'}
                        </td>
                      </tr>
                      <tr>
                        <td className="border border-slate-800 px-2.5 py-1 font-bold text-slate-800">
                          Failed Subject (s)
                        </td>
                        <td className="border border-slate-800 px-2.5 py-1 font-bold">{failedSubjectsCount}</td>
                      </tr>
                      <tr>
                        <td className="border border-slate-800 px-2.5 py-1 font-bold text-slate-800">Working Days</td>
                        <td className="border border-slate-800 px-2.5 py-1 font-bold">{attendanceStats.workingDays}</td>
                      </tr>
                      <tr>
                        <td className="border border-slate-800 px-2.5 py-1 font-bold text-slate-800">Present Days</td>
                        <td className="border border-slate-800 px-2.5 py-1 font-bold">{attendanceStats.presentDays}</td>
                      </tr>
                      <tr>
                        <td className="border border-slate-800 px-2.5 py-1 font-bold text-slate-800">Absent Days</td>
                        <td className="border border-slate-800 px-2.5 py-1 font-bold">{attendanceStats.absentDays}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <div className="sm:col-span-7 border border-slate-800 p-3 flex flex-col justify-between min-h-[130px] bg-[#FBF7E2]/70">
                  <div>
                    <p className="text-xs font-extrabold text-slate-900">Comments:</p>
                    <p className="text-xs text-slate-700 mt-1.5 leading-relaxed">{autoComment}</p>
                  </div>
                </div>
              </div>

              {/* Official Signature Strip & Published Date */}
              <div className="pt-10 sm:pt-12 space-y-4">
                <div className="grid grid-cols-3 gap-4 sm:gap-8 text-center text-[11px] font-bold text-slate-900 items-end">
                  <div>
                    <div className="border-t border-slate-800 pt-1.5">Guardian&apos;s Signature</div>
                  </div>
                  <div>
                    <div className="border-t border-slate-800 pt-1.5">Class Teacher&apos;s Signature</div>
                  </div>
                  <div className="flex flex-col items-center">
                    <svg viewBox="0 0 120 38" className="w-24 h-8 mb-0.5 text-slate-800" aria-hidden="true">
                      <path
                        d="M12 28 C25 8, 36 32, 48 16 C56 6, 62 30, 74 18 C84 8, 96 26, 108 15"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                      />
                    </svg>
                    <div className="w-full border-t border-slate-800 pt-1.5">
                      Headmaster&apos;s Signature
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-emerald-900/25 flex flex-col sm:flex-row items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    {qrDataUrl && (
                      <div className="bg-white p-1.5 border border-slate-800 rounded-sm shrink-0 shadow-xs">
                        <img
                          src={qrDataUrl}
                          alt={`Marks Sheet QR Code for ${studentName}`}
                          className="w-24 h-24 sm:w-28 sm:h-28 block"
                        />
                      </div>
                    )}
                    <div className="text-center sm:text-left space-y-0.5">
                      <p className="text-[11px] font-extrabold text-emerald-950 uppercase tracking-wide">
                        {lang === 'bn' ? 'ডিজিটাল QR যাচাইকরণ' : 'Scan QR for Full Information'}
                      </p>
                      <p className="text-[10px] font-medium text-slate-700 max-w-xs leading-snug">
                        {lang === 'bn'
                          ? 'এই QR কোড স্ক্যান করলে শিক্ষার্থীর পরিচয়, বিষয়ভিত্তিক নম্বর, GPA, মেধাস্থান ও ফলাফলের সম্পূর্ণ তথ্য দেখা যাবে।'
                          : 'Scan this QR code with any mobile camera to view complete student identity, subject-wise marks, GPA, merit position & attendance.'}
                      </p>
                      <p className="text-[10px] font-bold text-slate-700 pt-0.5">
                        {t(settings.name)} · EIIN {settings.eiin}
                      </p>
                    </div>
                  </div>

                  <div className="text-[10px] font-bold text-slate-800 sm:text-right shrink-0">
                    <span className="tabular-nums">Published Date: {publishedDate}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
