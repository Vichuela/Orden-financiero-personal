import { calculateMonthSummary } from './domain/calculator.js';
import {
  formatClp,
  formatClpInputValue,
  formatMonthLabel,
  getCurrentMonthKey,
  getDefaultDateForMonth,
  getTodayLocalDate,
  isValidIsoDate,
  parseClpInput,
  shiftMonthKey,
} from './domain/format.js';
import {
  generateCsv,
  mergeBackupData,
  parseAndValidateBackup,
  serializeBackupJson,
  triggerFileDownload,
} from './storage/backup.js';
import { loadStoreData, saveStoreData } from './storage/localStore.js';
import { createId, escapeHtml } from './ui/dom.js';
import {
  getImpactBannerModel,
  renderAddView,
  renderBackupSheet,
  renderBottomNav,
  renderDeleteModal,
  renderEditModal,
  renderExpenseListInner,
  renderHistoryView,
  renderMonthBar,
  renderSettlementModal,
  renderSummaryView,
} from './ui/render.js';

const rootEl = document.getElementById('root');

const initialData = loadStoreData();

const state = {
  expenses: initialData.expenses,
  settlements: initialData.settlements,
  selectedMonth: getCurrentMonthKey(),
  activeTab: 'summary',
  filter: 'all',
  searchQuery: '',
  createForm: createEmptyForm(getCurrentMonthKey()),
  formError: '',
  editingId: null,
  editForm: null,
  editError: '',
  deletingId: null,
  showSettlement: false,
  settlementForm: { amount: 0, note: '', error: '' },
  showBackup: false,
  pendingBackup: null,
  importError: '',
  toast: '',
};

let toastTimer = null;

function createEmptyForm(monthKey) {
  return {
    amount: 0,
    bank: 'banco_estado',
    type: 'operacional',
    split: 'individual',
    description: '',
    category: 'Supermercado',
    date: getDefaultDateForMonth(monthKey),
  };
}

function getSummary() {
  return calculateMonthSummary(state.expenses, state.settlements, state.selectedMonth);
}

function persist() {
  saveStoreData({
    expenses: state.expenses,
    settlements: state.settlements,
  });
}

function showToast(message) {
  state.toast = message;
  if (toastTimer) window.clearTimeout(toastTimer);
  renderToastOnly();
  toastTimer = window.setTimeout(() => {
    state.toast = '';
    renderToastOnly();
  }, 2600);
}

function renderToastOnly() {
  const existing = document.getElementById('toast-banner');
  if (!state.toast) {
    if (existing) existing.remove();
    return;
  }
  if (existing) {
    existing.textContent = state.toast;
    return;
  }
  const el = document.createElement('div');
  el.id = 'toast-banner';
  el.className = 'toast-banner';
  el.setAttribute('role', 'status');
  el.setAttribute('aria-live', 'polite');
  el.textContent = state.toast;
  document.querySelector('.app-shell')?.appendChild(el);
}

function activeFormTarget() {
  return state.editingId ? state.editForm : state.createForm;
}

function updateImpactPreviewInPlace() {
  const form = activeFormTarget();
  const el = document.getElementById('live-impact-preview');
  if (!el || !form) return;
  const banner = getImpactBannerModel(form);
  el.className = banner.cls;
  el.innerHTML = `${banner.icon}<span class="tabular">${escapeHtml(banner.text)}</span>`;
}

