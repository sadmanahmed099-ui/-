import React, { useState } from 'react';
import { Search, X } from 'lucide-react';
import { DuePayment, Transaction } from '../types/ledger';
import { formatBDT, formatQty } from '../lib/ledgerUtils';

interface DuesViewProps {
  transactions: Transaction[];
  duePayments: DuePayment[];
  onPayDue: (txId: string, amount: number, note: string) => void;
}

type DueTab = 'customer' | 'supplier' | 'history';

export const DuesView: React.FC<DuesViewProps> = ({
  transactions,
  duePayments,
  onPayDue,
}) => {
  const [subTab, setSubTab] = useState<DueTab>('customer');
  const [search, setSearch] = useState('');
  const [activeTx, setActiveTx] = useState<Transaction | null>(null);
  const [payAmount, setPayAmount] = useState('');
  const [payNote, setPayNote] = useState('');
  const [modalError, setModalError] = useState<string | null>(null);

  const query = search.trim().toLowerCase();

  const openModal = (tx: Transaction) => {
    setActiveTx(tx);
    setPayAmount(String(tx.dueAmount));
    setPayNote('');
    setModalError(null);
  };

  const handleConfirmPay = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTx) return;
    const amt = parseFloat(payAmount);
    if (isNaN(amt) || amt <= 0) {
      setModalError('সঠিক টাকার পরিমাণ লিখুন।');
      return;
    }
    if (amt > activeTx.dueAmount) {
      setModalError(`বকেয়ার চেয়ে বেশি টাকা জমা দেওয়া যাবে না (বকেয়া: ${formatBDT(activeTx.dueAmount)})।`);
      return;
    }
    onPayDue(activeTx.id, Math.round(amt * 100) / 100, payNote.trim());
    setActiveTx(null);
  };

  const dueItems = transactions.filter((t) => {
    const targetType = subTab === 'customer' ? 'export' : 'import';
    return (
      t.type === targetType &&
      t.dueAmount > 0 &&
      (t.partyName.toLowerCase().includes(query) ||
        t.phone.toLowerCase().includes(query) ||
        t.productName.toLowerCase().includes(query))
    );
  });

  const historyItems = duePayments.filter(
    (d) =>
      d.partyName.toLowerCase().includes(query) ||
      d.phone.toLowerCase().includes(query) ||
      d.note.toLowerCase().includes(query)
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900">বকেয়া ও দেনা-পাওনা খাতা</h2>
          <p className="text-sm text-slate-500">ক্রেতার বকেয়া আদায় এবং মহাজনের দেনা পরিশোধ করুন</p>
        </div>

        <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setSubTab('customer')}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[36px] ${
              subTab === 'customer' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
            }`}
          >
            ক্রেতার বকেয়া
          </button>
          <button
            type="button"
            onClick={() => setSubTab('supplier')}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[36px] ${
              subTab === 'supplier' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
            }`}
          >
            মহাজনের দেনা
          </button>
          <button
            type="button"
            onClick={() => setSubTab('history')}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[36px] ${
              subTab === 'history' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
            }`}
          >
            আদায়ের ইতিহাস
          </button>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-200 p-4">
          <div className="relative max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="নাম, মোবাইল বা প্রোডাক্ট খুঁজুন..."
              className="w-full min-h-[40px] rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
            />
          </div>
        </div>

        {subTab === 'history' ? (
          historyItems.length === 0 ? (
            <div className="px-4 py-10 text-center text-sm text-slate-500">
              এখনো কোনো বকেয়া আদায় বা পরিশোধের ইতিহাস নেই।
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {historyItems.map((d) => (
                <div key={d.id} className="flex items-center justify-between gap-3 px-4 py-3.5">
                  <div>
                    <div className="text-sm font-bold text-slate-900">{d.partyName}</div>
                    <div className="mt-0.5 text-xs text-slate-500">
                      <span className="font-num">{d.date}</span>
                      <span aria-hidden="true"> · </span>
                      <span>
                        {d.transactionType === 'export' ? 'ক্রেতা থেকে আদায়' : 'মহাজনকে পরিশোধ'}
                      </span>
                      {d.note && (
                        <>
                          <span aria-hidden="true"> · </span>
                          <span>{d.note}</span>
                        </>
                      )}
                    </div>
                  </div>
                  <div className="font-num text-sm font-bold text-emerald-700">
                    {formatBDT(d.amount)}
                  </div>
                </div>
              ))}
            </div>
          )
        ) : dueItems.length === 0 ? (
          <div className="px-4 py-10 text-center text-sm text-slate-500">
            কোনো বকেয়া হিসাব নেই।
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {dueItems.map((t) => (
              <div
                key={t.id}
                className="flex flex-col justify-between gap-3 px-4 py-3.5 sm:flex-row sm:items-center"
              >
                <div>
                  <div className="text-sm font-bold text-slate-900">
                    {t.partyName || 'নামবিহীন'}{' '}
                    {t.phone && (
                      <span className="font-num text-xs font-normal text-slate-500">
                        ({t.phone})
                      </span>
                    )}
                  </div>
                  <div className="mt-0.5 text-xs text-slate-500">
                    <span>{t.productName}</span>
                    <span aria-hidden="true"> · </span>
                    <span className="font-num">
                      {formatQty(t.qty)} {t.unit}
                    </span>
                    <span aria-hidden="true"> · </span>
                    <span className="font-num">{t.date}</span>
                  </div>
                  <div className="mt-0.5 text-xs text-slate-600 font-num">
                    মোট: {formatBDT(t.totalAmount)} · জমা: {formatBDT(t.paidAmount)}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 sm:justify-end">
                  <div className="text-right">
                    <div className="text-[11px] font-medium text-slate-500">বাকি আছে</div>
                    <div className="font-num text-base font-bold text-red-600">
                      {formatBDT(t.dueAmount)}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => openModal(t)}
                    className="min-h-[40px] rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer whitespace-nowrap"
                  >
                    {subTab === 'customer' ? 'জমা নিন' : 'পরিশোধ করুন'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Collect / Pay Due Modal */}
      {activeTx && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                {activeTx.type === 'export' ? 'ক্রেতার বকেয়া আদায়' : 'মহাজনের দেনা পরিশোধ'}
              </h3>
              <button
                type="button"
                onClick={() => setActiveTx(null)}
                className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-1.5 text-xs text-slate-600">
              {activeTx.partyName} · {activeTx.productName} · বাকি:{' '}
              <span className="font-num font-bold text-red-600">
                {formatBDT(activeTx.dueAmount)}
              </span>
            </p>

            {modalError && (
              <div className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                {modalError}
              </div>
            )}

            <form onSubmit={handleConfirmPay} className="mt-4 space-y-3">
              <div>
                <label className="block text-sm font-semibold text-slate-700">টাকার পরিমাণ *</label>
                <input
                  type="number"
                  step="any"
                  min="0.01"
                  value={payAmount}
                  onChange={(e) => setPayAmount(e.target.value)}
                  required
                  className="mt-1 w-full min-h-[44px] rounded-lg border border-slate-300 px-3 py-2 text-sm font-num focus:border-slate-900 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700">মন্তব্য</label>
                <input
                  type="text"
                  value={payNote}
                  onChange={(e) => setPayNote(e.target.value)}
                  placeholder="যেমন: নগদ / বিকাশ"
                  className="mt-1 w-full min-h-[44px] rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
                />
              </div>
              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setActiveTx(null)}
                  className="flex-1 min-h-[42px] rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  className="flex-1 min-h-[42px] rounded-lg bg-emerald-600 text-sm font-semibold text-white hover:bg-emerald-700 cursor-pointer"
                >
                  নিশ্চিত করুন
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
