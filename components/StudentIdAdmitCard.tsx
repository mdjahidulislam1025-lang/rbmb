import * as React from 'react';
import QRCode from 'qrcode';
import {
  Printer,
  X,
  IdCard,
  ClipboardList,
  FileBadge2,
  Camera,
  CheckCircle2,
  MapPin,
  Phone,
  Mail,
  Globe,
  BookOpen,
  SlidersHorizontal,
  Users,
  Save,
  User,
  Calendar,
  QrCode,
  AlertCircle,
} from 'lucide-react';
import { useApp } from '../App';
import { EXAM_TERMS } from '../constants';
import { ExamRoutineItem, SchoolSettings, SchoolStudent, SchoolSubject } from '../types';
import { compressImageFile } from '../utils/imageUtils';
import { heroCampusImg } from '../src/assets/media';
import { CANONICAL_SUBJECTS, getNctbSubjectsForClass } from '../utils/teacherRole';

const { useState, useMemo, useEffect, useRef } = React;

export type CardMode = 'admit' | 'reg' | 'id';

export interface StudentCardData {
  id?: string;
  studentName: string;
  classId: string;
  roll: string;
  section: string;
  guardianName: string;
  guardianMobile: string;
  photoUrl?: string;
  session: string;
  registrationDate: string;
  issueDate: string;
  validUpto: string;
}

export interface StudentIdAdmitCardProps {
  open: boolean;
  onClose: () => void;
  studentName: string;
  classId: string;
  roll: string;
  section?: string;
  guardianMobile?: string;
  guardianName?: string;
  photoUrl?: string;
  registrationDate?: string;
  session?: string;
  cardIssueDate?: string;
  cardValidUpto?: string;
  initialMode?: CardMode;
  allowedModes?: CardMode[];
  rosterStudents?: SchoolStudent[];
  onSaveStudentDetails?: (updates: {
    classId: string;
    roll: string;
    guardianName?: string;
    guardianMobile?: string;
    photo?: string;
    registrationDate?: string;
    session?: string;
    cardIssueDate?: string;
    cardValidUpto?: string;
  }) => void;
}

const CLASS_LABELS: Record<string, { en: string; bn: string }> = {
  '6': { en: 'Six (6)', bn: '৬ষ্ঠ শ্রেণী (Class 6)' },
  '7': { en: 'Seven (7)', bn: '৭ম শ্রেণী (Class 7)' },
  '8': { en: 'Eight (8)', bn: '৮ম শ্রেণী (Class 8)' },
  '9': { en: 'Nine (9)', bn: '৯ম শ্রেণী (Class 9)' },
  '10': { en: 'Ten (10)', bn: '১০ম শ্রেণী (Class 10)' },
};

export function getStudentCardCodes(classId: string, roll: string, session = '2026') {
  const cleanSession = (session || '2026').replace(/[^0-9]/g, '').slice(0, 4) || '2026';
  const cleanClassDigits = String(classId || '6').replace(/[^0-9]/g, '').padStart(2, '0');
  const rawRoll = String(roll || '01').trim();
  const numericRoll = rawRoll.replace(/[^0-9]/g, '');
  const paddedRollDisplay = numericRoll ? numericRoll.padStart(3, '0') : rawRoll || '001';
  const serialRoll = numericRoll ? numericRoll.padStart(2, '0') : '01';
  const serialCode = `${cleanClassDigits}${serialRoll}`;

  return {
    studentId: `RBMB-${cleanSession}-${serialCode}`,
    registrationNo: `${cleanSession}${serialCode}`,
    admitCardNo: `AC-${cleanSession}-${serialCode}`,
    paddedRollDisplay,
  };
}

export function formatDisplayDate(raw?: string): string {
  if (!raw || !raw.trim()) return '15-01-2026';
  const trimmed = raw.trim();
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (isoMatch) {
    return `${isoMatch[3]}-${isoMatch[2]}-${isoMatch[1]}`;
  }
  return trimmed;
}

const RBMBCrestSvg: React.FC<{ className?: string }> = ({ className = 'w-16 h-16' }) => (
  <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
    <circle cx="60" cy="60" r="56" fill="#ffffff" stroke="#065f46" strokeWidth="4" />
    <circle cx="60" cy="60" r="47" fill="none" stroke="#16a34a" strokeWidth="1.5" strokeDasharray="3 2" />
    {/* Laurel leaves */}
    <path
      d="M28 84 C18 68, 19 46, 32 31 M92 84 C102 68, 101 46, 88 31"
      fill="none"
      stroke="#15803d"
      strokeWidth="3.5"
      strokeLinecap="round"
    />
    <path
      d="M27 72 l-6 -4 M25 60 l-7 -2 M27 48 l-6 1 M93 72 l6 -4 M95 60 l7 -2 M93 48 l6 1"
      stroke="#15803d"
      strokeWidth="2.4"
      strokeLinecap="round"
    />
    {/* Shield inner */}
    <path
      d="M39 36 H81 V64 C81 78, 60 88, 60 88 C60 88, 39 78, 39 64 Z"
      fill="#ecfdf5"
      stroke="#065f46"
      strokeWidth="2.5"
    />
    {/* Open book */}
    <path
      d="M44 64 Q52 59 60 64 Q68 59 76 64 V75 Q68 70 60 75 Q52 70 44 75 Z"
      fill="#ffffff"
      stroke="#0284c7"
      strokeWidth="2"
    />
    {/* Torch & Flame */}
    <rect x="58" y="45" width="4" height="17" rx="1.5" fill="#b45309" />
    <path d="M60 33 C65 39, 64 45, 60 46 C56 45, 55 39, 60 33 Z" fill="#f97316" />
    <path d="M60 37 C62.5 40, 62 44, 60 44.5 C58 44, 57.5 40, 60 37 Z" fill="#facc15" />
    {/* Bottom ribbon */}
    <path d="M32 92 Q60 101 88 92 L85 99 Q60 108 35 99 Z" fill="#065f46" />
    <text x="60" y="99" textAnchor="middle" fill="#ffffff" fontSize="8.5" fontWeight="800" letterSpacing="0.8">
      RBMB · EST 1958
    </text>
  </svg>
);

const OfficialSignatureSvg: React.FC<{ variant?: 'head' | 'controller'; className?: string }> = ({
  variant = 'head',
  className = 'w-24 h-8',
}) => (
  <svg viewBox="0 0 140 44" className={className} aria-hidden="true">
    {variant === 'head' ? (
      <path
        d="M14 31 C20 12, 34 9, 32 27 C31 35, 19 34, 24 23 C28 15, 42 29, 49 23 C54 18, 56 30, 64 25 C71 20, 74 28, 84 22 C93 17, 102 25, 124 21"
        fill="none"
        stroke="#0f172a"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    ) : (
      <path
        d="M18 28 C16 14, 34 8, 39 20 C42 29, 24 35, 31 24 C36 16, 48 31, 56 22 C63 15, 69 29, 77 24 C86 18, 95 26, 118 23"
        fill="none"
        stroke="#0f172a"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    )}
  </svg>
);

const StudentPhotoFrame: React.FC<{
  photoUrl?: string;
  studentName: string;
  className?: string;
  borderClassName?: string;
}> = ({ photoUrl, studentName, className = 'w-28 sm:w-32 aspect-[3/4]', borderClassName = 'border-2 border-emerald-800' }) => {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [photoUrl]);

  if (photoUrl && !imgError) {
    return (
      <div
        className={`${className} rounded-xl overflow-hidden ${borderClassName} bg-sky-100 shrink-0 shadow-sm`}
      >
        <img
          src={photoUrl}
          alt={studentName}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="w-full h-full object-cover object-top"
        />
      </div>
    );
  }

  return (
    <div
      className={`${className} rounded-xl overflow-hidden ${borderClassName} bg-gradient-to-b from-[#38bdf8] to-[#0284c7] shrink-0 shadow-sm flex flex-col items-center justify-end relative`}
    >
      <svg viewBox="0 0 120 155" className="w-full h-full" aria-label={studentName}>
        <defs>
          <linearGradient id="bgSkyPhoto" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#38bdf8" />
            <stop offset="100%" stopColor="#0ea5e9" />
          </linearGradient>
        </defs>
        <rect width="120" height="155" fill="url(#bgSkyPhoto)" />
        {/* Hair & Head silhouette */}
        <circle cx="60" cy="56" r="24" fill="#fde68a" />
        <path
          d="M36 53 C36 33, 84 33, 84 53 C80 42, 68 38, 60 39 C49 38, 40 43, 36 53 Z"
          fill="#1e293b"
        />
        {/* Uniform shoulders & collar */}
        <path d="M18 155 C20 116, 40 104, 60 104 C80 104, 100 116, 102 155 Z" fill="#ffffff" />
        <path d="M47 104 L60 123 L73 104" fill="none" stroke="#cbd5e1" strokeWidth="2.5" />
        {/* School tie */}
        <polygon points="56,112 64,112 65,148 60,155 55,148" fill="#065f46" />
        <rect x="55" y="106" width="10" height="8" rx="2" fill="#064e3b" />
      </svg>
    </div>
  );
};

