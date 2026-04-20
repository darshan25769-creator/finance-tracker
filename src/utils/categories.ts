export const CAT_COLORS: Record<string, string> = {
  'Food & Dining': '#00e5a0',
  Groceries: '#34d399',
  Transport: '#4d9fff',
  Entertainment: '#c084fc',
  Shopping: '#fb7185',
  Subscriptions: '#f5a623',
  'Bills & Utilities': '#ff4d4d',
  Medical: '#f472b6',
  Education: '#60a5fa',
  'Personal Care': '#a78bfa',
  'Impulse Buy': '#ef4444',
  'Social/Outing': '#fbbf24',
  Rent: '#f97316',
  Other: '#6b7280',
  'Freelance Payment': '#00e5a0',
  'Client Project': '#34d399',
  'Part-time Work': '#4d9fff',
  'Gift/Transfer': '#c084fc',
  Refund: '#fb7185',
  'Other Income': '#60a5fa',
};

export const CAT_ICONS: Record<string, string> = {
  'Food & Dining': '🍽',
  Groceries: '🛒',
  Transport: '🚗',
  Entertainment: '🎮',
  Shopping: '🛍',
  Subscriptions: '📱',
  'Bills & Utilities': '💡',
  Medical: '⚕',
  Education: '📚',
  'Personal Care': '✂',
  'Impulse Buy': '⚡',
  'Social/Outing': '👥',
  Rent: '🏠',
  Other: '•',
  'Freelance Payment': '💼',
  'Client Project': '📋',
  'Part-time Work': '⏱',
  'Gift/Transfer': '🎁',
  Refund: '↩',
  'Other Income': '₹',
};

export function getCatColor(cat: string): string {
  return CAT_COLORS[cat] ?? '#6b7280';
}

export function getCatIcon(cat: string): string {
  return CAT_ICONS[cat] ?? '•';
}
