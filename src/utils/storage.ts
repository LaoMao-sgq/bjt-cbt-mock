import type { ExamAttemptRecord } from '../types/bjt';

const KEYS = {
  HISTORY: 'bjt_cbt_history_v1',
  MISTAKES: 'bjt_cbt_mistakes_v1',
  BOOKMARKS: 'bjt_cbt_bookmarks_v1',
};

export function loadExamHistory(): ExamAttemptRecord[] {
  try {
    const raw = localStorage.getItem(KEYS.HISTORY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveExamAttempt(record: ExamAttemptRecord): ExamAttemptRecord[] {
  const existing = loadExamHistory();
  const next = [record, ...existing].slice(0, 50);
  localStorage.setItem(KEYS.HISTORY, JSON.stringify(next));
  return next;
}

export function loadMistakeIds(): string[] {
  try {
    const raw = localStorage.getItem(KEYS.MISTAKES);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function addMistakeIds(ids: string[]): string[] {
  const set = new Set(loadMistakeIds());
  for (const id of ids) set.add(id);
  const next = Array.from(set);
  localStorage.setItem(KEYS.MISTAKES, JSON.stringify(next));
  return next;
}

export function removeMistakeId(id: string): string[] {
  const next = loadMistakeIds().filter((x) => x !== id);
  localStorage.setItem(KEYS.MISTAKES, JSON.stringify(next));
  return next;
}

export function loadBookmarkIds(): string[] {
  try {
    const raw = localStorage.getItem(KEYS.BOOKMARKS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function toggleBookmarkId(id: string): string[] {
  const set = new Set(loadBookmarkIds());
  if (set.has(id)) {
    set.delete(id);
  } else {
    set.add(id);
  }
  const next = Array.from(set);
  localStorage.setItem(KEYS.BOOKMARKS, JSON.stringify(next));
  return next;
}
