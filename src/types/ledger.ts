export type TransactionType = 'import' | 'export';

export type PeriodFilter = 'today' | 'week' | 'month' | 'all';

export interface Product {
  id: string;
  name: string;
  unit: string;
  buyPrice: number;
  sellPrice: number;
  stock: number;
  totalImported: number;
  totalExported: number;
  lowStockLimit: number;
  updatedAt: string;
}

export interface Transaction {
  id: string;
  date: string; // YYYY-MM-DD
  createdAt: string;
  type: TransactionType;
  productId: string;
  productName: string;
  unit: string;
  qty: number;
  unitPrice: number;
  totalAmount: number;
  paidAmount: number;
  dueAmount: number;
  profit: number; // positive/negative profit on export; 0 on import
  partyName: string;
  phone: string;
  note: string;
}

export interface DuePayment {
  id: string;
  date: string;
  createdAt: string;
  transactionId: string;
  transactionType: TransactionType;
  partyName: string;
  phone: string;
  amount: number;
  note: string;
}

export interface LedgerData {
  shopName: string;
  products: Product[];
  transactions: Transaction[];
  duePayments: DuePayment[];
  lastSyncedAt: string | null;
}

export interface DriveFileMeta {
  id: string;
  name: string;
  modifiedTime?: string;
  webViewLink?: string;
}
