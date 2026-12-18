import React, { useEffect, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, Check } from 'lucide-react';
import { Product, TransactionType } from '../types/ledger';
import { formatBDT, formatQty, getTodayISO } from '../lib/ledgerUtils';

interface TradeEntryViewProps {
  products: Product[];
  initialType?: TransactionType;
  onAddTransaction: (input: {
    type: TransactionType;
    productId: string;
    date: string;
    qty: number;
    unitPrice: number;
    paidAmount: number;
    partyName: string;
    phone: string;
    note: string;
  }) => Promise<boolean>;
  onGoToProducts: () => void;
}

export const TradeEntryView: React.FC<TradeEntryViewProps> = ({
  products,
  initialType = 'export',
  onAddTransaction,
  onGoToProducts,
}) => {
  const [type, setType] = useState<TransactionType>(initialType);
  const [productId, setProductId] = useState<string>(products[0]?.id || '');
  const [date, setDate] = useState<string>(getTodayISO());
  const [qty, setQty] = useState<string>('');
  const [unitPrice, setUnitPrice] = useState<string>('');
  const [paidAmount, setPaidAmount] = useState<string>('');
  const [autoFillPaid, setAutoFillPaid] = useState<boolean>(true);
  const [partyName, setPartyName] = useState<string>('');
  const [phone, setPhone] = useState<string>('');
  const [note, setNote] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState<boolean>(false);

  useEffect(() => {
    setType(initialType);
  }, [initialType]);

  useEffect(() => {
    if (!productId && products.length > 0) {
      setProductId(products[0].id);
    } else if (productId && !products.some((p) => p.id === productId)) {
      setProductId(products[0]?.id || '');
    }
  }, [products, productId]);

  const selectedProduct = products.find((p) => p.id === productId) || null;

  useEffect(() => {
    if (selectedProduct) {
      const defaultPrice = type === 'export' ? selectedProduct.sellPrice : selectedProduct.buyPrice;
      setUnitPrice(String(defaultPrice));
    }
  }, [productId, type, selectedProduct?.id]);

  const parsedQty = parseFloat(qty) || 0;
  const parsedPrice = parseFloat(unitPrice) || 0;
  const totalAmount = Math.round(parsedQty * parsedPrice * 100) / 100;

  useEffect(() => {
    if (autoFillPaid) {
      setPaidAmount(totalAmount > 0 ? String(totalAmount) : '');
    }
  }, [totalAmount, autoFillPaid]);

  const parsedPaid = parseFloat(paidAmount) || 0;
  const dueAmount = Math.max(0, Math.round((totalAmount - parsedPaid) * 100) / 100);
  const currentStock = selectedProduct?.stock ?? 0;
  const afterStock =
    type === 'export'
      ? Math.round((currentStock - parsedQty) * 100) / 100
      : Math.round((currentStock + parsedQty) * 100) / 100;
  const estimatedProfit =
    selectedProduct && type === 'export'
      ? Math.round((parsedPrice - selectedProduct.buyPrice) * parsedQty * 100) / 100
      : 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!selectedProduct) {
      setError('প্রথমে একটি প্রোডাক্ট সিলেক্ট করুন।');
      return;
    }
    if (parsedQty <= 0) {
      setError('সঠিক পরিমাণ লিখুন (০ এর বেশি)।');
      return;
    }
    if (type === 'export' && parsedQty > selectedProduct.stock) {
      setError(
        `পর্যাপ্ত স্টক নেই! বর্তমান স্টক আছে ${formatQty(selectedProduct.stock)} ${selectedProduct.unit}।`
      );
      return;
    }
    if (parsedPrice < 0) {
      setError('সঠিক একক দর লিখুন।');
      return;
    }
    if (parsedPaid < 0 || parsedPaid > totalAmount) {
      setError('নগদ জমা ০ থেকে মোট টাকার মধ্যে হতে হবে।');
      return;
    }
    if (dueAmount > 0 && !partyName.trim()) {
      setError(
        type === 'export'
          ? 'বকেয়া থাকলে ক্রেতার নাম লেখা আবশ্যক।'
          : 'বকেয়া থাকলে মহাজনের নাম লেখা আবশ্যক।'
      );
      return;
    }

    setSubmitting(true);
    try {
      const ok = await onAddTransaction({
        type,
        productId: selectedProduct.id,
        date,
        qty: parsedQty,
        unitPrice: parsedPrice,
        paidAmount: parsedPaid,
        partyName: partyName.trim(),
        phone: phone.trim(),
        note: note.trim(),
      });
      if (ok) {
        setQty('');
        setPaidAmount('');
        setAutoFillPaid(true);
        setPartyName('');
        setPhone('');
        setNote('');
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (products.length === 0) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
        <h2 className="text-lg font-bold text-slate-900">আগে প্রোডাক্ট যোগ করুন</h2>
        <p className="mt-1.5 text-sm text-slate-600">
          আমদানি বা রপ্তানির হিসাব তোলার আগে প্রোডাক্ট লিস্টে অন্তত একটি পণ্য যোগ করতে হবে।
        </p>
        <button
          type="button"
          onClick={onGoToProducts}
          className="mt-4 min-h-[44px] rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 cursor-pointer"
        >
          প্রোডাক্ট পেজে যান
        </button>
      </div>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <div className="lg:col-span-7">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="text-lg font-bold text-slate-900">আমদানি ও রপ্তানি এন্ট্রি</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            রপ্তানি (বিক্রি) সেভ করলে আমদানি স্টক থেকে অটোমেটিক মাইনাস হবে
          </p>

          <div className="mt-4 grid grid-cols-2 gap-2 rounded-lg border border-slate-200 bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => {
                setType('export');
                setError(null);
              }}
              className={`flex min-h-[44px] items-center justify-center gap-2 rounded-md text-sm font-semibold transition-colors cursor-pointer ${
                type === 'export'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-700 hover:text-slate-900'
              }`}
            >
              <ArrowUpRight className="h-4 w-4" />
              <span>রপ্তানি (বিক্রি)</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setType('import');
                setError(null);
              }}
              className={`flex min-h-[44px] items-center justify-center gap-2 rounded-md text-sm font-semibold transition-colors cursor-pointer ${
                type === 'import'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-700 hover:text-slate-900'
              }`}
            >
              <ArrowDownLeft className="h-4 w-4" />
              <span>আমদানি (কেনা)</span>
            </button>
          </div>

          {error && (
            <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            <div>
              <label className="block text-sm font-semibold text-slate-700">
                প্রোডাক্ট সিলেক্ট করুন *
              </label>
              <select
                value={productId}
                onChange={(e) => setProductId(e.target.value)}
                required
                className="mt-1.5 w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} (বর্তমান স্টক: {formatQty(p.stock)} {p.unit})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-semibold text-slate-700">তারিখ *</label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  required
                  className="mt-1.5 w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-num text-slate-900 focus:border-slate-900 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700">
                  পরিমাণ ({selectedProduct?.unit || 'একক'}) *
                </label>
                <input
                  type="number"
                  step="any"
                  min="0.01"
                  value={qty}
                  onChange={(e) => setQty(e.target.value)}
                  placeholder="যেমন: 10"
                  required
                  className="mt-1.5 w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-num text-slate-900 focus:border-slate-900 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-semibold text-slate-700">
                  {type === 'export' ? 'বিক্রয় দর (প্রতি একক)' : 'কেনা দর (প্রতি একক)'} *
                </label>
                <input
                  type="number"
                  step="any"
                  min="0"
                  value={unitPrice}
                  onChange={(e) => setUnitPrice(e.target.value)}
                  required
                  className="mt-1.5 w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-num text-slate-900 focus:border-slate-900 focus:outline-none"
                />
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label className="block text-sm font-semibold text-slate-700">নগদ জমা (৳) *</label>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setAutoFillPaid(true);
                        setPaidAmount(String(totalAmount));
                      }}
                      className="rounded border border-slate-300 px-2 py-0.5 text-[11px] font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      পুরো নগদ
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAutoFillPaid(false);
                        setPaidAmount('0');
                      }}
                      className="rounded border border-slate-300 px-2 py-0.5 text-[11px] font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      পুরো বাকি
                    </button>
                  </div>
                </div>
                <input
                  type="number"
                  step="any"
                  min="0"
                  value={paidAmount}
                  onChange={(e) => {
                    setAutoFillPaid(false);
                    setPaidAmount(e.target.value);
                  }}
                  required
                  className="mt-1.5 w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-num text-slate-900 focus:border-slate-900 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-semibold text-slate-700">
                  {type === 'export' ? 'ক্রেতার নাম' : 'মহাজনের নাম'}{' '}
                  {dueAmount > 0 ? '(আবশ্যক)' : '(ঐচ্ছিক)'}
                </label>
                <input
                  type="text"
                  value={partyName}
                  onChange={(e) => setPartyName(e.target.value)}
                  placeholder="নাম লিখুন"
                  className="mt-1.5 w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700">মোবাইল নম্বর</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="017..."
                  className="mt-1.5 w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-num text-slate-900 focus:border-slate-900 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700">মন্তব্য (ঐচ্ছিক)</label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="চালান নম্বর বা বিশেষ নোট"
                className="mt-1.5 w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className={`flex w-full min-h-[48px] items-center justify-center gap-2 rounded-lg px-4 py-3 text-sm font-bold text-white transition-colors cursor-pointer disabled:opacity-60 ${
                type === 'export'
                  ? 'bg-emerald-600 hover:bg-emerald-700'
                  : 'bg-slate-900 hover:bg-slate-800'
              }`}
            >
              <Check className="h-4 w-4" />
              <span>
                {type === 'export'
                  ? 'রপ্তানি (বিক্রি) সেভ করুন ও স্টক কমান'
                  : 'আমদানি (কেনা) সেভ করুন ও স্টক বাড়ান'}
              </span>
            </button>
          </form>
        </div>
      </div>

      {/* Live Automatic Calculation Preview */}
      <div className="lg:col-span-5">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h3 className="text-base font-bold text-slate-900">লাইভ হিসাব প্রিভিউ</h3>
          <p className="mt-0.5 text-xs text-slate-500">
            সেভ করার আগেই স্টক, মোট টাকা ও লাভের হিসাব দেখে নিন
          </p>

          <dl className="mt-4 divide-y divide-slate-100 text-sm">
            <div className="flex items-center justify-between py-2.5">
              <dt className="text-slate-600">নির্বাচিত প্রোডাক্ট</dt>
              <dd className="font-semibold text-slate-900">{selectedProduct?.name || '—'}</dd>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <dt className="text-slate-600">বর্তমান আমদানি স্টক</dt>
              <dd className="font-num font-semibold text-slate-900">
                {formatQty(currentStock)} {selectedProduct?.unit}
              </dd>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <dt className="text-slate-600">
                {type === 'export' ? 'রপ্তানির পর বাকি স্টক' : 'আমদানির পর মোট স্টক'}
              </dt>
              <dd
                className={`font-num font-bold ${
                  afterStock < 0 ? 'text-red-600' : 'text-emerald-700'
                }`}
              >
                {formatQty(afterStock)} {selectedProduct?.unit}
              </dd>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <dt className="text-slate-600">মোট হিসাব</dt>
              <dd className="font-num text-base font-bold text-slate-900">
                {formatBDT(totalAmount)}
              </dd>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <dt className="text-slate-600">নগদ জমা</dt>
              <dd className="font-num font-semibold text-slate-900">{formatBDT(parsedPaid)}</dd>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <dt className="text-slate-600">বকেয়া থাকবে</dt>
              <dd
                className={`font-num font-bold ${
                  dueAmount > 0 ? 'text-red-600' : 'text-slate-500'
                }`}
              >
                {formatBDT(dueAmount)}
              </dd>
            </div>
            {type === 'export' && (
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-slate-600">সম্ভাব্য লাভ</dt>
                <dd
                  className={`font-num font-bold ${
                    estimatedProfit >= 0 ? 'text-emerald-700' : 'text-red-600'
                  }`}
                >
                  {formatBDT(estimatedProfit)}
                </dd>
              </div>
            )}
          </dl>
        </div>
      </div>
    </div>
  );
};
