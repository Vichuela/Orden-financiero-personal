import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  formatClp,
  formatClpInputValue,
  formatMonthLabel,
  formatShortDate,
  isValidIsoDate,
  isValidMonthKey,
  parseClpInput,
  shiftMonthKey,
} from '../src/domain/format.js';

describe('formatClp y parseClpInput', () => {
  it('formatea CLP con punto de miles determinístico', () => {
    assert.equal(formatClp(0), '$0');
    assert.equal(formatClp(950), '$950');
    assert.equal(formatClp(15_990), '$15.990');
    assert.equal(formatClp(1_250_000), '$1.250.000');
    assert.equal(formatClp(-5_000), '-$5.000');
  });

  it('parsea entradas sucias dejando solo dígitos enteros', () => {
    assert.equal(parseClpInput('$15.990'), 15_990);
    assert.equal(parseClpInput('abc'), 0);
    assert.equal(parseClpInput(''), 0);
    assert.equal(formatClpInputValue(0), '');
    assert.equal(formatClpInputValue(25_000), '25.000');
  });
});

describe('utilidades de meses y fechas', () => {
  it('maneja cambios de año al avanzar y retroceder meses', () => {
    assert.equal(shiftMonthKey('2026-12', 1), '2027-01');
    assert.equal(shiftMonthKey('2027-01', -1), '2026-12');
    assert.equal(shiftMonthKey('2026-06', 2), '2026-08');
  });

  it('formatea etiquetas en español y valida fechas', () => {
    assert.equal(formatMonthLabel('2026-12'), 'Diciembre 2026');
    assert.equal(formatMonthLabel('2027-01'), 'Enero 2027');
    assert.equal(formatShortDate('2026-12-22'), '22 dic');
    assert.equal(isValidIsoDate('2026-12-22'), true);
    assert.equal(isValidIsoDate('2026-02-30'), false);
    assert.equal(isValidMonthKey('2026-12'), true);
    assert.equal(isValidMonthKey('2026-13'), false);
  });
});
