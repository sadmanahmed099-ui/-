import React, { useState } from 'react';
import {
  Cloud,
  Download,
  ExternalLink,
  FileSpreadsheet,
  RefreshCw,
  Search,
  Smartphone,
  Trash2,
} from 'lucide-react';
import { DriveFileMeta, LedgerData, PeriodFilter, Transaction } from '../types/ledger';
import { buildLedgerCSV, formatBDT, formatQty, isDateInPeriod } from '../lib/ledgerUtils';
import { PWAInstallButton } from './PWAInstallButton';

interface ReportsAndDriveViewProps {
  ledger: LedgerData;
  driveFiles: DriveFileMeta[];
  driveLedgerFile: DriveFileMeta | null;
  hasUnsavedDriveChanges: boolean;
  isSyncingDrive: boolean;
  onRequestSyncDrive: () => void;
  onRequestExportSheetToDrive: () => void;
  onRequestDeleteDriveFile: (file: DriveFileMeta) => void;
  onRefreshDriveFiles: () => void;
  onRequestDeleteTransaction: (tx: Transaction) => void;
}

export const ReportsAndDriveView: React.FC<ReportsAndDriveViewProps> = ({
  ledger,
  driveFiles,
  driveLedgerFile,
  hasUnsavedDriveChanges,
  isSyncingDrive,
  onRequestSyncDrive,
  onRequestExportSheetToDrive,
  onRequestDeleteDriveFile,
  onRefreshDriveFiles,
  onRequestDeleteTransaction,
}) => {
  const [period, setPeriod] = useState<PeriodFilter>('month');
  const [typeFilter, setTypeFilter] = useState<'all' | 'export' | 'import'>('all');
  const [search, setSearch] = useState('');

  const q = search.trim().toLowerCase();
  const filteredTx = ledger.transactions.filter((t) => {
    const matchType = typeFilter === 'all' || t.type === typeFilter;
    const matchPeriod = isDateInPeriod(t.date, period);
    const matchQuery =
      !q ||
      t.productName.toLowerCase().includes(q) ||
      t.partyName.toLowerCase().includes(q) ||
      t.note.toLowerCase().includes(q);
    return matchType && matchPeriod && matchQuery;
  });

  const handleDownloadCSV = () => {
    const csv = buildLedgerCSV(ledger);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `byabshar_hisab_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Google Drive Backup & Sync Card */}
      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <Cloud className="h-5 w-5 text-emerald-700" />
              <h2 className="text-lg font-bold text-slate-900">Google Drive সংরক্ষণ ও রিপোর্ট</h2>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              {driveLedgerFile
                ? `ড্রাইভ ফাইল সংযুক্ত: ${driveLedgerFile.name}`
                : 'এখনো Google Drive-এ হিসাবের ফাইল তৈরি করা হয়নি'}
              {ledger.lastSyncedAt && (
                <>
                  <span aria-hidden="true"> · </span>
                  <span className="font-num">
                    শেষ সেভ: {new Date(ledger.lastSyncedAt).toLocaleString('bn-BD')}
                  </span>
                </>
              )}
            </p>
            {hasUnsavedDriveChanges && (
              <p className="mt-1.5 text-xs font-semibold text-amber-700">
                নতুন হিসাব যোগ হয়েছে — Google Drive-এ আপডেট করতে নিচের বাটনে চাপুন।
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={isSyncingDrive}
              onClick={onRequestSyncDrive}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60 cursor-pointer whitespace-nowrap"
            >
              <Cloud className="h-4 w-4" />
              <span>
                {driveLedgerFile
                  ? 'Google Drive-এ আপডেট করুন'
                  : 'Google Drive-এ সেভ করুন'}
              </span>
            </button>

            <button
              type="button"
              disabled={isSyncingDrive}
              onClick={onRequestExportSheetToDrive}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-60 cursor-pointer whitespace-nowrap"
            >
              <FileSpreadsheet className="h-4 w-4 text-emerald-700" />
              <span>Google Sheet রিপোর্ট পাঠান</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadCSV}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
            >
              <Download className="h-4 w-4" />
              <span>CSV ডাউনলোড</span>
            </button>
          </div>
        </div>

        {/* Drive Files List */}
        <div className="mt-5 border-t border-slate-100 pt-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">আপনার Google Drive-এ থাকা ফাইলসমূহ</h3>
            <button
              type="button"
              onClick={onRefreshDriveFiles}
              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>রিফ্রেশ</span>
            </button>
          </div>

          {driveFiles.length === 0 ? (
            <p className="mt-2 text-xs text-slate-500">
              কোনো ড্রাইভ ফাইল এখনো তৈরি হয়নি। উপরের বাটন থেকে সেভ করুন।
            </p>
          ) : (
            <div className="mt-2.5 divide-y divide-slate-100 rounded-lg border border-slate-200">
              {driveFiles.map((f) => (
                <div key={f.id} className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium text-slate-900">{f.name}</div>
                    {f.modifiedTime && (
                      <div className="text-xs text-slate-500 font-num">
                        {new Date(f.modifiedTime).toLocaleString('bn-BD')}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {f.webViewLink && (
                      <a
                        href={f.webViewLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[34px] items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        <span>খুলুন</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => onRequestDeleteDriveFile(f)}
                      className="inline-flex min-h-[34px] min-w-[34px] items-center justify-center rounded-md border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer"
                      aria-label={`${f.name} মুছুন`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Android PWA Install & APK Conversion Card */}
      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <Smartphone className="mt-0.5 h-5 w-5 shrink-0 text-slate-700" />
            <div>
              <h3 className="text-base font-bold text-slate-900">
                অ্যান্ড্রয়েড ফোনে ইনস্টল ও APK ফাইল তৈরি
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                ১. সরাসরি ফোনে অ্যাপের মতো চালাতে Android Chrome থেকে{' '}
                <strong>অ্যাপ ইনস্টল করুন</strong> বা মেনু (⋮) থেকে{' '}
                <strong>Install app</strong> চাপুন।
                <br />
                ২. ইনস্টলযোগ্য <strong>.apk ফাইল</strong> পেতে আপনার অ্যাপটি Publish করার পর{' '}
                <strong>pwabuilder.com</strong>-এ লিংকটি দিয়ে <strong>Android Package (.apk)</strong>{' '}
                ডাউনলোড করতে পারবেন।
              </p>
            </div>
          </div>
          <div className="shrink-0">
            <PWAInstallButton />
          </div>
        </div>
      </div>

      {/* Full Transaction History */}
      <div className="rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 lg:flex-row lg:items-center lg:justify-between">
          <h3 className="text-base font-bold text-slate-900">
            সম্পূর্ণ লেনদেনের ইতিহাস ({formatQty(filteredTx.length)})
          </h3>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as 'all' | 'export' | 'import')}
              className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700"
            >
              <option value="all">সব ধরন</option>
              <option value="export">রপ্তানি (বিক্রি)</option>
              <option value="import">আমদানি (কেনা)</option>
            </select>

            <select
              value={period}
              onChange={(e) => setPeriod(e.target.value as PeriodFilter)}
              className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700"
            >
              <option value="today">আজকের</option>
              <option value="week">সাপ্তাহিক (৭ দিন)</option>
              <option value="month">চলতি মাস</option>
              <option value="all">সর্বমোট</option>
            </select>

            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="পণ্য বা নাম খুঁজুন..."
                className="min-h-[40px] w-48 rounded-lg border border-slate-300 bg-white pl-8 pr-3 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
              />
            </div>
          </div>
        </div>

        {filteredTx.length === 0 ? (
          <div className="px-4 py-10 text-center text-sm text-slate-500">
            কোনো লেনদেন পাওয়া যায়নি।
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredTx.map((t) => (
              <div
                key={t.id}
                className="flex flex-col justify-between gap-3 px-4 py-3.5 sm:flex-row sm:items-center"
              >
                <div>
                  <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                    <span className={t.type === 'export' ? 'text-emerald-700' : 'text-slate-700'}>
                      {t.type === 'export' ? 'রপ্তানি' : 'আমদানি'}
                    </span>
                    <span aria-hidden="true" className="text-slate-300">·</span>
                    <span>{t.productName}</span>
                    <span aria-hidden="true" className="text-slate-300">·</span>
                    <span className="font-num font-semibold text-slate-700">
                      {formatQty(t.qty)} {t.unit}
                    </span>
                  </div>
                  <div className="mt-0.5 text-xs text-slate-500">
                    <span className="font-num">{t.date}</span>
                    {t.partyName && (
                      <>
                        <span aria-hidden="true"> · </span>
                        <span>{t.partyName}</span>
                      </>
                    )}
                    {t.note && (
                      <>
                        <span aria-hidden="true"> · </span>
                        <span>{t.note}</span>
                      </>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-4 sm:justify-end">
                  <div className="text-right">
                    <div
                      className={`font-num text-sm font-bold ${
                        t.type === 'export' ? 'text-emerald-700' : 'text-slate-900'
                      }`}
                    >
                      {formatBDT(t.totalAmount)}
                    </div>
                    <div className="text-xs font-num">
                      {t.dueAmount > 0 ? (
                        <span className="text-red-600">বকেয়া: {formatBDT(t.dueAmount)}</span>
                      ) : t.type === 'export' ? (
                        <span className="text-emerald-700">লাভ: {formatBDT(t.profit)}</span>
                      ) : (
                        <span className="text-slate-500">নগদ পরিশোধ</span>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRequestDeleteTransaction(t)}
                    className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer"
                    aria-label="লেনদেন মুছুন"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
