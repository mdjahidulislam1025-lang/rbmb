import { FeeRecord } from '../types';

const MONTH_ALIASES: Record<string, string> = {
  jan: 'january',
  january: 'january',
  'জানুয়ারি': 'january',
  feb: 'february',
  february: 'february',
  'ফেব্রুয়ারি': 'february',
  mar: 'march',
  march: 'march',
  'মার্চ': 'march',
  apr: 'april',
  april: 'april',
  'এপ্রিল': 'april',
  may: 'may',
  'মে': 'may',
  jun: 'june',
  june: 'june',
  'জুন': 'june',
  jul: 'july',
  july: 'july',
  'জুলাই': 'july',
  aug: 'august',
  august: 'august',
  'আগস্ট': 'august',
  sep: 'september',
  sept: 'september',
  september: 'september',
  'সেপ্টেম্বর': 'september',
  oct: 'october',
  october: 'october',
  'অক্টোবর': 'october',
  nov: 'november',
  november: 'november',
  'নভেম্বর': 'november',
  dec: 'december',
  december: 'december',
  'ডিসেম্বর': 'december',
};

const MONTH_NUM_TO_NAME = [
  'january',
  'february',
  'march',
  'april',
  'may',
  'june',
  'july',
  'august',
  'september',
  'october',
  'november',
  'december',
];

function bnDigitsToEn(input: string): string {
  return input.replace(/[০-৯]/g, (d) => String('০১২৩৪৫৬৭৮৯'.indexOf(d)));
}

/**
 * Normalizes billing periods such as "June 2026", "Jun 2026", "2026-06", "জুন ২০২৬"
 * into a canonical key like "june-2026".
 */
export function normalizeBillingPeriod(raw?: string, fallbackTitle?: string): string {
  const source = bnDigitsToEn((raw || '').trim() || (fallbackTitle || '').trim()).toLowerCase();
  if (!source) return '';

  // Match YYYY-MM or MM/YYYY
  const isoYm = /\b(20\d{2})[-/](0?[1-9]|1[0-2])\b/.exec(source);
  if (isoYm) {
    const monthName = MONTH_NUM_TO_NAME[Number(isoYm[2]) - 1];
    return `${monthName}-${isoYm[1]}`;
  }
  const mySlash = /\b(0?[1-9]|1[0-2])[-/](20\d{2})\b/.exec(source);
  if (mySlash) {
    const monthName = MONTH_NUM_TO_NAME[Number(mySlash[1]) - 1];
    return `${monthName}-${mySlash[2]}`;
  }

  // Match Month Name + optional Year
  const yearMatch = /\b(20\d{2})\b/.exec(source);
  const year = yearMatch ? yearMatch[1] : '';
  const tokens = source.split(/[\s,\-—–()]+/).filter(Boolean);
  for (const tok of tokens) {
    const canonicalMonth = MONTH_ALIASES[tok];
    if (canonicalMonth) {
      return year ? `${canonicalMonth}-${year}` : canonicalMonth;
    }
  }

  // If raw billingMonth was explicitly provided (e.g. "Half-Yearly 2026")
  if (raw && raw.trim()) {
    return bnDigitsToEn(raw.trim())
      .toLowerCase()
      .replace(/[^a-z0-9\u0980-\u09ff]+/g, '-')
      .replace(/^-|-$/g, '');
  }

  return '';
}

export function normalizeRollKey(roll?: string): string {
  const trimmed = bnDigitsToEn((roll || '').trim()).toLowerCase();
  const stripped = trimmed.replace(/^0+(?=\d)/, '');
  return stripped || trimmed;
}

export function getFeeStudentKey(fee: Pick<FeeRecord, 'studentId' | 'classId' | 'roll'>): string {
  const cls = String(fee.classId || '').trim();
  const roll = normalizeRollKey(fee.roll);
  if (cls && roll) return `${cls}::${roll}`;
  return (fee.studentId || '').trim().toLowerCase();
}

export function getFeeDedupeKey(fee: Pick<FeeRecord, 'studentId' | 'classId' | 'roll' | 'category' | 'billingMonth' | 'title'>): string {
  const studentKey = getFeeStudentKey(fee);
  const catKey = (fee.category || 'other').trim().toLowerCase();
  const periodKey = normalizeBillingPeriod(fee.billingMonth, fee.title);
  const titleKey = bnDigitsToEn((fee.title || '').trim())
    .toLowerCase()
    .replace(/[^a-z0-9\u0980-\u09ff]+/g, '-')
    .replace(/^-|-$/g, '');

  // For Tuition (and any non-'other' category with a clear month/period), prevent two entries in the same month/period
  if (periodKey && catKey !== 'other') {
    return `${studentKey}::${catKey}::${periodKey}`;
  }
  return `${studentKey}::${catKey}::${periodKey || titleKey}::${titleKey}`;
}

function feePriorityScore(f: FeeRecord): number {
  let score = 0;
  if (f.status === 'paid') score += 4000;
  else if (f.status === 'partial') score += 3000;
  else if (f.status === 'waived') score += 2000;
  else score += 1000;
  if (f.verificationStatus === 'verified') score += 500;
  if (f.receiptNo) score += 200;
  if (f.paidAmount > 0) score += 100 + Math.min(99, f.paidAmount / 1000);
  return score;
}

/**
 * Removes duplicate monthly/period fee entries for the same student, keeping the highest-priority
 * (paid/verified/receipted) record and optionally ensuring `preferredRecord` is retained if valid.
 */
export function dedupeStudentFees(records: FeeRecord[], preferredRecord?: FeeRecord | null): FeeRecord[] {
  const byKey = new Map<string, FeeRecord>();
  const all = preferredRecord
    ? records.some((r) => r.id === preferredRecord.id)
      ? records
      : [preferredRecord, ...records]
    : records;

  for (const rec of all) {
    const key = getFeeDedupeKey(rec);
    const existing = byKey.get(key);
    if (!existing) {
      byKey.set(key, rec);
      continue;
    }
    const existingScore = feePriorityScore(existing);
    const nextScore = feePriorityScore(rec);
    if (nextScore > existingScore || (nextScore === existingScore && preferredRecord && rec.id === preferredRecord.id)) {
      byKey.set(key, rec);
    }
  }

  return Array.from(byKey.values());
}
