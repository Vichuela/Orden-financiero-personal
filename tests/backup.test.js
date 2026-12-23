import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  generateCsv,
  mergeBackupData,
  parseAndValidateBackup,
  serializeBackupJson,
} from '../src/storage/backup.js';

const sampleExpenses = [
  {
    id: 'exp_1',
    amount: 10_000,
    bank: 'falabella',
    type: 'operacional',
    split: 'shared_50',
    description: 'Supermercado; "Lider"',
    category: 'Supermercado',
    date: '2026-12-22',
    createdAt: '2026-12-22T12:00:00.000Z',
  },
];

const sampleSettlements = [
  {
    id: 'set_1',
    monthKey: '2026-12',
    direction: 'BE_TO_FAL',
    amount: 5_000,
    settledAt: '2026-12-22T13:00:00.000Z',
    note: 'Transferencia mes',
  },
];

describe('backup JSON y CSV', () => {
  it('serializa, valida y reconstruye respaldo JSON v1', () => {
    const json = serializeBackupJson(sampleExpenses, sampleSettlements);
    const parsed = parseAndValidateBackup(json);
    assert.equal(parsed.ok, true);
    assert.equal(parsed.data.schemaVersion, 1);
    assert.deepEqual(parsed.data.expenses, sampleExpenses);
    assert.deepEqual(parsed.data.settlements, sampleSettlements);
  });

  it('rechaza JSON corrupto o esquema inválido', () => {
    assert.equal(parseAndValidateBackup('no-es-json').ok, false);
    assert.equal(
      parseAndValidateBackup('{"schemaVersion":2,"expenses":[],"settlements":[]}').ok,
      false,
    );
    assert.equal(
      parseAndValidateBackup(
        JSON.stringify({
          schemaVersion: 1,
          exportedAt: '2026-12-22T12:00:00.000Z',
          expenses: [{ ...sampleExpenses[0], amount: -100 }],
          settlements: [],
        }),
      ).ok,
      false,
    );
  });

  it('fusiona sin duplicar por ID o reemplaza todo', () => {
    const incoming = {
      schemaVersion: 1,
      exportedAt: '2026-12-22T14:00:00.000Z',
      expenses: [sampleExpenses[0], { ...sampleExpenses[0], id: 'exp_2', amount: 20_000 }],
      settlements: sampleSettlements,
    };

    const merged = mergeBackupData(
      { expenses: sampleExpenses, settlements: sampleSettlements },
      incoming,
      'merge',
    );
    assert.equal(merged.expenses.length, 2);
    assert.equal(merged.settlements.length, 1);

    const replaced = mergeBackupData(
      { expenses: [...sampleExpenses, { ...sampleExpenses[0], id: 'exp_old' }], settlements: [] },
      incoming,
      'replace',
    );
    assert.deepEqual(
      replaced.expenses.map((e) => e.id),
      ['exp_1', 'exp_2'],
    );
  });

  it('genera CSV con BOM UTF-8, separador ; y escape de comillas', () => {
    const csv = generateCsv(sampleExpenses);
    assert.equal(csv.startsWith('\uFEFF'), true);
    assert.equal(csv.includes('"Supermercado; ""Lider"""'), true);
    assert.equal(csv.includes(';5000;Banco Estado -> Falabella;0;0'), true);
  });
});
