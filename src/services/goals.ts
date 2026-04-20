import type { Goal } from '../types';
import api from './api';
import { MOCK_GOALS } from '../utils/mockData';

const USE_MOCK = !import.meta.env.VITE_API_URL;

let mockStore = structuredClone(MOCK_GOALS);

export async function getGoals(): Promise<Goal[]> {
  if (USE_MOCK) return structuredClone(mockStore);
  const { data } = await api.get<Goal[]>('/goals');
  return data;
}

export async function addGoal(goalData: Omit<Goal, 'id'>): Promise<Goal> {
  if (USE_MOCK) {
    const newGoal: Goal = { ...goalData, id: crypto.randomUUID() };
    mockStore.push(newGoal);
    return structuredClone(newGoal);
  }
  const { data } = await api.post<Goal>('/goals', goalData);
  return data;
}

export async function updateGoal(id: string, goalData: Partial<Goal>): Promise<Goal> {
  if (USE_MOCK) {
    const idx = mockStore.findIndex((g) => g.id === id);
    if (idx === -1) throw new Error(`Goal ${id} not found`);
    mockStore[idx] = { ...mockStore[idx], ...goalData };
    return structuredClone(mockStore[idx]);
  }
  const { data } = await api.patch<Goal>(`/goals/${id}`, goalData);
  return data;
}

export async function deleteGoal(id: string): Promise<void> {
  if (USE_MOCK) {
    mockStore = mockStore.filter((g) => g.id !== id);
    return;
  }
  await api.delete(`/goals/${id}`);
}

export async function addToGoal(id: string, amount: number): Promise<Goal> {
  if (USE_MOCK) {
    const idx = mockStore.findIndex((g) => g.id === id);
    if (idx === -1) throw new Error(`Goal ${id} not found`);
    mockStore[idx] = { ...mockStore[idx], saved: mockStore[idx].saved + amount };
    return structuredClone(mockStore[idx]);
  }
  const { data } = await api.patch<Goal>(`/goals/${id}/contribute`, { amount });
  return data;
}
