import * as React from 'react';
import { Printer, X, Receipt } from 'lucide-react';
import QRCode from 'qrcode';
import { useApp } from '../App';
import { FeeRecord } from '../types';
import { normalizeStudentRegistrationNo } from '../utils/security';
import { dedupeStudentFees, normalizeRollKey } from '../utils/feeDedupe';

const { useState, useMemo, useEffect } = React;

interface FeeReceiptModalProps {
  fee: FeeRecord | null;
  onClose: () => void;
}

export const FeeReceiptModal: React.FC<FeeReceiptModalProps> = ({ fee, onClose }) => {
  const { lang, t, settings, feeRecords, students } = useApp();
  const [viewScope, setViewScope] = useState<'all' | 'single'>('all');
  const [qrDataUrl, setQrDataUrl] = useState<string>('');

  useEffect(() => {
    setViewScope('all');
  }, [fee?.id]);

  const matchedStudent = useMemo(() => {
    if (!fee) return undefined;
    const feeRoll = normalizeRollKey(fee.roll);
    return students.find(
      (s) =>
        (fee.studentId && s.id === fee.studentId) ||
        (s.classId === fee.classId && normalizeRollKey(s.roll) === feeRoll)
    );
  }, [fee, students]);

  const studentFees = useMemo(() => {
    if (!fee) return [];
    const feeRoll = normalizeRollKey(fee.roll);
    const matched = feeRecords.filter(
      (item) =>
        (fee.studentId && item.studentId && item.studentId === fee.studentId) ||
        (item.classId === fee.classId && normalizeRollKey(item.roll) === feeRoll)
    );
    const deduped = dedupeStudentFees(matched, fee);
    return deduped.sort((a, b) => (a.dueDate || '').localeCompare(b.dueDate || ''));
  }, [fee, feeRecords]);

  const displayedFees = useMemo(() => {
    if (!fee) return [];
    return viewScope === 'all' ? studentFees : [fee];
  }, [fee, studentFees, viewScope]);

  const totals = useMemo(() => {
    return displayedFees.reduce(
      (acc, item) => {
        const discount = item.discountAmount || 0;
        const net = item.status === 'waived' ? 0 : Math.max(0, item.amount - discount);
        const due = item.status === 'waived' ? 0 : Math.max(0, net - item.paidAmount);
        return {
          billed: acc.billed + item.amount,
          discount: acc.discount + discount,
          netPayable: acc.netPayable + net,
          paid: acc.paid + item.paidAmount,
          due: acc.due + due,
        };
      },
      { billed: 0, discount: 0, netPayable: 0, paid: 0, due: 0 }
    );
  }, [displayedFees]);

  const receiptCode = useMemo(() => {
    if (!fee) return '';
    if (viewScope === 'single' && fee.receiptNo) return fee.receiptNo;
    const paidWithNo = displayedFees.find((item) => item.receiptNo)?.receiptNo;
    return paidWithNo || fee.receiptNo || `RBMB-${fee.id.slice(-6).toUpperCase()}`;
  }, [fee, viewScope, displayedFees]);

  const resolvedRegNo = useMemo(() => {
    if (!fee) return '';
    return normalizeStudentRegistrationNo(
      matchedStudent?.registrationNo,
      fee.classId,
      fee.roll,
      matchedStudent?.session || '2026'
    );
  }, [fee, matchedStudent]);

  const overallStatus = useMemo(() => {
    if (displayedFees.length === 0) return 'pending';
    if (displayedFees.every((item) => item.status === 'waived')) return 'waived';
    if (totals.due <= 0) return 'paid';
    if (totals.paid > 0) return 'partial';
    return 'pending';
  }, [displayedFees, totals.due, totals.paid]);

  const paymentMethodsLabel = useMemo(() => {
    const methods = Array.from(
      new Set(displayedFees.map((item) => item.paymentMethod).filter(Boolean))
    );
    return methods.length > 0 ? methods.join(', ') : '-';
  }, [displayedFees]);

  const latestDateLabel = useMemo(() => {
    if (!fee) return '-';
    const dates = displayedFees
      .map((item) => item.paidDate || item.dueDate)
      .filter(Boolean)
      .sort();
    return dates[dates.length - 1] || fee.paidDate || fee.dueDate;
  }, [fee, displayedFees]);

  const qrPayload = useMemo(() => {
    if (!fee) return '';
    const itemLines = displayedFees.map(
      (item, idx) => `${idx + 1}. ${item.title} (${item.category}): BDT ${item.amount} | Paid: ${item.paidAmount}`
    );
    const fullText = [
      `${settings.name?.en || 'RANIR BAZAR MAIDYAMIK BIDYALAY'} (EIIN: ${settings.eiin})`,
      `Receipt: ${receiptCode} | Status: ${overallStatus.toUpperCase()}`,
      `Student: ${fee.studentName} | ID: ${resolvedRegNo}`,
      `Class: ${fee.classId} | Roll: ${fee.roll}`,
      '--- Fee Items ---',
      ...itemLines,
      `Total Billed: BDT ${totals.billed}${totals.discount > 0 ? ` | Discount: BDT ${totals.discount}` : ''}`,
      `Total Paid: BDT ${totals.paid} | Balance Due: BDT ${totals.due}`,
    ].join('\n');
    return fullText.length > 1800 ? `${fullText.slice(0, 1790)}\n...` : fullText;
  }, [fee, displayedFees, settings.name?.en, settings.eiin, receiptCode, overallStatus, resolvedRegNo, totals]);

  useEffect(() => {
    if (!fee || !qrPayload) {
      setQrDataUrl('');
      return;
    }
    let active = true;
    QRCode.toDataURL(qrPayload, {
      errorCorrectionLevel: qrPayload.length > 700 ? 'L' : 'M',
      margin: 1,
      width: 180,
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
  }, [fee, qrPayload]);

  if (!fee) return null;

  return (
    <div className="fixed inset-0 z-[220] flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
      <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm no-print" onClick={onClose} />

      <div className="relative bg-white dark:bg-slate-900 w-full max-w-2xl rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden my-auto max-h-[94vh] flex flex-col">
        <div className="no-print flex flex-wrap items-center justify-between gap-2 px-5 sm:px-6 py-4 bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700 shrink-0">
          <div className="flex items-center gap-2">
            <Receipt className="w-5 h-5 text-emerald-700 dark:text-emerald-400" />
            <span className="font-extrabold text-sm text-slate-900 dark:text-white">
              {lang === 'bn' ? 'অফিসিয়াল ফি রশিদ' : 'Official Fee Receipt'}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {studentFees.length > 1 && (
              <div className="inline-flex items-center p-0.5 rounded-lg bg-slate-200/80 dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setViewScope('all')}
                  className={`px-2.5 py-1 rounded-md text-xs font-bold transition-colors ${
                    viewScope === 'all'
                      ? 'bg-emerald-700 text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                  }`}
                >
                  {lang === 'bn' ? `সকল খাত (${studentFees.length})` : `All Items (${studentFees.length})`}
                </button>
                <button
                  type="button"
                  onClick={() => setViewScope('single')}
                  className={`px-2.5 py-1 rounded-md text-xs font-bold transition-colors ${
                    viewScope === 'single'
                      ? 'bg-emerald-700 text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                  }`}
                >
                  {lang === 'bn' ? 'একক খাত' : 'Single Item'}
                </button>
              </div>
            )}
            <button
              type="button"
              onClick={() => window.print()}
              className="px-3.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Printer className="w-3.5 h-3.5" />
              {lang === 'bn' ? 'প্রিন্ট / PDF' : 'Print Receipt'}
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

        <div
          id="printable-fee-receipt"
          className="p-5 sm:p-7 print:p-2 space-y-5 overflow-y-auto print:overflow-visible bg-white dark:bg-slate-900 print:bg-white text-slate-900 dark:text-slate-100 print:text-slate-900"
        >
          {/* Header */}
          <div className="text-center border-b-2 border-slate-900 dark:border-slate-700 pb-4 space-y-1">
            <p className="text-[11px] font-bold uppercase tracking-widest text-emerald-700 dark:text-emerald-400">
              {lang === 'bn' ? (settings.shortName || 'রাণীর বাজার মাধ্যমিক বিদ্যালয়') : 'RANIR BAZAR MAIDYAMIK BIDYALAY'}
            </p>
            <h2 className="text-xl font-black">{t(settings.name)}</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {t(settings.location)} · EIIN: {settings.eiin}
            </p>
            <div className="pt-2">
              <span className="inline-block border border-slate-900 dark:border-slate-600 px-3 py-0.5 text-[11px] font-extrabold uppercase tracking-widest">
                {lang === 'bn'
                  ? 'বেতন ও ফি প্রদানের বিস্তারিত রশিদ'
                  : 'ITEMIZED STUDENT FEE RECEIPT'}
              </span>
            </div>
          </div>

          {/* Receipt Meta */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5 text-xs p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40">
            <div>
              <p className="text-[10px] font-bold uppercase text-slate-400">{lang === 'bn' ? 'রশিদ নম্বর' : 'Receipt No'}</p>
              <p className="font-extrabold font-mono-code tabular-nums mt-0.5">{receiptCode}</p>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase text-slate-400">{lang === 'bn' ? 'শিক্ষার্থীর নাম' : 'Student Name'}</p>
              <p className="font-bold mt-0.5">{fee.studentName}</p>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase text-slate-400">{lang === 'bn' ? 'শিক্ষার্থী আইডি' : 'Student ID'}</p>
              <p className="font-bold font-mono-code tabular-nums mt-0.5">{resolvedRegNo}</p>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase text-slate-400">{lang === 'bn' ? 'শ্রেণী, শাখা ও রোল' : 'Class, Section & Roll'}</p>
              <p className="font-bold tabular-nums mt-0.5">
                Class {fee.classId} ({matchedStudent?.section || 'A'}) · Roll #{fee.roll}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase text-slate-400">{lang === 'bn' ? 'পেমেন্ট মাধ্যম ও তারিখ' : 'Method & Date'}</p>
              <p className="font-bold tabular-nums mt-0.5">
                {paymentMethodsLabel} · {latestDateLabel}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase text-slate-400">{lang === 'bn' ? 'সামগ্রিক অবস্থা' : 'Overall Status'}</p>
              <p
                className={`font-extrabold uppercase mt-0.5 ${
                  overallStatus === 'paid'
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : overallStatus === 'partial'
                    ? 'text-blue-600 dark:text-blue-400'
                    : overallStatus === 'waived'
                    ? 'text-slate-600'
                    : 'text-amber-600 dark:text-amber-400'
                }`}
              >
                {overallStatus}
              </p>
            </div>
          </div>

          {/* Itemized Fee Heads & Total Breakdown */}
          <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden text-xs sm:text-sm">
            <table className="w-full text-left border-collapse">
              <thead className="bg-slate-100 dark:bg-slate-800 text-[11px] font-bold uppercase text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
                <tr>
                  <th className="px-3 py-3 w-10 text-center">#</th>
                  <th className="px-3.5 py-3">{lang === 'bn' ? 'ফি-এর বিবরণ / খাত' : 'Fee Particular / Subject'}</th>
                  <th className="px-3 py-3">{lang === 'bn' ? 'খাত' : 'Category'}</th>
                  <th className="px-3 py-3 text-right tabular-nums">{lang === 'bn' ? 'ধার্যকৃত' : 'Amount'}</th>
                  <th className="px-3 py-3 text-right tabular-nums">{lang === 'bn' ? 'পরিশোধিত' : 'Paid'}</th>
                  <th className="px-3.5 py-3 text-right tabular-nums">{lang === 'bn' ? 'বকেয়া' : 'Due'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {displayedFees.map((item, idx) => {
                  const discount = item.discountAmount || 0;
                  const net = item.status === 'waived' ? 0 : Math.max(0, item.amount - discount);
                  const due = item.status === 'waived' ? 0 : Math.max(0, net - item.paidAmount);
                  const isHighlighted = viewScope === 'all' && studentFees.length > 1 && item.id === fee.id;
                  return (
                    <tr
                      key={item.id}
                      className={
                        isHighlighted
                          ? 'bg-emerald-50/60 dark:bg-emerald-950/20'
                          : 'bg-white dark:bg-slate-900'
                      }
                    >
                      <td className="px-3 py-2.5 text-center font-bold text-slate-500 tabular-nums">
                        {idx + 1}
                      </td>
                      <td className="px-3.5 py-2.5">
                        <p className="font-bold text-slate-900 dark:text-white leading-snug">
                          {item.title}
                        </p>
                        <div className="flex flex-wrap items-center gap-x-2 text-[11px] text-slate-500 mt-0.5">
                          {item.billingMonth && <span>{item.billingMonth}</span>}
                          {discount > 0 && (
                            <span className="text-emerald-700 dark:text-emerald-400 font-semibold tabular-nums">
                              {lang === 'bn' ? `ছাড়: ৳${discount.toLocaleString()}` : `Discount: ৳${discount.toLocaleString()}`}
                              {item.discountReason ? ` (${item.discountReason})` : ''}
                            </span>
                          )}
                          {item.status === 'waived' && (
                            <span className="text-slate-500 font-bold uppercase">Waived</span>
                          )}
                        </div>
                      </td>
                      <td className="px-3 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
                        {item.category}
                      </td>
                      <td className="px-3 py-2.5 text-right font-bold tabular-nums">
                        ৳{item.amount.toLocaleString()}
                      </td>
                      <td className="px-3 py-2.5 text-right font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                        ৳{item.paidAmount.toLocaleString()}
                      </td>
                      <td
                        className={`px-3.5 py-2.5 text-right font-bold tabular-nums ${
                          due > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-slate-500'
                        }`}
                      >
                        ৳{due.toLocaleString()}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot className="border-t-2 border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60">
                {totals.discount > 0 && (
                  <tr className="text-xs border-b border-slate-200 dark:border-slate-700">
                    <td colSpan={3} className="px-3.5 py-2 text-right font-semibold text-slate-600 dark:text-slate-300">
                      {lang === 'bn' ? 'মোট ছাড় / মওকুফ' : 'Total Discount'}
                    </td>
                    <td className="px-3 py-2 text-right font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                      -৳{totals.discount.toLocaleString()}
                    </td>
                    <td colSpan={2} />
                  </tr>
                )}
                <tr className="font-black text-slate-950 dark:text-white">
                  <td colSpan={3} className="px-3.5 py-3 text-right">
                    {lang === 'bn'
                      ? `সর্বমোট টাকা (${displayedFees.length}টি খাত)`
                      : `Grand Total (${displayedFees.length} ${displayedFees.length === 1 ? 'Item' : 'Items'})`}
                  </td>
                  <td className="px-3 py-3 text-right tabular-nums">
                    ৳{totals.billed.toLocaleString()}
                  </td>
                  <td className="px-3 py-3 text-right text-emerald-700 dark:text-emerald-400 tabular-nums">
                    ৳{totals.paid.toLocaleString()}
                  </td>
                  <td
                    className={`px-3.5 py-3 text-right tabular-nums ${
                      totals.due > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-700 dark:text-emerald-400'
                    }`}
                  >
                    ৳{totals.due.toLocaleString()}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          {/* QR Verification + Official Footer Signatures */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-3 border-t border-slate-200 dark:border-slate-800 text-xs">
            <div className="flex items-center gap-3">
              {qrDataUrl && (
                <div className="bg-white p-1 rounded border border-slate-300 shrink-0">
                  <img
                    src={qrDataUrl}
                    alt={`Receipt QR for ${fee.studentName}`}
                    className="w-16 h-16 block"
                  />
                </div>
              )}
              <div>
                <p className="font-bold text-slate-800 dark:text-slate-200">
                  {lang === 'bn' ? 'ডিজিটাল যাচাইকরণ QR' : 'Digital Verification QR'}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {lang === 'bn' ? 'আদায়কারী:' : 'Recorded by:'}{' '}
                  <b className="text-slate-800 dark:text-slate-200">{fee.recordedBy}</b>
                </p>
              </div>
            </div>

            <span className="border-t border-slate-400 dark:border-slate-600 px-5 pt-1.5 font-bold shrink-0">
              {lang === 'bn' ? 'হিসাব শাখার স্বাক্ষর' : 'Accounts Office'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
