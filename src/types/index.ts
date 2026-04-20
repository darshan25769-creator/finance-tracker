export interface Transaction {
  id: string;
  date: string;
  time: string;
  type: 'income' | 'expense';
  amount: number;
  category: string;
  paymentMode: string;
  reason: string;
  notes?: string;
  regret?: boolean;
  ruleBreak?: boolean;
}

export interface Goal {
  id: string;
  name: string;
  target: number;
  saved: number;
  deadline: string;
}

export interface Settings {
  name: string;
  monthlyIncome: number;
  savingsGoal: number;
  impulseLimit: number;
  categoryBudgets: Record<string, number>;
  alerts: {
    overspend: boolean;
    impulse: boolean;
    goalMilestone: boolean;
  };
  customRules: string[];
}

export interface HealthScore {
  score: number;
  grade: 'A' | 'B' | 'C' | 'D' | 'F';
  pillars: {
    savingsRate: number;
    budgetAdherence: number;
    impulseControl: number;
    consistency: number;
  };
}
