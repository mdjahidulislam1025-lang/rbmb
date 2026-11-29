import * as React from 'react';
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon } from 'lucide-react';
import { CampusEvent, ExamRoutineItem, Holiday } from '../../types';
import { getDhakaTodayISO } from '../../utils/dhakaTime';

const { useState, useMemo } = React;

interface SchoolCalendarWidgetProps {
  events: CampusEvent[];
  holidays: Holiday[];
  examRoutines: ExamRoutineItem[];
  lang: 'bn' | 'en';
  t: (obj: unknown) => string;
}

interface DayEntry {
  kind: 'event' | 'holiday' | 'exam';
  title: string;
  meta?: string;
}

export const SchoolCalendarWidget: React.FC<SchoolCalendarWidgetProps> = ({
  events,
  holidays,
  examRoutines,
  lang,
  t,
}) => {
  const todayIso = getDhakaTodayISO();
  const [cursor, setCursor] = useState(() => {
    const [y, m] = todayIso.split('-').map(Number);
    return { year: y || 2026, month: (m || 1) - 1 };
  });
  const [selectedIso, setSelectedIso] = useState<string>(todayIso);

  const monthNames =
    lang === 'bn'
      ? ['জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর']
      : ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const dayHeaders = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  const entriesByDate = useMemo(() => {
    const map = new Map<string, DayEntry[]>();
    const push = (iso: string | undefined, item: DayEntry) => {
      if (!iso) return;
      const key = iso.slice(0, 10);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) return;
      const arr = map.get(key) || [];
      arr.push(item);
      map.set(key, arr);
    };
    events.forEach((ev) => push(ev.date, { kind: 'event', title: t(ev.title), meta: ev.time }));
    holidays.forEach((h) => push(h.date, { kind: 'holiday', title: t(h.title), meta: h.type }));
    examRoutines.forEach((ex) =>
      push(ex.date, { kind: 'exam', title: `${ex.subject} (Class ${ex.classId})`, meta: ex.examTerm })
    );
    return map;
  }, [events, holidays, examRoutines, t]);

  const cells = useMemo(() => {
    const firstDay = new Date(cursor.year, cursor.month, 1).getDay();
    const daysInMonth = new Date(cursor.year, cursor.month + 1, 0).getDate();
    const prevDays = new Date(cursor.year, cursor.month, 0).getDate();
    const list: Array<{ day: number; iso: string; currentMonth: boolean }> = [];

    for (let i = firstDay - 1; i >= 0; i--) {
      const d = prevDays - i;
      const m = cursor.month === 0 ? 12 : cursor.month;
      const y = cursor.month === 0 ? cursor.year - 1 : cursor.year;
      list.push({
        day: d,
        iso: `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
        currentMonth: false,
      });
    }

    for (let d = 1; d <= daysInMonth; d++) {
      list.push({
        day: d,
        iso: `${cursor.year}-${String(cursor.month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
        currentMonth: true,
      });
    }

    const rem = 42 - list.length;
    for (let d = 1; d <= rem; d++) {
      const m = cursor.month === 11 ? 1 : cursor.month + 2;
      const y = cursor.month === 11 ? cursor.year + 1 : cursor.year;
      list.push({
        day: d,
        iso: `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
        currentMonth: false,
      });
    }
    return list;
  }, [cursor]);

  const shiftMonth = (delta: number) => {
    setCursor((prev) => {
      const d = new Date(prev.year, prev.month + delta, 1);
      return { year: d.getFullYear(), month: d.getMonth() };
    });
  };

  const selectedItems = entriesByDate.get(selectedIso) || [];

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col">
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <CalendarIcon className="w-4 h-4 text-[#0066FF]" />
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            {lang === 'bn' ? 'স্কুল ক্যালেন্ডার' : 'School Calendar'}
          </h3>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => shiftMonth(-1)}
            aria-label="Previous month"
            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <span className="text-xs font-bold text-slate-800 dark:text-slate-200 px-2 tabular-nums">
            {monthNames[cursor.month]} {cursor.year}
          </span>
          <button
            type="button"
            onClick={() => shiftMonth(1)}
            aria-label="Next month"
            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center mb-1.5">
        {dayHeaders.map((dh) => (
          <div key={dh} className="text-[10px] font-bold text-slate-400 dark:text-slate-500 py-1">
            {dh}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1 text-center">
        {cells.map((cell) => {
          const items = entriesByDate.get(cell.iso) || [];
          const isToday = cell.iso === todayIso;
          const isSelected = cell.iso === selectedIso;
          return (
            <button
              key={cell.iso}
              type="button"
              onClick={() => setSelectedIso(cell.iso)}
              className={`h-8 rounded-lg text-xs font-semibold tabular-nums flex flex-col items-center justify-center transition-colors ${
                isSelected
                  ? 'bg-[#0066FF] text-white font-bold'
                  : isToday
                  ? 'bg-blue-50 dark:bg-blue-950/60 text-[#0066FF] dark:text-blue-400 font-bold'
                  : cell.currentMonth
                  ? 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                  : 'text-slate-300 dark:text-slate-600'
              }`}
            >
              <span>{cell.day}</span>
              {items.length > 0 && !isSelected && (
                <span className="w-3 h-0.5 rounded-full bg-amber-500 mt-0.5" />
              )}
            </button>
          );
        })}
      </div>

      <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs">
        <p className="font-bold text-slate-700 dark:text-slate-200 tabular-nums mb-1">
          {selectedIso}
        </p>
        {selectedItems.length === 0 ? (
          <p className="text-slate-400 dark:text-slate-500">
            {lang === 'bn' ? 'এই তারিখে কোনো ইভেন্ট বা পরীক্ষা নির্ধারিত নেই।' : 'No events, holidays, or exams scheduled.'}
          </p>
        ) : (
          <ul className="space-y-1">
            {selectedItems.slice(0, 3).map((item, idx) => (
              <li key={idx} className="text-slate-600 dark:text-slate-300 truncate">
                <span className="font-bold text-slate-800 dark:text-white uppercase text-[10px] mr-1.5">
                  {item.kind}
                </span>
                {item.title}
                {item.meta ? ` · ${item.meta}` : ''}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};
