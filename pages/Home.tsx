import * as React from 'react';
import * as RouterDom from 'react-router-dom';
import {
  Users,
  GraduationCap,
  Award,
  BookOpen,
  ChevronRight,
  ChevronLeft,
  Phone,
  Mail,
  MapPin,
  ExternalLink,
  ShieldCheck,
  User as UserIcon,
  ArrowRight,
  ClipboardCheck,
  Trophy,
  Quote,
  FileText,
  Calendar,
  Newspaper,
  CalendarDays,
  Clock,
} from 'lucide-react';
import { CAMPUS_BRAND, CAMPUS_TAGLINE, TRANSLATIONS } from '../constants';
import { useApp } from '../App';
import { heroCampusImg, headTeacherImg } from '../src/assets/media';
const CampusMap = React.lazy(() => import('../components/CampusMap'));

const { Link } = RouterDom;

const Home: React.FC = () => {
  const { lang, t, notices, newsList, eventsList, teachers, ebooks, gallery, settings, students, alumni } = useApp();

  const [currentSlide, setCurrentSlide] = React.useState(0);
  const [feedTab, setFeedTab] = React.useState<'notices' | 'news'>('notices');

  const slides = React.useMemo(() => {
    const list: Array<{
      url: string;
      captionBn: string;
      captionEn: string;
      eyebrowBn: string;
      eyebrowEn: string;
    }> = [];

    list.push({
      url: settings.schoolPhoto || heroCampusImg,
      captionBn: 'রাণীর বাজার মাধ্যমিক বিদ্যালয় · স্মার্ট ডিজিটাল শিক্ষা ও আধুনিক ক্যাম্পাস',
      captionEn: 'RANIR BAZAR MAIDYAMIK BIDYALAY · Smart Digital Education & Connected Campus',
      eyebrowBn: 'রাণীর বাজার মাধ্যমিক বিদ্যালয় · স্থাপিত ১৯৫৮',
      eyebrowEn: 'RANIR BAZAR MAIDYAMIK BIDYALAY · EST. 1958',
    });

    if (gallery && gallery.length > 0) {
      gallery.forEach((item) => {
        if (item.url && item.mediaType !== 'video') {
          list.push({
            url: item.url,
            captionBn: item.caption.bn || 'বিদ্যালয়ের সহশিক্ষা ও ক্যাম্পাস কার্যক্রম',
            captionEn: item.caption.en || 'Co-curricular and academic highlights',
            eyebrowBn: 'ক্যাম্পাস জীবন ও কার্যক্রম',
            eyebrowEn: 'CAMPUS LIFE & ACTIVITIES',
          });
        }
      });
    }

    if (teachers && teachers.length > 0) {
      teachers.forEach((teacher) => {
        if (teacher.photo) {
          list.push({
            url: teacher.photo,
            captionBn: `${teacher.name.bn} — ${teacher.designation.bn}`,
            captionEn: `${teacher.name.en} — ${teacher.designation.en}`,
            eyebrowBn: 'অভিজ্ঞ শিক্ষকমণ্ডলী',
            eyebrowEn: 'DEDICATED FACULTY',
          });
        }
      });
    }

    return list;
  }, [settings.schoolPhoto, gallery, teachers]);

  React.useEffect(() => {
    if (slides.length <= 1) return;
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % slides.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [slides.length]);

  const nextSlide = () => setCurrentSlide((prev) => (prev + 1) % slides.length);
  const prevSlide = () => setCurrentSlide((prev) => (prev - 1 + slides.length) % slides.length);

  const featuredBooks = ebooks.slice(0, 5);
  const latestNotices = notices.slice(0, 4);
  const latestNews = newsList.slice(0, 3);
  const upcomingEvents = eventsList.slice(0, 3);

  const importantLinks = [
    {
      label: lang === 'bn' ? 'শিক্ষা বোর্ড ফলাফল' : 'Education Board Result',
      path: 'http://www.educationboardresults.gov.bd/',
      external: true,
    },
    {
      label: lang === 'bn' ? 'শিক্ষক বাতায়ন (a2i)' : 'Teachers Portal (a2i)',
      path: 'https://www.teachers.gov.bd/',
      external: true,
    },
    {
      label: lang === 'bn' ? 'মাধ্যমিক ও উচ্চশিক্ষা অধিদপ্তর' : 'DSHE Official Portal',
      path: 'https://dshe.gov.bd/',
      external: true,
    },
    {
      label: lang === 'bn' ? 'ক্লাস ও পরীক্ষার রুটিন' : 'Class & Exam Routine',
      path: '/routine',
      external: false,
    },
    {
      label: lang === 'bn' ? 'একাডেমিক ক্যালেন্ডার ২০২৬' : 'Academic Calendar 2026',
      path: '/calendar',
      external: false,
    },
    {
      label: lang === 'bn' ? 'সরকারি ছুটির তালিকা ২০২৬' : 'Holiday List 2026',
      path: '/holidays',
      external: false,
    },
  ];

  const portalCards = [
    {
      role: 'student',
      icon: UserIcon,
      color: 'bg-blue-600',
      label: lang === 'bn' ? 'শিক্ষার্থী পোর্টাল' : 'Student Portal',
      sub: lang === 'bn' ? 'শেখা, পরীক্ষা, রুটিন ও ফলাফল' : 'Learning, exams and results',
      path: '/login/student',
    },
    {
      role: 'parent',
      icon: Users,
      color: 'bg-emerald-600',
      label: lang === 'bn' ? 'অভিভাবক পোর্টাল' : 'Parent Portal',
      sub: lang === 'bn' ? 'সন্তানের অগ্রগতি ও যোগাযোগ' : 'Progress and communication',
      path: '/login/parent',
    },
    {
      role: 'teacher',
      icon: ShieldCheck,
      color: 'bg-purple-600',
      label: lang === 'bn' ? 'শিক্ষক পোর্টাল' : 'Teacher Portal',
      sub: lang === 'bn' ? 'পাঠদান, হাজিরা ও নম্বর প্রদান' : 'Teaching and management',
      path: '/login/teacher',
    },
  ];

  const learningHubCards = [
    {
      icon: BookOpen,
      title: lang === 'bn' ? 'ডিজিটাল লাইব্রেরি' : 'Digital Library',
      desc: lang === 'bn' ? 'পাঠ্যবই, নোট ও বোর্ড প্রশ্ন' : 'Books, notes and resources',
      path: '/ebooks',
      accent: 'text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50',
    },
    {
      icon: Trophy,
      title: lang === 'bn' ? 'অনলাইন MCQ পরীক্ষা' : 'Online Examination',
      desc: lang === 'bn' ? 'অধ্যায়ভিত্তিক কুইজ ও বিশ্লেষণ' : 'Timed tests & score history',
      path: '/exams',
      accent: 'text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/50',
    },
    {
      icon: ClipboardCheck,
      title: lang === 'bn' ? 'অনলাইন ভর্তি আবেদন' : 'Online Admission',
      desc: lang === 'bn' ? 'আবেদন ফরম ও স্ট্যাটাস ট্র্যাকিং' : 'Apply online & track App ID',
      path: '/admission',
      accent: 'text-blue-700 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/50',
    },
    {
      icon: GraduationCap,
      title: lang === 'bn' ? 'অ্যালামনাই নেটওয়ার্ক' : 'Alumni Network',
      desc: lang === 'bn' ? 'প্রাক্তন শিক্ষার্থীদের ডিরেক্টরি' : 'Connect with RBMB graduates',
      path: '/alumni',
      accent: 'text-purple-700 dark:text-purple-400 bg-purple-50 dark:bg-purple-950/50',
    },
  ];

  return (
    <div className="space-y-14 pb-20">
      {/* Focal Campus Hero */}
      <section className="relative h-[480px] md:h-[580px] overflow-hidden bg-slate-900 border-b border-slate-200 dark:border-slate-800">
        {slides.map((slide, idx) => (
          <img
            key={idx}
            src={slide.url || heroCampusImg}
            alt={lang === 'bn' ? slide.captionBn : slide.captionEn}
            loading={idx === 0 ? 'eager' : 'lazy'}
            decoding="async"
            fetchPriority={idx === 0 ? 'high' : 'low'}
            className={`absolute inset-0 w-full h-full object-cover transition-all duration-1000 ease-in-out ${
              idx === currentSlide ? 'opacity-100 scale-100 z-0' : 'opacity-0 scale-105 pointer-events-none'
            }`}
            onError={(e) => {
              const target = e.target as HTMLImageElement;
              if (target.src !== heroCampusImg) target.src = heroCampusImg;
            }}
          />
        ))}

        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/60 to-slate-950/35 md:bg-gradient-to-r md:from-slate-950/90 md:via-slate-950/65 md:to-slate-950/20 flex items-center z-10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full text-white">
            <div className="max-w-2xl space-y-5">
              <p className="text-xs font-bold uppercase tracking-widest text-emerald-300">
                {lang === 'bn' ? slides[currentSlide]?.eyebrowBn : slides[currentSlide]?.eyebrowEn}
              </p>

              <h1 className="text-3xl sm:text-5xl md:text-6xl font-black leading-[1.12] tracking-tight">
                {t(settings.name)}
              </h1>

              <div className="space-y-1.5">
                <p className="text-base md:text-lg font-bold text-yellow-300">
                  {t(settings.tagline || CAMPUS_TAGLINE)}
                </p>
                <p className="text-xs md:text-sm text-slate-200 leading-relaxed">
                  {lang === 'bn' ? slides[currentSlide]?.captionBn : slides[currentSlide]?.captionEn}
                </p>
              </div>

              <div className="flex flex-wrap gap-3 pt-2">
                <Link
                  to="/admission"
                  className="bg-yellow-400 hover:bg-yellow-300 text-slate-950 px-6 py-3 rounded-xl font-black text-sm shadow-lg transition-colors flex items-center gap-2"
                >
                  {t(TRANSLATIONS.admission.onlineApply)} <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/login/student"
                  className="bg-emerald-700 hover:bg-emerald-600 text-white px-6 py-3 rounded-xl font-bold text-sm transition-colors flex items-center gap-2"
                >
                  {t(TRANSLATIONS.hero.portalBtn)}
                </Link>
                <Link
                  to="/about"
                  className="bg-white/10 hover:bg-white/20 backdrop-blur-sm text-white border border-white/25 px-5 py-3 rounded-xl font-bold text-sm transition-colors"
                >
                  {t(TRANSLATIONS.hero.learnMore)}
                </Link>
              </div>
            </div>
          </div>
        </div>

        {slides.length > 1 && (
          <>
            <button
              onClick={prevSlide}
              className="hidden sm:flex absolute left-4 top-1/2 -translate-y-1/2 z-20 bg-black/45 hover:bg-emerald-700 text-white p-2.5 rounded-full transition-colors"
              aria-label="Previous Slide"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              onClick={nextSlide}
              className="hidden sm:flex absolute right-4 top-1/2 -translate-y-1/2 z-20 bg-black/45 hover:bg-emerald-700 text-white p-2.5 rounded-full transition-colors"
              aria-label="Next Slide"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </>
        )}

        {slides.length > 1 && (
          <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-20 flex gap-2">
            {slides.slice(0, 8).map((_, idx) => (
              <button
                key={idx}
                onClick={() => setCurrentSlide(idx)}
                className={`h-1.5 rounded-full transition-all ${
                  idx === currentSlide ? 'w-7 bg-yellow-400' : 'w-2 bg-white/45 hover:bg-white/80'
                }`}
                aria-label={`Slide ${idx + 1}`}
              />
            ))}
          </div>
        )}
      </section>

      {/* 3 Role Portals */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-8 relative z-20">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {portalCards.map((p) => (
            <Link
              key={p.role}
              to={p.path}
              className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-md hover:border-emerald-400 dark:hover:border-emerald-700 transition-all flex items-center gap-4 group"
            >
              <div className={`${p.color} p-3 rounded-xl text-white shrink-0`}>
                <p.icon className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="font-black text-slate-900 dark:text-white text-sm leading-tight">{p.label}</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">{p.sub}</p>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-emerald-600 shrink-0 transition-colors" />
            </Link>
          ))}
        </div>
      </section>

      {/* Learning Center & Community Quick Links */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {learningHubCards.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 hover:border-emerald-400 dark:hover:border-emerald-700 transition-colors flex items-start gap-3.5 group"
            >
              <div className={`p-2.5 rounded-xl shrink-0 ${item.accent}`}>
                <item.icon className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h3 className="font-black text-sm text-slate-900 dark:text-white group-hover:text-emerald-700 dark:group-hover:text-emerald-400 transition-colors">
                  {item.title}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">{item.desc}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Head Teacher's Welcome Message & School Intro */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 sm:p-10 border border-slate-200 dark:border-slate-800 grid lg:grid-cols-3 gap-8 items-center">
          <div className="flex flex-col items-center text-center lg:border-r lg:border-slate-200 dark:lg:border-slate-800 lg:pr-8">
            <div className="w-36 h-40 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800">
              <img
                src={settings.headTeacherPhoto || headTeacherImg}
                alt={t(settings.headTeacherName)}
                className="w-full h-full object-cover"
                onError={(e) => {
                  const target = e.target as HTMLImageElement;
                  if (target.src !== headTeacherImg) target.src = headTeacherImg;
                }}
              />
            </div>
            <h3 className="mt-4 text-lg font-black text-slate-900 dark:text-white">
              {t(settings.headTeacherName) || (lang === 'bn' ? 'প্রধান শিক্ষক' : 'Head Teacher')}
            </h3>
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 mt-0.5">
              {lang === 'bn' ? 'প্রধান শিক্ষক' : 'Head Teacher'} · EIIN <span className="tabular-nums">{settings.eiin}</span>
            </p>
          </div>

          <div className="lg:col-span-2 space-y-4">
            <p className="text-emerald-700 dark:text-emerald-400 text-xs font-bold uppercase tracking-widest flex items-center gap-2">
              <Quote className="w-4 h-4" />
              {lang === 'bn' ? 'প্রধান শিক্ষকের স্বাগত বক্তব্য ও বিদ্যালয় পরিচিতি' : 'Head Teacher’s Welcome & Campus Overview'}
            </p>
            <p className="text-slate-700 dark:text-slate-200 text-base md:text-lg leading-relaxed font-medium">
              {t(settings.headTeacherMessage)}
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                to="/about"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-700 text-white text-xs font-bold hover:bg-emerald-800 transition-colors"
              >
                {lang === 'bn' ? 'বিদ্যালয়ের বিস্তারিত পরিচিতি' : 'About School & Leadership'} <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <Link
                to="/teachers"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs font-bold hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
              >
                {lang === 'bn' ? 'শিক্ষকমণ্ডলীর তালিকা' : 'Faculty Directory'}
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Campus Statistics Band */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 grid grid-cols-2 md:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-slate-200 dark:divide-slate-800">
          {[
            {
              icon: Users,
              label: t(TRANSLATIONS.stats.students),
              value: students.length > 10 ? `${students.length}` : '1,200+',
            },
            {
              icon: GraduationCap,
              label: t(TRANSLATIONS.stats.teachers),
              value: `${teachers.length}+`,
            },
            {
              icon: Award,
              label: t(TRANSLATIONS.stats.passRate),
              value: '98.5%',
            },
            {
              icon: BookOpen,
              label: t(TRANSLATIONS.stats.library),
              value: `${ebooks.length} · ${alumni.length} Alumni`,
            },
          ].map((stat, idx) => (
            <div key={idx} className="p-6 text-center space-y-1.5">
              <stat.icon className="w-6 h-6 text-emerald-700 dark:text-emerald-400 mx-auto" />
              <div className="text-2xl md:text-3xl font-black text-slate-900 dark:text-white tabular-nums">
                {stat.value}
              </div>
              <div className="text-slate-500 dark:text-slate-400 font-bold text-[11px] uppercase tracking-wider">
                {stat.label}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Digital Library Preview */}
      {featuredBooks.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 sm:p-8 border border-slate-200 dark:border-slate-800 space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
              <div className="space-y-1">
                <p className="text-emerald-700 dark:text-emerald-400 text-xs font-bold uppercase tracking-widest">
                  {t(CAMPUS_BRAND)} · 2026 Digital Library
                </p>
                <h2 className="text-2xl font-black text-slate-900 dark:text-white">{t(TRANSLATIONS.ebook.title)}</h2>
                <p className="text-slate-500 dark:text-slate-400 max-w-xl text-sm">{t(TRANSLATIONS.ebook.subtitle)}</p>
              </div>
              <Link
                to="/ebooks"
                className="bg-emerald-700 text-white px-5 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider hover:bg-emerald-800 transition-colors flex items-center gap-1.5 shrink-0"
              >
                {t(TRANSLATIONS.ui.seeAll)} <ChevronRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
              {featuredBooks.map((book) => (
                <Link key={book.id} to="/ebooks" className="group block space-y-2">
                  <div className="aspect-[3/4] rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 group-hover:border-emerald-500 transition-colors">
                    {book.coverUrl ? (
                      <img src={book.coverUrl} alt={t(book.title)} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-emerald-800 via-emerald-900 to-slate-900 p-4 flex flex-col justify-between text-white">
                        <div className="flex items-center justify-between text-[11px] font-bold text-emerald-200">
                          <span>{t(book.className)}</span>
                          <BookOpen className="w-4 h-4 text-yellow-300" />
                        </div>
                        <div className="space-y-1">
                          <p className="text-[10px] font-bold text-emerald-300 uppercase">{book.subject}</p>
                          <p className="text-sm font-black leading-snug line-clamp-3">{t(book.title)}</p>
                        </div>
                      </div>
                    )}
                  </div>
                  <h3 className="font-bold text-sm text-slate-900 dark:text-white line-clamp-1 group-hover:text-emerald-700 dark:group-hover:text-emerald-400">
                    {t(book.title)}
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold">
                    {t(book.className)} · {book.category || 'Textbook'}
                  </p>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Notices, News, Events & Important Links */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-5">
          <div className="flex flex-wrap justify-between items-center gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
            <div className="flex items-center gap-2">
              <button
                onClick={() => setFeedTab('notices')}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold transition-colors ${
                  feedTab === 'notices'
                    ? 'bg-emerald-700 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                }`}
              >
                <FileText className="w-4 h-4" />
                {lang === 'bn' ? 'গুরুত্বপূর্ণ নোটিশ' : 'Notice Board'}
              </button>
              <button
                onClick={() => setFeedTab('news')}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold transition-colors ${
                  feedTab === 'news'
                    ? 'bg-emerald-700 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                }`}
              >
                <Newspaper className="w-4 h-4" />
                {lang === 'bn' ? 'সর্বশেষ সংবাদ' : 'Latest News'}
              </button>
            </div>
            <Link
              to={feedTab === 'notices' ? '/notices' : '/news'}
              className="text-emerald-700 dark:text-emerald-400 hover:underline font-bold flex items-center text-xs uppercase tracking-wider"
            >
              {t(TRANSLATIONS.ui.seeAll)} <ChevronRight className="w-4 h-4 ml-0.5" />
            </Link>
          </div>

          {feedTab === 'notices' ? (
            <div className="space-y-3">
              {latestNotices.length > 0 ? (
                latestNotices.map((notice) => {
                  const parsedDate = new Date(notice.date);
                  const isValidDate = !isNaN(parsedDate.getTime());
                  return (
                    <Link
                      key={notice.id}
                      to="/notices"
                      className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 hover:border-emerald-500 transition-colors flex gap-4 group"
                    >
                      <div className="bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 p-3 rounded-xl h-fit flex flex-col items-center justify-center shrink-0 min-w-[66px] border border-slate-200 dark:border-slate-700">
                        <span className="text-[10px] font-bold uppercase">
                          {isValidDate ? parsedDate.toLocaleString('default', { month: 'short' }) : 'INFO'}
                        </span>
                        <span className="text-xl font-black leading-none mt-0.5 tabular-nums">
                          {isValidDate ? parsedDate.getDate() : '--'}
                        </span>
                      </div>
                      <div className="flex-grow min-w-0 space-y-1">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 tabular-nums">
                          {notice.category} · {notice.date}
                        </p>
                        <h3 className="text-base font-black text-slate-900 dark:text-white group-hover:text-emerald-700 dark:group-hover:text-emerald-400 transition-colors leading-snug">
                          {t(notice.title)}
                        </h3>
                        <p className="text-slate-500 dark:text-slate-400 text-sm line-clamp-1">{t(notice.description)}</p>
                      </div>
                    </Link>
                  );
                })
              ) : (
                <div className="text-center py-10 bg-white dark:bg-slate-900 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 text-slate-400 font-bold">
                  {lang === 'bn' ? 'কোনো নোটিশ পাওয়া যায়নি' : 'No notices available'}
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {latestNews.map((item) => (
                <Link
                  key={item.id}
                  to="/news"
                  className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 hover:border-emerald-500 transition-colors flex flex-col sm:flex-row gap-4 group"
                >
                  <img
                    src={item.imageUrl || heroCampusImg}
                    alt={t(item.title)}
                    className="w-full sm:w-28 h-24 rounded-xl object-cover shrink-0 bg-slate-100 dark:bg-slate-800"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = heroCampusImg;
                    }}
                  />
                  <div className="space-y-1 min-w-0">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 tabular-nums">
                      {item.category} · {item.date}
                    </p>
                    <h3 className="text-base font-black text-slate-900 dark:text-white group-hover:text-emerald-700 dark:group-hover:text-emerald-400 transition-colors leading-snug">
                      {t(item.title)}
                    </h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400 line-clamp-2">{t(item.summary)}</p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Right Column: Upcoming Events & Important Links */}
        <div className="space-y-6">
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <h2 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
                <CalendarDays className="w-5 h-5 text-emerald-700 dark:text-emerald-400" />
                {lang === 'bn' ? 'আসন্ন ইভেন্ট' : 'Upcoming Events'}
              </h2>
              <Link to="/events" className="text-xs font-bold text-emerald-700 dark:text-emerald-400 hover:underline">
                {t(TRANSLATIONS.ui.seeAll)}
              </Link>
            </div>
            <div className="space-y-2.5">
              {upcomingEvents.map((ev) => (
                <Link
                  key={ev.id}
                  to="/events"
                  className="block p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-emerald-500 transition-colors space-y-1"
                >
                  <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 tabular-nums">
                    {ev.category} · {ev.date}
                  </p>
                  <h3 className="text-sm font-black text-slate-900 dark:text-white leading-snug">{t(ev.title)}</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2 tabular-nums">
                    <Clock className="w-3.5 h-3.5" /> {ev.time} · {t(ev.location)}
                  </p>
                </Link>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <h2 className="text-lg font-black text-slate-900 dark:text-white border-b border-slate-200 dark:border-slate-800 pb-3">
              {t(TRANSLATIONS.ui.importantLinks)}
            </h2>
            <div className="space-y-2">
              {importantLinks.map((link, i) =>
                link.external ? (
                  <a
                    key={i}
                    href={link.path}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between p-3.5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-emerald-500 font-bold text-xs text-slate-800 dark:text-slate-100 transition-colors group"
                  >
                    <span className="flex items-center gap-2.5 truncate">
                      <ExternalLink className="w-4 h-4 text-slate-400 group-hover:text-emerald-600 shrink-0" />
                      <span className="truncate">{link.label}</span>
                    </span>
                    <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                  </a>
                ) : (
                  <Link
                    key={i}
                    to={link.path}
                    className="flex items-center justify-between p-3.5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-emerald-500 font-bold text-xs text-slate-800 dark:text-slate-100 transition-colors group"
                  >
                    <span className="flex items-center gap-2.5 truncate">
                      <Calendar className="w-4 h-4 text-slate-400 group-hover:text-emerald-600 shrink-0" />
                      <span className="truncate">{link.label}</span>
                    </span>
                    <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                  </Link>
                )
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Gallery Preview */}
      {gallery.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center mb-5">
            <h2 className="text-2xl font-black text-slate-900 dark:text-white">{t(TRANSLATIONS.nav.gallery)}</h2>
            <Link to="/gallery" className="text-xs font-bold uppercase text-emerald-700 dark:text-emerald-400 hover:underline tracking-wider">
              {t(TRANSLATIONS.ui.seeAll)}
            </Link>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {gallery.slice(0, 4).map((item) => (
              <Link
                key={item.id}
                to="/gallery"
                className="relative group overflow-hidden rounded-2xl h-48 border border-slate-200 dark:border-slate-800 bg-slate-200 dark:bg-slate-800 block"
              >
                <img
                  src={item.url || heroCampusImg}
                  alt={t(item.caption)}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent flex items-end p-4">
                  <p className="text-white text-xs sm:text-sm font-bold leading-snug line-clamp-2">{t(item.caption)}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Contact & Campus Map */}
      <section className="bg-slate-900 text-white py-12 rounded-2xl mx-4 md:mx-8">
        <div className="max-w-7xl mx-auto px-6 md:px-10 grid md:grid-cols-3 gap-8 items-center">
          <div className="space-y-5">
            <p className="text-emerald-400 text-xs font-bold uppercase tracking-widest">{t(CAMPUS_BRAND)}</p>
            <h2 className="text-2xl md:text-3xl font-black tracking-tight">{t(TRANSLATIONS.nav.contact)}</h2>
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <MapPin className="text-emerald-400 w-5 h-5 shrink-0 mt-0.5" />
                <p className="text-slate-300 font-medium text-sm leading-relaxed">{t(settings.location)}</p>
              </div>
              <div className="flex items-center gap-3">
                <Phone className="text-emerald-400 w-5 h-5 shrink-0" />
                <p className="text-slate-100 font-bold text-base tabular-nums">{settings.phone}</p>
              </div>
              <div className="flex items-center gap-3">
                <Mail className="text-emerald-400 w-5 h-5 shrink-0" />
                <p className="text-slate-300 font-semibold text-sm break-all">{settings.email}</p>
              </div>
            </div>
            <Link
              to="/contact"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold uppercase tracking-wider transition-colors"
            >
              {lang === 'bn' ? 'বার্তা পাঠান' : 'Send a Message'} <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="md:col-span-2">
            <React.Suspense
              fallback={
                <div className="h-[320px] w-full rounded-2xl bg-slate-800/60 border border-slate-700 flex items-center justify-center text-xs text-slate-300">
                  {lang === 'bn' ? 'ম্যাপ লোড হচ্ছে...' : 'Loading campus map...'}
                </div>
              }
            >
              <CampusMap
                schoolName={t(settings.name)}
                address={t(settings.location)}
                lat={settings.latitude}
                lng={settings.longitude}
                lang={lang}
                heightClass="h-[320px]"
              />
            </React.Suspense>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;