const QrBadge: React.FC<{
  payload: string;
  caption?: string;
  sizeClass?: string;
  frameless?: boolean;
}> = ({ payload, caption = '', sizeClass = 'w-20 h-20 sm:w-24 sm:h-24', frameless = false }) => {
  const [dataUrl, setDataUrl] = useState<string>('');

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(payload, {
      errorCorrectionLevel: payload.length > 600 ? 'L' : 'M',
      margin: 1,
      width: 220,
      color: {
        dark: '#0f172a',
        light: '#ffffff',
      },
    })
      .then((url) => {
        if (active) setDataUrl(url);
      })
      .catch(() => {
        if (active) setDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [payload]);

  return (
    <div className="flex flex-col items-center justify-center shrink-0">
      <div className={frameless ? 'bg-white' : 'bg-white p-1.5 rounded-lg border border-slate-200 shadow-sm'}>
        {dataUrl ? (
          <img
            src={dataUrl}
            alt={caption || 'Verification QR Code'}
            className={`${sizeClass} object-contain block`}
          />
        ) : (
          <div
            className={`${sizeClass} bg-slate-100 flex items-center justify-center text-[10px] font-bold text-slate-400`}
          >
            QR
          </div>
        )}
      </div>
      {caption && (
        <p className="text-[10px] sm:text-[11px] font-bold text-slate-800 mt-1.5 text-center leading-tight whitespace-nowrap">
          {caption}
        </p>
      )}
    </div>
  );
};

function getSchoolHeaderInfo(settings: SchoolSettings, cardLang: 'en' | 'bn') {
  const rawName = (cardLang === 'bn' ? settings.name?.bn : settings.name?.en) || (cardLang === 'bn' ? 'রাণীর বাজার মাধ্যমিক বিদ্যালয়' : 'RANIR BAZAR MAIDYAMIK BIDYALAY');
  const schoolName = rawName;
  const locationText = cardLang === 'bn' ? settings.location.bn : settings.location.en;
  const headTeacherTitle = cardLang === 'bn' ? 'প্রধান শিক্ষক' : 'Head Teacher';
  const headTeacherName =
    cardLang === 'bn'
      ? settings.headTeacherName?.bn || 'প্রধান শিক্ষক'
      : settings.headTeacherName?.en || 'Head Teacher';
  const website = 'www.rbmb-campus.edu.bd';
  return { schoolName, locationText, headTeacherTitle, headTeacherName, website };
}

/* ============================================================================
   1. EXAMINATION ADMIT CARD (Navy & Gold RBMB Smart School Design)
   ============================================================================ */
const AdmitCrestSvg: React.FC<{ className?: string }> = ({ className = 'w-16 h-16 sm:w-20 sm:h-20' }) => (
  <svg viewBox="0 0 140 138" className={className} aria-hidden="true">
    {/* Golden Laurel Wreath */}
    <path
      d="M35 100 C18 82, 18 48, 36 28 M105 100 C122 82, 122 48, 104 28"
      fill="none"
      stroke="#d99b1e"
      strokeWidth="4.2"
      strokeLinecap="round"
    />
    {[
      [27, 84, -35],
      [23, 68, -20],
      [23, 52, -5],
      [28, 37, 15],
      [113, 84, 35],
      [117, 68, 20],
      [117, 52, 5],
      [112, 37, -15],
    ].map(([cx, cy, rot], idx) => (
      <ellipse
        key={idx}
        cx={cx}
        cy={cy}
        rx="4.2"
        ry="8.2"
        transform={`rotate(${rot} ${cx} ${cy})`}
        fill="#eab308"
      />
    ))}
    {/* Top Golden Star */}
    <polygon
      points="70,8 73.5,17 83,17 75.5,22.5 78.2,31.5 70,26 61.8,31.5 64.5,22.5 57,17 66.5,17"
      fill="#eab308"
    />
    {/* Navy Shield & Open Book */}
    <path
      d="M44 36 H96 V66 C96 82, 70 94, 70 94 C70 94, 44 82, 44 66 Z"
      fill="#0b2553"
    />
    <path
      d="M50 47 Q60 43 70 48 Q80 43 90 47 V74 Q80 69 70 74 Q60 69 50 74 Z"
      fill="#ffffff"
      stroke="#0b2553"
      strokeWidth="1.5"
    />
    <line x1="70" y1="48" x2="70" y2="74" stroke="#0b2553" strokeWidth="1.8" />
    <path
      d="M54 53 Q61 50 67 53 M54 59 Q61 56 67 59 M54 65 Q61 62 67 65 M73 53 Q79 50 86 53 M73 59 Q79 56 86 59 M73 65 Q79 62 86 65"
      fill="none"
      stroke="#0b2553"
      strokeWidth="1.6"
      strokeLinecap="round"
    />
    {/* Ribbon Banner */}
    <polygon points="22,87 35,93 22,102 38,102 38,87" fill="#071a3d" />
    <polygon points="118,87 105,93 118,102 102,102 102,87" fill="#071a3d" />
    <path d="M31 85 H109 L105 104 H35 Z" fill="#0b2553" stroke="#ffffff" strokeWidth="1.2" />
    <text x="70" y="99" textAnchor="middle" fill="#ffffff" fontSize="13" fontWeight="900" letterSpacing="1.2">
      RBMB
    </text>
    <text x="70" y="122" textAnchor="middle" fill="#0b2553" fontSize="12" fontWeight="800" letterSpacing="0.8">
      ESTD. 1958
    </text>
  </svg>
);

const AdmitSealStampSvg: React.FC<{ className?: string; locationShort?: string }> = ({
  className = 'w-28 h-28 sm:w-32 sm:h-32',
  locationShort = 'Cumilla, Bangladesh',
}) => (
  <svg viewBox="0 0 180 180" className={className} aria-hidden="true">
    <defs>
      <path id="admitSealTopArc" d="M 30,90 A 60,60 0 1,1 150,90" />
      <path id="admitSealBottomArc" d="M 32,96 A 58,58 0 0,0 148,96" />
    </defs>
    <circle cx="90" cy="90" r="84" fill="#f8fbff" stroke="#1e40af" strokeWidth="4" />
    <circle cx="90" cy="90" r="76" fill="none" stroke="#1e40af" strokeWidth="1.6" />
    <circle cx="90" cy="90" r="48" fill="none" stroke="#1e40af" strokeWidth="2.2" />
    <text fill="#1e40af" fontSize="13.5" fontWeight="800" letterSpacing="1.4">
      <textPath href="#admitSealTopArc" startOffset="50%" textAnchor="middle">
        RBMB Smart School
      </textPath>
    </text>
    <text fill="#1e40af" fontSize="11.5" fontWeight="800" letterSpacing="0.8">
      <textPath href="#admitSealBottomArc" startOffset="50%" textAnchor="middle">
        {locationShort}
      </textPath>
    </text>
    <text x="27" y="95" textAnchor="middle" fill="#1e40af" fontSize="12" fontWeight="900">
      ★
    </text>
    <text x="153" y="95" textAnchor="middle" fill="#1e40af" fontSize="12" fontWeight="900">
      ★
    </text>
    {/* Inner Crest */}
    <polygon
      points="90,52 92.4,58.5 99,58.5 93.8,62.5 95.6,69 90,65 84.4,69 86.2,62.5 81,58.5 87.6,58.5"
      fill="#1e40af"
    />
    <path
      d="M62 108 C52 94, 54 74, 66 64 M118 108 C128 94, 126 74, 114 64"
      fill="none"
      stroke="#1e40af"
      strokeWidth="3"
      strokeLinecap="round"
    />
    <path
      d="M68 78 Q79 74 90 79 Q101 74 112 78 V100 Q101 95 90 100 Q79 95 68 100 Z"
      fill="#ffffff"
      stroke="#1e40af"
      strokeWidth="2.4"
    />
    <line x1="90" y1="79" x2="90" y2="100" stroke="#1e40af" strokeWidth="2" />
    <path d="M62 110 Q90 120 118 110" fill="none" stroke="#1e40af" strokeWidth="2.4" strokeLinecap="round" />
  </svg>
);

function formatExamDateRangeDisplay(examRows: ExamRoutineItem[], cardLang: 'en' | 'bn'): string {
  const dated = examRows
    .map((r) => (r.date || '').trim())
    .filter(Boolean)
    .sort();
  if (dated.length === 0) {
    return cardLang === 'bn' ? 'পরীক্ষার রুটিন অনুযায়ী' : 'As per Published Routine';
  }
  const formatNice = (iso: string) => {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
    if (!match) return iso;
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const mIdx = Math.max(0, Math.min(11, Number(match[2]) - 1));
    return `${Number(match[3])} ${months[mIdx]} ${match[1]}`;
  };
  if (dated.length === 1 || dated[0] === dated[dated.length - 1]) {
    return formatNice(dated[0]);
  }
  return `${formatNice(dated[0])} – ${formatNice(dated[dated.length - 1])}`;
}

const AdmitCardDocument: React.FC<{
  student: StudentCardData;
  termLabel: string;
  examRows: ExamRoutineItem[];
  matchedExactTerm: boolean;
  cardLang: 'en' | 'bn';
  settings: SchoolSettings;
  subjects: SchoolSubject[];
  studentGroup?: string;
  registrationNoOverride?: string;
}> = ({
  student,
  termLabel,
  examRows,
  matchedExactTerm,
  cardLang,
  settings,
  subjects,
  studentGroup,
  registrationNoOverride,
}) => {
  const codes = getStudentCardCodes(student.classId, student.roll, student.session);
  const { schoolName, locationText } = getSchoolHeaderInfo(settings, cardLang);
  const classLabel = CLASS_LABELS[student.classId]?.[cardLang] || `Class ${student.classId}`;
  const resolvedRegNo = registrationNoOverride || `REG-${codes.registrationNo}`;

  const uniqueRooms = Array.from(
    new Set(examRows.map((r) => (r.room || '').trim()).filter(Boolean))
  );
  const resolvedVenue =
    uniqueRooms.length === 1
      ? `${cardLang === 'bn' ? 'আরবিএমবি স্মার্ট স্কুল' : 'RBMB Smart School'} (${uniqueRooms[0]})`
      : cardLang === 'bn'
      ? 'আরবিএমবি স্মার্ট স্কুল (মূল ক্যাম্পাস)'
      : 'RBMB Smart School (Main Campus)';

  const resolvedExamDate = formatExamDateRangeDisplay(examRows, cardLang);
  const resolvedExamTime =
    examRows[0]?.time?.trim() || '09:00 AM – 12:00 PM';

  const subjectRows = useMemo(() => {
    const classSubjects = subjects.filter((s) => s.classId === student.classId);
    const findSubjectMeta = (subjName: string) => {
      const needle = subjName.trim().toLowerCase();
      const fromApp = classSubjects.find(
        (s) =>
          s.name.en.trim().toLowerCase() === needle ||
          s.name.bn.trim().toLowerCase() === needle ||
          s.name.en.trim().toLowerCase().includes(needle) ||
          needle.includes(s.name.en.trim().toLowerCase())
      );
      if (fromApp) {
        const full = fromApp.totalMarks || 100;
        return {
          name: cardLang === 'bn' ? fromApp.name.bn : fromApp.name.en,
          code: fromApp.code || '101',
          fullMarks: full,
          passingMarks: Math.ceil(full * 0.33),
        };
      }
      const fromCanonical = CANONICAL_SUBJECTS.find(
        (c) =>
          c.id.toLowerCase() === needle ||
          c.en.toLowerCase() === needle ||
          c.en.toLowerCase().includes(needle) ||
          needle.includes(c.id.toLowerCase())
      );
      const full = fromCanonical?.totalMarks || 100;
      return {
        name: cardLang === 'bn' && fromCanonical ? fromCanonical.bn : subjName,
        code: fromCanonical?.code || '101',
        fullMarks: full,
        passingMarks: Math.ceil(full * 0.33),
      };
    };

    if (examRows.length > 0) {
      return examRows.map((row) => ({
        ...findSubjectMeta(row.subject),
        date: row.date,
      }));
    }

    const fallbackList = getNctbSubjectsForClass(student.classId, studentGroup).slice(0, 6);
    return fallbackList.map((s) => {
      const full = s.totalMarks || 100;
      return {
        name: cardLang === 'bn' ? s.bn : s.en,
        code: s.code,
        fullMarks: full,
        passingMarks: Math.ceil(full * 0.33),
        date: '',
      };
    });
  }, [examRows, subjects, student.classId, studentGroup, cardLang]);

  const qrPayload = [
    'RBMB SMART SCHOOL - ADMIT CARD',
    `Admit No: ${codes.admitCardNo}`,
    `Student ID: ${codes.studentId}`,
    `Reg No: ${resolvedRegNo}`,
    `Name: ${student.studentName}`,
    `Class: ${classLabel} | Sec: ${studentGroup || student.section || 'A'} | Roll: ${student.roll}`,
    `Exam: ${termLabel}`,
    `Date: ${resolvedExamDate} | Time: ${resolvedExamTime}`,
    `Venue: ${resolvedVenue}`,
    `Subjects: ${subjectRows.map((s) => `${s.name}(${s.code})`).join(', ')}`,
    `EIIN: ${settings.eiin}`,
  ].join('\n');

  const instructions =
    cardLang === 'bn'
      ? [
          'পরীক্ষার হলে অবশ্যই এই প্রবেশপত্রটি সঙ্গে নিয়ে আসতে হবে।',
          'পরীক্ষার সকল নিয়ম-শৃঙ্খলা যথাযথভাবে মেনে চলতে হবে।',
          'কোনো প্রকার ইলেকট্রনিক ডিভাইস (মোবাইল, স্মার্টওয়াচ ইত্যাদি) নিয়ে আসা যাবে না।',
          'পরীক্ষা শেষ না হওয়া পর্যন্ত প্রবেশপত্রটি যত্নসহকারে সংরক্ষণ করতে হবে।',
        ]
      : [
          'Bring this Admit Card to the Examination Hall.',
          'Follow all examination rules and regulations.',
          'Do not bring any electronic device.',
          'Keep this card safe till the end of examination.',
        ];

  const campusHeaderPhoto = settings.schoolPhoto || heroCampusImg;

  return (
    <div className="print-card-avoid-break max-w-[760px] mx-auto bg-[#fbfdff] text-slate-900 rounded-xl border border-slate-300 shadow-lg overflow-hidden relative font-sans">
      {/* Top Header with School Crest, Name & Angled Campus Photo */}
      <div className="relative bg-gradient-to-br from-white via-[#f8fbff] to-[#dbeafe] overflow-hidden">
        <div className="relative z-10 flex items-center justify-between gap-3 px-4 sm:px-7 pt-4 pb-6">
          <div className="flex items-center gap-3 sm:gap-4 min-w-0 flex-1">
            <AdmitCrestSvg className="w-16 h-16 sm:w-20 sm:h-20 shrink-0" />
            <div className="hidden sm:block w-[1.5px] h-14 bg-[#0b2553]/75 shrink-0" />
            <div className="min-w-0">
              <h2 className="text-xl sm:text-[26px] font-black text-[#0b2553] tracking-tight leading-tight">
                {cardLang === 'bn' ? 'আরবিএমবি স্মার্ট স্কুল' : 'RBMB Smart School'}
              </h2>
              <p className="text-xs sm:text-sm font-semibold text-slate-800 tracking-wide mt-0.5">
                {cardLang === 'bn' ? 'শেখা • অনুশীলন • উৎকর্ষতা' : 'Learn  •  Practice  •  Excel'}
              </p>
              <p className="text-[10px] sm:text-[11px] font-bold text-slate-600 mt-0.5 truncate">
                {schoolName} · EIIN: {settings.eiin}
              </p>
            </div>
          </div>

          {/* Right Motto + Angled Campus Photo */}
          <div className="hidden sm:flex flex-col items-end shrink-0 relative w-48 -mr-2">
            <p className="text-xs font-serif italic font-semibold text-[#0b2553] -rotate-3 mb-1 pr-2 text-right leading-tight">
              {cardLang === 'bn' ? 'আগামীর জন্য সুশিক্ষা' : 'Education for a Better Tomorrow'}
            </p>
            <div className="w-48 h-16 rounded-tl-3xl overflow-hidden border-t-2 border-l-2 border-white shadow-sm">
              <img
                src={campusHeaderPhoto}
                alt={schoolName}
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>

        {/* Sweeping Gold & Deep Navy Top Wave Divider */}
        <svg
          viewBox="0 0 800 36"
          className="w-full h-5 sm:h-7 block -mt-4 relative z-20"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path d="M0 10 Q240 34 520 14 T800 4 V36 H0 Z" fill="#e5b337" />
          <path d="M0 17 Q240 36 525 18 T800 9 V36 H0 Z" fill="#0b2553" />
          <path d="M0 24 Q240 38 530 22 T800 16 V36 H0 Z" fill="#fbfdff" />
        </svg>
      </div>

      <div className="px-4 sm:px-7 pb-5 pt-1 space-y-4">
        {/* Examination Admit Card Pill Title + Term Subtitle */}
        <div className="space-y-1.5">
          <div className="flex items-center gap-3 sm:gap-5">
            <div className="flex-1 h-[1.5px] bg-[#0b2553]/70" />
            <div className="bg-[#0b2553] text-white px-6 sm:px-10 py-1.5 rounded-xl text-base sm:text-[22px] font-extrabold tracking-wide shadow-sm text-center">
              {cardLang === 'bn' ? 'পরীক্ষার প্রবেশপত্র' : 'Examination Admit Card'}
            </div>
            <div className="flex-1 h-[1.5px] bg-[#0b2553]/70" />
          </div>
          <div className="flex items-center gap-3 sm:gap-6 px-4 sm:px-10">
            <div className="flex-1 h-[1px] bg-slate-400" />
            <span className="text-[11px] sm:text-xs font-extrabold tracking-[0.2em] text-[#0b2553] uppercase text-center">
              {termLabel}
            </span>
            <div className="flex-1 h-[1px] bg-slate-400" />
          </div>
        </div>

        {/* 3-Column Row: Photo + Student Information + Exam Details */}
        <div className="flex flex-col md:flex-row items-center md:items-stretch gap-4 sm:gap-5 pt-1">
          <div className="shrink-0 flex items-center">
            <StudentPhotoFrame
              photoUrl={student.photoUrl}
              studentName={student.studentName}
              className="w-28 sm:w-[126px] aspect-[3/4]"
              borderClassName="border-2 border-[#0b2553]"
            />
          </div>

          {/* Student Information */}
          <div className="flex-1 w-full min-w-0 md:border-r md:border-[#0b2553]/35 md:pr-4">
            <div className="bg-[#0b2553] text-white rounded-t-xl rounded-b-sm px-3.5 py-1.5 flex items-center gap-2 font-bold text-xs sm:text-sm">
              <span className="w-5 h-5 rounded-full bg-white text-[#0b2553] inline-flex items-center justify-center shrink-0">
                <User className="w-3.5 h-3.5" />
              </span>
              <span>{cardLang === 'bn' ? 'শিক্ষার্থীর তথ্য' : 'Student Information'}</span>
            </div>
            <table className="w-full text-xs sm:text-[13px] mt-2 border-collapse">
              <tbody>
                {[
                  [cardLang === 'bn' ? 'নাম' : 'Name', student.studentName, true],
                  [cardLang === 'bn' ? 'শিক্ষার্থী আইডি' : 'Student ID', codes.studentId, true],
                  [cardLang === 'bn' ? 'শ্রেণী' : 'Class', classLabel, false],
                  [cardLang === 'bn' ? 'শাখা / বিভাগ' : 'Section', studentGroup || student.section || 'A', false],
                  [cardLang === 'bn' ? 'রোল নং' : 'Roll No.', student.roll.trim() || '01', true],
                  [cardLang === 'bn' ? 'রেজিস্ট্রেশন নং' : 'Registration No.', resolvedRegNo, false],
                ].map(([label, val, bold], idx) => (
                  <tr key={idx}>
                    <td className="py-[2.5px] pr-1.5 font-semibold text-slate-800 whitespace-nowrap w-[108px]">
                      {label}
                    </td>
                    <td className="py-[2.5px] pr-1.5 font-bold text-slate-700 w-2.5">:</td>
                    <td
                      className={`py-[2.5px] tabular-nums ${
                        bold ? 'font-extrabold text-slate-950' : 'font-semibold text-slate-900'
                      }`}
                    >
                      {val}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Exam Details */}
          <div className="w-full md:w-[245px] shrink-0">
            <div className="bg-[#0b2553] text-white rounded-t-xl rounded-b-sm px-3.5 py-1.5 flex items-center gap-2 font-bold text-xs sm:text-sm">
              <Calendar className="w-4 h-4 shrink-0" />
              <span>{cardLang === 'bn' ? 'পরীক্ষার বিবরণ' : 'Exam Details'}</span>
            </div>
            <table className="w-full text-xs sm:text-[13px] mt-2 border-collapse">
              <tbody>
                {[
                  [cardLang === 'bn' ? 'পরীক্ষার নাম' : 'Exam Name', termLabel],
                  [cardLang === 'bn' ? 'পরীক্ষার তারিখ' : 'Exam Date', resolvedExamDate],
                  [cardLang === 'bn' ? 'সময়' : 'Time', resolvedExamTime],
                  [cardLang === 'bn' ? 'কেন্দ্র' : 'Venue', resolvedVenue],
                ].map(([label, val], idx) => (
                  <tr key={idx} className="align-top">
                    <td className="py-[2.5px] pr-1.5 font-semibold text-slate-800 whitespace-nowrap w-[82px]">
                      {label}
                    </td>
                    <td className="py-[2.5px] pr-1.5 font-bold text-slate-700 w-2.5">:</td>
                    <td className="py-[2.5px] font-semibold text-slate-900 leading-snug tabular-nums">
                      {val}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Middle Split: Subject Information Table + Scan to Verify QR */}
        <div className="flex flex-col sm:flex-row items-stretch gap-4 sm:gap-5 pt-1">
          <div className="flex-1 min-w-0">
            <div className="rounded-xl overflow-hidden border border-[#0b2553]/75 bg-white">
              <div className="bg-[#0b2553] text-white px-3.5 py-1.5 flex items-center gap-2 font-bold text-xs sm:text-sm">
                <BookOpen className="w-4 h-4 shrink-0" />
                <span>{cardLang === 'bn' ? 'বিষয়সমূহের তথ্য' : 'Subject Information'}</span>
              </div>
              {!matchedExactTerm && examRows.length > 0 && (
                <div className="bg-amber-50 border-b border-amber-200 px-3 py-1 text-[10px] font-semibold text-amber-800 text-center">
                  {cardLang === 'bn'
                    ? 'নির্বাচিত টার্মের আলাদা রুটিন এখনো প্রকাশিত হয়নি — শ্রেণীর সর্বশেষ রুটিন প্রদর্শিত হচ্ছে।'
                    : 'Showing latest published subjects for this class.'}
                </div>
              )}
              <table className="w-full text-xs sm:text-[13px] border-collapse tabular-nums">
                <thead>
                  <tr className="bg-[#eaf1fb] text-[#0b2553] font-extrabold border-b border-[#0b2553]/40">
                    <th className="py-1.5 px-3 text-left border-r border-[#0b2553]/30">
                      {cardLang === 'bn' ? 'বিষয়' : 'Subject'}
                    </th>
                    <th className="py-1.5 px-2.5 text-center border-r border-[#0b2553]/30 whitespace-nowrap">
                      {cardLang === 'bn' ? 'বিষয় কোড' : 'Subject Code'}
                    </th>
                    <th className="py-1.5 px-2.5 text-center border-r border-[#0b2553]/30 whitespace-nowrap">
                      {cardLang === 'bn' ? 'পূর্ণমান' : 'Full Marks'}
                    </th>
                    <th className="py-1.5 px-2.5 text-center whitespace-nowrap">
                      {cardLang === 'bn' ? 'পাস নম্বর' : 'Passing Marks'}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#0b2553]/25">
                  {subjectRows.map((row, idx) => (
                    <tr key={`${row.code}-${idx}`} className="bg-white">
                      <td className="py-1.5 px-3 font-semibold text-slate-900 border-r border-[#0b2553]/25">
                        {row.name}
                      </td>
                      <td className="py-1.5 px-2.5 text-center font-semibold text-slate-800 border-r border-[#0b2553]/25">
                        {row.code}
                      </td>
                      <td className="py-1.5 px-2.5 text-center font-semibold text-slate-800 border-r border-[#0b2553]/25">
                        {row.fullMarks}
                      </td>
                      <td className="py-1.5 px-2.5 text-center font-semibold text-slate-800">
                        {row.passingMarks}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Scan to Verify QR Panel */}
          <div className="w-full sm:w-44 shrink-0 sm:border-l sm:border-[#0b2553]/35 sm:pl-4 flex flex-col items-center justify-start">
            <div className="w-full rounded-xl overflow-hidden border border-[#0b2553]/70 bg-white shadow-xs">
              <div className="bg-[#0b2553] text-white py-1.5 px-2.5 flex items-center justify-center gap-1.5 font-bold text-xs">
                <QrCode className="w-3.5 h-3.5 shrink-0" />
                <span>{cardLang === 'bn' ? 'যাচাই করুন' : 'Scan to Verify'}</span>
              </div>
              <div className="p-2 flex justify-center bg-white">
                <QrBadge
                  payload={qrPayload}
                  sizeClass="w-28 h-28"
                  frameless
                />
              </div>
              <div className="bg-[#0b2553] text-white py-1 px-2 text-center text-[10px] font-bold tracking-wide tabular-nums">
                ID: {codes.studentId}
              </div>
            </div>
            <p className="text-[10px] italic font-medium text-slate-600 text-center mt-1.5 leading-tight">
              {cardLang === 'bn' ? 'কার্ডের সত্যতা যাচাই করুন' : 'Verify this card for authenticity'}
            </p>
          </div>
        </div>

        {/* Bottom Split: Important Instructions + Official Circular School Stamp */}
        <div className="flex flex-col sm:flex-row items-center gap-4 sm:gap-5 pt-1">
          <div className="flex-1 w-full bg-[#edf3fb] border border-[#d6e4f7] rounded-2xl p-3.5 sm:p-4">
            <div className="flex items-center gap-2 mb-2.5">
              <AlertCircle className="w-5 h-5 text-[#0b2553] fill-[#0b2553] stroke-white shrink-0" />
              <span className="font-extrabold text-sm text-[#0b2553]">
                {cardLang === 'bn' ? 'গুরুত্বপূর্ণ নির্দেশনাবলি' : 'Important Instructions'}
              </span>
            </div>
            <ol className="space-y-1.5 text-xs sm:text-[13px] font-medium text-slate-900">
              {instructions.map((rule, idx) => (
                <li key={idx} className="flex items-start gap-2.5">
                  <span className="w-4.5 h-4.5 rounded-full bg-[#0b2553] text-white text-[10px] font-extrabold inline-flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                    {idx + 1}
                  </span>
                  <span className="leading-snug">{rule}</span>
                </li>
              ))}
            </ol>
          </div>

          <div className="w-44 shrink-0 flex items-center justify-center">
            <AdmitSealStampSvg
              className="w-28 h-28 sm:w-32 sm:h-32"
              locationShort={cardLang === 'bn' ? 'চৌদ্দগ্রাম, কুমিল্লা' : 'Cumilla, Bangladesh'}
            />
          </div>
        </div>

        {/* Footer Signatures & Motivational Calligraphic Motto */}
        <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex flex-col items-center text-center min-w-[165px]">
            <OfficialSignatureSvg variant="controller" className="w-24 h-8" />
            <div className="w-40 border-t border-slate-700 pt-1 text-xs font-extrabold text-slate-900">
              {cardLang === 'bn' ? 'শিক্ষার্থীর স্বাক্ষর' : "Student's Signature"}
            </div>
          </div>

          <div className="text-center px-2">
            <p className="font-serif italic font-bold text-base sm:text-lg text-[#0b2553] leading-tight -rotate-2">
              {cardLang === 'bn' ? 'স্বপ্ন দেখো বড়... অর্জন করো আরও...' : 'Dream Big...'}
            </p>
            {cardLang !== 'bn' && (
              <p className="font-serif italic font-bold text-base sm:text-lg text-[#0b2553] leading-tight -rotate-2">
                Achieve More...
              </p>
            )}
            <svg viewBox="0 0 180 12" className="w-36 h-2.5 mx-auto mt-0.5" aria-hidden="true">
              <path d="M8 9 Q90 1 172 6" fill="none" stroke="#e5b337" strokeWidth="2.8" strokeLinecap="round" />
            </svg>
          </div>

          <div className="flex flex-col items-center text-center min-w-[180px]">
            <OfficialSignatureSvg variant="head" className="w-24 h-8" />
            <div className="w-44 border-t border-slate-700 pt-1 text-xs font-extrabold text-slate-900 leading-tight">
              {cardLang === 'bn' ? 'পরীক্ষা নিয়ন্ত্রক' : 'Controller of Examinations'}
            </div>
            <span className="text-[11px] font-bold text-slate-700">
              {cardLang === 'bn' ? 'আরবিএমবি স্মার্ট স্কুল' : 'RBMB Smart School'}
            </span>
          </div>
        </div>
      </div>

      {/* Bottom Gold & Navy Sweeping Footer Wave */}
      <svg
        viewBox="0 0 800 30"
        className="w-full h-4 sm:h-6 block"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path d="M0 16 Q260 28 540 12 T800 2 V30 H0 Z" fill="#e5b337" />
        <path d="M0 22 Q270 30 550 16 T800 8 V30 H0 Z" fill="#0b2553" />
      </svg>
    </div>
  );
};

/* ============================================================================
   2. REGISTRATION CARD (Landscape)
   ============================================================================ */
const RegistrationCardDocument: React.FC<{
  student: StudentCardData;
  cardLang: 'en' | 'bn';
  settings: SchoolSettings;
}> = ({ student, cardLang, settings }) => {
  const codes = getStudentCardCodes(student.classId, student.roll, student.session);
  const { schoolName, locationText } = getSchoolHeaderInfo(settings, cardLang);
  const classLabel = CLASS_LABELS[student.classId]?.[cardLang] || `Class ${student.classId}`;

  const qrPayload = [
    'RBMB STUDENT REGISTRATION CARD',
    `RegNo:${codes.registrationNo}`,
    `ID:${codes.studentId}`,
    `Name:${student.studentName}`,
    `Class:${student.classId}`,
    `Sec:${student.section}`,
    `Roll:${student.roll}`,
    `Session:${student.session}`,
    `Guardian:${student.guardianMobile}`,
    `EIIN:${settings.eiin}`,
  ].join('|');

  return (
    <div className="print-card-avoid-break max-w-[720px] mx-auto bg-white text-slate-900 rounded-xl border border-[#15803d] shadow-lg overflow-hidden relative font-sans">
      {/* Subtle campus backdrop watermark */}
      {settings.schoolPhoto && (
        <div
          className="absolute inset-0 pointer-events-none opacity-[0.07] bg-cover bg-center"
          style={{ backgroundImage: `url(${settings.schoolPhoto})` }}
        />
      )}

      <div className="relative z-10 p-5 sm:px-7 sm:pt-5 sm:pb-4 space-y-3.5">
        {/* Header Row */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <RBMBCrestSvg className="w-16 h-16 shrink-0" />
            <div className="text-center sm:text-left">
              <h2 className="text-base sm:text-xl font-black text-slate-950 leading-tight">
                {schoolName}
              </h2>
              <p className="text-xs font-bold text-slate-800">{locationText}</p>
              <p className="text-xs italic font-semibold text-slate-700 mt-0.5">
                {cardLang === 'bn' ? 'শেখা • বেড়ে ওঠা • উৎকর্ষতা' : 'Learn • Grow • Excel'}
              </p>
            </div>
          </div>

          <div className="bg-[#064e2b] text-white px-4 py-2 rounded-lg text-center shrink-0 shadow-sm">
            <p className="text-[11px] font-semibold opacity-95">
              {cardLang === 'bn' ? 'রেজিস্ট্রেশন নং' : 'Registration No.'}
            </p>
            <p className="text-xs sm:text-sm font-black tracking-wide tabular-nums mt-0.5">
              {codes.registrationNo}
            </p>
          </div>
        </div>

        {/* Centered Registration Card Divider */}
        <div className="flex items-center gap-2">
          <div className="flex-1 h-[1.5px] bg-[#15803d]/50" />
          <div className="px-7 py-1 rounded-full bg-[#064e2b] text-white font-black text-sm sm:text-base tracking-wide shadow-sm">
            {cardLang === 'bn' ? 'রেজিস্ট্রেশন কার্ড (Registration Card)' : 'Registration Card'}
          </div>
          <div className="flex-1 h-[1.5px] bg-[#15803d]/50" />
        </div>

        {/* Middle Photo + Details + QR */}
        <div className="flex flex-col sm:flex-row items-center gap-5 pt-1">
          <StudentPhotoFrame
            photoUrl={student.photoUrl}
            studentName={student.studentName}
            className="w-28 sm:w-32 aspect-[3/4]"
          />

          <div className="flex-1 w-full text-[13px] sm:text-sm">
            <table className="w-full border-collapse">
              <tbody>
                {[
                  [cardLang === 'bn' ? 'শিক্ষার্থীর নাম' : 'Student Name', student.studentName, true],
                  [cardLang === 'bn' ? 'শিক্ষার্থী আইডি' : 'Student ID', codes.studentId, true],
                  [cardLang === 'bn' ? 'শ্রেণী' : 'Class', classLabel, false],
                  [cardLang === 'bn' ? 'শাখা' : 'Section', student.section || 'A', false],
                  [cardLang === 'bn' ? 'শিক্ষাবর্ষ' : 'Academic Session', student.session || '2026', false],
                  [
                    cardLang === 'bn' ? 'রেজিস্ট্রেশনের তারিখ' : 'Date of Registration',
                    formatDisplayDate(student.registrationDate),
                    false,
                  ],
                ].map(([label, val, bold], idx) => (
                  <tr key={idx}>
                    <td className="py-1 pr-2 font-semibold text-slate-800 whitespace-nowrap w-[145px] sm:w-[160px]">
                      {label}
                    </td>
                    <td className="py-1 pr-2 font-bold text-slate-700 w-3">:</td>
                    <td
                      className={`py-1 tabular-nums ${
                        bold ? 'font-extrabold text-slate-950' : 'font-semibold text-slate-900'
                      }`}
                    >
                      {val}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <QrBadge
            payload={qrPayload}
            caption={cardLang === 'bn' ? 'স্ক্যান করে যাচাই করুন' : 'Scan to Verify'}
            sizeClass="w-24 h-24"
          />
        </div>

        {/* Bottom Guardian Box + Signature */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-end justify-between gap-4 pt-1">
          <div className="flex-1 bg-[#e3f3e8] border border-[#bbf7d0] rounded-lg px-4 py-2.5 text-[13px] sm:text-sm">
            <table className="w-full border-collapse">
              <tbody>
                <tr>
                  <td className="py-0.5 font-semibold text-slate-800 w-[135px] whitespace-nowrap">
                    {cardLang === 'bn' ? 'অভিভাবকের নাম' : 'Guardian Name'}
                  </td>
                  <td className="py-0.5 pr-2 font-bold w-3">:</td>
                  <td className="py-0.5 font-extrabold text-slate-900">
                    {student.guardianName || (cardLang === 'bn' ? 'অভিভাবক (তালিকাভুক্ত)' : 'Parent / Legal Guardian')}
                  </td>
                </tr>
                <tr>
                  <td className="py-0.5 font-semibold text-slate-800 w-[135px] whitespace-nowrap">
                    {cardLang === 'bn' ? 'অভিভাবকের মোবাইল' : 'Guardian Mobile'}
                  </td>
                  <td className="py-0.5 pr-2 font-bold w-3">:</td>
                  <td className="py-0.5 font-extrabold text-slate-900 tabular-nums">
                    {student.guardianMobile || settings.phone}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="flex flex-col items-center text-center min-w-[160px]">
            <OfficialSignatureSvg variant="head" className="w-24 h-8" />
            <div className="w-36 border-t border-slate-700 pt-1 text-xs font-extrabold text-slate-900">
              {cardLang === 'bn' ? 'প্রধান শিক্ষক / অধ্যক্ষ' : 'Principal / Head Teacher'}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Dark Green Footer */}
      <div className="relative z-10 bg-[#064e2b] text-white text-center py-2 px-4 text-xs font-bold tracking-wide">
        {cardLang === 'bn'
          ? `${schoolName} – আগামীর উজ্জ্বল ভবিষ্যতের একটি নির্ভরযোগ্য প্রতিষ্ঠান`
          : `${schoolName} – A Place for Better Tomorrow`}
      </div>
    </div>
  );
};

/* ============================================================================
   3. STUDENT ID CARD (FRONT & BACK)
   ============================================================================ */
const StudentIdCardPairDocument: React.FC<{
  student: StudentCardData;
  cardLang: 'en' | 'bn';
  settings: SchoolSettings;
}> = ({ student, cardLang, settings }) => {
  const codes = getStudentCardCodes(student.classId, student.roll, student.session);
  const { schoolName, locationText, headTeacherTitle, website } = getSchoolHeaderInfo(
    settings,
    cardLang
  );
  const classLabel = CLASS_LABELS[student.classId]?.[cardLang] || `Class ${student.classId}`;

  const qrPayload = [
    'RBMB STUDENT ID CARD',
    `ID:${codes.studentId}`,
    `Reg:${codes.registrationNo}`,
    `Name:${student.studentName}`,
    `Class:${student.classId}`,
    `Sec:${student.section}`,
    `Roll:${codes.paddedRollDisplay}`,
    `Session:${student.session}`,
    `Valid:${student.validUpto}`,
    `Phone:${student.guardianMobile}`,
    `EIIN:${settings.eiin}`,
  ].join('|');

  const idBackInstructions =
    cardLang === 'bn'
      ? [
          'এই আইডি কার্ডটি শুধুমাত্র বর্তমান শিক্ষাবর্ষের জন্য বৈধ।',
          'কার্ডটি যত্নসহকারে সংরক্ষণ করুন এবং অন্যকে ব্যবহার করতে দেবেন না।',
          'কার্ড হারিয়ে গেলে অবিলম্বে বিদ্যালয় অফিসে অবহিত করুন।',
          'এই পরিচয়পত্রটি হস্তান্তরযোগ্য নয়।',
        ]
      : [
          'This ID Card is valid for the current academic session only.',
          'Keep this card safe and do not share it.',
          'Report loss immediately to the school office.',
          'This card is not transferable.',
        ];

  return (
    <div className="max-w-[540px] mx-auto space-y-6 font-sans">
      {/* FRONT SIDE */}
      <div className="print-card-avoid-break bg-white text-slate-900 rounded-2xl border border-emerald-700/40 shadow-lg overflow-hidden relative">
        {/* Subtle campus photo watermark */}
        {settings.schoolPhoto && (
          <div
            className="absolute inset-0 pointer-events-none opacity-[0.07] bg-cover bg-center"
            style={{ backgroundImage: `url(${settings.schoolPhoto})` }}
          />
        )}

        {/* Curved Top Wave Header */}
        <div className="relative">
          <svg
            viewBox="0 0 540 105"
            className="w-full h-[88px] sm:h-[98px] block"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path d="M0 0 H540 V68 Q340 106 0 74 Z" fill="#65a30d" />
            <path d="M0 0 H540 V58 Q330 98 0 66 Z" fill="#064e2b" />
          </svg>
          <div className="absolute inset-0 px-5 pt-2.5 flex items-start gap-3.5 text-white">
            <RBMBCrestSvg className="w-16 h-16 sm:w-[70px] sm:h-[70px] shrink-0" />
            <div className="flex-1 text-center pr-4 pt-0.5">
              <h3 className="text-sm sm:text-[17px] font-black leading-tight">{schoolName}</h3>
              <p className="text-[11px] sm:text-xs font-semibold opacity-95 mt-0.5">{locationText}</p>
              <p className="text-[11px] italic font-medium opacity-90">
                {cardLang === 'bn' ? 'শেখা • বেড়ে ওঠা • উৎকর্ষতা' : 'Learn • Grow • Excel'}
              </p>
            </div>
          </div>
        </div>

        {/* Body Content */}
        <div className="relative z-10 px-5 pt-1 pb-2">
          <div className="flex justify-center mb-3">
            <div className="px-7 py-1 rounded-full bg-[#064e2b] text-white font-black text-xs sm:text-sm tracking-wide shadow-sm">
              {cardLang === 'bn' ? 'শিক্ষার্থী পরিচয়পত্র (Student ID Card)' : 'Student ID Card'}
            </div>
          </div>

          <div className="flex items-center gap-3.5 sm:gap-4">
            <StudentPhotoFrame
              photoUrl={student.photoUrl}
              studentName={student.studentName}
              className="w-24 sm:w-[108px] aspect-[3/4]"
            />

            <div className="flex-1 min-w-0 text-[11px] sm:text-xs">
              <table className="w-full border-collapse">
                <tbody>
                  {[
                    [cardLang === 'bn' ? 'শিক্ষার্থীর নাম' : 'Student Name', student.studentName, true],
                    [cardLang === 'bn' ? 'শিক্ষার্থী আইডি' : 'Student ID', codes.studentId, true],
                    [cardLang === 'bn' ? 'রেজিঃ নং' : 'Registration No', codes.registrationNo, false],
                    [cardLang === 'bn' ? 'শ্রেণী' : 'Class', classLabel, false],
                    [cardLang === 'bn' ? 'শাখা' : 'Section', student.section || 'A', false],
                    [cardLang === 'bn' ? 'রোল নম্বর' : 'Roll Number', codes.paddedRollDisplay, true],
                    [cardLang === 'bn' ? 'শিক্ষাবর্ষ' : 'Academic Session', student.session || '2026', false],
                  ].map(([label, val, bold], idx) => (
                    <tr key={idx}>
                      <td className="py-[1.5px] pr-1.5 font-semibold text-slate-800 whitespace-nowrap w-[95px] sm:w-[105px]">
                        {label}
                      </td>
                      <td className="py-[1.5px] pr-1.5 font-bold text-slate-700 w-2">:</td>
                      <td
                        className={`py-[1.5px] tabular-nums truncate max-w-[170px] ${
                          bold ? 'font-extrabold text-slate-950' : 'font-semibold text-slate-900'
                        }`}
                      >
                        {val}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <QrBadge
              payload={qrPayload}
              caption={cardLang === 'bn' ? 'যাচাই করুন' : 'Verify Me'}
              sizeClass="w-16 h-16 sm:w-[70px] sm:h-[70px]"
            />
          </div>
        </div>

        {/* Bottom Wave + Dates + Signature */}
        <div className="relative h-16 mt-1">
          <svg
            viewBox="0 0 540 72"
            className="w-full h-full block"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path d="M0 10 Q180 12 370 72 H0 Z" fill="#65a30d" />
            <path d="M0 18 Q170 20 355 72 H0 Z" fill="#064e2b" />
          </svg>
          <div className="absolute inset-0 px-5 pb-2 flex items-end justify-between">
            <div className="text-white text-[11px] font-bold leading-snug tabular-nums">
              <p>
                {cardLang === 'bn' ? 'ইস্যু তারিখ:' : 'Issue Date:'} {formatDisplayDate(student.issueDate)}
              </p>
              <p>
                {cardLang === 'bn' ? 'মেয়াদ উত্তীর্ণ:' : 'Valid Upto:'} {formatDisplayDate(student.validUpto)}
              </p>
            </div>
            <div className="flex flex-col items-center text-center">
              <OfficialSignatureSvg variant="head" className="w-20 h-6" />
              <div className="w-28 border-t border-slate-800 pt-0.5 text-[11px] font-extrabold text-slate-900">
                {headTeacherTitle}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* BACK SIDE */}
      <div className="print-card-avoid-break bg-white text-slate-900 rounded-2xl border border-emerald-700/40 shadow-lg overflow-hidden relative">
        {settings.schoolPhoto && (
          <div
            className="absolute inset-0 pointer-events-none opacity-[0.06] bg-cover bg-center"
            style={{ backgroundImage: `url(${settings.schoolPhoto})` }}
          />
        )}

        {/* Top Wave Header */}
        <div className="relative">
          <svg
            viewBox="0 0 540 92"
            className="w-full h-[78px] sm:h-[84px] block"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path d="M0 0 H540 V58 Q340 94 0 64 Z" fill="#65a30d" />
            <path d="M0 0 H540 V49 Q330 85 0 56 Z" fill="#064e2b" />
          </svg>
          <div className="absolute inset-0 px-5 pt-2 flex items-start gap-3.5 text-white">
            <RBMBCrestSvg className="w-14 h-14 sm:w-16 sm:h-16 shrink-0" />
            <div className="flex-1 text-center pr-6 pt-1">
              <h3 className="text-sm sm:text-[17px] font-black leading-tight">{schoolName}</h3>
              <p className="text-[11px] italic font-medium opacity-90 mt-0.5">
                {cardLang === 'bn' ? 'শেখা • বেড়ে ওঠা • উৎকর্ষতা' : 'Learn • Grow • Excel'}
              </p>
            </div>
          </div>
        </div>

        {/* Two Columns: Instructions & Contact */}
        <div className="relative z-10 px-5 py-3 grid grid-cols-1 sm:grid-cols-12 gap-4">
          <div className="sm:col-span-7 space-y-2">
            <div className="inline-block px-4 py-1 rounded-full bg-[#064e2b] text-white text-xs font-extrabold">
              {cardLang === 'bn' ? 'গুরুত্বপূর্ণ নির্দেশনা:' : 'Important Instructions:'}
            </div>
            <ul className="space-y-1.5 text-[11px] sm:text-xs font-medium text-slate-900">
              {idBackInstructions.map((line, i) => (
                <li key={i} className="flex items-start gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#16a34a] shrink-0 mt-0.5" />
                  <span className="leading-snug">{line}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="sm:col-span-5 space-y-2">
            <div className="inline-block px-5 py-1 rounded-full bg-[#064e2b] text-white text-xs font-extrabold">
              {cardLang === 'bn' ? 'যোগাযোগ:' : 'Contact Us:'}
            </div>
            <ul className="space-y-1.5 text-[11px] sm:text-xs font-semibold text-slate-900">
              <li className="flex items-start gap-2">
                <MapPin className="w-3.5 h-3.5 text-[#064e2b] shrink-0 mt-0.5" />
                <span className="leading-snug">{locationText}</span>
              </li>
              <li className="flex items-center gap-2 tabular-nums">
                <Phone className="w-3.5 h-3.5 text-[#064e2b] shrink-0" />
                <span>{settings.phone}</span>
              </li>
              <li className="flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 text-[#064e2b] shrink-0" />
                <span className="truncate">{settings.email}</span>
              </li>
              <li className="flex items-center gap-2">
                <Globe className="w-3.5 h-3.5 text-[#064e2b] shrink-0" />
                <span>{website}</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Wave + Motto + Signature */}
        <div className="relative h-16 mt-1">
          <svg
            viewBox="0 0 540 72"
            className="w-full h-full block"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path d="M0 10 Q180 12 370 72 H0 Z" fill="#65a30d" />
            <path d="M0 18 Q170 20 355 72 H0 Z" fill="#064e2b" />
          </svg>
          <div className="absolute inset-0 px-5 pb-2 flex items-end justify-between">
            <div className="flex items-center gap-2.5 text-white pb-1">
              <BookOpen className="w-6 h-6 text-white shrink-0" />
              <span className="text-xs sm:text-sm font-black tracking-wide">
                শিক্ষাই আলো, শিক্ষাই শক্তি
              </span>
            </div>
            <div className="flex flex-col items-center text-center">
              <OfficialSignatureSvg variant="head" className="w-20 h-6" />
              <div className="w-28 border-t border-slate-800 pt-0.5 text-[11px] font-extrabold text-slate-900">
                {headTeacherTitle}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
   MAIN MODAL SUITE
   ============================================================================ */
export const StudentIdAdmitCard: React.FC<StudentIdAdmitCardProps> = ({
  open,
  onClose,
  studentName,
  classId,
  roll,
  section = 'A',
  guardianMobile,
  guardianName,
  photoUrl,
  registrationDate,
  session = '2026',
  cardIssueDate,
  cardValidUpto,
  initialMode = 'admit',
  allowedModes,
  rosterStudents,
  onSaveStudentDetails,
}) => {
  const { lang, t, settings, examRoutines, subjects, students } = useApp();
  const photoInputRef = useRef<HTMLInputElement>(null);
  const effectiveAllowedModes: CardMode[] =
    allowedModes && allowedModes.length > 0 ? allowedModes : ['admit', 'reg', 'id'];
  const safeInitialMode: CardMode = effectiveAllowedModes.includes(initialMode as CardMode)
    ? (initialMode as CardMode)
    : effectiveAllowedModes[0];

  const [mode, setMode] = useState<CardMode>(safeInitialMode);
  const [cardLang, setCardLang] = useState<'en' | 'bn'>('en');
  const [selectedTerm, setSelectedTerm] = useState<string>(EXAM_TERMS[3]?.id || EXAM_TERMS[1].id);
  const [showCustomize, setShowCustomize] = useState(false);
  const [printAllMode, setPrintAllMode] = useState(false);
  const [activeStudentKey, setActiveStudentKey] = useState<string>('');
  const [saveSuccess, setSaveSuccess] = useState(false);

  const [formOverrides, setFormOverrides] = useState<StudentCardData>({
    studentName: studentName || 'Student',
    classId: classId || '6',
    roll: roll || '01',
    section: section || 'A',
    guardianName: guardianName || '',
    guardianMobile: guardianMobile || settings.phone,
    photoUrl: photoUrl || '',
    session: session || '2026',
    registrationDate: registrationDate || '2026-01-15',
    issueDate: cardIssueDate || '2026-01-15',
    validUpto: cardValidUpto || '2026-12-31',
  });

  // Sync incoming props cleanly whenever modal opens or props change
  useEffect(() => {
    const allowed: CardMode[] =
      allowedModes && allowedModes.length > 0 ? allowedModes : ['admit', 'reg', 'id'];
    setMode(allowed.includes(initialMode as CardMode) ? (initialMode as CardMode) : allowed[0]);
    setPrintAllMode(false);
    setSaveSuccess(false);
  }, [initialMode, open, allowedModes]);

  useEffect(() => {
    const key = `${classId}__${roll}`;
    setActiveStudentKey(key);
    setFormOverrides({
      studentName: (studentName || '').trim() || `Student #${roll || '01'}`,
      classId: classId || '6',
      roll: (roll || '01').trim(),
      section: (section || 'A').trim(),
      guardianName: (guardianName || '').trim(),
      guardianMobile: (guardianMobile || settings.phone).trim(),
      photoUrl: photoUrl || '',
      session: (session || '2026').trim(),
      registrationDate: (registrationDate || '2026-01-15').trim(),
      issueDate: (cardIssueDate || '2026-01-15').trim(),
      validUpto: (cardValidUpto || '2026-12-31').trim(),
    });
  }, [
    open,
    studentName,
    classId,
    roll,
    section,
    guardianMobile,
    guardianName,
    photoUrl,
    registrationDate,
    session,
    cardIssueDate,
    cardValidUpto,
    settings.phone,
  ]);

  const handleSelectRosterStudent = (key: string) => {
    setActiveStudentKey(key);
    if (!rosterStudents) return;
    const found = rosterStudents.find((s) => `${s.classId}__${s.roll}` === key);
    if (!found) return;
    setFormOverrides((prev) => ({
      ...prev,
      id: found.id,
      studentName: found.name,
      classId: found.classId,
      roll: found.roll,
      section: found.section || 'A',
      guardianName: found.guardianName || '',
      guardianMobile: found.guardianMobile || settings.phone,
      photoUrl: found.photo || '',
      session: found.session || prev.session || '2026',
      registrationDate: found.registrationDate || prev.registrationDate || '2026-01-15',
      issueDate: found.cardIssueDate || prev.issueDate || '2026-01-15',
      validUpto: found.cardValidUpto || prev.validUpto || '2026-12-31',
    }));
  };

  const getExamScheduleForClass = useMemo(() => {
    return (targetClassId: string) => {
      const exactMatches = examRoutines
        .filter((r) => r.classId === targetClassId && r.examTerm === selectedTerm)
        .sort((a, b) => (a.date || '').localeCompare(b.date || ''));
      if (exactMatches.length > 0) {
        return { rows: exactMatches, matchedExactTerm: true };
      }
      const classAnyTerm = examRoutines
        .filter((r) => r.classId === targetClassId)
        .sort((a, b) => (a.date || '').localeCompare(b.date || ''));
      return { rows: classAnyTerm, matchedExactTerm: false };
    };
  }, [examRoutines, selectedTerm]);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file, 450, 0.8, 420000);
      setFormOverrides((prev) => ({ ...prev, photoUrl: compressed }));
      if (onSaveStudentDetails) {
        onSaveStudentDetails({
          classId: formOverrides.classId,
          roll: formOverrides.roll,
          photo: compressed,
          guardianName: formOverrides.guardianName || undefined,
          guardianMobile: formOverrides.guardianMobile || undefined,
          registrationDate: formOverrides.registrationDate || undefined,
          session: formOverrides.session || undefined,
          cardIssueDate: formOverrides.issueDate || undefined,
          cardValidUpto: formOverrides.validUpto || undefined,
        });
        setSaveSuccess(true);
        setTimeout(() => setSaveSuccess(false), 2500);
      }
    } catch {
      // ignore read failure gracefully
    } finally {
      e.target.value = '';
    }
  };

  const handleSaveDetails = () => {
    if (!onSaveStudentDetails) return;
    onSaveStudentDetails({
      classId: formOverrides.classId,
      roll: formOverrides.roll,
      guardianName: formOverrides.guardianName || undefined,
      guardianMobile: formOverrides.guardianMobile || undefined,
      photo: formOverrides.photoUrl || undefined,
      registrationDate: formOverrides.registrationDate || undefined,
      session: formOverrides.session || undefined,
      cardIssueDate: formOverrides.issueDate || undefined,
      cardValidUpto: formOverrides.validUpto || undefined,
    });
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 2500);
  };

  if (!open) return null;

  const selectedTermObj = EXAM_TERMS.find((tm) => tm.id === selectedTerm);
  const termLabel = selectedTermObj
    ? cardLang === 'bn'
      ? selectedTermObj.bn
      : selectedTermObj.en
    : selectedTerm;

  const batchList: StudentCardData[] =
    printAllMode && rosterStudents && rosterStudents.length > 0
      ? rosterStudents.map((st) => ({
          id: st.id,
          studentName: st.name,
          classId: st.classId,
          roll: st.roll,
          section: st.section || 'A',
          guardianName: st.guardianName || '',
          guardianMobile: st.guardianMobile || settings.phone,
          photoUrl: st.photo || '',
          session: st.session || formOverrides.session || '2026',
          registrationDate: st.registrationDate || formOverrides.registrationDate || '2026-01-15',
          issueDate: st.cardIssueDate || formOverrides.issueDate,
          validUpto: st.cardValidUpto || formOverrides.validUpto,
        }))
      : [formOverrides];

  return (
    <div className="fixed inset-0 z-[220] flex items-center justify-center p-2 sm:p-5 overflow-y-auto">
      <div className="fixed inset-0 bg-slate-950/75 backdrop-blur-sm no-print" onClick={onClose} />

      <div className="relative bg-slate-100 dark:bg-slate-900 w-full max-w-4xl rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden my-auto max-h-[94vh] flex flex-col">
        {/* Top Interactive Toolbar */}
        <div className="no-print flex flex-col gap-3 px-4 sm:px-6 py-3.5 bg-white dark:bg-slate-800/95 border-b border-slate-200 dark:border-slate-700 shrink-0">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            {/* System Tabs filtered by allowedModes */}
            <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 rounded-xl">
              {effectiveAllowedModes.includes('admit') && (
                <button
                  type="button"
                  onClick={() => setMode('admit')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                    mode === 'admit'
                      ? 'bg-emerald-700 text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                  }`}
                >
                  <ClipboardList className="w-3.5 h-3.5" />
                  {lang === 'bn' ? 'অ্যাডমিট কার্ড' : 'Admit Card'}
                </button>
              )}
              {effectiveAllowedModes.includes('reg') && (
                <button
                  type="button"
                  onClick={() => setMode('reg')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                    mode === 'reg'
                      ? 'bg-emerald-700 text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                  }`}
                >
                  <FileBadge2 className="w-3.5 h-3.5" />
                  {lang === 'bn' ? 'রেজিস্ট্রেশন কার্ড' : 'Registration Card'}
                </button>
              )}
              {effectiveAllowedModes.includes('id') && (
                <button
                  type="button"
                  onClick={() => setMode('id')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                    mode === 'id'
                      ? 'bg-emerald-700 text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                  }`}
                >
                  <IdCard className="w-3.5 h-3.5" />
                  {lang === 'bn' ? 'আইডি কার্ড (Front & Back)' : 'Student ID Card'}
                </button>
              )}
            </div>

            {/* Right Controls */}
            <div className="flex flex-wrap items-center gap-2">
              {mode === 'admit' && (
                <select
                  value={selectedTerm}
                  onChange={(e) => setSelectedTerm(e.target.value)}
                  className="px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold"
                >
                  {EXAM_TERMS.map((tm) => (
                    <option key={tm.id} value={tm.id}>
                      {t(tm)}
                    </option>
                  ))}
                </select>
              )}

              <button
                type="button"
                onClick={() => setCardLang((prev) => (prev === 'en' ? 'bn' : 'en'))}
                className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold whitespace-nowrap"
              >
                {cardLang === 'en' ? 'বাংলা কার্ড' : 'English Card'}
              </button>

              <button
                type="button"
                onClick={() => photoInputRef.current?.click()}
                className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-emerald-500 text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <Camera className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                {lang === 'bn' ? 'ছবি দিন' : 'Photo'}
              </button>
              <input
                ref={photoInputRef}
                type="file"
                accept="image/*"
                onChange={handlePhotoUpload}
                className="hidden"
              />

              <button
                type="button"
                onClick={() => setShowCustomize((p) => !p)}
                className={`px-3 py-1.5 rounded-lg border text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap ${
                  showCustomize
                    ? 'bg-emerald-50 border-emerald-400 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                    : 'bg-slate-100 dark:bg-slate-900 border-slate-200 dark:border-slate-700'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                {lang === 'bn' ? 'তথ্য সম্পাদনা' : 'Edit Info'}
              </button>

              <button
                type="button"
                onClick={() => window.print()}
                className="px-3.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap"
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

          {/* Roster Switcher & Batch Print Bar (Teacher / Admin) */}
          {rosterStudents && rosterStudents.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200 dark:border-slate-700 text-xs">
              <div className="flex items-center gap-2 flex-1 min-w-[220px]">
                <Users className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0" />
                <select
                  value={activeStudentKey}
                  disabled={printAllMode}
                  onChange={(e) => handleSelectRosterStudent(e.target.value)}
                  className="flex-1 max-w-sm px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-bold disabled:opacity-50"
                >
                  {rosterStudents.map((st) => (
                    <option key={st.id} value={`${st.classId}__${st.roll}`}>
                      Class {st.classId} · Roll #{st.roll} — {st.name}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="button"
                onClick={() => setPrintAllMode((p) => !p)}
                className={`px-3 py-1.5 rounded-lg font-bold inline-flex items-center gap-1.5 whitespace-nowrap border transition-colors ${
                  printAllMode
                    ? 'bg-emerald-700 text-white border-emerald-700'
                    : 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800'
                }`}
              >
                <Printer className="w-3.5 h-3.5" />
                {printAllMode
                  ? lang === 'bn'
                    ? `একক কার্ডে ফিরুন (${rosterStudents.length} জন লোড)`
                    : `Single Student View`
                  : lang === 'bn'
                  ? `সকল শিক্ষার্থীর কার্ড একসাথে (${rosterStudents.length})`
                  : `All Class Cards (${rosterStudents.length})`}
              </button>
            </div>
          )}

          {/* Optional Card Info Customizer */}
          {showCustomize && (
            <div className="grid grid-cols-2 sm:grid-cols-6 gap-2.5 pt-2 border-t border-slate-200 dark:border-slate-700 text-xs">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                  {lang === 'bn' ? 'অভিভাবকের নাম' : 'Guardian Name'}
                </label>
                <input
                  value={formOverrides.guardianName}
                  onChange={(e) =>
                    setFormOverrides((p) => ({ ...p, guardianName: e.target.value }))
                  }
                  placeholder="Father / Guardian Name"
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-semibold"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                  {lang === 'bn' ? 'মোবাইল' : 'Guardian Mobile'}
                </label>
                <input
                  value={formOverrides.guardianMobile}
                  onChange={(e) =>
                    setFormOverrides((p) => ({ ...p, guardianMobile: e.target.value }))
                  }
                  placeholder="017XX-XXXXXX"
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-semibold tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                  {lang === 'bn' ? 'শিক্ষাবর্ষ' : 'Session'}
                </label>
                <input
                  value={formOverrides.session}
                  onChange={(e) => setFormOverrides((p) => ({ ...p, session: e.target.value }))}
                  placeholder="2026"
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-semibold tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                  {lang === 'bn' ? 'রেজিঃ / ইস্যু তারিখ' : 'Reg / Issue Date'}
                </label>
                <input
                  type="date"
                  value={formOverrides.registrationDate}
                  onChange={(e) =>
                    setFormOverrides((p) => ({
                      ...p,
                      registrationDate: e.target.value,
                      issueDate: e.target.value,
                    }))
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-semibold"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                  {lang === 'bn' ? 'মেয়াদ উত্তীর্ণ' : 'Valid Upto'}
                </label>
                <input
                  type="date"
                  value={formOverrides.validUpto}
                  onChange={(e) =>
                    setFormOverrides((p) => ({ ...p, validUpto: e.target.value }))
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-semibold"
                />
              </div>
              {onSaveStudentDetails && (
                <div className="flex items-end">
                  <button
                    type="button"
                    onClick={handleSaveDetails}
                    className="w-full py-1.5 px-3 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-bold inline-flex items-center justify-center gap-1"
                  >
                    <Save className="w-3.5 h-3.5" />
                    {saveSuccess
                      ? lang === 'bn'
                        ? 'সংরক্ষিত!'
                        : 'Saved!'
                      : lang === 'bn'
                      ? 'ডাটা সেভ'
                      : 'Save'}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Printable Scroll Canvas */}
        <div
          id="printable-id-admit-card"
          className="p-4 sm:p-8 print:p-0 overflow-y-auto print:overflow-visible flex-1 bg-slate-100 dark:bg-slate-950/60 print:bg-white"
        >
          <div className="space-y-6 print:space-y-4">
            {batchList.map((studentItem, index) => {
              const schedule = getExamScheduleForClass(studentItem.classId);
              const isLast = index === batchList.length - 1;
              return (
                <div
                  key={`${studentItem.classId}-${studentItem.roll}-${index}`}
                  className={!isLast ? 'print-page-break' : undefined}
                >
                  {mode === 'admit' && (() => {
                    const matched = (rosterStudents || students).find(
                      (s) =>
                        s.classId === studentItem.classId &&
                        s.roll.trim() === studentItem.roll.trim()
                    );
                    return (
                      <AdmitCardDocument
                        student={studentItem}
                        termLabel={termLabel}
                        examRows={schedule.rows}
                        matchedExactTerm={schedule.matchedExactTerm}
                        cardLang={cardLang}
                        settings={settings}
                        subjects={subjects}
                        studentGroup={matched?.group}
                        registrationNoOverride={matched?.registrationNo}
                      />
                    );
                  })()}
                  {mode === 'reg' && (
                    <RegistrationCardDocument
                      student={studentItem}
                      cardLang={cardLang}
                      settings={settings}
                    />
                  )}
                  {mode === 'id' && (
                    <StudentIdCardPairDocument
                      student={studentItem}
                      cardLang={cardLang}
                      settings={settings}
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
