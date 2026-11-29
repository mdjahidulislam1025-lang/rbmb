import * as React from 'react';
import * as RouterDom from 'react-router-dom';
import {
  User as UserIcon,
  Lock,
  ArrowRight,
  ShieldCheck,
  ShieldAlert,
  LogOut,
  CheckCircle,
} from 'lucide-react';
import { useApp } from '../App';
import { UserRole } from '../types';
import { heroCampusImg } from '../src/assets/media';

const SuperAdminDashboard = React.lazy(() =>
  import('../components/erp/SuperAdminDashboard').then((m) => ({ default: m.SuperAdminDashboard }))
);
const HeadmasterPortal = React.lazy(() =>
  import('../components/erp/HeadmasterPortal').then((m) => ({ default: m.HeadmasterPortal }))
);
const AccountantPortal = React.lazy(() =>
  import('../components/erp/AccountantPortal').then((m) => ({ default: m.AccountantPortal }))
);
const TeacherPortal = React.lazy(() =>
  import('../components/TeacherPortal').then((m) => ({ default: m.TeacherPortal }))
);
const StudentPortal = React.lazy(() =>
  import('../components/StudentPortal').then((m) => ({ default: m.StudentPortal }))
);
const ParentPortal = React.lazy(() =>
  import('../components/ParentPortal').then((m) => ({ default: m.ParentPortal }))
);

const { useState, useEffect } = React;
const { useLocation, Link, useNavigate, Navigate } = RouterDom;

export function getDashboardPath(role: UserRole): string {
  switch (role) {
    case 'admin':
      return '/dashboard/super-admin';
    case 'headmaster':
      return '/dashboard/headmaster';
    case 'accountant':
      return '/dashboard/accountant';
    case 'teacher':
      return '/dashboard/teacher';
    case 'parent':
      return '/dashboard/guardian';
    case 'student':
    default:
      return '/dashboard/student';
  }
}

type NonAdminRole = Exclude<UserRole, 'admin'>;

const DEMO_CREDENTIALS: Record<NonAdminRole, { userId: string; password: string }> = {
  student: { userId: '20260901', password: '123456' },
  parent: { userId: 'parent01', password: '123456' },
  teacher: { userId: 'teacher01', password: '123456' },
  headmaster: { userId: 'headteacher', password: '123456' },
  accountant: { userId: 'accountant01', password: '123456' },
};

