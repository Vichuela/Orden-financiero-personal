export const STORAGE_KEY = 'orden_financiero_v1';

export function loadStoreData() {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return { expenses: [], settlements: [] };
    }
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { expenses: [], settlements: [] };
    const parsed = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) {
      return { expenses: [], settlements: [] };
    }
    return {
      expenses: Array.isArray(parsed.expenses) ? parsed.expenses : [],
      settlements: Array.isArray(parsed.settlements) ? parsed.settlements : [],
    };
  } catch {
    return { expenses: [], settlements: [] };
  }
}

export function saveStoreData(data) {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return false;
    }
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}
