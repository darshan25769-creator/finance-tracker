import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getGoals, addGoal, updateGoal, deleteGoal, addToGoal } from '../services/goals';
import type { Goal } from '../types';

export function useGoals() {
  return useQuery({ queryKey: ['goals'], queryFn: getGoals });
}

export function useAddGoal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Omit<Goal, 'id'>) => addGoal(data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['goals'] }),
  });
}

export function useUpdateGoal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Goal> }) => updateGoal(id, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['goals'] }),
  });
}

export function useDeleteGoal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteGoal(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['goals'] }),
  });
}

export function useAddToGoal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, amount }: { id: string; amount: number }) => addToGoal(id, amount),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['goals'] }),
  });
}
