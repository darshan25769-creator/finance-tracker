import type { Transaction } from '../types';
import api from './api';
import { MOCK_TRANSACTIONS } from '../utils/mockData';

const USE_MOCK = !import.meta.env.VITE_API_URL;

let mockStore = structuredClone(MOCK_TRANSACTIONS);

export interface TransactionFilters {
  month?: string;
  type?: string;
  category?: string;
}

export interface MonthlySummary {
  month: string;
  totalIncome: number;
  totalExpense: number;
  net: number;
  byCategory: Record<string, number>;
  regretTotal: number;
  impulseCount: number;
}

export async function getTransactions(filters?: TransactionFilters): Promise<Transaction[]> {
  if (USE_MOCK) {
    let txs = structuredClone(mockStore);
    if (filters?.month) txs = txs.filter((t) => t.date.startsWith(filters.month!));
    if (filters?.type) txs = txs.filter((t) => t.type === filters.type);
    if (filters?.category) txs = txs.filter((t) => t.category === filters.category);
    return txs.sort((a, b) => `${b.date}T${b.time}`.localeCompare(`${a.date}T${a.time}`));
  }
  const params = filters ?? {};
  const { data } = await api.get<Transaction[]>('/transactions', { params });
  return data;
}

export async function getTransactionById(id: string): Promise<Transaction> {
  if (USE_MOCK) {
    const tx = mockStore.find((t) => t.id === id);
    if (!tx) throw new Error(`Transaction ${id} not found`);
    return structuredClone(tx);
  }
  const { data } = await api.get<Transaction>(`/transactions/${id}`);
  return data;
}

export async function addTransaction(txData: Omit<Transaction, 'id'>): Promise<Transaction> {
  if (USE_MOCK) {
    const newTx: Transaction = { ...txData, id: crypto.randomUUID() };
    mockStore.unshift(newTx);
    return structuredClone(newTx);
  }
  const { data } = await api.post<Transaction>('/transactions', txData);
  return data;
}

export async function updateTransaction(
  id: string,
  txData: Partial<Transaction>
): Promise<Transaction> {
  if (USE_MOCK) {
    const idx = mockStore.findIndex((t) => t.id === id);
    if (idx === -1) throw new Error(`Transaction ${id} not found`);
    mockStore[idx] = { ...mockStore[idx], ...txData };
    return structuredClone(mockStore[idx]);
  }
  const { data } = await api.patch<Transaction>(`/transactions/${id}`, txData);
  return data;
}

export async function deleteTransaction(id: string): Promise<void> {
  if (USE_MOCK) {
    mockStore = mockStore.filter((t) => t.id !== id);
    return;
  }
  await api.delete(`/transactions/${id}`);
}

export async function getRunningBalance(): Promise<number> {
  if (USE_MOCK) {
    return mockStore.reduce(
      (sum, t) => (t.type === 'income' ? sum + t.amount : sum - t.amount),
      0
    );
  }
  const { data } = await api.get<{ balance: number }>('/transactions/balance');
  return data.balance;
}

export async function getMonthlySummary(month: string): Promise<MonthlySummary> {
  if (USE_MOCK) {
    const txs = mockStore.filter((t) => t.date.startsWith(month));
    const totalIncome = txs.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
    const totalExpense = txs.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
    const byCategory: Record<string, number> = {};
    txs
      .filter((t) => t.type === 'expense')
      .forEach((t) => {
        byCategory[t.category] = (byCategory[t.category] || 0) + t.amount;
      });
    const regretTotal = txs
      .filter((t) => t.regret)
      .reduce((s, t) => s + t.amount, 0);
    const impulseCount = txs.filter((t) => t.reason === 'Impulse').length;
    return { month, totalIncome, totalExpense, net: totalIncome - totalExpense, byCategory, regretTotal, impulseCount };
  }
  const { data } = await api.get<MonthlySummary>(`/transactions/summary/${month}`);
  return data;
}
