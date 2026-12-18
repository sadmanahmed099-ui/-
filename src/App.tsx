import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeftRight,
  BarChart3,
  Cloud,
  LayoutDashboard,
  LogOut,
  Package,
  RefreshCw,
  Wallet,
} from 'lucide-react';
import { User } from 'firebase/auth';
import {
  clearCachedToken,
  googleSignIn,
  initAuth,
  logout,
} from './lib/googleDriveAuth';
import {
  createLedgerInDrive,
  deleteDriveFile,
  DriveAuthError,
  exportCsvSheetToDrive,
  findLedgerFile,
  LEDGER_FILE_NAME,
  listAppDriveFiles,
  loadLedgerFromDrive,
  updateLedgerInDrive,
} from './lib/googleDriveApi';
import { buildLedgerCSV, getTodayISO } from './lib/ledgerUtils';
import {
  DriveFileMeta,
  LedgerData,
  Product,
  Transaction,
  TransactionType,
} from './types/ledger';
import { SignedOutLanding } from './components/SignedOutLanding';
import { DashboardView } from './components/DashboardView';
import { TradeEntryView } from './components/TradeEntryView';
import { ProductsView } from './components/ProductsView';
import { DuesView } from './components/DuesView';
import { ReportsAndDriveView } from './components/ReportsAndDriveView';
import { ConfirmDialog } from './components/ConfirmDialog';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';

type ActiveTab = 'dashboard' | 'entry' | 'products' | 'dues' | 'reports';

const EMPTY_LEDGER: LedgerData = {
  shopName: 'আমার ব্যবসা',
  products: [],
  transactions: [],
  duePayments: [],
  lastSyncedAt: null,
};

interface PendingConfirm {
  title: string;
  description: string;
  confirmLabel: string;
  variant: 'primary' | 'danger';
  action: () => Promise<void> | void;
}

