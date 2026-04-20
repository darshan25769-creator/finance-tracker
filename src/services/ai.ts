import type { Transaction, Settings } from '../types';

// ─── base caller ─────────────────────────────────────────────────────────────
// All requests go to /api/ai/v1/messages, which the Vite proxy forwards to
// https://api.anthropic.com/v1/messages with the API key injected server-side.

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

interface ClaudeTextBlock {
  type: 'text';
  text: string;
}

interface ClaudeResponse {
  content: ClaudeTextBlock[];
}

async function callClaude(
  messages: Message[],
  system: string,
  model = 'claude-opus-4-5',
  maxTokens = 1024
): Promise<string> {
  const res = await fetch('/api/ai/v1/messages', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model,
      max_tokens: maxTokens,
      system: [
        {
          type: 'text',
          text: system,
          // Cache the static system prompt — saves tokens on repeated calls
          cache_control: { type: 'ephemeral' },
        },
      ],
      messages,
    }),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`AI request failed (${res.status}): ${body}`);
  }

  const data: ClaudeResponse = await res.json();
  const block = data.content.find((b) => b.type === 'text');
  if (!block) throw new Error('No text content in AI response');
  return block.text;
}

// ─── helpers ─────────────────────────────────────────────────────────────────

function buildTransactionContext(txs: Transaction[]): string {
  const totalIncome  = txs.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const totalExpense = txs.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
  const savingsRate  = totalIncome > 0
    ? ((totalIncome - totalExpense) / totalIncome * 100).toFixed(1)
    : '0';

  // Top categories by spend
  const catSpend: Record<string, number> = {};
  txs.filter(t => t.type === 'expense').forEach(t => {
    catSpend[t.category] = (catSpend[t.category] || 0) + t.amount;
  });
  const topCats = Object.entries(catSpend)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 5)
    .map(([cat, amt]) => `${cat}: ₹${amt.toLocaleString('en-IN')}`)
    .join(', ');

  const impulse = txs.filter(t => t.type === 'expense' && t.reason === 'Impulse');
  const impulseTotal = impulse.reduce((s, t) => s + t.amount, 0);

  const biggest = txs
    .filter(t => t.type === 'expense')
    .sort((a, b) => b.amount - a.amount)[0];

  // Day with most spending
  const daySpend: Record<string, number> = {};
  txs.filter(t => t.type === 'expense').forEach(t => {
    daySpend[t.date] = (daySpend[t.date] || 0) + t.amount;
  });
  const worstDay = Object.entries(daySpend).sort(([, a], [, b]) => b - a)[0];

  return [
    `Total income: ₹${totalIncome.toLocaleString('en-IN')}`,
    `Total expenses: ₹${totalExpense.toLocaleString('en-IN')}`,
    `Net savings: ₹${(totalIncome - totalExpense).toLocaleString('en-IN')}`,
    `Savings rate: ${savingsRate}%`,
    `Top spending categories: ${topCats || 'none'}`,
    `Impulse purchases: ${impulse.length} transactions totalling ₹${impulseTotal.toLocaleString('en-IN')}`,
    biggest ? `Biggest single expense: ₹${biggest.amount.toLocaleString('en-IN')} on ${biggest.category} (${biggest.date})` : '',
    worstDay ? `Highest-spend day: ${worstDay[0]} — ₹${worstDay[1].toLocaleString('en-IN')}` : '',
  ].filter(Boolean).join('\n');
}

// ─── 1. Analyse transactions ─────────────────────────────────────────────────

export interface AnalysisResult {
  summary: string;
  topInsight: string;
  savingsTip: string;
}

