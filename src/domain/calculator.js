import { formatClp } from './format.js';

/**
 * Calcula el impacto de un gasto según la matriz aprobada de 8 casos:
 * - Banco Estado = Operacional (fondo común)
 * - Falabella = Propia
 * - Convención: netToFalabella > 0 => Banco Estado -> Falabella
 *               netToFalabella < 0 => Falabella -> Banco Estado
 *
 * Para gastos compartidos al 50% con monto impar, se redondea al peso entero por ítem.
 */
export function calculateExpenseImpact(expense) {
  const amount = Math.max(0, Math.round(expense.amount));
  const half = Math.round(amount / 2);
  const { bank, type, split } = expense;

  if (amount === 0) {
    return {
      netToFalabella: 0,
      sharedOperationalRef: 0,
      sharedPersonalAbsorbed: 0,
      sharedThirdPartyReceivable: 0,
      summaryText: 'Ingresa un monto para calcular el impacto',
    };
  }

  // Casos 1 y 2: Banco Estado + Operacional
  if (bank === 'banco_estado' && type === 'operacional') {
    if (split === 'individual') {
      return {
        netToFalabella: 0,
        sharedOperationalRef: 0,
        sharedPersonalAbsorbed: 0,
        sharedThirdPartyReceivable: 0,
        summaryText: 'Sin transferencia · pagado desde cuenta Operacional',
      };
    }
    return {
      netToFalabella: 0,
      sharedOperationalRef: half,
      sharedPersonalAbsorbed: 0,
      sharedThirdPartyReceivable: 0,
      summaryText: `Sin transferencia · ref. fondo común 50%: ${formatClp(half)}`,
    };
  }

  // Casos 3 y 4: Falabella + Operacional
  if (bank === 'falabella' && type === 'operacional') {
    if (split === 'individual') {
      return {
        netToFalabella: amount,
        sharedOperationalRef: 0,
        sharedPersonalAbsorbed: 0,
        sharedThirdPartyReceivable: 0,
        summaryText: `Banco Estado → Falabella: ${formatClp(amount)}`,
      };
    }
    return {
      netToFalabella: half,
      sharedOperationalRef: 0,
      sharedPersonalAbsorbed: amount - half,
      sharedThirdPartyReceivable: 0,
      summaryText: `Banco Estado → Falabella: ${formatClp(half)} · 50% queda en Falabella`,
    };
  }

  // Casos 5 y 6: Falabella + Propio
  if (bank === 'falabella' && type === 'propio') {
    if (split === 'individual') {
      return {
        netToFalabella: 0,
        sharedOperationalRef: 0,
        sharedPersonalAbsorbed: 0,
        sharedThirdPartyReceivable: 0,
        summaryText: 'Sin transferencia · pagado desde cuenta Propia',
      };
    }
    return {
      netToFalabella: 0,
      sharedOperationalRef: 0,
      sharedPersonalAbsorbed: 0,
      sharedThirdPartyReceivable: half,
      summaryText: `Sin transferencia · ${formatClp(half)} por cobrar a tercero`,
    };
  }

  // Casos 7 y 8: Banco Estado + Propio (Opción 1 confirmada: 100% repuesto por Falabella)
  if (split === 'individual') {
    return {
      netToFalabella: -amount,
      sharedOperationalRef: 0,
      sharedPersonalAbsorbed: 0,
      sharedThirdPartyReceivable: 0,
      summaryText: `Falabella → Banco Estado: ${formatClp(amount)}`,
    };
  }

  return {
    netToFalabella: -amount,
    sharedOperationalRef: 0,
    sharedPersonalAbsorbed: 0,
    sharedThirdPartyReceivable: half,
    summaryText: `Falabella → Banco Estado: ${formatClp(amount)} · ${formatClp(half)} por cobrar`,
  };
}

/**
 * Calcula el resumen mensual completo y el saldo neto pendiente de transferencia.
 */
export function calculateMonthSummary(expenses, settlements, monthKey) {
  const monthPrefix = `${monthKey}-`;

  const monthExpenses = expenses
    .filter((expense) => expense.date.startsWith(monthPrefix))
    .sort((a, b) => {
      if (a.date !== b.date) return b.date.localeCompare(a.date);
      return b.createdAt.localeCompare(a.createdAt);
    });

  const monthSettlements = settlements
    .filter((settlement) => settlement.monthKey === monthKey)
    .sort((a, b) => b.settledAt.localeCompare(a.settledAt));

  let totalSpent = 0;
  let totalBancoEstado = 0;
  let totalFalabella = 0;
  let totalOperacional = 0;
  let totalPropio = 0;
  let grossBeToFal = 0;
  let grossFalToBe = 0;
  let expensesNetToFalabella = 0;
  let sharedOperationalRefTotal = 0;
  let sharedPersonalAbsorbedTotal = 0;
  let sharedThirdPartyReceivableTotal = 0;

  for (const expense of monthExpenses) {
    const amount = Math.max(0, Math.round(expense.amount));
    totalSpent += amount;

    if (expense.bank === 'banco_estado') {
      totalBancoEstado += amount;
    } else {
      totalFalabella += amount;
    }

    if (expense.type === 'operacional') {
      totalOperacional += amount;
    } else {
      totalPropio += amount;
    }

    const impact = calculateExpenseImpact(expense);
    expensesNetToFalabella += impact.netToFalabella;
    if (impact.netToFalabella > 0) {
      grossBeToFal += impact.netToFalabella;
    } else if (impact.netToFalabella < 0) {
      grossFalToBe += Math.abs(impact.netToFalabella);
    }

    sharedOperationalRefTotal += impact.sharedOperationalRef;
    sharedPersonalAbsorbedTotal += impact.sharedPersonalAbsorbed;
    sharedThirdPartyReceivableTotal += impact.sharedThirdPartyReceivable;
  }

  let settledNetToFalabella = 0;
  for (const settlement of monthSettlements) {
    const amount = Math.max(0, Math.round(settlement.amount));
    settledNetToFalabella += settlement.direction === 'BE_TO_FAL' ? amount : -amount;
  }

  const pendingNetToFalabella = expensesNetToFalabella - settledNetToFalabella;
  let pendingDirection = 'SETTLED';
  if (pendingNetToFalabella > 0) {
    pendingDirection = 'BE_TO_FAL';
  } else if (pendingNetToFalabella < 0) {
    pendingDirection = 'FAL_TO_BE';
  }

  return {
    monthKey,
    expenseCount: monthExpenses.length,
    totalSpent,
    totalBancoEstado,
    totalFalabella,
    totalOperacional,
    totalPropio,
    grossBeToFal,
    grossFalToBe,
    expensesNetToFalabella,
    settledNetToFalabella,
    pendingNetToFalabella,
    pendingDirection,
    pendingAmount: Math.abs(pendingNetToFalabella),
    sharedOperationalRefTotal,
    sharedPersonalAbsorbedTotal,
    sharedThirdPartyReceivableTotal,
    monthExpenses,
    monthSettlements,
  };
}