const Login: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const {
    lang,
    t,
    user,
    firebaseUser,
    signInWithGoogle,
    signInWithEmail,
    resendVerificationEmail,
    refreshAuthSession,
    resetPassword,
    login,
    verifyLocalCredentials,
    logout,
    settings,
  } = useApp();

  const [activeTab, setActiveTab] = useState<UserRole>('student');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [userId, setUserId] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [authNotice, setAuthNotice] = useState('');
  const [needsVerification, setNeedsVerification] = useState(false);

  useEffect(() => {
    const path = location.pathname.toLowerCase();
    if (path.includes('/headmaster')) setActiveTab('headmaster');
    else if (path.includes('/accountant')) setActiveTab('accountant');
    else if (path.includes('/teacher')) setActiveTab('teacher');
    else if (path.includes('/parent') || path.includes('/guardian')) setActiveTab('parent');
    else if (path.includes('/admin')) setActiveTab('admin');
    else setActiveTab('student');
  }, [location.pathname]);

  const handleQuickLogin = (role: NonAdminRole) => {
    setActiveTab(role);
    setError('');
    setAuthNotice('');
    setNeedsVerification(false);
    setUserId(DEMO_CREDENTIALS[role].userId);
    setPassword(DEMO_CREDENTIALS[role].password);
  };

  const verifyNonAdminWithSmartRole = async (identifier: string, pass: string) => {
    const direct = await verifyLocalCredentials(identifier, pass, activeTab);
    if (direct) return direct;

    const path = location.pathname.toLowerCase().replace(/\/+$/, '');
    const isGenericRoute = path === '/login' || path === '/portals' || path === '/dashboard';
    const isHeadteacherAlias = activeTab === 'teacher' && identifier.trim().toLowerCase() === 'headteacher';
    if (!isGenericRoute && !isHeadteacherAlias) return null;

    const fallbackRoles: NonAdminRole[] = ['headmaster', 'accountant', 'teacher', 'parent', 'student'];
    for (const candidateRole of fallbackRoles) {
      if (candidateRole === activeTab) continue;
      const found = await verifyLocalCredentials(identifier, pass, candidateRole);
      if (found) return found;
    }
    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError('');
    setAuthNotice('');
    setNeedsVerification(false);

    const identifier = userId.trim();

    if (identifier.includes('@')) {
      const res = await signInWithEmail(identifier, password);
      if (res.ok) {
        setIsSubmitting(false);
        navigate('/dashboard');
        return;
      }
      if (!res.needsVerification && activeTab !== 'admin') {
        const localEmailMatch = await verifyNonAdminWithSmartRole(identifier, password);
        if (localEmailMatch) {
          setIsSubmitting(false);
          login(localEmailMatch);
          navigate(getDashboardPath(localEmailMatch.role));
          return;
        }
      }
      setIsSubmitting(false);
      if (res.needsVerification) setNeedsVerification(true);
      setError(
        res.error ||
          (lang === 'bn' ? 'ইমেইল বা পাসওয়ার্ড সঠিক নয়।' : 'Invalid email or password.')
      );
      return;
    }

    if (activeTab === 'admin') {
      setIsSubmitting(false);
      setError(
        lang === 'bn'
          ? 'সুপার অ্যাডমিন পোর্টালে প্রবেশ করতে Google ক্লাউড লগইন অথবা ভেরিফায়েড ইমেইল-পাসওয়ার্ড ব্যবহার করুন।'
          : 'Super Admin access requires Google Cloud Sign-In or a verified Firebase email/password.'
      );
      return;
    }

    const matched = await verifyNonAdminWithSmartRole(identifier, password);
    setIsSubmitting(false);

    if (matched) {
      login(matched);
      navigate(getDashboardPath(matched.role));
    } else {
      setError(
        activeTab === 'student'
          ? lang === 'bn'
            ? 'ভুল রেজিস্ট্রেশন নম্বর বা পাসওয়ার্ড! সঠিক রেজিস্ট্রেশন নম্বর (যেমন: 20260901) ও পাসওয়ার্ড দিন।'
            : 'Invalid Registration Number or password for Student Portal.'
          : lang === 'bn'
          ? 'ভুল আইডি/মোবাইল বা পাসওয়ার্ড অথবা ভুল রোল ট্যাব নির্বাচিত হয়েছে!'
          : 'Invalid ID/mobile or password for the selected portal role.'
      );
    }
  };

  const handleForgotPassword = async () => {
    setError('');
    setAuthNotice('');
    const email = userId.trim();
    if (!email.includes('@')) {
      setError(
        lang === 'bn'
          ? 'পাসওয়ার্ড রিসেট করতে প্রথমে উপরের ঘরে আপনার নিবন্ধিত ইমেইল লিখুন।'
          : 'Enter your registered email address in the input box above first.'
      );
      return;
    }
    const res = await resetPassword(email);
    if (res.ok) {
      setAuthNotice(
        lang === 'bn'
          ? 'পাসওয়ার্ড রিসেট লিংক আপনার ইমেইলে পাঠানো হয়েছে।'
          : 'Password reset link has been sent to your email.'
      );
    } else {
      setError(
        res.error ||
          (lang === 'bn' ? 'রিসেট ইমেইল পাঠানো যায়নি।' : 'Failed to send password reset email.')
      );
    }
  };

  const handleGoogleAuth = async () => {
    setError('');
    setAuthNotice('');
    setIsSubmitting(true);
    const res = await signInWithGoogle();
    setIsSubmitting(false);
    if (res.ok) {
      if (activeTab === 'admin' && !res.isAdmin) {
        setAuthNotice(
          lang === 'bn'
            ? 'আপনি Google দিয়ে লগইন করেছেন, তবে এই Gmail-এ এখনো সুপার অ্যাডমিন রোল যুক্ত নেই। অ্যাডমিন অ্যাক্সেসের জন্য অনুমোদিত অ্যাডমিন Gmail ব্যবহার করুন।'
            : 'Signed in with Google, but this Gmail does not have Super Admin privileges yet.'
        );
      }
      navigate('/dashboard');
    } else {
      setError(
        res.error ||
          (lang === 'bn' ? 'Google লগইন সম্পন্ন হয়নি।' : 'Google Sign-In failed or cancelled.')
      );
    }
  };

  // Authenticated state handling
  if (user) {
    if (user.accountStatus === 'inactive' || user.accountStatus === 'suspended') {
      return (
        <div className="min-h-[75vh] flex items-center justify-center px-4 py-12 bg-slate-50 dark:bg-slate-950">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 p-8 text-center space-y-5">
            <div className="inline-flex p-3.5 rounded-xl bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300">
              <ShieldAlert className="w-8 h-8" />
            </div>
            <div className="space-y-2">
              <h1 className="text-xl font-black text-slate-900 dark:text-white">
                {lang === 'bn' ? 'অ্যাকাউন্ট নিষ্ক্রিয় বা স্থগিত' : 'Account Inactive or Suspended'}
              </h1>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {lang === 'bn'
                  ? `আপনার অ্যাকাউন্টটি (${user.userId}) বর্তমানে ${user.accountStatus === 'suspended' ? 'স্থগিত' : 'নিষ্ক্রিয়'} অবস্থায় রয়েছে। পুনরায় সক্রিয় করতে স্কুল সুপার অ্যাডমিনের সাথে যোগাযোগ করুন।`
                  : `Your account (${user.userId}) is currently ${user.accountStatus}. Please contact the Super Admin for reactivation.`}
              </p>
            </div>
            <button
              type="button"
              onClick={logout}
              className="w-full py-3 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center justify-center gap-2"
            >
              <LogOut className="w-4 h-4" />
              {lang === 'bn' ? 'লগআউট করুন' : 'Sign Out'}
            </button>
          </div>
        </div>
      );
    }

    if (location.pathname.toLowerCase().includes('/login/admin') && user.role !== 'admin') {
      return (
        <div className="min-h-[75vh] flex items-center justify-center px-4 py-12 bg-slate-50 dark:bg-slate-950">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-8 text-center space-y-5">
            <div className="inline-flex p-3.5 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300">
              <ShieldAlert className="w-8 h-8" />
            </div>
            <div className="space-y-2">
              <h1 className="text-xl font-black text-slate-900 dark:text-white">
                {lang === 'bn' ? 'সুপার অ্যাডমিন প্যানেলে সুইচ করুন' : 'Switch to Super Admin Account'}
              </h1>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {lang === 'bn'
                  ? `আপনি বর্তমানে "${user.name}" (${user.role}) হিসেবে লগইন করা আছেন। সুপার অ্যাডমিন প্যানেলে প্রবেশ করতে অনুমোদিত অ্যাডমিন Gmail দিয়ে লগইন করুন।`
                  : `You are currently signed in as "${user.name}" (${user.role}). Sign in with your authorized Super Admin Gmail to access the Admin Panel.`}
              </p>
            </div>
            {error && (
              <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-xs font-bold text-left">
                {error}
              </div>
            )}
            <div className="space-y-2.5">
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleGoogleAuth}
                className="w-full py-3.5 px-4 rounded-xl bg-[#0066FF] hover:bg-blue-700 text-white text-xs font-extrabold flex items-center justify-center gap-2 shadow-lg transition-all"
              >
                <ShieldCheck className="w-4 h-4" />
                {lang === 'bn' ? 'Google (Gmail) দিয়ে অ্যাডমিন লগইন করুন' : 'Sign in with Google Admin Gmail'}
              </button>
              <button
                type="button"
                onClick={() => {
                  logout();
                  setError('');
                }}
                className="w-full py-3 px-4 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-bold"
              >
                {lang === 'bn' ? 'লগআউট করে অ্যাডমিন লগইন পেজে যান' : 'Log out & Open Admin Login'}
              </button>
              <Link
                to={getDashboardPath(user.role)}
                className="block w-full py-2.5 text-xs font-bold text-[#0066FF] dark:text-blue-400 hover:underline"
              >
                {lang === 'bn' ? 'বর্তমান ড্যাশবোর্ডে ফিরে যান' : 'Return to Current Dashboard'}
              </Link>
            </div>
          </div>
        </div>
      );
    }

    const targetPath = getDashboardPath(user.role);
    if (location.pathname !== targetPath) {
      return <Navigate to={targetPath} replace />;
    }

    const portalFallback = (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3 p-8 text-slate-500 dark:text-slate-400">
        <div className="w-8 h-8 rounded-full border-4 border-[#0066FF] border-t-transparent animate-spin" />
        <p className="text-xs font-bold">
          {lang === 'bn' ? 'স্মার্ট ইআরপি পোর্টাল লোড হচ্ছে...' : 'Loading RBMB Smart School ERP...'}
        </p>
      </div>
    );

    if (user.role === 'admin') {
      return (
        <React.Suspense fallback={portalFallback}>
          <SuperAdminDashboard />
        </React.Suspense>
      );
    }
    if (user.role === 'headmaster') {
      return (
        <React.Suspense fallback={portalFallback}>
          <HeadmasterPortal />
        </React.Suspense>
      );
    }
    if (user.role === 'accountant') {
      return (
        <React.Suspense fallback={portalFallback}>
          <AccountantPortal />
        </React.Suspense>
      );
    }
    if (user.role === 'teacher') {
      return (
        <React.Suspense fallback={portalFallback}>
          <TeacherPortal />
        </React.Suspense>
      );
    }
    if (user.role === 'parent') {
      return (
        <React.Suspense fallback={portalFallback}>
          <ParentPortal />
        </React.Suspense>
      );
    }
    return (
      <React.Suspense fallback={portalFallback}>
        <StudentPortal />
      </React.Suspense>
    );
  }

  const isAdminTab = activeTab === 'admin';
  const normalizedPath = location.pathname.toLowerCase().replace(/\/+$/, '');
  const isGenericLoginRoute =
    normalizedPath === '/login' || normalizedPath === '/portals' || normalizedPath === '/dashboard';

  const getPortalTitle = () => {
    if (isAdminTab) return lang === 'bn' ? 'সুপার অ্যাডমিন ইআরপি লগইন' : 'Super Admin ERP Login';
    if (!isGenericLoginRoute) {
      if (activeTab === 'headmaster') return lang === 'bn' ? 'প্রধান শিক্ষক পোর্টাল লগইন' : 'Headmaster Portal Login';
      if (activeTab === 'accountant') return lang === 'bn' ? 'হিসাবরক্ষক পোর্টাল লগইন' : 'Accountant Portal Login';
      if (activeTab === 'teacher') return lang === 'bn' ? 'শিক্ষক পোর্টাল লগইন' : 'Teacher Portal Login';
      if (activeTab === 'parent') return lang === 'bn' ? 'অভিভাবক পোর্টাল লগইন' : 'Guardian Portal Login';
      if (activeTab === 'student') return lang === 'bn' ? 'শিক্ষার্থী পোর্টাল লগইন' : 'Student Portal Login';
    }
    return lang === 'bn' ? 'স্মার্ট স্কুল ইআরপি লগইন' : 'RBMB Smart School ERP Login';
  };

  const getIdentifierLabel = () => {
    if (isAdminTab) return lang === 'bn' ? 'সুপার অ্যাডমিন ইমেইল' : 'Super Admin Email';
    if (isGenericLoginRoute)
      return lang === 'bn'
        ? 'ইউজার আইডি, রেজিস্ট্রেশন নম্বর, মোবাইল বা ইমেইল'
        : 'User ID, Registration No, Mobile or Email';
    if (activeTab === 'student')
      return lang === 'bn' ? 'রেজিস্ট্রেশন নম্বর (অথবা ইউজার আইডি)' : 'Registration Number (or User ID)';
    if (activeTab === 'teacher')
      return lang === 'bn' ? 'শিক্ষক আইডি, মোবাইল অথবা ইমেইল' : 'Teacher ID, Mobile or Email';
    if (activeTab === 'headmaster')
      return lang === 'bn' ? 'প্রধান শিক্ষক আইডি বা ইমেইল' : 'Headmaster ID or Email';
    if (activeTab === 'accountant')
      return lang === 'bn' ? 'হিসাবরক্ষক আইডি বা ইমেইল' : 'Accountant ID or Email';
    return lang === 'bn' ? 'অভিভাবক আইডি, মোবাইল বা ইমেইল' : 'Guardian ID, Mobile or Email';
  };

  const getIdentifierPlaceholder = () => {
    if (isAdminTab) return 'mdjahidulislam1025@gmail.com';
    if (isGenericLoginRoute) return '20260901 / teacher01 / headteacher / accountant01';
    if (activeTab === 'student') return '20260901';
    if (activeTab === 'teacher') return 'teacher01 or RBMB-TCH-2026-001';
    if (activeTab === 'headmaster') return 'headteacher';
    if (activeTab === 'accountant') return 'accountant01';
    return 'parent01 or 01712-667788';
  };

  const campusPhotoSrc = settings.schoolPhoto || heroCampusImg;

  return (
    <div className="min-h-[82vh] flex items-center justify-center px-4 py-10 bg-slate-50 dark:bg-slate-950">
      <div className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        {/* Top School Campus Photo + Navy Header (#1) */}
        <div className="bg-[#0A1E45] text-white">
          <div className="relative h-36 sm:h-40 w-full overflow-hidden bg-slate-900">
            <img
              src={campusPhotoSrc}
              alt={t(settings.name)}
              onError={(e) => {
                const target = e.currentTarget;
                if (target.src !== heroCampusImg) target.src = heroCampusImg;
              }}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0A1E45] via-[#0A1E45]/35 to-transparent" />
          </div>
          <div className="px-7 pb-6 pt-2 text-center -mt-3 relative z-10">
            <p className="text-[11px] font-bold uppercase tracking-widest text-blue-300">
              {t(settings.name)} · EIIN {settings.eiin}
            </p>
            <h1 className="text-xl sm:text-2xl font-black mt-1">{getPortalTitle()}</h1>
            <p className="text-xs text-slate-300 mt-1">
              {isAdminTab
                ? lang === 'bn'
                  ? 'অনুমোদিত সিস্টেম অ্যাডমিনিস্ট্রেটর অ্যাকাউন্ট দিয়ে প্রবেশ করুন'
                  : 'Authorized school system administrator access only'
                : lang === 'bn'
                ? 'আপনার আইডি, রেজিস্ট্রেশন নম্বর অথবা ইমেইল ও পাসওয়ার্ড দিয়ে প্রবেশ করুন'
                : 'Sign in with your User ID, Registration No, or Email'}
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 sm:p-7 space-y-4">
          {error && (
            <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-xs font-bold space-y-2">
              <p>{error}</p>
              {(needsVerification || (firebaseUser && !firebaseUser.emailVerified)) && (
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={async () => {
                      const ok = await resendVerificationEmail();
                      setAuthNotice(
                        ok
                          ? lang === 'bn'
                            ? 'ইমেইল পুনরায় পাঠানো হয়েছে।'
                            : 'Verification email resent.'
                          : ''
                      );
                    }}
                    className="px-3 py-1.5 rounded-lg bg-[#0066FF] text-white text-[11px] font-bold"
                  >
                    {lang === 'bn' ? 'পুনরায় ইমেইল পাঠান' : 'Resend Verification'}
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      const ok = await refreshAuthSession();
                      if (ok) navigate('/dashboard');
                    }}
                    className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-[11px] font-bold"
                  >
                    {lang === 'bn' ? 'স্ট্যাটাস রিফ্রেশ করুন' : 'Refresh Status'}
                  </button>
                </div>
              )}
            </div>
          )}

          {authNotice && (
            <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-xs font-bold flex items-start gap-2">
              <CheckCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{authNotice}</span>
            </div>
          )}

          {isAdminTab && (
            <>
              <div className="p-4 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800/70 space-y-3">
                <div className="space-y-1">
                  <p className="text-xs font-extrabold text-[#0A1E45] dark:text-blue-200">
                    {lang === 'bn'
                      ? 'Gmail দিয়ে ১-ক্লিক সুপার অ্যাডমিন লগইন'
                      : '1-Click Super Admin Sign-In with Gmail'}
                  </p>
                  <p className="text-[11px] text-slate-600 dark:text-blue-200/80 leading-relaxed">
                    {lang === 'bn'
                      ? 'অনুমোদিত অ্যাডমিন Gmail (mdjahidulislam1025@gmail.com) দিয়ে পাসওয়ার্ড ছাড়াই সরাসরি প্রবেশ করুন:'
                      : 'Sign in directly with your authorized Admin Gmail (mdjahidulislam1025@gmail.com):'}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={handleGoogleAuth}
                  className="w-full py-3 px-4 rounded-xl bg-[#0066FF] hover:bg-blue-700 text-white text-xs font-extrabold flex items-center justify-center gap-2 shadow-md transition-all disabled:opacity-60"
                >
                  <ShieldCheck className="w-4 h-4" />
                  {isSubmitting
                    ? lang === 'bn'
                      ? 'লগইন হচ্ছে...'
                      : 'Signing in...'
                    : lang === 'bn'
                    ? 'Google (Gmail) দিয়ে অ্যাডমিন লগইন করুন'
                    : 'Continue with Google (Admin Gmail)'}
                </button>
              </div>

              <div className="flex items-center gap-3 py-1">
                <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  {lang === 'bn' ? 'অথবা ইমেইল ও পাসওয়ার্ড' : 'Or Email & Password'}
                </span>
                <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
              </div>
            </>
          )}

          <div>
            <label className="text-xs font-bold text-slate-600 dark:text-slate-300">
              {getIdentifierLabel()}
            </label>
            <div className="relative mt-1.5">
              <UserIcon className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                required
                type="text"
                value={userId}
                onChange={(e) => setUserId(e.target.value)}
                placeholder={getIdentifierPlaceholder()}
                className="w-full pl-10 pr-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-semibold outline-none focus:ring-2 focus:ring-[#0066FF]"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-600 dark:text-slate-300">
                {lang === 'bn' ? 'পাসওয়ার্ড' : 'Password'}
              </label>
              <button
                type="button"
                onClick={handleForgotPassword}
                className="text-[11px] font-bold text-[#0066FF] dark:text-blue-400 hover:underline"
              >
                {lang === 'bn' ? 'পাসওয়ার্ড ভুলে গেছেন?' : 'Forgot Password?'}
              </button>
            </div>
            <div className="relative mt-1.5">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                required
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••"
                className="w-full pl-10 pr-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-semibold outline-none focus:ring-2 focus:ring-[#0066FF]"
              />
            </div>
          </div>

          <button
            disabled={isSubmitting}
            type="submit"
            className="w-full bg-[#0A1E45] hover:bg-[#102A5C] text-white py-3.5 rounded-xl font-bold text-sm shadow-lg flex items-center justify-center gap-2 transition-all disabled:opacity-60"
          >
            {lang === 'bn' ? 'ইআরপি ড্যাশবোর্ডে প্রবেশ করুন' : 'Sign In to ERP Portal'}{' '}
            <ArrowRight className="w-4 h-4" />
          </button>

          {!isAdminTab && (
            <>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleGoogleAuth}
                className="w-full py-3 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-bold flex items-center justify-center gap-2 text-slate-700 dark:text-slate-200"
              >
                <ShieldCheck className="w-4 h-4 text-[#0066FF]" />
                {lang === 'bn' ? 'Google দিয়ে ক্লাউড লগইন' : 'Continue with Google Cloud'}
              </button>

              {/* Non-admin Demo Credential Preview Helpers (Never includes Super Admin) */}
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
                <p className="text-[10px] font-bold uppercase text-center text-slate-400 tracking-wider">
                  {lang === 'bn' ? 'ডেমো পোর্টাল অটো-ফিল' : 'Demo Portal Credentials'}
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
                  {(
                    [
                      { id: 'student', labelBn: 'শিক্ষার্থী', labelEn: 'Student' },
                      { id: 'parent', labelBn: 'অভিভাবক', labelEn: 'Guardian' },
                      { id: 'teacher', labelBn: 'শিক্ষক', labelEn: 'Teacher' },
                      { id: 'headmaster', labelBn: 'প্রধান শিক্ষক', labelEn: 'Headmaster' },
                      { id: 'accountant', labelBn: 'হিসাবরক্ষক', labelEn: 'Accountant' },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleQuickLogin(item.id)}
                      className="py-1.5 px-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-blue-50 dark:hover:bg-blue-950/60 text-[10px] font-bold text-slate-700 dark:text-slate-300 border border-slate-200/70 dark:border-slate-700/70 truncate"
                    >
                      {lang === 'bn' ? item.labelBn : item.labelEn}
                    </button>
                  ))}
                </div>
              </div>

              <p className="text-center text-xs text-slate-500 pt-1">
                {lang === 'bn' ? 'নতুন অ্যাকাউন্ট খুলতে চান?' : 'Need an account?'}{' '}
                <Link
                  to="/register"
                  className="text-[#0066FF] dark:text-blue-400 font-bold hover:underline"
                >
                  {lang === 'bn' ? 'নিবন্ধন করুন' : 'Register Here'}
                </Link>
              </p>
            </>
          )}
        </form>
      </div>
    </div>
  );
};

export default Login;
