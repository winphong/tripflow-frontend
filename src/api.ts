import type { DayPlan, TripItem } from './types';

const BASE = 'http://localhost:3005/api';

export async function fetchDays(): Promise<DayPlan[]> {
  const res = await fetch(`${BASE}/days`);
  return res.json();
}

export async function createDay(id: string, date: string): Promise<void> {
  await fetch(`${BASE}/days`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id, date }),
  });
}

export async function deleteDay(id: string): Promise<void> {
  await fetch(`${BASE}/days/${id}`, { method: 'DELETE' });
}

export async function createItem(dayId: string, item: TripItem): Promise<void> {
  await fetch(`${BASE}/days/${dayId}/items`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(item),
  });
}

export async function updateItem(dayId: string, id: string, patch: Partial<TripItem>): Promise<void> {
  await fetch(`${BASE}/days/${dayId}/items/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(patch),
  });
}

export async function deleteItem(dayId: string, id: string): Promise<void> {
  await fetch(`${BASE}/days/${dayId}/items/${id}`, { method: 'DELETE' });
}
