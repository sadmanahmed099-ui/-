import React, { useState } from 'react';
import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { Product } from '../types/ledger';
import { formatBDT, formatQty } from '../lib/ledgerUtils';

interface ProductsViewProps {
  products: Product[];
  onSaveProduct: (input: {
    id?: string;
    name: string;
    unit: string;
    buyPrice: number;
    sellPrice: number;
    stock: number;
    lowStockLimit: number;
  }) => Promise<void>;
  onRequestDeleteProduct: (product: Product) => void;
}

const UNITS = ['পিস', 'কেজি', 'বস্তা', 'লিটার', 'কার্টন', 'ডজন', 'প্যাকেট', 'মিটার'];

export const ProductsView: React.FC<ProductsViewProps> = ({
  products,
  onSaveProduct,
  onRequestDeleteProduct,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [unit, setUnit] = useState('পিস');
  const [buyPrice, setBuyPrice] = useState('0');
  const [sellPrice, setSellPrice] = useState('0');
  const [stock, setStock] = useState('0');
  const [lowStockLimit, setLowStockLimit] = useState('5');
  const [search, setSearch] = useState('');
  const [error, setError] = useState<string | null>(null);

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setUnit('পিস');
    setBuyPrice('0');
    setSellPrice('0');
    setStock('0');
    setLowStockLimit('5');
    setError(null);
  };

  const handleEdit = (p: Product) => {
    setEditingId(p.id);
    setName(p.name);
    setUnit(p.unit);
    setBuyPrice(String(p.buyPrice));
    setSellPrice(String(p.sellPrice));
    setStock(String(p.stock));
    setLowStockLimit(String(p.lowStockLimit));
    setError(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!name.trim()) {
      setError('প্রোডাক্টের নাম লিখুন।');
      return;
    }
    await onSaveProduct({
      id: editingId || undefined,
      name: name.trim(),
      unit,
      buyPrice: Math.max(0, parseFloat(buyPrice) || 0),
      sellPrice: Math.max(0, parseFloat(sellPrice) || 0),
      stock: Math.max(0, parseFloat(stock) || 0),
      lowStockLimit: Math.max(0, parseFloat(lowStockLimit) || 0),
    });
    resetForm();
  };

  const filtered = products.filter((p) =>
    p.name.toLowerCase().includes(search.trim().toLowerCase())
  );

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <div className="lg:col-span-5">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="text-lg font-bold text-slate-900">
            {editingId ? 'প্রোডাক্ট তথ্য পরিবর্তন করুন' : 'নতুন প্রোডাক্ট যোগ করুন'}
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            আপনার দোকানের সব পণ্যের নাম, একক ও দাম এখানে লিস্ট করুন
          </p>

          {error && (
            <div className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
            <div>
              <label className="block text-sm font-semibold text-slate-700">প্রোডাক্টের নাম *</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="যেমন: মিনিকেট চাল / সয়াবিন তেল"
                required
                className="mt-1 w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-semibold text-slate-700">একক (Unit)</label>
                <select
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  className="mt-1 w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                >
                  {UNITS.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700">
                  {editingId ? 'বর্তমান স্টক' : 'প্রাথমিক স্টক'}
                </label>
                <input
                  type="number"
                  step="any"
                  min="0"
                  value={stock}
                  onChange={(e) => setStock(e.target.value)}
                  disabled={!!editingId}
                  className="mt-1 w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-num text-slate-900 disabled:bg-slate-100 focus:border-slate-900 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-semibold text-slate-700">কেনা দর (৳)</label>
                <input
                  type="number"
                  step="any"
                  min="0"
                  value={buyPrice}
                  onChange={(e) => setBuyPrice(e.target.value)}
                  required
                  className="mt-1 w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-num text-slate-900 focus:border-slate-900 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700">বিক্রয় দর (৳)</label>
                <input
                  type="number"
                  step="any"
                  min="0"
                  value={sellPrice}
                  onChange={(e) => setSellPrice(e.target.value)}
                  required
                  className="mt-1 w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-num text-slate-900 focus:border-slate-900 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700">
                কম স্টক সতর্কতা সীমা
              </label>
              <input
                type="number"
                step="any"
                min="0"
                value={lowStockLimit}
                onChange={(e) => setLowStockLimit(e.target.value)}
                className="mt-1 w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-num text-slate-900 focus:border-slate-900 focus:outline-none"
              />
            </div>

            <div className="flex gap-2.5 pt-1">
              <button
                type="submit"
                className="flex flex-1 min-h-[44px] items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                <span>{editingId ? 'আপডেট করুন' : 'প্রোডাক্ট সেভ করুন'}</span>
              </button>
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="min-h-[44px] rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  বাতিল
                </button>
              )}
            </div>
          </form>
        </div>
      </div>

      <div className="lg:col-span-7">
        <div className="rounded-xl border border-slate-200 bg-white">
          <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                প্রোডাক্ট তালিকা ({formatQty(products.length)})
              </h3>
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="প্রোডাক্ট খুঁজুন..."
                className="w-full min-h-[40px] rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
              />
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="px-4 py-10 text-center text-sm text-slate-500">
              {products.length === 0
                ? 'এখনো কোনো প্রোডাক্ট যোগ করা হয়নি।'
                : 'খুঁজে পাওয়া যায়নি। অন্য নাম লিখে চেষ্টা করুন।'}
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {filtered.map((p) => {
                const isLow = p.stock <= p.lowStockLimit;
                return (
                  <div
                    key={p.id}
                    className="flex flex-col justify-between gap-3 px-4 py-3.5 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-slate-900">{p.name}</span>
                        <span className="text-xs text-slate-400">·</span>
                        <span
                          className={`font-num text-xs font-semibold ${
                            isLow ? 'text-red-600' : 'text-emerald-700'
                          }`}
                        >
                          স্টক: {formatQty(p.stock)} {p.unit}
                        </span>
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 font-num">
                        <span>কেনা: {formatBDT(p.buyPrice)}</span>
                        <span aria-hidden="true">·</span>
                        <span>বিক্রি: {formatBDT(p.sellPrice)}</span>
                        <span aria-hidden="true">·</span>
                        <span>মোট আমদানি: {formatQty(p.totalImported)}</span>
                        <span aria-hidden="true">·</span>
                        <span>মোট রপ্তানি: {formatQty(p.totalExported)}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleEdit(p)}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        <span>এডিট</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onRequestDeleteProduct(p)}
                        className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg border border-red-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 cursor-pointer"
                        aria-label={`${p.name} মুছুন`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
