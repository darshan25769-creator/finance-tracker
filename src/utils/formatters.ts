import type { Transaction, Settings, HealthScore } from '../types';

export function formatINR(amount: number): string {
  if (isNaN(amount) || amount === null || amount === undefined) return '₹0';
  return '₹' + Math.abs(amount).toLocaleString('en-IN', { maximumFractionDigits: 0 });
}

export function formatDate(dateStr: string): string {
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function formatTime(timeStr: string): string {
  const [h, m] = timeStr.split(':').map(Number);
  const ampm = h >= 12 ? 'PM' : 'AM';
  const hour = h % 12 || 12;
  return `${hour}:${String(m).padStart(2, '0')} ${ampm}`;
}

export function getMonthYear(dateStr: string): string {
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
}

function getSpendingByCategory(transactions: Transaction[]): Record<string, number> {
  const out: Record<string, number> = {};
  transactions
    .filter((t) => t.type === 'expense')
    .forEach((t) => {
      out[t.category] = (out[t.category] || 0) + t.amount;
    });
  return out;
}

export function calculateHealthScore(
  transactions: Transaction[],
  settings: Settings
): HealthScore {
  const now = new Date();
  const daysElapsed = Math.max(1, now.getDate());

  const thisMonth = transactions.filter((t) => {
    const d = new Date(t.date + 'T00:00:00');
    return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
  });

  const totalIncome = thisMonth
    .filter((t) => t.type === 'income')
    .reduce((s, t) => s + t.amount, 0);
  const totalExpense = thisMonth
    .filter((t) => t.type === 'expense')
    .reduce((s, t) => s + t.amount, 0);
  const savings = totalIncome - totalExpense;
  const rate = totalIncome > 0 ? savings / totalIncome : 0;

  // Pillar 1 — Savings Rate (max 30)
  const savingsRate = rate >= 0.2 ? 30 : rate >= 0.1 ? 20 : rate >= 0 ? 10 : 0;

  // Pillar 2 — Spending Control / Budget Adherence (max 30)
  let budgetAdherence = 30;
  const budgets = settings.categoryBudgets || {};
  const spent = getSpendingByCategory(thisMonth);
  Object.entries(budgets).forEach(([cat, budget]) => {
    if (budget > 0 && (spent[cat] || 0) > budget) budgetAdherence -= 8;
  });
  budgetAdherence = Math.max(0, budgetAdherence);

  // Pillar 3 — Tracking Consistency (max 20)
  const datesWithTx = new Set(transactions.map((t) => t.date));
  let activeDays = 0;
  for (let i = 0; i < 7; i++) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = d.toISOString().split('T')[0];
    if (datesWithTx.has(key)) activeDays++;
  }
  const consistency =
    activeDays >= 7 ? 20 : activeDays >= 5 ? 15 : activeDays >= 3 ? 10 : 5;

  // Pillar 4 — Emergency Buffer (max 20)
  const balance = transactions.reduce(
    (sum, t) => (t.type === 'income' ? sum + t.amount : sum - t.amount),
    0
  );
  const avgDaily = totalExpense / daysElapsed;
  const daysCanLast = avgDaily > 0 ? balance / avgDaily : 999;
  const impulseControl = daysCanLast >= 30 ? 20 : daysCanLast >= 15 ? 10 : 0;

  const score = Math.min(100, savingsRate + budgetAdherence + consistency + impulseControl);
  const grade: HealthScore['grade'] =
    score >= 80 ? 'A' : score >= 60 ? 'B' : score >= 40 ? 'C' : score >= 20 ? 'D' : 'F';

  return {
    score,
    grade,
    pillars: { savingsRate, budgetAdherence, impulseControl, consistency },
  };
}