export async function analyzeTransactions(
  transactions: Transaction[],
  settings: Settings
): Promise<AnalysisResult> {
  const context = buildTransactionContext(transactions);

  const system = `You are a personal finance coach for an Indian user.
Analyse their transactions and give warm, specific, actionable insights.
Always use ₹ and Indian number format (e.g. ₹1,45,000 or ₹12,500).
Be direct, not generic — reference their actual numbers.
Respond in exactly this JSON format (no markdown, raw JSON only):
{"summary":"...","topInsight":"...","savingsTip":"..."}
Each field should be 2-3 sentences max.`;

  const user = `Here is my financial data for analysis:\n\n${context}\n\nMonthly income target: ₹${settings.monthlyIncome.toLocaleString('en-IN')}\nSavings goal: ${settings.savingsGoal}%\nCustom rules: ${settings.customRules.join('; ') || 'none'}`;

  const raw = await callClaude(
    [{ role: 'user', content: user }],
    system,
    'claude-opus-4-5',
    512
  );

  try {
    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error('No JSON in response');
    return JSON.parse(jsonMatch[0]) as AnalysisResult;
  } catch {
    // Graceful fallback if JSON parse fails
    return {
      summary: raw.slice(0, 200),
      topInsight: 'Check your spending trends for more insights.',
      savingsTip: 'Keep tracking your daily expenses to stay on goal.',
    };
  }
}

// ─── 2. Auto-categorise ──────────────────────────────────────────────────────

export interface CategoryResult {
  category: string;
  reason: string;
  confidence: number;
}

export async function autoCategorise(
  description: string,
  amount: number
): Promise<CategoryResult> {
  const system = `Categorise this Indian transaction into exactly one category.
Valid categories: Food & Dining, Transport, Shopping, Entertainment, Health & Wellness,
Bills & Utilities, Education, Personal Care, Social/Outing, Investment, Other.

Examples:
- "Swiggy 450" → Food & Dining (confidence: 0.98)
- "Ola cab office" → Transport (confidence: 0.97)
- "Amazon electronics" → Shopping (confidence: 0.91)
- "Apollo pharmacy" → Health & Wellness (confidence: 0.95)
- "Netflix subscription" → Entertainment (confidence: 0.99)
- "Electricity bill BESCOM" → Bills & Utilities (confidence: 0.97)
- "Udemy course" → Education (confidence: 0.96)

Return raw JSON only, no markdown: {"category":"...","reason":"...","confidence":0.0}`;

  const user = `Transaction: "${description}" — ₹${amount}`;

  const raw = await callClaude(
    [{ role: 'user', content: user }],
    system,
    'claude-haiku-4-5',
    128
  );

  try {
    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error('No JSON');
    return JSON.parse(jsonMatch[0]) as CategoryResult;
  } catch {
    return { category: 'Other', reason: 'Could not determine category', confidence: 0 };
  }
}

// ─── 3. Weekly summary ───────────────────────────────────────────────────────

export async function generateWeeklySummary(
  transactions: Transaction[],
  settings: Settings
): Promise<string> {
  const weekAgo = new Date();
  weekAgo.setDate(weekAgo.getDate() - 7);
  const weekTxs = transactions.filter(t => new Date(t.date) >= weekAgo);
  const context  = buildTransactionContext(weekTxs);

  const system = `You are a smart, candid personal finance friend reviewing an Indian user's week.
Write a weekly money summary in exactly 3 short paragraphs (no headers, no bullet points).
Paragraph 1: What happened this week — facts and numbers.
Paragraph 2: One specific thing they did well, one thing to watch.
Paragraph 3: One concrete action for next week.
Tone: like a sharp friend, casual but direct. Use ₹ and Indian number format.
Keep total response under 180 words.`;

  const user = `My week in numbers:\n${context}\n\nMy savings goal is ${settings.savingsGoal}% of ₹${settings.monthlyIncome.toLocaleString('en-IN')} monthly income.`;

  return callClaude(
    [{ role: 'user', content: user }],
    system,
    'claude-opus-4-5',
    300
  );
}

// ─── 4. Natural language query ───────────────────────────────────────────────

export async function answerQuery(
  question: string,
  transactions: Transaction[],
  settings: Settings
): Promise<string> {
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - 90);
  const recent = transactions.filter(t => new Date(t.date) >= cutoff);
  const context = buildTransactionContext(recent);

  const system = `You are a finance assistant for an Indian user. Answer questions about their money.
Be direct — give a 1-3 sentence answer with exact numbers where possible.
Always use ₹ and Indian number format. If you cannot answer from the data, say so clearly.`;

  const user = `My financial context (last 90 days):\n${context}\nMonthly income: ₹${settings.monthlyIncome.toLocaleString('en-IN')}, savings goal: ${settings.savingsGoal}%\n\nQuestion: ${question}`;

  return callClaude(
    [{ role: 'user', content: user }],
    system,
    'claude-sonnet-4-5',
    256
  );
}
