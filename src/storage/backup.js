import { calculateExpenseImpact } from '../domain/calculator.js';
import { BANK_LABELS, SPLIT_LABELS, TYPE_LABELS } from '../domain/constants.js';
import { isValidIsoDate, isValidMonthKey } from '../domain/format.js';

function isBankAccount(value) {
  return value === 'banco_estado' || value === 'falabella';
}

function isExpenseType(value) {
  return value === 'operacional' || value === 'propio';
}

function isSplitMode(value) {
  return value === 'individual' || value === 'shared_50';
}

function isSettlementDirection(value) {
  return value === 'BE_TO_FAL' || value === 'FAL_TO_BE';
}

function isValidExpense(value) {
  if (typeof value !== 'object' || value === null) return false;
  return (
    typeof value.id === 'string' &&
    value.id.trim().length > 0 &&
    typeof value.amount === 'number' &&
    Number.isFinite(value.amount) &&
    Number.isInteger(value.amount) &&
    value.amount > 0 &&
    isBankAccount(value.bank) &&
    isExpenseType(value.type) &&
    isSplitMode(value.split) &&
    typeof value.description === 'string' &&
    typeof value.category === 'string' &&
    typeof value.date === 'string' &&
    isValidIsoDate(value.date) &&
    typeof value.createdAt === 'string'
  );
}

function isValidSettlement(value) {
  if (typeof value !== 'object' || value === null) return false;
  return (
    typeof value.id === 'string' &&
    value.id.trim().length > 0 &&
    typeof value.monthKey === 'string' &&
    isValidMonthKey(value.monthKey) &&
    isSettlementDirection(value.direction) &&
    typeof value.amount === 'number' &&
    Number.isFinite(value.amount) &&
    Number.isInteger(value.amount) &&
    value.amount > 0 &&
    typeof value.settledAt === 'string' &&
    (value.note === undefined || typeof value.note === 'string')
  );
}

export function createBackupPayload(expenses, settlements) {
  return {
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    expenses,
    settlements,
  };
}

export function serializeBackupJson(expenses, settlements) {
  return JSON.stringify(createBackupPayload(expenses, settlements), null, 2);
}

export function parseAndValidateBackup(rawText) {
  let parsed;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return { ok: false, error: 'El archivo no tiene un formato JSON válido.' };
  }

  if (typeof parsed !== 'object' || parsed === null) {
    return { ok: false, error: 'La estructura del respaldo no es válida.' };
  }

  if (parsed.schemaVersion !== 1) {
    return {
      ok: false,
      error: 'Versión de respaldo incompatible. Se espera schemaVersion 1.',
    };
  }

  if (!Array.isArray(parsed.expenses) || !Array.isArray(parsed.settlements)) {
    return {
      ok: false,
      error: 'El respaldo debe incluir las listas "expenses" y "settlements".',
    };
  }

  const invalidExpenseIndex = parsed.expenses.findIndex((item) => !isValidExpense(item));
  if (invalidExpenseIndex !== -1) {
    return {
      ok: false,
      error: `Hay un gasto inválido en la posición #${invalidExpenseIndex + 1}.`,
    };
  }

  const invalidSettlementIndex = parsed.settlements.findIndex((item) => !isValidSettlement(item));
  if (invalidSettlementIndex !== -1) {
    return {
      ok: false,
      error: `Hay una liquidación inválida en la posición #${invalidSettlementIndex + 1}.`,
    };
  }

  return {
    ok: true,
    data: {
      schemaVersion: 1,
      exportedAt:
        typeof parsed.exportedAt === 'string' ? parsed.exportedAt : new Date().toISOString(),
      expenses: parsed.expenses,
      settlements: parsed.settlements,
    },
  };
}

export function mergeBackupData(current, incoming, mode) {
  if (mode === 'replace') {
    return {
      expenses: [...incoming.expenses],
      settlements: [...incoming.settlements],
    };
  }

  const expenseIds = new Set(current.expenses.map((item) => item.id));
  const mergedExpenses = [...current.expenses];
  for (const item of incoming.expenses) {
    if (!expenseIds.has(item.id)) {
      expenseIds.add(item.id);
      mergedExpenses.push(item);
    }
  }

  const settlementIds = new Set(current.settlements.map((item) => item.id));
  const mergedSettlements = [...current.settlements];
  for (const item of incoming.settlements) {
    if (!settlementIds.has(item.id)) {
      settlementIds.add(item.id);
      mergedSettlements.push(item);
    }
  }

  return {
    expenses: mergedExpenses,
    settlements: mergedSettlements,
  };
}

function escapeCsvCell(value) {
  const str = String(value);
  if (/[;"\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Genera CSV con BOM UTF-8 y separador ';' para abrir directo en Excel en español.
 */
export function generateCsv(expenses) {
  const headers = [
    'Fecha',
    'Descripción',
    'Categoría',
    'Banco',
    'Tipo',
    'Modalidad',
    'Monto CLP',
    'Transferencia Neta',
    'Dirección Transferencia',
    'Ref. Fondo Común 50%',
    'Por Cobrar Tercero 50%',
  ];

  const sorted = [...expenses].sort((a, b) => {
    if (a.date !== b.date) return b.date.localeCompare(a.date);
    return b.createdAt.localeCompare(a.createdAt);
  });

  const rows = sorted.map((expense) => {
    const impact = calculateExpenseImpact(expense);
    const direction =
      impact.netToFalabella > 0
        ? 'Banco Estado -> Falabella'
        : impact.netToFalabella < 0
          ? 'Falabella -> Banco Estado'
          : 'Sin transferencia';

    return [
      expense.date,
      expense.description,
      expense.category,
      BANK_LABELS[expense.bank],
      TYPE_LABELS[expense.type],
      SPLIT_LABELS[expense.split],
      expense.amount,
      Math.abs(impact.netToFalabella),
      direction,
      impact.sharedOperationalRef,
      impact.sharedThirdPartyReceivable,
    ]
      .map(escapeCsvCell)
      .join(';');
  });

  return `\uFEFF${[headers.map(escapeCsvCell).join(';'), ...rows].join('\r\n')}`;
}

export function triggerFileDownload(content, filename, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
