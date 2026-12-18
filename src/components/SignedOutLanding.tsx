import React from 'react';
import { ArrowDownUp, CalendarDays, Cloud, Package, ShieldCheck, Wallet } from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';

interface SignedOutLandingProps {
  onSignIn: () => void;
  isSigningIn: boolean;
  notice: string | null;
}

export const SignedOutLanding: React.FC<SignedOutLandingProps> = ({
  onSignIn,
  isSigningIn,
  notice,
}) => {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-2.5">
            <img src="/icon.svg" alt="ব্যবসার হিসাব লোগো" className="h-8 w-8 rounded-lg" />
            <span className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap">
              ব্যবসার হিসাব
            </span>
          </div>
          <PWAInstallButton compact />
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-1 items-center px-4 py-10 sm:px-6">
        <div className="grid w-full gap-8 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-7 space-y-5">
            <p className="text-xs font-semibold tracking-wide text-emerald-700">
              দোকান ও ব্যবসার ডিজিটাল খাতা · Google Drive সংযুক্ত
            </p>
            <h1 className="text-3xl font-bold leading-tight text-slate-900 sm:text-4xl text-balance">
              আমদানি, রপ্তানি, অটোমেটিক স্টক ও দৈনিক-মাসিক হিসাব এখন আপনার Google Drive-এ
            </h1>
            <p className="max-w-xl text-base leading-relaxed text-slate-600">
              পণ্যের তালিকা লিখে রাখুন, প্রতিদিনের কেনা (আমদানি) ও বিক্রি (রপ্তানি) তুলুন। বিক্রি
              করার সাথে সাথে স্টক থেকে পরিমাণ অটোমেটিক কমে যাবে এবং লাভ-ক্ষতি ও বকেয়ার সম্পূর্ণ
              হিসাব বের হয়ে যাবে।
            </p>

            <div className="grid gap-3 pt-2 sm:grid-cols-2">
              <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-3.5">
                <Package className="mt-0.5 h-5 w-5 shrink-0 text-slate-700" />
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">প্রোডাক্ট ও অটো-স্টক</h2>
                  <p className="mt-0.5 text-xs text-slate-600">
                    রপ্তানি বা বিক্রি এন্ট্রি দিলেই আমদানির স্টক থেকে অটোমেটিক মাইনাস হবে।
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-3.5">
                <CalendarDays className="mt-0.5 h-5 w-5 shrink-0 text-slate-700" />
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">দৈনিক, সাপ্তাহিক ও মাসিক</h2>
                  <p className="mt-0.5 text-xs text-slate-600">
                    এক ক্লিকেই আজকের, ৭ দিনের, চলতি মাসের এবং সর্বমোট হিসাব ও লাভ দেখুন।
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-3.5">
                <Wallet className="mt-0.5 h-5 w-5 shrink-0 text-slate-700" />
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">ক্রেতা ও মহাজনের বকেয়া</h2>
                  <p className="mt-0.5 text-xs text-slate-600">
                    কার কাছে কত বাকি ও মহাজনের কত দেনা তা আলাদাভাবে হিসাব ও আদায় করুন।
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-3.5">
                <Cloud className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">Google Drive ব্যাকআপ</h2>
                  <p className="mt-0.5 text-xs text-slate-600">
                    হিসাবের মূল ফাইল ও Google Sheet রিপোর্ট সরাসরি আপনার ড্রাইভে সেভ থাকবে।
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                <span>আপনার নিজস্ব Google Drive-এ সুরক্ষিত সংরক্ষণ</span>
              </div>

              <h2 className="mt-3 text-xl font-bold text-slate-900">
                শুরু করতে গুগল অ্যাকাউন্ট সংযুক্ত করুন
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                সাইন-ইন করলে অ্যাপটি কেবল আপনার অনুমতিক্রমে তৈরি করা হিসাবের ফাইল
                (<span className="font-mono text-xs">byabshar_hisab_ledger.json</span>) পড়তে ও
                আপডেট করতে Google Drive ব্যবহার করবে। আপনার ড্রাইভের অন্য কোনো ফাইলে প্রবেশ করবে না।
              </p>

              {notice && (
                <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                  {notice}
                </div>
              )}

              <div className="mt-6">
                <button
                  type="button"
                  onClick={onSignIn}
                  disabled={isSigningIn}
                  className="gsi-material-button w-full"
                >
                  <div className="gsi-material-button-content-wrapper">
                    <div className="gsi-material-button-icon">
                      <svg
                        version="1.1"
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 48 48"
                        style={{ display: 'block' }}
                      >
                        <path
                          fill="#EA4335"
                          d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                        />
                        <path
                          fill="#4285F4"
                          d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                        />
                        <path
                          fill="#FBBC05"
                          d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                        />
                        <path
                          fill="#34A853"
                          d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                        />
                        <path fill="none" d="M0 0h48v48H0z" />
                      </svg>
                    </div>
                    <span>{isSigningIn ? 'সাইন-ইন হচ্ছে...' : 'Sign in with Google'}</span>
                  </div>
                </button>
              </div>

              <div className="mt-5 flex items-center gap-2 border-t border-slate-100 pt-4 text-xs text-slate-500">
                <ArrowDownUp className="h-4 w-4 shrink-0 text-slate-400" />
                <span>অ্যান্ড্রয়েড ফোনে ইনস্টলযোগ্য অ্যাপ (PWA) ও APK হিসেবে ব্যবহার উপযোগী।</span>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
