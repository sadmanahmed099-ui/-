import { LedgerData, PeriodFilter, Product, Transaction } from '../types/ledger';

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatBDT(amount: number): string {
  const val = Number(amount || 0);
  return '৳ ' + val.toLocaleString('en-IN', { maximumFractionDigits: 2 });
}

export function formatQty(qty: number): string {
  return Number(qty || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });
}

export function isDateInPeriod(dateStr: string, period: PeriodFilter, referenceToday?: string): boolean {
  if (period === 'all') return true;
  const today = referenceToday || getTodayISO();
  if (!dateStr) return false;
  if (period === 'today') return dateStr === today;
  if (period === 'month') return dateStr.slice(0, 7) === today.slice(0, 7);
  if (period === 'week') {
    const d1 = new Date(today + 'T00:00:00');
    const d2 = new Date(dateStr + 'T00:00:00');
    const diffDays = (d1.getTime() - d2.getTime()) / (1000 * 60 * 60 * 24);
    return diffDays >= 0 && diffDays < 7;
  }
  return true;
}

export function computeSummary(products: Product[], transactions: Transaction[], period: PeriodFilter) {
  const today = getTodayISO();
  const filteredTx = transactions.filter((t) => isDateInPeriod(t.date, period, today));

  let exportTotal = 0;
  let exportCount = 0;
  let exportUnits = 0;
  let importTotal = 0;
  let importCount = 0;
  let importUnits = 0;
  let profitTotal = 0;
  let cashCollected = 0;

  for (const t of filteredTx) {
    if (t.type === 'export') {
      exportTotal += t.totalAmount;
      exportCount += 1;
      exportUnits += t.qty;
      profitTotal += t.profit;
      cashCollected += t.paidAmount;
    } else {
      importTotal += t.totalAmount;
      importCount += 1;
      importUnits += t.qty;
    }
  }

  let stockBuyValue = 0;
  let stockSellValue = 0;
  let lowStockCount = 0;
  for (const p of products) {
    stockBuyValue += p.stock * p.buyPrice;
    stockSellValue += p.stock * p.sellPrice;
    if (p.stock <= p.lowStockLimit) {
      lowStockCount += 1;
    }
  }

  let customerDue = 0;
  let supplierDue = 0;
  for (const t of transactions) {
    if (t.dueAmount > 0) {
      if (t.type === 'export') customerDue += t.dueAmount;
      else supplierDue += t.dueAmount;
    }
  }

  return {
    exportTotal,
    exportCount,
    exportUnits,
    importTotal,
    importCount,
    importUnits,
    profitTotal,
    cashCollected,
    stockBuyValue,
    stockSellValue,
    lowStockCount,
    customerDue,
    supplierDue,
    filteredTx,
  };
}

function csvCell(v: string | number): string {
  const s = String(v ?? '').replace(/"/g, '""');
  return `"${s}"`;
}

export function buildLedgerCSV(ledger: LedgerData): string {
  const lines: string[] = [];
  lines.push(['ধরন', 'তারিখ', 'প্রোডাক্টের নাম', 'একক', 'পরিমাণ', 'একক দর', 'মোট টাকা', 'নগদ জমা', 'বকেয়া', 'লাভ', 'ক্রেতা/মহাজন', 'মোবাইল', 'মন্তব্য'].map(csvCell).join(','));

  for (const t of ledger.transactions) {
    lines.push([
      t.type === 'export' ? 'রপ্তানি (বিক্রি)' : 'আমদানি (কেনা)',
      t.date,
      t.productName,
      t.unit,
      t.qty,
      t.unitPrice,
      t.totalAmount,
      t.paidAmount,
      t.dueAmount,
      t.profit,
      t.partyName,
      t.phone,
      t.note,
    ].map(csvCell).join(','));
  }

  lines.push('');
  lines.push(['প্রোডাক্ট তালিকা', 'একক', 'কেনা দর', 'বিক্রয় দর', 'মোট আমদানি', 'মোট রপ্তানি', 'বর্তমান স্টক', 'স্টক মূল্য'].map(csvCell).join(','));
  for (const p of ledger.products) {
    lines.push([
      p.name,
      p.unit,
      p.buyPrice,
      p.sellPrice,
      p.totalImported,
      p.totalExported,
      p.stock,
      p.stock * p.buyPrice,
    ].map(csvCell).join(','));
  }

  return '\uFEFF' + lines.join('\r\n');
}
