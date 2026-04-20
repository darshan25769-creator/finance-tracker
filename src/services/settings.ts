import type { Settings } from '../types';
import api from './api';
import { MOCK_SETTINGS } from '../utils/mockData';

const USE_MOCK = !import.meta.env.VITE_API_URL;

let mockStore: Settings = structuredClone(MOCK_SETTINGS);

export async function getSettings(): Promise<Settings> {
  if (USE_MOCK) return structuredClone(mockStore);
  const { data } = await api.get<Settings>('/settings');
  return data;
}

export async function updateSettings(settingsData: Partial<Settings>): Promise<Settings> {
  if (USE_MOCK) {
    mockStore = {
      ...mockStore,
      ...settingsData,
      alerts: { ...mockStore.alerts, ...(settingsData.alerts ?? {}) },
      categoryBudgets: { ...mockStore.categoryBudgets, ...(settingsData.categoryBudgets ?? {}) },
    };
    return structuredClone(mockStore);
  }
  const { data } = await api.patch<Settings>('/settings', settingsData);
  return data;
}