function updateFormSegmentActiveClasses(form) {
  for (const bank of ['banco_estado', 'falabella']) {
    const btn = document.getElementById(`btn-bank-${bank}`);
    if (!btn) continue;
    const active = form.bank === bank;
    btn.classList.toggle('is-active', active);
    btn.classList.toggle('is-be', active && bank === 'banco_estado');
    btn.classList.toggle('is-fal', active && bank === 'falabella');
    btn.setAttribute('aria-pressed', String(active));
  }

  for (const type of ['operacional', 'propio']) {
    const btn = document.getElementById(`btn-type-${type}`);
    if (!btn) continue;
    const active = form.type === type;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', String(active));
  }

  for (const split of ['individual', 'shared_50']) {
    const btn = document.getElementById(`btn-split-${split}`);
    if (!btn) continue;
    const active = form.split === split;
    btn.classList.toggle('is-active', active);
    btn.classList.toggle('is-shared', active && split === 'shared_50');
    btn.setAttribute('aria-pressed', String(active));
  }

  document.querySelectorAll('[data-category]').forEach((btn) => {
    const active = btn.getAttribute('data-category') === form.category;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', String(active));
  });

  const descInput = document.getElementById('input-description');
  if (descInput) {
    descInput.setAttribute('placeholder', `Ej. ${form.category} del mes`);
  }
}

function updateHistoryListInPlace() {
  const container = document.getElementById('expense-list-container');
  if (!container) return;
  const summary = getSummary();
  container.innerHTML = renderExpenseListInner(summary.monthExpenses, state.filter, state.searchQuery);
  document.querySelectorAll('[data-filter]').forEach((btn) => {
    const active = btn.getAttribute('data-filter') === state.filter;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', String(active));
  });
}

function render() {
  const summary = getSummary();
  let mainHtml = '';
  if (state.activeTab === 'summary') {
    mainHtml = renderSummaryView(summary);
  } else if (state.activeTab === 'add') {
    mainHtml = renderAddView(state.createForm, state.formError);
  } else {
    mainHtml = renderHistoryView(summary.monthExpenses, state.filter, state.searchQuery);
  }

  const deletingExpense = state.deletingId
    ? state.expenses.find((item) => item.id === state.deletingId) ?? null
    : null;

  rootEl.innerHTML = `
    <div class="app-shell">
      ${renderMonthBar(state.selectedMonth)}
      <main class="main-content">${mainHtml}</main>
      ${renderBottomNav(state.activeTab)}
      ${state.showSettlement ? renderSettlementModal(summary, state.settlementForm) : ''}
      ${
        state.showBackup
          ? renderBackupSheet({
              selectedMonth: state.selectedMonth,
              monthExpenses: summary.monthExpenses,
              allExpenses: state.expenses,
              allSettlements: state.settlements,
              pendingBackup: state.pendingBackup,
              importError: state.importError,
            })
          : ''
      }
      ${state.editingId && state.editForm ? renderEditModal(state.editForm, state.editError) : ''}
      ${deletingExpense ? renderDeleteModal(deletingExpense) : ''}
      ${
        state.toast
          ? `<div class="toast-banner" role="status" aria-live="polite" id="toast-banner">${escapeHtml(state.toast)}</div>`
          : ''
      }
    </div>
  `;
}

function handleExpenseSubmit(event) {
  event.preventDefault();
  const isEdit = Boolean(state.editingId);
  const form = activeFormTarget();
  if (!form) return;

  let errorMsg = '';
  if (form.amount <= 0) {
    errorMsg = 'Ingresa un monto mayor a $0.';
  } else if (!isValidIsoDate(form.date)) {
    errorMsg = 'Selecciona una fecha válida.';
  }

  if (errorMsg) {
    if (isEdit) state.editError = errorMsg;
    else state.formError = errorMsg;
    const errEl = document.getElementById('expense-form-error');
    if (errEl) {
      errEl.textContent = errorMsg;
      errEl.hidden = false;
    }
    return;
  }

  const draft = {
    amount: Math.round(form.amount),
    bank: form.bank,
    type: form.type,
    split: form.split,
    description: form.description.trim() || form.category,
    category: form.category,
    date: form.date,
  };

  if (isEdit) {
    state.expenses = state.expenses.map((item) =>
      item.id === state.editingId ? { ...item, ...draft } : item,
    );
    state.selectedMonth = draft.date.slice(0, 7);
    state.editingId = null;
    state.editForm = null;
    state.editError = '';
    persist();
    render();
    showToast('Gasto actualizado.');
  } else {
    const newExpense = {
      ...draft,
      id: createId('exp'),
      createdAt: new Date().toISOString(),
    };
    state.expenses = [newExpense, ...state.expenses];
    state.selectedMonth = draft.date.slice(0, 7);
    state.createForm = createEmptyForm(state.selectedMonth);
    state.formError = '';
    state.activeTab = 'summary';
    persist();
    render();
    showToast(`Gasto guardado: ${formatClp(draft.amount)}`);
  }
}

