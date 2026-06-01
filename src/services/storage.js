import { DEFAULT_LINES } from '../constants/defaultLines';

const STORAGE_KEY = 'time-compass-data';

export function loadData() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    return { lines: DEFAULT_LINES, entries: {} };
  }

  return JSON.parse(raw);
}

export function saveData(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}