export default function App() {
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [needsAuth, setNeedsAuth] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [entryDefaultType, setEntryDefaultType] = useState<TransactionType>('export');

  const [ledger, setLedger] = useState<LedgerData>(EMPTY_LEDGER);
  const [isLoadingDrive, setIsLoadingDrive] = useState(false);
  const [driveError, setDriveError] = useState<string | null>(null);
  const [needsReauth, setNeedsReauth] = useState(false);
  const [driveLedgerFile, setDriveLedgerFile] = useState<DriveFileMeta | null>(null);
  const [driveFiles, setDriveFiles] = useState<DriveFileMeta[]>([]);
  const [hasUnsavedDriveChanges, setHasUnsavedDriveChanges] = useState(false);
  const [isSyncingDrive, setIsSyncingDrive] = useState(false);

  const [toast, setToast] = useState<{ msg: string; isError: boolean } | null>(null);
  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirm | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  const showToast = useCallback((msg: string, isError = false) => {
    setToast({ msg, isError });
    window.setTimeout(() => {
      setToast((prev) => (prev?.msg === msg ? null : prev));
    }, 3600);
  }, []);

  const cacheKeyForUser = (uid: string) => `byabshar_hisab_cache_${uid}`;

  const saveLocalCache = useCallback((uid: string, nextLedger: LedgerData) => {
    try {
      localStorage.setItem(cacheKeyForUser(uid), JSON.stringify(nextLedger));
    } catch {
      // ignore storage quota errors
    }
  }, []);

  const fetchDriveWorkspace = useCallback(
    async (accessToken: string, uid: string) => {
      setIsLoadingDrive(true);
      setDriveError(null);
      setNeedsReauth(false);
      try {
        const [ledgerMeta, files] = await Promise.all([
          findLedgerFile(accessToken),
          listAppDriveFiles(accessToken),
        ]);
        setDriveFiles(files);
        setDriveLedgerFile(ledgerMeta);

        if (ledgerMeta) {
          const loaded = await loadLedgerFromDrive(accessToken, ledgerMeta.id);
          setLedger(loaded);
          saveLocalCache(uid, loaded);
          setHasUnsavedDriveChanges(false);
        } else {
          // Check if user had an unsynced local cache for this UID
          let fallback = EMPTY_LEDGER;
          try {
            const raw = localStorage.getItem(cacheKeyForUser(uid));
            if (raw) {
              const parsed = JSON.parse(raw);
              if (parsed && Array.isArray(parsed.products)) {
                fallback = parsed;
              }
            }
          } catch {
            // ignore
          }
          setLedger(fallback);
          setHasUnsavedDriveChanges(
            fallback.products.length > 0 || fallback.transactions.length > 0
          );
        }
      } catch (err) {
        if (err instanceof DriveAuthError) {
          clearCachedToken();
          setNeedsReauth(true);
          setDriveError(err.message);
        } else {
          setDriveError(
            err instanceof Error ? err.message : 'Google Drive থেকে ডাটা আনা যায়নি।'
          );
        }
      } finally {
        setIsLoadingDrive(false);
      }
    },
    [saveLocalCache]
  );

  useEffect(() => {
    const unsubscribe = initAuth(
      (signedInUser, accessToken) => {
        setUser(signedInUser);
        setToken(accessToken);
        setNeedsAuth(false);
        setIsCheckingAuth(false);
        fetchDriveWorkspace(accessToken, signedInUser.uid);
      },
      () => {
        setUser(null);
        setToken(null);
        setNeedsAuth(true);
        setIsCheckingAuth(false);
      }
    );
    return unsubscribe;
  }, [fetchDriveWorkspace]);

  const handleLogin = async () => {
    setIsLoggingIn(true);
    setAuthNotice(null);
    try {
      const result = await googleSignIn();
      setUser(result.user);
      setToken(result.accessToken);
      setNeedsAuth(false);
      setNeedsReauth(false);
      await fetchDriveWorkspace(result.accessToken, result.user.uid);
    } catch (err) {
      console.error('Login failed:', err);
      setAuthNotice(
        'গুগল সাইন-ইন সম্পন্ন হয়নি। অনুগ্রহ করে পপ-আপ অনুমতি দিয়ে আবার চেষ্টা করুন।'
      );
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleReauth = async () => {
    try {
      const result = await googleSignIn();
      setUser(result.user);
      setToken(result.accessToken);
      setNeedsReauth(false);
      setDriveError(null);
      await fetchDriveWorkspace(result.accessToken, result.user.uid);
      showToast('গুগল ড্রাইভ পুনরায় সংযুক্ত হয়েছে।');
    } catch {
      showToast('পুনরায় সাইন-ইন ব্যর্থ হয়েছে।', true);
    }
  };

  const handleLogout = async () => {
    await logout();
    setLedger(EMPTY_LEDGER);
    setDriveFiles([]);
    setDriveLedgerFile(null);
    setHasUnsavedDriveChanges(false);
  };

  const updateLedgerState = useCallback(
    (updater: (prev: LedgerData) => LedgerData) => {
      setLedger((prev) => {
        const next = updater(prev);
        if (user) {
          saveLocalCache(user.uid, next);
        }
        return next;
      });
      setHasUnsavedDriveChanges(true);
    },
    [user, saveLocalCache]
  );

  // Product Operations
  const handleSaveProduct = async (input: {
    id?: string;
    name: string;
    unit: string;
    buyPrice: number;
    sellPrice: number;
    stock: number;
    lowStockLimit: number;
  }) => {
    const now = new Date().toISOString();
    if (input.id) {
      updateLedgerState((prev) => ({
        ...prev,
        products: prev.products.map((p) =>
          p.id === input.id
            ? {
                ...p,
                name: input.name,
                unit: input.unit,
                buyPrice: input.buyPrice,
                sellPrice: input.sellPrice,
                lowStockLimit: input.lowStockLimit,
                updatedAt: now,
              }
            : p
        ),
      }));
      showToast('প্রোডাক্ট আপডেট হয়েছে।');
    } else {
      const newProduct: Product = {
        id: 'P-' + Date.now(),
        name: input.name,
        unit: input.unit,
        buyPrice: input.buyPrice,
        sellPrice: input.sellPrice,
        stock: input.stock,
        totalImported: input.stock,
        totalExported: 0,
        lowStockLimit: input.lowStockLimit,
        updatedAt: now,
      };
      updateLedgerState((prev) => ({
        ...prev,
        products: [newProduct, ...prev.products],
      }));
      showToast('নতুন প্রোডাক্ট যোগ হয়েছে।');
    }
  };

  const handleRequestDeleteProduct = (product: Product) => {
    setPendingConfirm({
      title: 'প্রোডাক্ট মুছে ফেলুন',
      description: `আপনি কি নিশ্চিত "${product.name}" প্রোডাক্টটি তালিকা থেকে মুছে ফেলতে চান?`,
      confirmLabel: 'হ্যাঁ, মুছুন',
      variant: 'danger',
      action: () => {
        updateLedgerState((prev) => ({
          ...prev,
          products: prev.products.filter((p) => p.id !== product.id),
        }));
        showToast('প্রোডাক্ট মুছে ফেলা হয়েছে।');
      },
    });
  };

  // Transaction Operations (Import / Export with auto stock deduction)
  const handleAddTransaction = async (input: {
    type: TransactionType;
    productId: string;
    date: string;
    qty: number;
    unitPrice: number;
    paidAmount: number;
    partyName: string;
    phone: string;
    note: string;
  }): Promise<boolean> => {
    const prod = ledger.products.find((p) => p.id === input.productId);
    if (!prod) {
      showToast('প্রোডাক্ট খুঁজে পাওয়া যায়নি।', true);
      return false;
    }

    if (input.type === 'export' && input.qty > prod.stock) {
      showToast('পর্যাপ্ত স্টক নেই!', true);
      return false;
    }

    const totalAmount = Math.round(input.qty * input.unitPrice * 100) / 100;
    const dueAmount = Math.max(0, Math.round((totalAmount - input.paidAmount) * 100) / 100);
    const profit =
      input.type === 'export'
        ? Math.round((input.unitPrice - prod.buyPrice) * input.qty * 100) / 100
        : 0;

    const newTx: Transaction = {
      id: 'T-' + Date.now(),
      date: input.date,
      createdAt: new Date().toISOString(),
      type: input.type,
      productId: prod.id,
      productName: prod.name,
      unit: prod.unit,
      qty: input.qty,
      unitPrice: input.unitPrice,
      totalAmount,
      paidAmount: input.paidAmount,
      dueAmount,
      profit,
      partyName: input.partyName,
      phone: input.phone,
      note: input.note,
    };

    updateLedgerState((prev) => ({
      ...prev,
      products: prev.products.map((p) => {
        if (p.id !== prod.id) return p;
        if (input.type === 'export') {
          return {
            ...p,
            stock: Math.round((p.stock - input.qty) * 100) / 100,
            totalExported: Math.round((p.totalExported + input.qty) * 100) / 100,
            updatedAt: new Date().toISOString(),
          };
        }
        return {
          ...p,
          buyPrice: input.unitPrice > 0 ? input.unitPrice : p.buyPrice,
          stock: Math.round((p.stock + input.qty) * 100) / 100,
          totalImported: Math.round((p.totalImported + input.qty) * 100) / 100,
          updatedAt: new Date().toISOString(),
        };
      }),
      transactions: [newTx, ...prev.transactions],
    }));

    showToast(
      input.type === 'export'
        ? 'রপ্তানি সেভ হয়েছে ও স্টক থেকে অটোমেটিক মাইনাস হয়েছে!'
        : 'আমদানি সেভ হয়েছে ও স্টক যোগ হয়েছে!'
    );
    return true;
  };

  const handleRequestDeleteTransaction = (tx: Transaction) => {
    setPendingConfirm({
      title: 'লেনদেন মুছে ফেলুন',
      description: `"${tx.productName}" (${tx.qty} ${tx.unit}) লেনদেনটি মুছে ফেললে স্টক আগের অবস্থায় ফিরে যাবে। আপনি কি নিশ্চিত?`,
      confirmLabel: 'হ্যাঁ, মুছুন',
      variant: 'danger',
      action: () => {
        updateLedgerState((prev) => ({
          ...prev,
          products: prev.products.map((p) => {
            if (p.id !== tx.productId) return p;
            if (tx.type === 'export') {
              return {
                ...p,
                stock: Math.round((p.stock + tx.qty) * 100) / 100,
                totalExported: Math.max(0, Math.round((p.totalExported - tx.qty) * 100) / 100),
              };
            }
            return {
              ...p,
              stock: Math.max(0, Math.round((p.stock - tx.qty) * 100) / 100),
              totalImported: Math.max(0, Math.round((p.totalImported - tx.qty) * 100) / 100),
            };
          }),
          transactions: prev.transactions.filter((item) => item.id !== tx.id),
        }));
        showToast('লেনদেন মুছে ফেলা হয়েছে ও স্টক সমন্বয় হয়েছে।');
      },
    });
  };

  const handlePayDue = (txId: string, amount: number, note: string) => {
    const tx = ledger.transactions.find((t) => t.id === txId);
    if (!tx) return;

    updateLedgerState((prev) => ({
      ...prev,
      transactions: prev.transactions.map((t) => {
        if (t.id !== txId) return t;
        const nextPaid = Math.round((t.paidAmount + amount) * 100) / 100;
        const nextDue = Math.max(0, Math.round((t.dueAmount - amount) * 100) / 100);
        return { ...t, paidAmount: nextPaid, dueAmount: nextDue };
      }),
      duePayments: [
        {
          id: 'D-' + Date.now(),
          date: getTodayISO(),
          createdAt: new Date().toISOString(),
          transactionId: tx.id,
          transactionType: tx.type,
          partyName: tx.partyName || 'নামবিহীন',
          phone: tx.phone,
          amount,
          note,
        },
        ...prev.duePayments,
      ],
    }));
    showToast('বকেয়া হিসাব আপডেট হয়েছে।');
  };

  // Google Drive Sync / Export / Delete (with mandatory explicit user confirmation!)
  const executeSyncToDrive = async () => {
    if (!token || !user) return;
    setIsSyncingDrive(true);
    try {
      const updatedMeta = driveLedgerFile
        ? await updateLedgerInDrive(token, driveLedgerFile.id, ledger)
        : await createLedgerInDrive(token, ledger);

      const syncedLedger: LedgerData = {
        ...ledger,
        lastSyncedAt: new Date().toISOString(),
      };
      setLedger(syncedLedger);
      saveLocalCache(user.uid, syncedLedger);
      setDriveLedgerFile(updatedMeta);
      setHasUnsavedDriveChanges(false);
      const files = await listAppDriveFiles(token);
      setDriveFiles(files);
      showToast('সম্পূর্ণ হিসাব Google Drive-এ সংরক্ষিত হয়েছে!');
    } catch (err) {
      if (err instanceof DriveAuthError) {
        clearCachedToken();
        setNeedsReauth(true);
        showToast(err.message, true);
      } else {
        showToast(
          err instanceof Error ? err.message : 'Google Drive-এ সেভ করতে সমস্যা হয়েছে।',
          true
        );
      }
    } finally {
      setIsSyncingDrive(false);
    }
  };

  const handleRequestSyncDrive = () => {
    setPendingConfirm({
      title: driveLedgerFile ? 'Google Drive ফাইল আপডেট করুন' : 'Google Drive-এ নতুন ফাইল তৈরি করুন',
      description: driveLedgerFile
        ? `আপনার বর্তমান হিসাব (${ledger.products.length}টি প্রোডাক্ট ও ${ledger.transactions.length}টি লেনদেন) দিয়ে Google Drive-এর "${LEDGER_FILE_NAME}" ফাইলটি আপডেট ও প্রতিস্থাপন করা হবে। আপনি কি নিশ্চিত?`
        : `Google Drive-এ "${LEDGER_FILE_NAME}" নামে একটি নতুন হিসাব ফাইল তৈরি করে আপনার ডাটা সংরক্ষণ করা হবে। আপনি কি নিশ্চিত?`,
      confirmLabel: 'হ্যাঁ, ড্রাইভে সেভ করুন',
      variant: 'primary',
      action: executeSyncToDrive,
    });
  };

  const handleRequestExportSheetToDrive = () => {
    const fileName = `hisab_report_${getTodayISO()}`;
    setPendingConfirm({
      title: 'Google Sheet রিপোর্ট তৈরি করুন',
      description: `আপনার বর্তমান প্রোডাক্ট স্টক ও লেনদেনের রিপোর্টটি Google Drive-এ "${fileName}" নামে একটি Google Sheet হিসেবে তৈরি ও সংরক্ষণ করা হবে। আপনি কি নিশ্চিত?`,
      confirmLabel: 'রিপোর্ট তৈরি করুন',
      variant: 'primary',
      action: async () => {
        if (!token) return;
        setIsSyncingDrive(true);
        try {
          const csv = buildLedgerCSV(ledger);
          await exportCsvSheetToDrive(token, csv, fileName);
          const files = await listAppDriveFiles(token);
          setDriveFiles(files);
          showToast(`"${fileName}" Google Sheet হিসেবে ড্রাইভে সেভ হয়েছে!`);
        } catch (err) {
          if (err instanceof DriveAuthError) {
            clearCachedToken();
            setNeedsReauth(true);
            showToast(err.message, true);
          } else {
            showToast('Google Sheet তৈরি করতে সমস্যা হয়েছে।', true);
          }
        } finally {
          setIsSyncingDrive(false);
        }
      },
    });
  };

  const handleRequestDeleteDriveFile = (file: DriveFileMeta) => {
    setPendingConfirm({
      title: 'Google Drive ফাইল মুছুন',
      description: `আপনি কি নিশ্চিতভাবে Google Drive থেকে "${file.name}" ফাইলটি স্থায়ীভাবে মুছে ফেলতে চান?`,
      confirmLabel: 'হ্যাঁ, ফাইল মুছুন',
      variant: 'danger',
      action: async () => {
        if (!token) return;
        setIsSyncingDrive(true);
        try {
          await deleteDriveFile(token, file.id);
          if (driveLedgerFile?.id === file.id) {
            setDriveLedgerFile(null);
            setHasUnsavedDriveChanges(true);
          }
          const files = await listAppDriveFiles(token);
          setDriveFiles(files);
          showToast('Google Drive থেকে ফাইলটি মুছে ফেলা হয়েছে।');
        } catch (err) {
          if (err instanceof DriveAuthError) {
            clearCachedToken();
            setNeedsReauth(true);
            showToast(err.message, true);
          } else {
            showToast('ফাইল মুছতে সমস্যা হয়েছে।', true);
          }
        } finally {
          setIsSyncingDrive(false);
        }
      },
    });
  };

  const handleConfirmExecute = async () => {
    if (!pendingConfirm) return;
    setConfirmBusy(true);
    try {
      await pendingConfirm.action();
      setPendingConfirm(null);
    } finally {
      setConfirmBusy(false);
    }
  };

  if (isCheckingAuth) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="text-center">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-slate-900" />
          <p className="mt-3 text-sm font-medium text-slate-600">অ্যাকাউন্ট যাচাই করা হচ্ছে...</p>
        </div>
      </div>
    );
  }

  if (needsAuth) {
    return (
      <>
        <SignedOutLanding onSignIn={handleLogin} isSigningIn={isLoggingIn} notice={authNotice} />
        <OfflineIndicator />
      </>
    );
  }

  const navItems: { id: ActiveTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'dashboard', label: 'হোম', icon: LayoutDashboard },
    { id: 'entry', label: 'আমদানি-রপ্তানি', icon: ArrowLeftRight },
    { id: 'products', label: 'প্রোডাক্ট', icon: Package },
    { id: 'dues', label: 'বকেয়া', icon: Wallet },
    { id: 'reports', label: 'ড্রাইভ ও রিপোর্ট', icon: BarChart3 },
  ];

  return (
    <div className="min-h-screen bg-slate-50 pb-20 lg:pb-8">
      {/* Top Bar Contract: 3 zones on desktop, compact <=56px on mobile */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6">
          {/* Zone 1: Brand Title */}
          <button
            type="button"
            onClick={() => setActiveTab('dashboard')}
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
          >
            ব্যবসার হিসাব
          </button>

          {/* Zone 2: Desktop Single-Line Navigation Links */}
          <nav className="hidden lg:flex items-center gap-6">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                  activeTab === item.id
                    ? 'border-slate-900 text-slate-900 font-semibold'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={isSyncingDrive}
              onClick={handleRequestSyncDrive}
              className={`inline-flex min-h-[38px] items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                hasUnsavedDriveChanges
                  ? 'bg-emerald-600 hover:bg-emerald-700'
                  : 'bg-slate-900 hover:bg-slate-800'
              }`}
            >
              <Cloud className="h-3.5 w-3.5 shrink-0" />
              <span>{hasUnsavedDriveChanges ? 'ড্রাইভে সেভ করুন' : 'ড্রাইভ সিঙ্ক'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Secondary Sub-Bar for Account, PWA Install & Re-auth Notice */}
      <div className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-2 sm:px-6 text-xs text-slate-600">
          <div className="flex items-center gap-2 truncate">
            <span>অ্যাকাউন্ট: {user?.email || user?.displayName}</span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span className="font-num">তারিখ: {getTodayISO()}</span>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <PWAInstallButton compact />
            <button
              type="button"
              onClick={() => token && user && fetchDriveWorkspace(token, user.uid)}
              className="inline-flex items-center gap-1 font-medium text-slate-700 hover:text-slate-900 cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>ড্রাইভ রিফ্রেশ</span>
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1 font-medium text-red-600 hover:text-red-700 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>লগআউট</span>
            </button>
          </div>
        </div>
      </div>

      {/* Inline Drive Error / 401 Re-Auth Prompt */}
      {(driveError || needsReauth) && (
        <div className="mx-auto mt-4 max-w-6xl px-4 sm:px-6">
          <div className="flex flex-col justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 sm:flex-row sm:items-center">
            <p className="text-sm font-medium text-amber-900">
              {driveError || 'গুগল ড্রাইভের সাথে সংযোগ বিচ্ছিন্ন হয়েছে।'}
            </p>
            <div className="flex items-center gap-2 shrink-0">
              {needsReauth ? (
                <button
                  type="button"
                  onClick={handleReauth}
                  className="min-h-[38px] rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
                >
                  পুনরায় Google Sign-In করুন
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => token && user && fetchDriveWorkspace(token, user.uid)}
                  className="min-h-[38px] rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
                >
                  আবার চেষ্টা করুন
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        {isLoadingDrive ? (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="h-24 animate-pulse rounded-xl border border-slate-200 bg-white"
                />
              ))}
            </div>
            <div className="h-64 animate-pulse rounded-xl border border-slate-200 bg-white" />
          </div>
        ) : (
          <>
            {activeTab === 'dashboard' && (
              <DashboardView
                products={ledger.products}
                transactions={ledger.transactions}
                onGoToEntry={(t) => {
                  setEntryDefaultType(t);
                  setActiveTab('entry');
                }}
                onGoToProducts={() => setActiveTab('products')}
              />
            )}

            {activeTab === 'entry' && (
              <TradeEntryView
                products={ledger.products}
                initialType={entryDefaultType}
                onAddTransaction={handleAddTransaction}
                onGoToProducts={() => setActiveTab('products')}
              />
            )}

            {activeTab === 'products' && (
              <ProductsView
                products={ledger.products}
                onSaveProduct={handleSaveProduct}
                onRequestDeleteProduct={handleRequestDeleteProduct}
              />
            )}

            {activeTab === 'dues' && (
              <DuesView
                transactions={ledger.transactions}
                duePayments={ledger.duePayments}
                onPayDue={handlePayDue}
              />
            )}

            {activeTab === 'reports' && (
              <ReportsAndDriveView
                ledger={ledger}
                driveFiles={driveFiles}
                driveLedgerFile={driveLedgerFile}
                hasUnsavedDriveChanges={hasUnsavedDriveChanges}
                isSyncingDrive={isSyncingDrive}
                onRequestSyncDrive={handleRequestSyncDrive}
                onRequestExportSheetToDrive={handleRequestExportSheetToDrive}
                onRequestDeleteDriveFile={handleRequestDeleteDriveFile}
                onRefreshDriveFiles={() => token && user && fetchDriveWorkspace(token, user.uid)}
                onRequestDeleteTransaction={handleRequestDeleteTransaction}
              />
            )}
          </>
        )}
      </main>

      {/* Mobile Bottom Navigation Bar (<= 15% viewport height with top bar) */}
      <nav
        className="fixed bottom-0 left-0 right-0 z-40 grid h-16 grid-cols-5 border-t border-slate-200 bg-white/95 backdrop-blur-md lg:hidden"
        aria-label="প্রধান নেভিগেশন"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium cursor-pointer ${
                active ? 'text-emerald-700 font-semibold' : 'text-slate-500'
              }`}
            >
              <Icon className="h-5 w-5" />
              <span className="truncate max-w-full px-1">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Toast Feedback */}
      {toast && (
        <div
          className={`fixed top-16 right-4 z-50 max-w-sm rounded-xl px-4 py-3 text-sm font-semibold text-white shadow-lg ${
            toast.isError ? 'bg-red-600' : 'bg-slate-900'
          }`}
          role="status"
        >
          {toast.msg}
        </div>
      )}

      {/* Explicit Confirmation Dialog for Drive Mutations & Deletions */}
      <ConfirmDialog
        open={!!pendingConfirm}
        title={pendingConfirm?.title || ''}
        description={pendingConfirm?.description || ''}
        confirmLabel={pendingConfirm?.confirmLabel}
        variant={pendingConfirm?.variant}
        busy={confirmBusy}
        onConfirm={handleConfirmExecute}
        onCancel={() => !confirmBusy && setPendingConfirm(null)}
      />

      <OfflineIndicator />
    </div>
  );
}