function handleSettlementSubmit(event) {
  event.preventDefault();
  const summary = getSummary();
  const direction = summary.pendingDirection === 'FAL_TO_BE' ? 'FAL_TO_BE' : 'BE_TO_FAL';
  if (state.settlementForm.amount <= 0) {
    state.settlementForm.error = 'Ingresa un monto mayor a $0.';
    const errEl = document.getElementById('settlement-form-error');
    if (errEl) {
      errEl.textContent = state.settlementForm.error;
      errEl.hidden = false;
    }
    return;
  }

  const amount = Math.round(state.settlementForm.amount);
  const settlement = {
    id: createId('set'),
    monthKey: summary.monthKey,
    direction,
    amount,
    settledAt: new Date().toISOString(),
    note: state.settlementForm.note.trim() || undefined,
  };
  state.settlements = [settlement, ...state.settlements];
  state.showSettlement = false;
  state.settlementForm = { amount: 0, note: '', error: '' };
  persist();
  render();
  showToast(`Transferencia liquidada: ${formatClp(amount)}`);
}

// Delegación global de clicks
rootEl.addEventListener('click', (event) => {
  const target = event.target;
  if (!(target instanceof Element)) return;

  // Cerrar modales al tocar backdrop
  if (target.id === 'backdrop-settlement') {
    state.showSettlement = false;
    render();
    return;
  }
  if (target.id === 'backdrop-backup') {
    state.showBackup = false;
    state.pendingBackup = null;
    state.importError = '';
    render();
    return;
  }
  if (target.id === 'backdrop-edit') {
    state.editingId = null;
    state.editForm = null;
    state.editError = '';
    render();
    return;
  }
  if (target.id === 'backdrop-delete') {
    state.deletingId = null;
    render();
    return;
  }

  const btn = target.closest('button');
  if (!btn) return;

  // Navegación principal
  if (btn.id === 'nav-summary') {
    state.activeTab = 'summary';
    render();
    return;
  }
  if (btn.id === 'nav-add' || btn.id === 'btn-empty-add') {
    state.activeTab = 'add';
    state.createForm.date = getDefaultDateForMonth(state.selectedMonth);
    render();
    return;
  }
  if (btn.id === 'nav-history' || btn.id === 'btn-see-all-movements') {
    state.activeTab = 'history';
    render();
    return;
  }

  // Selector de mes
  if (btn.id === 'btn-prev-month') {
    state.selectedMonth = shiftMonthKey(state.selectedMonth, -1);
    state.createForm.date = getDefaultDateForMonth(state.selectedMonth);
    render();
    return;
  }
  if (btn.id === 'btn-next-month') {
    state.selectedMonth = shiftMonthKey(state.selectedMonth, 1);
    state.createForm.date = getDefaultDateForMonth(state.selectedMonth);
    render();
    return;
  }
  if (btn.id === 'btn-go-today') {
    state.selectedMonth = getCurrentMonthKey();
    state.createForm.date = getDefaultDateForMonth(state.selectedMonth);
    render();
    return;
  }

  // Toggles del formulario (actualización in-place sin flicker)
  const bankVal = btn.getAttribute('data-bank');
  if (bankVal) {
    const form = activeFormTarget();
    if (form) {
      form.bank = bankVal;
      updateFormSegmentActiveClasses(form);
      updateImpactPreviewInPlace();
    }
    return;
  }
  const typeVal = btn.getAttribute('data-type');
  if (typeVal) {
    const form = activeFormTarget();
    if (form) {
      form.type = typeVal;
      updateFormSegmentActiveClasses(form);
      updateImpactPreviewInPlace();
    }
    return;
  }
  const splitVal = btn.getAttribute('data-split');
  if (splitVal) {
    const form = activeFormTarget();
    if (form) {
      form.split = splitVal;
      updateFormSegmentActiveClasses(form);
      updateImpactPreviewInPlace();
    }
    return;
  }
  const catVal = btn.getAttribute('data-category');
  if (catVal) {
    const form = activeFormTarget();
    if (form) {
      form.category = catVal;
      updateFormSegmentActiveClasses(form);
    }
    return;
  }

  // Filtros en Movimientos
  const filterVal = btn.getAttribute('data-filter');
  if (filterVal) {
    state.filter = filterVal;
    updateHistoryListInPlace();
    return;
  }
  if (btn.id === 'btn-clear-filters') {
    state.filter = 'all';
    state.searchQuery = '';
    const searchEl = document.getElementById('input-search-expenses');
    if (searchEl) searchEl.value = '';
    updateHistoryListInPlace();
    return;
  }

  // Editar / eliminar gasto
  const editId = btn.getAttribute('data-edit-expense');
  if (editId) {
    const found = state.expenses.find((item) => item.id === editId);
    if (found) {
      state.editingId = found.id;
      state.editForm = {
        amount: found.amount,
        bank: found.bank,
        type: found.type,
        split: found.split,
        description: found.description,
        category: found.category,
        date: found.date,
      };
      state.editError = '';
      render();
    }
    return;
  }

  if (btn.id === 'btn-close-edit' || btn.id === 'btn-cancel-expense') {
    state.editingId = null;
    state.editForm = null;
    state.editError = '';
    render();
    return;
  }

  const deleteId = btn.getAttribute('data-delete-expense');
  if (deleteId) {
    state.deletingId = deleteId;
    render();
    return;
  }
  if (btn.id === 'btn-close-delete' || btn.id === 'btn-cancel-delete') {
    state.deletingId = null;
    render();
    return;
  }
  if (btn.id === 'btn-confirm-delete' && state.deletingId) {
    state.expenses = state.expenses.filter((item) => item.id !== state.deletingId);
    state.deletingId = null;
    persist();
    render();
    showToast('Gasto eliminado.');
    return;
  }

  // Liquidaciones
  if (btn.id === 'btn-open-settlement') {
    const summary = getSummary();
    state.settlementForm = { amount: summary.pendingAmount, note: '', error: '' };
    state.showSettlement = true;
    render();
    return;
  }
  if (btn.id === 'btn-close-settlement' || btn.id === 'btn-cancel-settlement') {
    state.showSettlement = false;
    render();
    return;
  }
  const delSetId = btn.getAttribute('data-delete-settlement');
  if (delSetId) {
    state.settlements = state.settlements.filter((item) => item.id !== delSetId);
    persist();
    render();
    showToast('Liquidación eliminada.');
    return;
  }

  // Respaldo y exportación
  if (btn.id === 'btn-open-backup') {
    state.showBackup = true;
    state.pendingBackup = null;
    state.importError = '';
    render();
    return;
  }
  if (btn.id === 'btn-close-backup') {
    state.showBackup = false;
    state.pendingBackup = null;
    state.importError = '';
    render();
    return;
  }
  if (btn.id === 'btn-export-json') {
    const json = serializeBackupJson(state.expenses, state.settlements);
    triggerFileDownload(
      json,
      `orden-financiero-${getTodayLocalDate()}.json`,
      'application/json;charset=utf-8',
    );
    showToast('Respaldo JSON descargado.');
    return;
  }
  if (btn.id === 'btn-trigger-import') {
    document.getElementById('input-import-json')?.click();
    return;
  }
  if (btn.id === 'btn-import-merge' && state.pendingBackup) {
    const merged = mergeBackupData(
      { expenses: state.expenses, settlements: state.settlements },
      state.pendingBackup,
      'merge',
    );
    state.expenses = merged.expenses;
    state.settlements = merged.settlements;
    state.pendingBackup = null;
    state.showBackup = false;
    persist();
    render();
    showToast('Respaldo combinado sin duplicados.');
    return;
  }
  if (btn.id === 'btn-import-replace' && state.pendingBackup) {
    const replaced = mergeBackupData(
      { expenses: state.expenses, settlements: state.settlements },
      state.pendingBackup,
      'replace',
    );
    state.expenses = replaced.expenses;
    state.settlements = replaced.settlements;
    state.pendingBackup = null;
    state.showBackup = false;
    persist();
    render();
    showToast('Respaldo restaurado (reemplazo total).');
    return;
  }
  if (btn.id === 'btn-export-csv-month') {
    const summary = getSummary();
    const csv = generateCsv(summary.monthExpenses);
    triggerFileDownload(csv, `gastos-${state.selectedMonth}.csv`, 'text/csv;charset=utf-8');
    showToast(`CSV de ${formatMonthLabel(state.selectedMonth)} descargado.`);
    return;
  }
  if (btn.id === 'btn-export-csv-all') {
    const csv = generateCsv(state.expenses);
    triggerFileDownload(
      csv,
      `gastos-historico-${getTodayLocalDate()}.csv`,
      'text/csv;charset=utf-8',
    );
    showToast('CSV histórico descargado.');
  }
});

