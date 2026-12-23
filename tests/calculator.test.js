import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { calculateExpenseImpact, calculateMonthSummary } from '../src/domain/calculator.js';

function makeExpense(overrides) {
  return {
    description: 'Prueba',
    category: 'Otros',
    date: '2026-12-22',
    createdAt: '2026-12-22T12:00:00.000Z',
    ...overrides,
  };
}

describe('calculateExpenseImpact - matriz de 8 casos ($10.000)', () => {
  it('Caso 1: Banco Estado + Operacional + Individual => $0', () => {
    const impact = calculateExpenseImpact({
      amount: 10_000,
      bank: 'banco_estado',
      type: 'operacional',
      split: 'individual',
    });
    assert.equal(impact.netToFalabella, 0);
    assert.equal(impact.sharedOperationalRef, 0);
    assert.equal(impact.sharedPersonalAbsorbed, 0);
    assert.equal(impact.sharedThirdPartyReceivable, 0);
  });

  it('Caso 2: Banco Estado + Operacional + Compartido 50% => $0 y $5.000 ref.', () => {
    const impact = calculateExpenseImpact({
      amount: 10_000,
      bank: 'banco_estado',
      type: 'operacional',
      split: 'shared_50',
    });
    assert.equal(impact.netToFalabella, 0);
    assert.equal(impact.sharedOperationalRef, 5_000);
    assert.equal(impact.sharedThirdPartyReceivable, 0);
  });

  it('Caso 3: Falabella + Operacional + Individual => +$10.000 (BE -> Fal)', () => {
    const impact = calculateExpenseImpact({
      amount: 10_000,
      bank: 'falabella',
      type: 'operacional',
      split: 'individual',
    });
    assert.equal(impact.netToFalabella, 10_000);
    assert.equal(impact.sharedOperationalRef, 0);
    assert.equal(impact.sharedPersonalAbsorbed, 0);
  });

  it('Caso 4: Falabella + Operacional + Compartido 50% => +$5.000 (BE -> Fal) y $5.000 asumido', () => {
    const impact = calculateExpenseImpact({
      amount: 10_000,
      bank: 'falabella',
      type: 'operacional',
      split: 'shared_50',
    });
    assert.equal(impact.netToFalabella, 5_000);
    assert.equal(impact.sharedPersonalAbsorbed, 5_000);
  });

  it('Caso 5: Falabella + Propio + Individual => $0', () => {
    const impact = calculateExpenseImpact({
      amount: 10_000,
      bank: 'falabella',
      type: 'propio',
      split: 'individual',
    });
    assert.equal(impact.netToFalabella, 0);
    assert.equal(impact.sharedThirdPartyReceivable, 0);
  });

  it('Caso 6: Falabella + Propio + Compartido 50% => $0 y $5.000 por cobrar', () => {
    const impact = calculateExpenseImpact({
      amount: 10_000,
      bank: 'falabella',
      type: 'propio',
      split: 'shared_50',
    });
    assert.equal(impact.netToFalabella, 0);
    assert.equal(impact.sharedThirdPartyReceivable, 5_000);
  });

  it('Caso 7: Banco Estado + Propio + Individual => -$10.000 (Fal -> BE)', () => {
    const impact = calculateExpenseImpact({
      amount: 10_000,
      bank: 'banco_estado',
      type: 'propio',
      split: 'individual',
    });
    assert.equal(impact.netToFalabella, -10_000);
    assert.equal(impact.sharedThirdPartyReceivable, 0);
  });

  it('Caso 8 (Opción 1 confirmada): Banco Estado + Propio + Compartido 50% => -$10.000 (Fal -> BE) y $5.000 por cobrar', () => {
    const impact = calculateExpenseImpact({
      amount: 10_000,
      bank: 'banco_estado',
      type: 'propio',
      split: 'shared_50',
    });
    assert.equal(impact.netToFalabella, -10_000);
    assert.equal(impact.sharedThirdPartyReceivable, 5_000);
  });

  it('redondea correctamente montos impares en compartido 50%', () => {
    const impact = calculateExpenseImpact({
      amount: 1_501,
      bank: 'falabella',
      type: 'operacional',
      split: 'shared_50',
    });
    assert.equal(impact.netToFalabella, 751);
    assert.equal(impact.sharedPersonalAbsorbed, 750);
  });
});

describe('calculateMonthSummary', () => {
  const baseExpenses = [
    makeExpense({ id: '1', amount: 20_000, bank: 'falabella', type: 'operacional', split: 'individual' }),
    makeExpense({ id: '2', amount: 10_000, bank: 'falabella', type: 'operacional', split: 'shared_50' }),
    makeExpense({ id: '3', amount: 12_000, bank: 'banco_estado', type: 'operacional', split: 'shared_50' }),
    makeExpense({ id: '4', amount: 10_000, bank: 'banco_estado', type: 'propio', split: 'shared_50' }),
    makeExpense({ id: '5', amount: 50_000, bank: 'falabella', type: 'operacional', split: 'individual', date: '2026-11-30' }),
  ];

  it('filtra estrictamente por mes calendario y netea cruces bidireccionales', () => {
    const summary = calculateMonthSummary(baseExpenses, [], '2026-12');
    assert.equal(summary.expenseCount, 4);
    assert.equal(summary.totalSpent, 52_000);
    assert.equal(summary.totalBancoEstado, 22_000);
    assert.equal(summary.totalFalabella, 30_000);
    assert.equal(summary.totalOperacional, 42_000);
    assert.equal(summary.totalPropio, 10_000);
    assert.equal(summary.grossBeToFal, 25_000);
    assert.equal(summary.grossFalToBe, 10_000);
    assert.equal(summary.expensesNetToFalabella, 15_000);
    assert.equal(summary.pendingDirection, 'BE_TO_FAL');
    assert.equal(summary.pendingAmount, 15_000);
    assert.equal(summary.sharedOperationalRefTotal, 6_000);
    assert.equal(summary.sharedPersonalAbsorbedTotal, 5_000);
    assert.equal(summary.sharedThirdPartyReceivableTotal, 5_000);
  });

  it('soporta liquidación parcial, total y nuevos gastos posteriores', () => {
    const partialSettlement = [
      {
        id: 's1',
        monthKey: '2026-12',
        direction: 'BE_TO_FAL',
        amount: 10_000,
        settledAt: '2026-12-22T15:00:00.000Z',
      },
    ];
    const afterPartial = calculateMonthSummary(baseExpenses, partialSettlement, '2026-12');
    assert.equal(afterPartial.pendingDirection, 'BE_TO_FAL');
    assert.equal(afterPartial.pendingAmount, 5_000);

    const fullSettlement = [
      ...partialSettlement,
      {
        id: 's2',
        monthKey: '2026-12',
        direction: 'BE_TO_FAL',
        amount: 5_000,
        settledAt: '2026-12-22T16:00:00.000Z',
      },
    ];
    const afterFull = calculateMonthSummary(baseExpenses, fullSettlement, '2026-12');
    assert.equal(afterFull.pendingDirection, 'SETTLED');
    assert.equal(afterFull.pendingAmount, 0);

    const withNewExpense = [
      ...baseExpenses,
      makeExpense({ id: '6', amount: 4_000, bank: 'falabella', type: 'operacional', split: 'individual' }),
    ];
    const afterNewExpense = calculateMonthSummary(withNewExpense, fullSettlement, '2026-12');
    assert.equal(afterNewExpense.pendingDirection, 'BE_TO_FAL');
    assert.equal(afterNewExpense.pendingAmount, 4_000);
  });
});
