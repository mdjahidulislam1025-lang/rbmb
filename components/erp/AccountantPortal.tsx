import * as React from 'react';
import {
  LayoutDashboard,
  Receipt,
  Layers,
  Wallet,
  Banknote,
  FileSpreadsheet,
  CheckCircle2,
  Download,
  Printer,
  Plus,
  Trash2,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useApp } from '../../App';
import { ErpShell, ErpNavItem, EmptyState } from './ErpShell';
import { FinancialBarChart, GrowthDonutChart } from './ErpCharts';
import { FeeReceiptModal } from '../FeeReceiptModal';
import {
  ExpenseCategory,
  FeeCategory,
  FeeRecord,
  PaymentMethod,
  SalaryRecord,
} from '../../types';
import { getDhakaTodayISO } from '../../utils/dhakaTime';
import { exportCsv } from '../../utils/exportUtils';

const { useState, useMemo } = React;

type AccountantTab = 'overview' | 'fees' | 'structures' | 'expenses' | 'payroll' | 'reports';

export const AccountantPortal: React.FC = () => {
  const {
    lang,
    t,
    user,
    students,
    feeRecords,
    addFeeRecord,
    updateFeePayment,
    verifyFeePayment,
    markFeeWaived,
    deleteFeeRecord,
    feeStructures,
    addFeeStructure,
    toggleFeeStructure,
    deleteFeeStructure,
    applyFeeStructureToClass,
    expenses,
    addExpense,
    deleteExpense,
    salaries,
    generateMonthlyPayroll,
    markSalaryPaid,
    deleteSalaryRecord,
    settings,
  } = useApp();

  const todayIso = getDhakaTodayISO();
  const [activeTab, setActiveTab] = useState<AccountantTab>('overview');
  const [searchQuery, setSearchQuery] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  const [activeReceipt, setActiveReceipt] = useState<FeeRecord | null>(null);
  const [activePayslip, setActivePayslip] = useState<SalaryRecord | null>(null);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2800);
  };

  // --- Fee Ledger Filters & Drafts ---
  const [feeClassFilter, setFeeClassFilter] = useState<string>('all');
  const [feeStatusFilter, setFeeStatusFilter] = useState<string>('all');
  const [payAmounts, setPayAmounts] = useState<Record<string, string>>({});
  const [payMethods, setPayMethods] = useState<Record<string, PaymentMethod>>({});
  const [discountAmounts, setDiscountAmounts] = useState<Record<string, string>>({});
  const [discountReasons, setDiscountReasons] = useState<Record<string, string>>({});
  const [txRefs, setTxRefs] = useState<Record<string, string>>({});

  const [singleFeeForm, setSingleFeeForm] = useState({
    studentId: students[0]?.id || '',
    title: 'Monthly Tuition Fee',
    category: 'Tuition' as FeeCategory,
    billingMonth: 'November 2026',
    amount: 600,
    dueDate: todayIso,
  });

  // --- Fee Structure Form ---
  const [structForm, setStructForm] = useState({
    classId: 'all',
    title: '',
    category: 'Tuition' as FeeCategory,
    amount: 500,
    frequency: 'Monthly' as 'Monthly' | 'One-Time' | 'Term',
  });
  const [applyBillingMonth, setApplyBillingMonth] = useState('November 2026');
  const [applyDueDate, setApplyDueDate] = useState(todayIso);

  // --- Expense Form ---
  const [expenseForm, setExpenseForm] = useState({
    title: '',
    category: 'Utilities' as ExpenseCategory,
    amount: 0,
    expenseDate: todayIso,
    vendor: '',
    paymentMethod: 'Cash' as PaymentMethod,
    description: '',
  });

  // --- Payroll State ---
  const [payrollMonth, setPayrollMonth] = useState('November 2026');
  const [salaryBonuses, setSalaryBonuses] = useState<Record<string, string>>({});
  const [salaryDeductions, setSalaryDeductions] = useState<Record<string, string>>({});
  const [salaryMethods, setSalaryMethods] = useState<Record<string, PaymentMethod>>({});

  // --- Financial Analytics ---
  const financeMetrics = useMemo(() => {
    const totalBilled = feeRecords.reduce((s, f) => s + (f.status === 'waived' ? 0 : f.amount), 0);
    const totalRevenue = feeRecords.reduce((s, f) => s + f.paidAmount, 0);
    const totalDue = feeRecords.reduce(
      (s, f) => s + (f.status === 'waived' ? 0 : Math.max(0, f.amount - (f.discountAmount || 0) - f.paidAmount)),
      0
    );
    const pendingVerifications = feeRecords.filter((f) => f.verificationStatus === 'pending').length;
    const todayRevenue = feeRecords
      .filter((f) => f.paidDate === todayIso)
      .reduce((s, f) => s + f.paidAmount, 0);

    const totalExpenses = expenses.reduce((s, e) => s + e.amount, 0);
    const totalPayrollPaid = salaries
      .filter((s) => s.status === 'paid')
      .reduce((sum, s) => sum + s.netPaid, 0);
    const totalPayrollPending = salaries
      .filter((s) => s.status === 'pending')
      .reduce((sum, s) => sum + s.baseSalary, 0);

    const collectionRate = totalBilled > 0 ? Math.round((totalRevenue / totalBilled) * 100) : 0;

    const classBreakdown = ['6', '7', '8', '9', '10'].map((cid) => {
      const rows = feeRecords.filter((f) => f.classId === cid);
      return {
        label: `Class ${cid}`,
        primary: rows.reduce((s, f) => s + f.paidAmount, 0),
        secondary: rows.reduce(
          (s, f) => s + (f.status === 'waived' ? 0 : Math.max(0, f.amount - (f.discountAmount || 0) - f.paidAmount)),
          0
        ),
      };
    });

    return {
      totalBilled,
      totalRevenue,
      totalDue,
      pendingVerifications,
      todayRevenue,
      totalExpenses,
      totalPayrollPaid,
      totalPayrollPending,
      totalOutflow: totalExpenses + totalPayrollPaid,
      collectionRate,
      classBreakdown,
    };
  }, [feeRecords, expenses, salaries, todayIso]);

  const filteredFees = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return feeRecords.filter((f) => {
      if (feeClassFilter !== 'all' && f.classId !== feeClassFilter) return false;
      if (feeStatusFilter !== 'all' && f.status !== feeStatusFilter) return false;
      if (q) {
        return (
          f.studentName.toLowerCase().includes(q) ||
          f.roll.toLowerCase().includes(q) ||
          f.title.toLowerCase().includes(q) ||
          (f.transactionRef || '').toLowerCase().includes(q) ||
          (f.receiptNo || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [feeRecords, feeClassFilter, feeStatusFilter, searchQuery]);

  const navItems: ErpNavItem[] = [
    {
      id: 'overview',
      label: lang === 'bn' ? 'আর্থিক ড্যাশবোর্ড' : 'Financial Overview',
      icon: <LayoutDashboard className="w-4 h-4" />,
      section: lang === 'bn' ? 'হিসাব ও রাজস্ব' : 'Finance',
    },
    {
      id: 'fees',
      label: lang === 'bn' ? 'ফি আদায় ও যাচাই' : 'Fee Collection',
      icon: <Receipt className="w-4 h-4" />,
      badge: financeMetrics.pendingVerifications,
      section: lang === 'bn' ? 'হিসাব ও রাজস্ব' : 'Finance',
    },
    {
      id: 'structures',
      label: lang === 'bn' ? 'ফি কাঠামো ও বিলিং' : 'Fee Structures',
      icon: <Layers className="w-4 h-4" />,
      section: lang === 'bn' ? 'হিসাব ও রাজস্ব' : 'Finance',
    },
    {
      id: 'expenses',
      label: lang === 'bn' ? 'প্রাতিষ্ঠানিক ব্যয়' : 'Expenses Ledger',
      icon: <Wallet className="w-4 h-4" />,
      section: lang === 'bn' ? 'ব্যয় ও বেতন' : 'Expenditure',
    },
    {
      id: 'payroll',
      label: lang === 'bn' ? 'বেতন ও ভাতা (Payroll)' : 'Payroll & Salaries',
      icon: <Banknote className="w-4 h-4" />,
      section: lang === 'bn' ? 'ব্যয় ও বেতন' : 'Expenditure',
    },
    {
      id: 'reports',
      label: lang === 'bn' ? 'আয়-ব্যয় প্রতিবেদন' : 'Financial Statements',
      icon: <FileSpreadsheet className="w-4 h-4" />,
      section: lang === 'bn' ? 'ব্যয় ও বেতন' : 'Expenditure',
    },
  ];

  const handleCreateSingleInvoice = (e: React.FormEvent) => {
    e.preventDefault();
    const st = students.find((s) => s.id === singleFeeForm.studentId);
    if (!st || singleFeeForm.amount <= 0) return;
    const added = addFeeRecord({
      id: `fee-${Date.now()}`,
      studentId: st.id,
      studentName: st.name,
      classId: st.classId,
      roll: st.roll,
      title: singleFeeForm.title.trim() || 'School Fee',
      category: singleFeeForm.category,
      billingMonth: singleFeeForm.billingMonth.trim(),
      amount: Number(singleFeeForm.amount),
      paidAmount: 0,
      dueDate: singleFeeForm.dueDate,
      status: 'pending',
      recordedBy: user?.name || 'Accountant',
      allowedUids: st.allowedUids || [],
    });
    if (added) {
      notify(lang === 'bn' ? 'নতুন ফি ইনভয়েস তৈরি হয়েছে।' : 'Fee invoice generated.');
    } else {
      notify(
        lang === 'bn'
          ? 'এই শিক্ষার্থীর এই মাসের ফি ইতিমধ্যেই যুক্ত আছে (ডুপ্লিকেট রোধ করা হয়েছে)।'
          : 'Fee for this student & billing month already exists.'
      );
    }
  };

  const handleRecordPayment = async (f: FeeRecord) => {
    const method = payMethods[f.id] || f.paymentMethod || 'Cash';
    const discount = Math.max(0, Number(discountAmounts[f.id] ?? f.discountAmount ?? 0));
    const netPayable = Math.max(0, f.amount - discount);
    const rawPaid = payAmounts[f.id];
    const paidAmount = rawPaid !== undefined && rawPaid !== '' ? Number(rawPaid) : netPayable;
    if (!Number.isFinite(paidAmount) || paidAmount < 0) return;

    await updateFeePayment(f.id, paidAmount, method, f.receiptNo, {
      discountAmount: discount,
      discountReason: discountReasons[f.id] || f.discountReason,
      transactionRef: txRefs[f.id] || f.transactionRef,
      verificationStatus: method === 'Cash' ? 'verified' : f.verificationStatus || 'verified',
    });
    notify(lang === 'bn' ? 'পেমেন্ট ও রশিদ সংরক্ষিত হয়েছে!' : 'Payment recorded & receipt updated!');
  };

  const handleAddStructure = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!structForm.title.trim() || structForm.amount <= 0) return;
    await addFeeStructure({
      id: `fs-${Date.now()}`,
      classId: structForm.classId,
      title: structForm.title.trim(),
      category: structForm.category,
      amount: Number(structForm.amount),
      frequency: structForm.frequency,
      isActive: true,
      isPublic: true,
    });
    setStructForm((p) => ({ ...p, title: '' }));
    notify(lang === 'bn' ? 'নতুন ফি কাঠামো যুক্ত হয়েছে।' : 'Fee structure added.');
  };

  const handleAddExpenseSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!expenseForm.title.trim() || expenseForm.amount <= 0) return;
    await addExpense({
      id: `exp-${Date.now()}`,
      title: expenseForm.title.trim(),
      category: expenseForm.category,
      amount: Number(expenseForm.amount),
      expenseDate: expenseForm.expenseDate,
      vendor: expenseForm.vendor.trim(),
      paymentMethod: expenseForm.paymentMethod,
      voucherNo: `VCH-${String(expenses.length + 1).padStart(4, '0')}`,
      approvedBy: user?.name || 'Accountant',
      description: expenseForm.description.trim(),
      recordedBy: user?.name || 'Accountant',
    });
    setExpenseForm((p) => ({ ...p, title: '', amount: 0, vendor: '', description: '' }));
    notify(lang === 'bn' ? 'ব্যয় রেকর্ড সংরক্ষিত হয়েছে।' : 'Expense entry recorded.');
  };

  const categoryRevenue = useMemo(() => {
    const map = new Map<FeeCategory, { billed: number; collected: number }>();
    feeRecords.forEach((f) => {
      const cur = map.get(f.category) || { billed: 0, collected: 0 };
      if (f.status !== 'waived') cur.billed += f.amount;
      cur.collected += f.paidAmount;
      map.set(f.category, cur);
    });
    return Array.from(map.entries());
  }, [feeRecords]);

  return (
    <ErpShell
      roleLabel={lang === 'bn' ? 'হিসাবরক্ষক পোর্টাল' : 'Accountant'}
      portalTitle={lang === 'bn' ? 'ফি আদায়, ব্যয় ও বেতন ব্যবস্থাপনা' : 'Finance & Payroll Console'}
      navItems={navItems}
      activeTab={activeTab}
      onSelectTab={(id) => setActiveTab(id as AccountantTab)}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
      searchPlaceholder={lang === 'bn' ? 'শিক্ষার্থীর নাম, রোল বা রশিদ নং...' : 'Search student, roll, receipt, TxID...'}
      showHeroBanner={activeTab === 'overview'}
      heroTitle={lang === 'bn' ? 'স্কুল হিসাব ও অর্থ ব্যবস্থাপনা ড্যাশবোর্ড' : 'RBMB Financial Control Center'}
      heroSubtitle={
        lang === 'bn'
          ? 'দৈনিক ফি আদায়, বিকাশ/নগদ যাচাই, ব্যয় ও শিক্ষক-কর্মচারীদের বেতন প্রদান'
          : 'Fee Collection, Mobile Banking Verification, Expense Ledger & Monthly Payroll'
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
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="rounded-2xl p-5 bg-[#ECFDF5] dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-900">
              <p className="text-xs font-bold text-emerald-700 dark:text-emerald-300">
                {lang === 'bn' ? 'মোট ফি আদায়' : 'Total Fee Collected'}
              </p>
              <p className="text-2xl font-black text-slate-900 dark:text-white mt-2 tabular-nums">
                ৳{financeMetrics.totalRevenue.toLocaleString()}
              </p>
              <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 mt-1 tabular-nums">
                {lang === 'bn' ? 'আজকের আদায়:' : 'Today:'} ৳{financeMetrics.todayRevenue.toLocaleString()}
              </p>
            </div>

            <div className="rounded-2xl p-5 bg-[#FFF7ED] dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-900">
              <p className="text-xs font-bold text-amber-700 dark:text-amber-300">
                {lang === 'bn' ? 'মোট বকেয়া ফি' : 'Pending & Due Fees'}
              </p>
              <p className="text-2xl font-black text-slate-900 dark:text-white mt-2 tabular-nums">
                ৳{financeMetrics.totalDue.toLocaleString()}
              </p>
              <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 mt-1 tabular-nums">
                {financeMetrics.pendingVerifications} {lang === 'bn' ? 'টি পেমেন্ট যাচাই বাকি' : 'pending verification'}
              </p>
            </div>

            <div className="rounded-2xl p-5 bg-[#EFF6FF] dark:bg-blue-950/30 border border-blue-200/70 dark:border-blue-900">
              <p className="text-xs font-bold text-blue-700 dark:text-blue-300">
                {lang === 'bn' ? 'মোট ব্যয় ও বেতন' : 'Expenses & Payroll Paid'}
              </p>
              <p className="text-2xl font-black text-slate-900 dark:text-white mt-2 tabular-nums">
                ৳{financeMetrics.totalOutflow.toLocaleString()}
              </p>
              <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 mt-1 tabular-nums">
                {lang === 'bn' ? 'ব্যয়:' : 'Exp:'} ৳{financeMetrics.totalExpenses.toLocaleString()} ·{' '}
                {lang === 'bn' ? 'বেতন:' : 'Pay:'} ৳{financeMetrics.totalPayrollPaid.toLocaleString()}
              </p>
            </div>

            <div className="rounded-2xl p-5 bg-[#F5F3FF] dark:bg-purple-950/30 border border-purple-200/70 dark:border-purple-900">
              <p className="text-xs font-bold text-purple-700 dark:text-purple-300">
                {lang === 'bn' ? 'নিট উদ্বৃত্ত (Net Surplus)' : 'Net Balance'}
              </p>
              <p className="text-2xl font-black text-slate-900 dark:text-white mt-2 tabular-nums">
                ৳{(financeMetrics.totalRevenue - financeMetrics.totalOutflow).toLocaleString()}
              </p>
              <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 mt-1 tabular-nums">
                {lang === 'bn' ? 'বেতন বকেয়া:' : 'Unpaid Payroll:'} ৳{financeMetrics.totalPayrollPending.toLocaleString()}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div className="lg:col-span-2">
              <FinancialBarChart
                title={
                  lang === 'bn'
                    ? 'শ্রেণীভিত্তিক ফি আদায় বনাম বকেয়া'
                    : 'Class-wise Fee Collection vs Outstanding Dues'
                }
                primaryLabel={lang === 'bn' ? 'আদায়কৃত (৳)' : 'Collected (৳)'}
                secondaryLabel={lang === 'bn' ? 'বকেয়া (৳)' : 'Due (৳)'}
                items={financeMetrics.classBreakdown}
              />
            </div>

            <GrowthDonutChart
              percentage={financeMetrics.collectionRate}
              centerLabel={lang === 'bn' ? 'আদায়ের হার' : 'Collection Rate'}
              deltaText={`৳${financeMetrics.totalRevenue.toLocaleString()}`}
              subText={`${lang === 'bn' ? 'মোট ধার্যকৃত:' : 'Total Billed:'} ৳${financeMetrics.totalBilled.toLocaleString()}`}
            />
          </div>
        </div>
      )}

      {/* 2. FEE COLLECTION, DISCOUNTS & VERIFICATION TAB */}
      {activeTab === 'fees' && (
        <div className="space-y-5">
          {/* Generate Individual Invoice */}
          <form
            onSubmit={handleCreateSingleInvoice}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-6 gap-3 items-end"
          >
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-bold text-slate-500 mb-1">
                {lang === 'bn' ? 'শিক্ষার্থী নির্বাচন করুন' : 'Select Student'}
              </label>
              <select
                value={singleFeeForm.studentId}
                onChange={(e) => setSingleFeeForm((p) => ({ ...p, studentId: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold"
              >
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} (C{s.classId} · #{s.roll})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-500 mb-1">Title</label>
              <input
                required
                value={singleFeeForm.title}
                onChange={(e) => setSingleFeeForm((p) => ({ ...p, title: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-500 mb-1">Category</label>
              <select
                value={singleFeeForm.category}
                onChange={(e) => setSingleFeeForm((p) => ({ ...p, category: e.target.value as FeeCategory }))}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold"
              >
                <option value="Tuition">Tuition</option>
                <option value="Exam">Exam</option>
                <option value="Admission">Admission</option>
                <option value="Library">Library</option>
                <option value="Lab">Lab</option>
                <option value="Sports">Sports</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-500 mb-1">Amount (৳)</label>
              <input
                type="number"
                min={1}
                value={singleFeeForm.amount}
                onChange={(e) => setSingleFeeForm((p) => ({ ...p, amount: Number(e.target.value) }))}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold tabular-nums"
              />
            </div>
            <button type="submit" className="px-4 py-2 rounded-xl bg-[#0066FF] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5">
              <Plus className="w-3.5 h-3.5" />
              {lang === 'bn' ? 'ইনভয়েস তৈরি' : 'Add Invoice'}
            </button>
          </form>

          {/* Filter & Ledger */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={feeClassFilter}
                  onChange={(e) => setFeeClassFilter(e.target.value)}
                  className="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold"
                >
                  <option value="all">All Classes</option>
                  {['6', '7', '8', '9', '10'].map((c) => (
                    <option key={c} value={c}>Class {c}</option>
                  ))}
                </select>
                <select
                  value={feeStatusFilter}
                  onChange={(e) => setFeeStatusFilter(e.target.value)}
                  className="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold"
                >
                  <option value="all">All Status</option>
                  <option value="pending">Pending</option>
                  <option value="partial">Partial</option>
                  <option value="paid">Paid</option>
                  <option value="waived">Waived</option>
                </select>
              </div>
              <button
                type="button"
                onClick={() =>
                  exportCsv(
                    'RBMB-Fee-Ledger',
                    ['Student', 'Class', 'Roll', 'Particular', 'Amount', 'Discount', 'Paid', 'Method', 'Receipt', 'Status'],
                    filteredFees.map((f) => [
                      f.studentName,
                      f.classId,
                      f.roll,
                      f.title,
                      f.amount,
                      f.discountAmount || 0,
                      f.paidAmount,
                      f.paymentMethod || '-',
                      f.receiptNo || '-',
                      f.status,
                    ])
                  )
                }
                className="px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold inline-flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" /> CSV
              </button>
            </div>

            {filteredFees.length === 0 ? (
              <EmptyState title={lang === 'bn' ? 'কোনো ফি রেকর্ড পাওয়া যায়নি' : 'No fee records match filter'} />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-800 text-[11px] font-bold uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Student</th>
                      <th className="px-4 py-3">Particular</th>
                      <th className="px-4 py-3 tabular-nums">Billed / Discount</th>
                      <th className="px-4 py-3">Pay / Method / TxRef</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {filteredFees.map((f) => (
                      <tr key={f.id}>
                        <td className="px-4 py-3">
                          <p className="font-bold text-slate-900 dark:text-white">{f.studentName}</p>
                          <p className="text-[11px] text-slate-500">Class {f.classId} · Roll {f.roll}</p>
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-semibold">{f.title}</p>
                          <p className="text-[11px] text-slate-400">
                            {f.category} {f.billingMonth ? `· ${f.billingMonth}` : ''}
                          </p>
                        </td>
                        <td className="px-4 py-3 tabular-nums">
                          <p className="font-bold">৳{f.amount.toLocaleString()}</p>
                          <div className="flex items-center gap-1 mt-1">
                            <input
                              type="number"
                              min={0}
                              placeholder="Disc ৳"
                              value={discountAmounts[f.id] ?? (f.discountAmount ? String(f.discountAmount) : '')}
                              onChange={(e) => setDiscountAmounts((p) => ({ ...p, [f.id]: e.target.value }))}
                              className="w-16 px-1.5 py-1 rounded bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px]"
                            />
                            <input
                              type="text"
                              placeholder="Reason"
                              value={discountReasons[f.id] ?? (f.discountReason || '')}
                              onChange={(e) => setDiscountReasons((p) => ({ ...p, [f.id]: e.target.value }))}
                              className="w-20 px-1.5 py-1 rounded bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px]"
                            />
                          </div>
                        </td>
                        <td className="px-4 py-3 space-y-1">
                          <div className="flex flex-wrap gap-1">
                            <input
                              type="number"
                              min={0}
                              placeholder={String(f.amount - (f.discountAmount || 0))}
                              value={payAmounts[f.id] ?? (f.paidAmount > 0 ? String(f.paidAmount) : '')}
                              onChange={(e) => setPayAmounts((p) => ({ ...p, [f.id]: e.target.value }))}
                              className="w-20 px-2 py-1 rounded bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold tabular-nums"
                            />
                            <select
                              value={payMethods[f.id] || f.paymentMethod || 'Cash'}
                              onChange={(e) =>
                                setPayMethods((p) => ({ ...p, [f.id]: e.target.value as PaymentMethod }))
                              }
                              className="px-2 py-1 rounded bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px] font-bold"
                            >
                              <option value="Cash">Cash</option>
                              <option value="bKash">bKash</option>
                              <option value="Nagad">Nagad</option>
                              <option value="Bank">Bank</option>
                              <option value="Online">Online</option>
                            </select>
                          </div>
                          <input
                            type="text"
                            placeholder="bKash / Bank TxID"
                            value={txRefs[f.id] ?? (f.transactionRef || '')}
                            onChange={(e) => setTxRefs((p) => ({ ...p, [f.id]: e.target.value }))}
                            className="w-full px-2 py-1 rounded bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px]"
                          />
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`text-[11px] font-bold uppercase ${
                              f.status === 'paid'
                                ? 'text-emerald-600'
                                : f.status === 'partial'
                                ? 'text-blue-600'
                                : f.status === 'waived'
                                ? 'text-slate-500'
                                : 'text-amber-600'
                            }`}
                          >
                            {f.status}
                          </span>
                          {f.verificationStatus && (
                            <p className="text-[10px] text-slate-400 uppercase">{f.verificationStatus}</p>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right space-x-1.5 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => void handleRecordPayment(f)}
                            className="px-2.5 py-1 rounded-lg bg-[#0066FF] text-white text-[11px] font-bold"
                          >
                            Save
                          </button>
                          {f.verificationStatus === 'pending' && (
                            <button
                              type="button"
                              onClick={async () => {
                                await verifyFeePayment(f.id, 'verified');
                                notify('Transaction verified!');
                              }}
                              className="px-2 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-bold"
                            >
                              Verify
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setActiveReceipt(f)}
                            className="px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] font-bold"
                          >
                            Receipt
                          </button>
                          {f.status !== 'waived' && (
                            <button
                              type="button"
                              onClick={() => void markFeeWaived(f.id)}
                              className="text-[11px] font-bold text-slate-500 hover:underline"
                            >
                              Waive
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => deleteFeeRecord(f.id)}
                            className="p-1 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded"
                          >
                            <Trash2 className="w-3.5 h-3.5 inline" />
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

      {/* 3. FEE STRUCTURES & BULK CLASS BILLING TAB */}
      {activeTab === 'structures' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <form
            onSubmit={handleAddStructure}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3"
          >
            <h2 className="text-base font-black text-slate-900 dark:text-white">
              {lang === 'bn' ? 'নতুন ফি কাঠামো যোগ' : 'Create Fee Structure'}
            </h2>
            <input
              required
              value={structForm.title}
              onChange={(e) => setStructForm((p) => ({ ...p, title: e.target.value }))}
              placeholder="Fee Title (e.g. Lab Fee)"
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={structForm.classId}
                onChange={(e) => setStructForm((p) => ({ ...p, classId: e.target.value }))}
                className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold"
              >
                <option value="all">All Classes</option>
                {['6', '7', '8', '9', '10'].map((c) => (
                  <option key={c} value={c}>Class {c}</option>
                ))}
              </select>
              <select
                value={structForm.category}
                onChange={(e) => setStructForm((p) => ({ ...p, category: e.target.value as FeeCategory }))}
                className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold"
              >
                <option value="Tuition">Tuition</option>
                <option value="Exam">Exam</option>
                <option value="Admission">Admission</option>
                <option value="Library">Library</option>
                <option value="Lab">Lab</option>
                <option value="Sports">Sports</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                min={1}
                value={structForm.amount}
                onChange={(e) => setStructForm((p) => ({ ...p, amount: Number(e.target.value) }))}
                placeholder="Amount"
                className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold tabular-nums"
              />
              <select
                value={structForm.frequency}
                onChange={(e) =>
                  setStructForm((p) => ({ ...p, frequency: e.target.value as typeof structForm.frequency }))
                }
                className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold"
              >
                <option value="Monthly">Monthly</option>
                <option value="Term">Term</option>
                <option value="One-Time">One-Time</option>
              </select>
            </div>
            <button type="submit" className="w-full py-2.5 rounded-xl bg-[#0066FF] text-white text-xs font-bold">
              {lang === 'bn' ? 'কাঠামো সংরক্ষণ করুন' : 'Save Structure'}
            </button>
          </form>

          <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {lang === 'bn' ? 'নির্ধারিত ফি তালিকা ও ব্যাচ বিলিং' : 'Active Fee Structures & Batch Billing'}
              </h3>
              <div className="flex flex-wrap gap-2">
                <input
                  value={applyBillingMonth}
                  onChange={(e) => setApplyBillingMonth(e.target.value)}
                  placeholder="Billing Month"
                  className="px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold"
                />
                <input
                  type="date"
                  value={applyDueDate}
                  onChange={(e) => setApplyDueDate(e.target.value)}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold"
                />
              </div>
            </div>

            <div className="space-y-2.5">
              {feeStructures.map((fs) => (
                <div
                  key={fs.id}
                  className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <p className="font-bold text-slate-900 dark:text-white">{fs.title}</p>
                    <p className="text-[11px] text-slate-500 tabular-nums">
                      {fs.classId === 'all' ? 'All Classes' : `Class ${fs.classId}`} · {fs.category} · {fs.frequency} ·{' '}
                      <span className="font-bold text-emerald-600">৳{fs.amount.toLocaleString()}</span>
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => toggleFeeStructure(fs.id, !fs.isActive)}
                      className={`text-[11px] font-bold uppercase ${fs.isActive ? 'text-emerald-600' : 'text-slate-400'}`}
                    >
                      {fs.isActive ? 'Active' : 'Paused'}
                    </button>
                    <button
                      type="button"
                      disabled={!fs.isActive}
                      onClick={async () => {
                        const count = await applyFeeStructureToClass(fs.id, applyBillingMonth, applyDueDate);
                        notify(
                          count > 0
                            ? lang === 'bn'
                              ? `${count} জন শিক্ষার্থীর জন্য ইনভয়েস জেনারেট হয়েছে!`
                              : `Generated ${count} invoices!`
                            : lang === 'bn'
                            ? 'এই মাসের ফি ইতিমধ্যেই সকল শিক্ষার্থীর জন্য যুক্ত আছে!'
                            : 'Invoices for this month already exist for all students.'
                        );
                      }}
                      className="px-3 py-1.5 rounded-lg bg-[#0066FF] text-white text-[11px] font-bold disabled:opacity-40"
                    >
                      Generate Invoices
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteFeeStructure(fs.id)}
                      className="p-1.5 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 4. EXPENSES LEDGER TAB */}
      {activeTab === 'expenses' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <form
            onSubmit={handleAddExpenseSubmit}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3"
          >
            <h2 className="text-base font-black text-slate-900 dark:text-white">
              {lang === 'bn' ? 'নতুন ব্যয় এন্ট্রি করুন' : 'Record School Expense'}
            </h2>
            <input
              required
              value={expenseForm.title}
              onChange={(e) => setExpenseForm((p) => ({ ...p, title: e.target.value }))}
              placeholder="Expense Title (e.g. Electricity Bill)"
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={expenseForm.category}
                onChange={(e) =>
                  setExpenseForm((p) => ({ ...p, category: e.target.value as ExpenseCategory }))
                }
                className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold"
              >
                <option value="Utilities">Utilities</option>
                <option value="Maintenance">Maintenance</option>
                <option value="Supplies">Supplies</option>
                <option value="Events">Events</option>
                <option value="Transport">Transport</option>
                <option value="Equipment">Equipment</option>
                <option value="Other">Other</option>
              </select>
              <input
                type="number"
                min={1}
                required
                value={expenseForm.amount || ''}
                onChange={(e) => setExpenseForm((p) => ({ ...p, amount: Number(e.target.value) }))}
                placeholder="Amount (৳)"
                className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold tabular-nums"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="date"
                value={expenseForm.expenseDate}
                onChange={(e) => setExpenseForm((p) => ({ ...p, expenseDate: e.target.value }))}
                className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold"
              />
              <select
                value={expenseForm.paymentMethod}
                onChange={(e) =>
                  setExpenseForm((p) => ({ ...p, paymentMethod: e.target.value as PaymentMethod }))
                }
                className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold"
              >
                <option value="Cash">Cash</option>
                <option value="Bank">Bank</option>
                <option value="bKash">bKash</option>
                <option value="Nagad">Nagad</option>
              </select>
            </div>
            <input
              value={expenseForm.vendor}
              onChange={(e) => setExpenseForm((p) => ({ ...p, vendor: e.target.value }))}
              placeholder="Vendor / Recipient"
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
            />
            <button type="submit" className="w-full py-2.5 rounded-xl bg-[#0066FF] text-white text-xs font-bold">
              {lang === 'bn' ? 'ব্যয় সংরক্ষণ করুন' : 'Save Expense'}
            </button>
          </form>

          <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  {lang === 'bn' ? 'বিদ্যালয়ের ব্যয় বিবরণী' : 'Operational Expense Ledger'}
                </h3>
                <p className="text-xs text-slate-500 tabular-nums">
                  Total: ৳{financeMetrics.totalExpenses.toLocaleString()}
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  exportCsv(
                    'RBMB-Expenses',
                    ['Voucher', 'Date', 'Title', 'Category', 'Vendor', 'Method', 'Amount'],
                    expenses.map((e) => [
                      e.voucherNo || '-',
                      e.expenseDate,
                      e.title,
                      e.category,
                      e.vendor || '-',
                      e.paymentMethod,
                      e.amount,
                    ])
                  )
                }
                className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold inline-flex items-center gap-1"
              >
                <Download className="w-3.5 h-3.5" /> CSV
              </button>
            </div>
            {expenses.length === 0 ? (
              <EmptyState title={lang === 'bn' ? 'কোনো ব্যয়ের রেকর্ড নেই' : 'No expenses recorded yet'} />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-800 text-[11px] font-bold uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Voucher</th>
                      <th className="px-4 py-3">Date</th>
                      <th className="px-4 py-3">Title & Category</th>
                      <th className="px-4 py-3 tabular-nums">Amount</th>
                      <th className="px-4 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {expenses.map((exp) => (
                      <tr key={exp.id}>
                        <td className="px-4 py-3 font-bold tabular-nums">{exp.voucherNo || '-'}</td>
                        <td className="px-4 py-3 tabular-nums text-slate-500">{exp.expenseDate}</td>
                        <td className="px-4 py-3">
                          <p className="font-bold text-slate-900 dark:text-white">{exp.title}</p>
                          <p className="text-[11px] text-slate-500">
                            {exp.category} {exp.vendor ? `· ${exp.vendor}` : ''}
                          </p>
                        </td>
                        <td className="px-4 py-3 font-black text-rose-600 tabular-nums">
                          ৳{exp.amount.toLocaleString()}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => deleteExpense(exp.id)}
                            className="p-1.5 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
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

      {/* 5. PAYROLL & SALARIES TAB */}
      {activeTab === 'payroll' && (
        <div className="space-y-5">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-black text-slate-900 dark:text-white">
                {lang === 'bn' ? 'মাসিক বেতন শিট তৈরি ও পরিশোধ' : 'Teacher & Staff Monthly Payroll'}
              </h2>
              <p className="text-xs text-slate-500">
                {lang === 'bn' ? 'সকল শিক্ষক ও স্টাফের মাসিক বেতন শিট জেনারেট এবং পে-স্লিপ প্রিন্ট' : 'Generate monthly payroll for active teachers and support staff'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                value={payrollMonth}
                onChange={(e) => setPayrollMonth(e.target.value)}
                placeholder="November 2026"
                className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold"
              />
              <button
                type="button"
                onClick={async () => {
                  const created = await generateMonthlyPayroll(payrollMonth.trim() || 'November 2026');
                  notify(
                    created > 0
                      ? `${created} payroll entries generated for ${payrollMonth}!`
                      : `Payroll for ${payrollMonth} is already up to date.`
                  );
                }}
                className="px-4 py-2 rounded-xl bg-[#0066FF] text-white text-xs font-bold"
              >
                {lang === 'bn' ? 'বেতন শিট তৈরি করুন' : 'Generate Monthly Payroll'}
              </button>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
            {salaries.length === 0 ? (
              <EmptyState title={lang === 'bn' ? 'কোনো বেতন রেকর্ড নেই' : 'No salary records yet'} />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-800 text-[11px] font-bold uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Staff / Teacher</th>
                      <th className="px-4 py-3">Month</th>
                      <th className="px-4 py-3 tabular-nums">Base Salary</th>
                      <th className="px-4 py-3">Bonus / Deduct</th>
                      <th className="px-4 py-3 tabular-nums">Net Paid</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {salaries.map((sal) => (
                      <tr key={sal.id}>
                        <td className="px-4 py-3">
                          <p className="font-bold text-slate-900 dark:text-white">{sal.staffName}</p>
                          <p className="text-[11px] text-slate-500">{sal.designation} · {sal.staffRole}</p>
                        </td>
                        <td className="px-4 py-3 font-semibold">{sal.billingMonth}</td>
                        <td className="px-4 py-3 font-bold tabular-nums">৳{sal.baseSalary.toLocaleString()}</td>
                        <td className="px-4 py-3">
                          <div className="flex gap-1">
                            <input
                              type="number"
                              min={0}
                              placeholder="Bonus"
                              value={salaryBonuses[sal.id] ?? (sal.bonus ? String(sal.bonus) : '')}
                              onChange={(e) => setSalaryBonuses((p) => ({ ...p, [sal.id]: e.target.value }))}
                              className="w-16 px-2 py-1 rounded bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px] tabular-nums"
                            />
                            <input
                              type="number"
                              min={0}
                              placeholder="Deduct"
                              value={salaryDeductions[sal.id] ?? (sal.deduction ? String(sal.deduction) : '')}
                              onChange={(e) => setSalaryDeductions((p) => ({ ...p, [sal.id]: e.target.value }))}
                              className="w-16 px-2 py-1 rounded bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px] tabular-nums"
                            />
                          </div>
                        </td>
                        <td className="px-4 py-3 font-black text-emerald-600 tabular-nums">
                          ৳{sal.netPaid.toLocaleString()}
                        </td>
                        <td className="px-4 py-3">
                          <span className={`font-bold uppercase ${sal.status === 'paid' ? 'text-emerald-600' : 'text-amber-600'}`}>
                            {sal.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right space-x-1.5 whitespace-nowrap">
                          {sal.status !== 'paid' && (
                            <>
                              <select
                                value={salaryMethods[sal.id] || 'Bank'}
                                onChange={(e) =>
                                  setSalaryMethods((p) => ({ ...p, [sal.id]: e.target.value as PaymentMethod }))
                                }
                                className="px-2 py-1 rounded bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px] font-bold"
                              >
                                <option value="Bank">Bank</option>
                                <option value="Cash">Cash</option>
                                <option value="bKash">bKash</option>
                                <option value="Nagad">Nagad</option>
                              </select>
                              <button
                                type="button"
                                onClick={async () => {
                                  await markSalaryPaid(
                                    sal.id,
                                    salaryMethods[sal.id] || 'Bank',
                                    Number(salaryBonuses[sal.id] || 0),
                                    Number(salaryDeductions[sal.id] || 0)
                                  );
                                  notify('Salary marked as paid!');
                                }}
                                className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-bold"
                              >
                                Pay
                              </button>
                            </>
                          )}
                          {sal.status === 'paid' && (
                            <button
                              type="button"
                              onClick={() => setActivePayslip(sal)}
                              className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] font-bold"
                            >
                              Payslip
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => deleteSalaryRecord(sal.id)}
                            className="p-1 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded"
                          >
                            <Trash2 className="w-3.5 h-3.5 inline" />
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

      {/* 6. FINANCIAL STATEMENTS & REPORTS TAB */}
      {activeTab === 'reports' && (
        <div className="space-y-5">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-black text-slate-900 dark:text-white">
                  {lang === 'bn' ? 'আয়-ব্যয় ও আর্থিক বিবরণী' : 'Income & Expenditure Financial Statement'}
                </h2>
                <p className="text-xs text-slate-500">
                  {t(settings.name)} · EIIN {settings.eiin}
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
                      'RBMB-Financial-Statement',
                      ['Category', 'Billed (৳)', 'Collected (৳)'],
                      categoryRevenue.map(([cat, val]) => [cat, val.billed, val.collected])
                    )
                  }
                  className="px-4 py-2 rounded-xl bg-[#0066FF] text-white text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" /> Export Statement
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs tabular-nums">
              <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900">
                <p className="font-bold text-emerald-700 dark:text-emerald-300">Total Income (Fee Revenue)</p>
                <p className="text-2xl font-black mt-1 text-slate-900 dark:text-white">
                  ৳{financeMetrics.totalRevenue.toLocaleString()}
                </p>
              </div>
              <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900">
                <p className="font-bold text-rose-700 dark:text-rose-300">Total Outflow (Expenses + Salaries)</p>
                <p className="text-2xl font-black mt-1 text-slate-900 dark:text-white">
                  ৳{financeMetrics.totalOutflow.toLocaleString()}
                </p>
              </div>
              <div className="p-4 rounded-xl bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900">
                <p className="font-bold text-blue-700 dark:text-blue-300">Net Surplus / Reserve</p>
                <p className="text-2xl font-black mt-1 text-slate-900 dark:text-white">
                  ৳{(financeMetrics.totalRevenue - financeMetrics.totalOutflow).toLocaleString()}
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800 text-[11px] font-bold uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Fee Category</th>
                    <th className="px-4 py-3 tabular-nums">Total Billed</th>
                    <th className="px-4 py-3 tabular-nums">Total Collected</th>
                    <th className="px-4 py-3 tabular-nums">Outstanding</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {categoryRevenue.map(([cat, val]) => (
                    <tr key={cat}>
                      <td className="px-4 py-3 font-bold">{cat}</td>
                      <td className="px-4 py-3 tabular-nums">৳{val.billed.toLocaleString()}</td>
                      <td className="px-4 py-3 font-bold text-emerald-600 tabular-nums">
                        ৳{val.collected.toLocaleString()}
                      </td>
                      <td className="px-4 py-3 font-bold text-amber-600 tabular-nums">
                        ৳{Math.max(0, val.billed - val.collected).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      <FeeReceiptModal fee={activeReceipt} onClose={() => setActiveReceipt(null)} />

      {/* Printable Salary Payslip Modal */}
      {activePayslip && (
        <div className="fixed inset-0 z-[240] flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm no-print" onClick={() => setActivePayslip(null)} />
          <div className="relative bg-white dark:bg-slate-900 w-full max-w-lg rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div>
                <p className="text-[11px] font-bold uppercase text-[#0066FF]">Salary Payment Voucher</p>
                <h3 className="text-base font-black text-slate-900 dark:text-white">{t(settings.name)}</h3>
              </div>
              <button type="button" onClick={() => setActivePayslip(null)} className="no-print p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <p className="text-slate-500">Employee Name</p>
                <p className="font-bold text-slate-900 dark:text-white">{activePayslip.staffName}</p>
              </div>
              <div>
                <p className="text-slate-500">Voucher No</p>
                <p className="font-bold tabular-nums">{activePayslip.voucherNo || activePayslip.id}</p>
              </div>
              <div>
                <p className="text-slate-500">Designation</p>
                <p className="font-semibold">{activePayslip.designation}</p>
              </div>
              <div>
                <p className="text-slate-500">Salary Month</p>
                <p className="font-semibold">{activePayslip.billingMonth}</p>
              </div>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800 space-y-2 text-xs tabular-nums">
              <div className="flex justify-between">
                <span>Base Salary</span>
                <span className="font-bold">৳{activePayslip.baseSalary.toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-emerald-600">
                <span>Bonus / Allowance</span>
                <span className="font-bold">+ ৳{(activePayslip.bonus || 0).toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-rose-600">
                <span>Deduction</span>
                <span className="font-bold">- ৳{(activePayslip.deduction || 0).toLocaleString()}</span>
              </div>
              <div className="pt-2 border-t border-slate-200 dark:border-slate-700 flex justify-between text-sm font-black">
                <span>Net Salary Paid ({activePayslip.paymentMethod || 'Bank'})</span>
                <span className="text-emerald-600">৳{activePayslip.netPaid.toLocaleString()}</span>
              </div>
            </div>
            <div className="flex justify-between items-center pt-2 text-[11px] text-slate-500">
              <span>Paid Date: {activePayslip.paidDate || todayIso}</span>
              <button
                type="button"
                onClick={() => window.print()}
                className="no-print px-4 py-2 rounded-xl bg-[#0066FF] text-white text-xs font-bold inline-flex items-center gap-1.5"
              >
                <Printer className="w-3.5 h-3.5" /> Print Payslip
              </button>
            </div>
          </div>
        </div>
      )}
    </ErpShell>
  );
};

export default AccountantPortal;
