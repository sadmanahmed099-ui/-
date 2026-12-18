import React, { useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, PackagePlus, PlusCircle } from 'lucide-react';
import { PeriodFilter, Product, Transaction } from '../types/ledger';
import { computeSummary, formatBDT, formatQty } from '../lib/ledgerUtils';

interface DashboardViewProps {
  products: Product[];
  transactions: Transaction[];
  onGoToEntry: (type: 'export' | 'import') => void;
  onGoToProducts: () => void;
}

const PERIOD_LABELS: { key: PeriodFilter; label: string }[] = [
  { key: 'today', label: 'আজকের (দৈনিক)' },
  { key: 'week', label: 'সাপ্তাহিক (৭ দিন)' },
  { key: 'month', label: 'মাসিক' },
  { key: 'all', label: 'সর্বমোট' },
];

export const DashboardView: React.FC<DashboardViewProps> = ({
  products,
  transactions,
  onGoToEntry,
  onGoToProducts,
}) => {
  const [period, setPeriod] = useState<PeriodFilter>('today');
  const summary = computeSummary(products, transactions, period);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900">ব্যবসার সারসংক্ষেপ</h2>
          <p className="text-sm text-slate-500">দৈনিক, সাপ্তাহিক ও মাসিক আমদানি-রপ্তানি ও স্টকের অবস্থা</p>
        </div>

        <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-1">
          {PERIOD_LABELS.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setPeriod(item.key)}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[36px] ${
                period === item.key
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Metrics Grid */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs font-medium text-slate-500">মোট রপ্তানি (বিক্রি)</div>
          <div className="font-num mt-1 text-xl font-bold text-emerald-700 sm:text-2xl">
            {formatBDT(summary.exportTotal)}
          </div>
          <div className="mt-1 text-xs text-slate-500 font-num">
            {formatQty(summary.exportCount)} টি লেনদেন · {formatQty(summary.exportUnits)} একক
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs font-medium text-slate-500">মোট আমদানি (কেনা)</div>
          <div className="font-num mt-1 text-xl font-bold text-slate-900 sm:text-2xl">
            {formatBDT(summary.importTotal)}
          </div>
          <div className="mt-1 text-xs text-slate-500 font-num">
            {formatQty(summary.importCount)} টি লেনদেন · {formatQty(summary.importUnits)} একক
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs font-medium text-slate-500">মোট লাভ (বিক্রি থেকে)</div>
          <div
            className={`font-num mt-1 text-xl font-bold sm:text-2xl ${
              summary.profitTotal >= 0 ? 'text-emerald-700' : 'text-red-600'
            }`}
          >
            {formatBDT(summary.profitTotal)}
          </div>
          <div className="mt-1 text-xs text-slate-500 font-num">
            নগদ আদায়: {formatBDT(summary.cashCollected)}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs font-medium text-slate-500">বর্তমান স্টক মূল্য</div>
          <div className="font-num mt-1 text-xl font-bold text-slate-900 sm:text-2xl">
            {formatBDT(summary.stockBuyValue)}
          </div>
          <div className="mt-1 text-xs text-slate-500 font-num">
            মোট পণ্য: {formatQty(products.length)} · কম স্টক: {formatQty(summary.lowStockCount)}
          </div>
        </div>
      </div>

      {/* Dues & Quick Actions Row */}
      <div className="grid gap-3 md:grid-cols-2">
        <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4">
          <div>
            <div className="text-xs font-medium text-slate-500">ক্রেতার কাছে পাওনা (বকেয়া)</div>
            <div className="font-num mt-1 text-xl font-bold text-red-600">
              {formatBDT(summary.customerDue)}
            </div>
          </div>
          <div>
            <div className="text-xs font-medium text-slate-500 text-right">মহাজনের পাওনা (দেনা)</div>
            <div className="font-num mt-1 text-xl font-bold text-amber-700 text-right">
              {formatBDT(summary.supplierDue)}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white p-4">
          <button
            type="button"
            onClick={() => onGoToEntry('export')}
            className="flex flex-1 min-h-[44px] items-center justify-center gap-2 rounded-lg bg-emerald-600 px-3 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 cursor-pointer whitespace-nowrap"
          >
            <ArrowUpRight className="h-4 w-4 shrink-0" />
            <span>রপ্তানি / বিক্রি</span>
          </button>
          <button
            type="button"
            onClick={() => onGoToEntry('import')}
            className="flex flex-1 min-h-[44px] items-center justify-center gap-2 rounded-lg bg-slate-900 px-3 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-800 cursor-pointer whitespace-nowrap"
          >
            <ArrowDownLeft className="h-4 w-4 shrink-0" />
            <span>আমদানি / কেনা</span>
          </button>
        </div>
      </div>

      {/* Product Inventory Overview Table */}
      <div className="rounded-xl border border-slate-200 bg-white">
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3.5">
          <div>
            <h3 className="text-base font-bold text-slate-900">পণ্য অনুযায়ী আমদানি, রপ্তানি ও স্টক</h3>
            <p className="text-xs text-slate-500">রপ্তানি করার সাথে সাথে আমদানি থেকে অটোমেটিক মাইনাস হওয়া হিসাব</p>
          </div>
          <button
            type="button"
            onClick={onGoToProducts}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap min-h-[36px]"
          >
            <PackagePlus className="h-3.5 w-3.5" />
            <span>পণ্য ব্যবস্থাপনা</span>
          </button>
        </div>

        {products.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-4 py-10 text-center">
            <p className="text-sm font-medium text-slate-700">এখনো কোনো প্রোডাক্ট যোগ করা হয়নি</p>
            <p className="mt-1 text-xs text-slate-500">
              হিসাব শুরু করতে প্রথমে আপনার দোকানের পণ্যগুলো তালিকায় যোগ করুন।
            </p>
            <button
              type="button"
              onClick={onGoToProducts}
              className="mt-4 inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 cursor-pointer"
            >
              <PlusCircle className="h-4 w-4" />
              <span>প্রথম প্রোডাক্ট যোগ করুন</span>
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="px-4 py-2.5">প্রোডাক্টের নাম</th>
                  <th className="px-4 py-2.5 text-right">মোট আমদানি</th>
                  <th className="px-4 py-2.5 text-right">মোট রপ্তানি</th>
                  <th className="px-4 py-2.5 text-right">বর্তমান স্টক</th>
                  <th className="px-4 py-2.5 text-right">বিক্রয় দর</th>
                  <th className="px-4 py-2.5 text-right">স্টক মূল্য</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {products.map((p) => {
                  const isLow = p.stock <= p.lowStockLimit;
                  return (
                    <tr key={p.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-medium text-slate-900">
                        <div>{p.name}</div>
                        <div className="text-xs font-normal text-slate-500">
                          কেনা: {formatBDT(p.buyPrice)} / {p.unit}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right font-num text-slate-700">
                        {formatQty(p.totalImported)} {p.unit}
                      </td>
                      <td className="px-4 py-3 text-right font-num text-slate-700">
                        {formatQty(p.totalExported)} {p.unit}
                      </td>
                      <td
                        className={`px-4 py-3 text-right font-num font-semibold ${
                          isLow ? 'text-red-600' : 'text-emerald-700'
                        }`}
                      >
                        {formatQty(p.stock)} {p.unit}
                        {isLow && (
                          <span className="block text-[11px] font-medium text-red-600">
                            কম স্টক
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right font-num text-slate-700">
                        {formatBDT(p.sellPrice)}
                      </td>
                      <td className="px-4 py-3 text-right font-num font-semibold text-slate-900">
                        {formatBDT(p.stock * p.buyPrice)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Recent Transactions */}
      <div className="rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-4 py-3.5">
          <h3 className="text-base font-bold text-slate-900">সাম্প্রতিক লেনদেন</h3>
        </div>
        {summary.filteredTx.length === 0 ? (
          <div className="px-4 py-8 text-center text-sm text-slate-500">
            এই সময়সীমায় কোনো আমদানি বা রপ্তানির হিসাব নেই।
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {summary.filteredTx.slice(0, 8).map((t) => (
              <div key={t.id} className="flex items-center justify-between gap-3 px-4 py-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                    <span
                      className={
                        t.type === 'export' ? 'text-emerald-700' : 'text-slate-700'
                      }
                    >
                      {t.type === 'export' ? 'রপ্তানি' : 'আমদানি'}
                    </span>
                    <span aria-hidden="true" className="text-slate-300">·</span>
                    <span className="truncate">{t.productName}</span>
                  </div>
                  <div className="mt-0.5 text-xs text-slate-500">
                    <span className="font-num">{t.date}</span>
                    <span aria-hidden="true"> · </span>
                    <span className="font-num">
                      {formatQty(t.qty)} {t.unit} × {formatBDT(t.unitPrice)}
                    </span>
                    {t.partyName && (
                      <>
                        <span aria-hidden="true"> · </span>
                        <span>{t.partyName}</span>
                      </>
                    )}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div
                    className={`font-num text-sm font-bold ${
                      t.type === 'export' ? 'text-emerald-700' : 'text-slate-900'
                    }`}
                  >
                    {formatBDT(t.totalAmount)}
                  </div>
                  <div className="text-xs text-slate-500 font-num">
                    {t.dueAmount > 0 ? (
                      <span className="text-red-600 font-medium">
                        বকেয়া: {formatBDT(t.dueAmount)}
                      </span>
                    ) : t.type === 'export' ? (
                      <span className="text-emerald-700">লাভ: {formatBDT(t.profit)}</span>
                    ) : (
                      <span>পরিশোধিত</span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