// Delegación global de inputs (preservando foco y cursor)
rootEl.addEventListener('input', (event) => {
  const target = event.target;
  if (!(target instanceof HTMLInputElement)) return;

  if (target.id === 'input-amount') {
    const form = activeFormTarget();
    if (!form) return;
    form.amount = parseClpInput(target.value);
    target.value = formatClpInputValue(form.amount);
    const errEl = document.getElementById('expense-form-error');
    if (errEl) errEl.hidden = true;
    state.formError = '';
    state.editError = '';
    updateImpactPreviewInPlace();
    return;
  }

  if (target.id === 'input-description') {
    const form = activeFormTarget();
    if (form) form.description = target.value;
    return;
  }

  if (target.id === 'input-date') {
    const form = activeFormTarget();
    if (form) form.date = target.value;
    const errEl = document.getElementById('expense-form-error');
    if (errEl) errEl.hidden = true;
    return;
  }

  if (target.id === 'input-search-expenses') {
    state.searchQuery = target.value;
    updateHistoryListInPlace();
    return;
  }

  if (target.id === 'input-settlement-amount') {
    state.settlementForm.amount = parseClpInput(target.value);
    target.value = formatClpInputValue(state.settlementForm.amount);
    const errEl = document.getElementById('settlement-form-error');
    if (errEl) errEl.hidden = true;
    state.settlementForm.error = '';
    return;
  }

  if (target.id === 'input-settlement-note') {
    state.settlementForm.note = target.value;
  }
});

// Delegación de importación de archivos JSON
rootEl.addEventListener('change', async (event) => {
  const target = event.target;
  if (!(target instanceof HTMLInputElement) || target.id !== 'input-import-json') return;
  const file = target.files?.[0];
  if (!file) return;
  state.importError = '';
  state.pendingBackup = null;
  try {
    const text = await file.text();
    const result = parseAndValidateBackup(text);
    if (!result.ok) {
      state.importError = result.error;
    } else {
      state.pendingBackup = result.data;
    }
  } catch {
    state.importError = 'No se pudo leer el archivo seleccionado.';
  } finally {
    target.value = '';
    render();
  }
});

// Delegación de formularios
rootEl.addEventListener('submit', (event) => {
  const target = event.target;
  if (!(target instanceof HTMLFormElement)) return;
  if (target.id === 'expense-form') {
    handleExpenseSubmit(event);
  } else if (target.id === 'settlement-form') {
    handleSettlementSubmit(event);
  }
});

// Render inicial
render();

// Registrar Service Worker solo en HTTPS (producción / GitHub Pages)
if (window.location.protocol === 'https:' && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {
      // Registro opcional para uso offline.
    });
  });
}
