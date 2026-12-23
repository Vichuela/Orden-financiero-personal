import { calculateExpenseImpact } from '../domain/calculator.js';
import { BANK_LABELS, EXPENSE_CATEGORIES, TYPE_LABELS } from '../domain/constants.js';
import {
  formatClp,
  formatClpInputValue,
  formatMonthLabel,
  formatShortDate,
  formatTimestampShort,
  getCurrentMonthKey,
} from '../domain/format.js';
import { escapeHtml } from './dom.js';
import { icons } from './icons.js';

export const FILTERS = [
  { key: 'all', label: 'Todos' },
  { key: 'with_transfer', label: 'Con transferencia' },
  { key: 'banco_estado', label: 'Banco Estado' },
  { key: 'falabella', label: 'Falabella' },
  { key: 'operacional', label: 'Operacional' },
  { key: 'propio', label: 'Propio' },
  { key: 'shared_50', label: '50%' },
];

export function getImpactBannerModel(formState) {
  const impact = calculateExpenseImpact({
    amount: formState.amount,
    bank: formState.bank,
    type: formState.type,
    split: formState.split,
  });

  let cls = 'impact-preview';
  if (impact.netToFalabella > 0) {
    cls = 'impact-preview is-be-to-fal';
  } else if (impact.netToFalabella < 0) {
    cls = 'impact-preview is-fal-to-be';
  } else if (impact.sharedOperationalRef > 0 || impact.sharedThirdPartyReceivable > 0) {
    cls = 'impact-preview is-info';
  }

  return {
    cls,
    icon: impact.netToFalabella !== 0 ? icons.arrowRightLeft(18) : icons.info(18),
    text: impact.summaryText,
  };
}

export function renderMonthBar(monthKey) {
  const isCurrent = monthKey === getCurrentMonthKey();
  return `
    <header class="month-bar">
      <div class="month-bar-top">
        <div class="brand-mark">
          ${icons.brandMark()}
          <h1 class="brand-title">Orden Financiero</h1>
        </div>
        <button
          id="btn-open-backup"
          type="button"
          class="icon-action-btn"
          aria-label="Abrir respaldo y exportación"
        >
          ${icons.download(16)}
          <span>Respaldo</span>
        </button>
      </div>

      <nav class="month-stepper" aria-label="Selector de mes">
        <button id="btn-prev-month" type="button" class="stepper-btn" aria-label="Mes anterior">
          ${icons.chevronLeft(20)}
        </button>
        <div class="month-label-wrap">
          <span class="month-label" id="current-month-label">${escapeHtml(formatMonthLabel(monthKey))}</span>
          ${isCurrent ? '' : '<button id="btn-go-today" type="button" class="today-pill">Hoy</button>'}
        </div>
        <button id="btn-next-month" type="button" class="stepper-btn" aria-label="Mes siguiente">
          ${icons.chevronRight(20)}
        </button>
      </nav>
    </header>
  `;
}

export function renderTransferHeroCard(summary) {
  const {
    pendingDirection,
    pendingAmount,
    grossBeToFal,
    grossFalToBe,
    settledNetToFalabella,
    sharedOperationalRefTotal,
    sharedThirdPartyReceivableTotal,
    sharedPersonalAbsorbedTotal,
    expenseCount,
  } = summary;

  const isSettled = pendingDirection === 'SETTLED';
  const hasSecondary =
    sharedOperationalRefTotal > 0 ||
    sharedThirdPartyReceivableTotal > 0 ||
    sharedPersonalAbsorbedTotal > 0;

  let badgeHtml = `${icons.checkCircle(14)}<span>Al día</span>`;
  let badgeClass = 'hero-direction-badge';
  let helperLine =
    expenseCount === 0
      ? 'Agrega tus gastos del mes para calcular transferencias.'
      : 'No hay transferencias pendientes entre tus cuentas.';

  if (pendingDirection === 'BE_TO_FAL') {
    badgeHtml = '<span>Banco Estado → Falabella</span>';
    badgeClass = 'hero-direction-badge be-to-fal';
    helperLine = 'Transfiere desde tu cuenta Operacional hacia tu cuenta Propia.';
  } else if (pendingDirection === 'FAL_TO_BE') {
    badgeHtml = '<span>Falabella → Banco Estado</span>';
    badgeClass = 'hero-direction-badge fal-to-be';
    helperLine = 'Transfiere desde tu cuenta Propia hacia tu cuenta Operacional.';
  }

  const showMeta = grossBeToFal > 0 || grossFalToBe > 0 || settledNetToFalabella !== 0;

  return `
    <section aria-label="Transferencia neta del mes" style="display:flex;flex-direction:column;gap:10px">
      <div class="transfer-hero ${isSettled ? 'is-settled' : ''}" id="transfer-hero-card">
        <div class="hero-top-row">
          <span class="hero-eyebrow">${isSettled ? 'Cuentas cuadradas' : 'Por transferir este mes'}</span>
          <span class="${badgeClass}" id="hero-direction-badge">${badgeHtml}</span>
        </div>

        <div>
          <div class="hero-amount tabular" id="hero-pending-amount">${formatClp(pendingAmount)}</div>
          <p class="hero-subline">${helperLine}</p>
        </div>

        ${
          showMeta
            ? `
          <div class="hero-meta-grid">
            ${
              grossBeToFal > 0
                ? `<div class="hero-meta-row">
                    <span class="hero-meta-label">Cruces Banco Estado → Falabella</span>
                    <span class="hero-meta-value tabular">${formatClp(grossBeToFal)}</span>
                  </div>`
                : ''
            }
            ${
              grossFalToBe > 0
                ? `<div class="hero-meta-row">
                    <span class="hero-meta-label">Cruces Falabella → Banco Estado</span>
                    <span class="hero-meta-value tabular">${formatClp(grossFalToBe)}</span>
                  </div>`
                : ''
            }
            ${
              settledNetToFalabella !== 0
                ? `<div class="hero-meta-row">
                    <span class="hero-meta-label">Ya liquidado este mes</span>
                    <span class="hero-meta-value tabular">${settledNetToFalabella > 0 ? 'BE→Fal ' : 'Fal→BE '}${formatClp(Math.abs(settledNetToFalabella))}</span>
                  </div>`
                : ''
            }
          </div>`
            : ''
        }

        ${
          isSettled
            ? ''
            : `<div class="hero-actions">
                <button id="btn-open-settlement" type="button" class="btn-hero-primary">
                  <span>Liquidar transferencia</span>
                  ${icons.arrowRight(16)}
                </button>
              </div>`
        }
      </div>

      ${
        hasSecondary
          ? `
        <div class="hero-info-strip" aria-label="Referencias de gastos compartidos al 50%">
          ${
            sharedOperationalRefTotal > 0
              ? `<div class="info-strip-item" id="ref-operational-shared">
                  <div class="info-strip-left">
                    <span class="info-strip-title">Fondo común 50% (referencia)</span>
                    <span class="info-strip-subtitle">Pagado con Banco Estado · no genera transferencia</span>
                  </div>
                  <span class="info-strip-amount tabular">${formatClp(sharedOperationalRefTotal)}</span>
                </div>`
              : ''
          }
          ${
            sharedThirdPartyReceivableTotal > 0
              ? `<div class="info-strip-item" id="ref-third-party-receivable">
                  <div class="info-strip-left">
                    <span class="info-strip-title">50% por cobrar a tercero</span>
                    <span class="info-strip-subtitle">Gastos Propios compartidos · fuera del cruce interno</span>
                  </div>
                  <span class="info-strip-amount tabular">${formatClp(sharedThirdPartyReceivableTotal)}</span>
                </div>`
              : ''
          }
          ${
            sharedPersonalAbsorbedTotal > 0
              ? `<div class="info-strip-item" id="ref-personal-absorbed">
                  <div class="info-strip-left">
                    <span class="info-strip-title">50% asumido en Falabella</span>
                    <span class="info-strip-subtitle">Mitad propia de gastos Operacionales compartidos</span>
                  </div>
                  <span class="info-strip-amount tabular">${formatClp(sharedPersonalAbsorbedTotal)}</span>
                </div>`
              : ''
          }
        </div>`
          : ''
      }
    </section>
  `;
}

export function renderMonthBreakdown(summary) {
  const {
    totalSpent,
    totalBancoEstado,
    totalFalabella,
    totalOperacional,
    totalPropio,
    expenseCount,
    monthSettlements,
  } = summary;

  const bePercent = totalSpent > 0 ? Math.round((totalBancoEstado / totalSpent) * 100) : 50;
  const falPercent = totalSpent > 0 ? 100 - bePercent : 50;
  const opPercent = totalSpent > 0 ? Math.round((totalOperacional / totalSpent) * 100) : 50;
  const propPercent = totalSpent > 0 ? 100 - opPercent : 50;

  return `
    <section class="card" aria-label="Desglose del mes">
      <div class="section-header">
        <h2 class="section-title">Desglose del mes</h2>
        <span class="section-meta">${expenseCount} ${expenseCount === 1 ? 'gasto' : 'gastos'}</span>
      </div>

      <div class="breakdown-total-row">
        <span class="breakdown-total-label">Total registrado</span>
        <span class="breakdown-total-value tabular" id="breakdown-total-spent">${formatClp(totalSpent)}</span>
      </div>

      <div class="split-group">
        <div class="split-bar-track" aria-hidden="true">
          <div class="split-bar-segment is-be" style="width:${bePercent}%"></div>
          <div class="split-bar-segment is-fal" style="width:${falPercent}%"></div>
        </div>
        <div class="split-legend-row">
          <div class="legend-item">
            <span class="legend-label"><span class="legend-dot is-be"></span>Banco Estado</span>
            <span class="legend-value tabular">${formatClp(totalBancoEstado)}</span>
          </div>
          <div class="legend-item is-right">
            <span class="legend-label">Falabella<span class="legend-dot is-fal"></span></span>
            <span class="legend-value tabular">${formatClp(totalFalabella)}</span>
          </div>
        </div>
      </div>

      <div class="split-group">
        <div class="split-bar-track" aria-hidden="true">
          <div class="split-bar-segment is-op" style="width:${opPercent}%"></div>
          <div class="split-bar-segment is-prop" style="width:${propPercent}%"></div>
        </div>
        <div class="split-legend-row">
          <div class="legend-item">
            <span class="legend-label"><span class="legend-dot is-op"></span>Operacional</span>
            <span class="legend-value tabular">${formatClp(totalOperacional)}</span>
          </div>
          <div class="legend-item is-right">
            <span class="legend-label">Propio<span class="legend-dot is-prop"></span></span>
            <span class="legend-value tabular">${formatClp(totalPropio)}</span>
          </div>
        </div>
      </div>
    </section>

    ${
      monthSettlements.length > 0
        ? `
      <section class="card" aria-label="Transferencias liquidadas">
        <div class="section-header">
          <h2 class="section-title">Transferencias liquidadas</h2>
          <span class="section-meta">${monthSettlements.length}</span>
        </div>
        <div class="settlement-list">
          ${monthSettlements
            .map(
              (s) => `
            <div class="settlement-row">
              <div class="settlement-info">
                <span class="settlement-dir">${s.direction === 'BE_TO_FAL' ? 'Banco Estado → Falabella' : 'Falabella → Banco Estado'}</span>
                <span class="settlement-meta">${escapeHtml(formatTimestampShort(s.settledAt))}${s.note ? ` · ${escapeHtml(s.note)}` : ''}</span>
              </div>
              <div class="settlement-right">
                <span class="settlement-amount tabular">${formatClp(s.amount)}</span>
                <button type="button" class="btn-icon-subtle is-danger" aria-label="Deshacer liquidación" data-delete-settlement="${escapeHtml(s.id)}">
                  ${icons.trash(16)}
                </button>
              </div>
            </div>`,
            )
            .join('')}
        </div>
      </section>`
        : ''
    }
  `;
}

export function renderExpenseItem(expense) {
  const impact = calculateExpenseImpact(expense);

  let impactClass = 'expense-impact-text tabular';
  let impactLabel = 'Sin transferencia';

  if (impact.netToFalabella > 0) {
    impactClass = 'expense-impact-text is-be-to-fal tabular';
    impactLabel = `BE → Fal: ${formatClp(impact.netToFalabella)}`;
  } else if (impact.netToFalabella < 0) {
    impactClass = 'expense-impact-text is-fal-to-be tabular';
    impactLabel = `Fal → BE: ${formatClp(Math.abs(impact.netToFalabella))}`;
    if (impact.sharedThirdPartyReceivable > 0) {
      impactLabel += ` · Cobrar ${formatClp(impact.sharedThirdPartyReceivable)}`;
    }
  } else if (impact.sharedOperationalRef > 0) {
    impactClass = 'expense-impact-text is-info tabular';
    impactLabel = `Ref. 50%: ${formatClp(impact.sharedOperationalRef)}`;
  } else if (impact.sharedThirdPartyReceivable > 0) {
    impactClass = 'expense-impact-text is-info tabular';
    impactLabel = `Por cobrar 50%: ${formatClp(impact.sharedThirdPartyReceivable)}`;
  }

  return `
    <article class="expense-item" id="expense-item-${escapeHtml(expense.id)}">
      <div class="expense-item-top">
        <div class="expense-item-main">
          <span class="expense-desc">${escapeHtml(expense.description)}</span>
          <span class="expense-date-cat">${escapeHtml(formatShortDate(expense.date))} · ${escapeHtml(expense.category)}</span>
        </div>
        <span class="expense-amount tabular">${formatClp(expense.amount)}</span>
      </div>

      <div class="expense-badges">
        <span class="badge ${expense.bank === 'banco_estado' ? 'badge-be' : 'badge-fal'}">${escapeHtml(BANK_LABELS[expense.bank])}</span>
        <span class="badge badge-type">${escapeHtml(TYPE_LABELS[expense.type])}</span>
        ${expense.split === 'shared_50' ? '<span class="badge badge-shared">50%</span>' : ''}
      </div>

      <div class="expense-item-footer">
        <span class="${impactClass}">${escapeHtml(impactLabel)}</span>
        <div class="expense-actions">
          <button type="button" class="btn-icon-subtle" aria-label="Editar ${escapeHtml(expense.description)}" data-edit-expense="${escapeHtml(expense.id)}">
            ${icons.pencil(16)}
          </button>
          <button type="button" class="btn-icon-subtle is-danger" aria-label="Eliminar ${escapeHtml(expense.description)}" data-delete-expense="${escapeHtml(expense.id)}">
            ${icons.trash(16)}
          </button>
        </div>
      </div>
    </article>
  `;
}

export function filterExpenses(expenses, filter, query) {
  const q = String(query ?? '').trim().toLowerCase();
  return expenses.filter((expense) => {
    if (q) {
      const matchDesc = expense.description.toLowerCase().includes(q);
      const matchCat = expense.category.toLowerCase().includes(q);
      if (!matchDesc && !matchCat) return false;
    }
    switch (filter) {
      case 'banco_estado':
        return expense.bank === 'banco_estado';
      case 'falabella':
        return expense.bank === 'falabella';
      case 'operacional':
        return expense.type === 'operacional';
      case 'propio':
        return expense.type === 'propio';
      case 'shared_50':
        return expense.split === 'shared_50';
      case 'with_transfer':
        return calculateExpenseImpact(expense).netToFalabella !== 0;
      default:
        return true;
    }
  });
}

export function renderExpenseListInner(expenses, filter, query) {
  const filtered = filterExpenses(expenses, filter, query);
  if (filtered.length === 0) {
    return `
      <div class="empty-state">
        <h2 class="empty-title">Sin coincidencias</h2>
        <p class="empty-text">Prueba quitando el filtro o cambiando la búsqueda.</p>
        <button id="btn-clear-filters" type="button" class="btn-secondary" style="max-width:180px">
          Limpiar filtros
        </button>
      </div>
    `;
  }
  return `<div class="expense-list" id="expense-list">${filtered.map(renderExpenseItem).join('')}</div>`;
}

export function renderHistoryView(expenses, filter, query) {
  if (expenses.length === 0) {
    return `
      <div class="view-enter">
        <div class="empty-state">
          <div class="empty-icon-wrap">${icons.receipt(22)}</div>
          <h2 class="empty-title">Sin gastos en este mes</h2>
          <p class="empty-text">Registra tu primer movimiento indicando banco, tipo y si es compartido al 50%.</p>
          <button id="btn-empty-add" type="button" class="btn-primary" style="max-width:220px;margin-top:4px">
            ${icons.plus(18)}
            <span>Ingresar gasto</span>
          </button>
        </div>
      </div>
    `;
  }

  return `
    <section class="view-enter" aria-label="Movimientos del mes" style="display:flex;flex-direction:column;gap:12px">
      <div class="search-wrap">
        ${icons.search(16)}
        <input
          id="input-search-expenses"
          class="search-input"
          type="search"
          placeholder="Buscar por descripción o categoría…"
          value="${escapeHtml(query)}"
        />
      </div>

      <div class="filter-scroll" role="group" aria-label="Filtrar movimientos">
        ${FILTERS.map(
          (item) => `
          <button
            id="filter-${item.key}"
            type="button"
            class="filter-chip ${filter === item.key ? 'is-active' : ''}"
            aria-pressed="${filter === item.key}"
            data-filter="${item.key}"
          >${escapeHtml(item.label)}</button>`,
        ).join('')}
      </div>

      <div id="expense-list-container">
        ${renderExpenseListInner(expenses, filter, query)}
      </div>
    </section>
  `;
}

export function renderExpenseForm(formState, { isEdit = false, error = '' } = {}) {
  const banner = getImpactBannerModel(formState);
  return `
    <form class="expense-form" id="expense-form" novalidate>
      <div class="field-group">
        <label class="field-label" for="input-amount">Monto (CLP)</label>
        <div class="amount-box">
          <span class="amount-prefix" aria-hidden="true">$</span>
          <input
            id="input-amount"
            class="amount-input tabular"
            type="text"
            inputmode="numeric"
            autocomplete="off"
            placeholder="0"
            value="${escapeHtml(formatClpInputValue(formState.amount))}"
          />
        </div>
      </div>

      <div class="field-group" role="group" aria-labelledby="label-bank">
        <span class="field-label" id="label-bank">Banco con que pagaste</span>
        <div class="segmented-grid">
          <button
            id="btn-bank-banco_estado"
            type="button"
            class="seg-btn ${formState.bank === 'banco_estado' ? 'is-active is-be' : ''}"
            aria-pressed="${formState.bank === 'banco_estado'}"
            data-bank="banco_estado"
          >
            <span class="seg-btn-title">Banco Estado</span>
            <span class="seg-btn-sub">Cuenta Operacional</span>
          </button>
          <button
            id="btn-bank-falabella"
            type="button"
            class="seg-btn ${formState.bank === 'falabella' ? 'is-active is-fal' : ''}"
            aria-pressed="${formState.bank === 'falabella'}"
            data-bank="falabella"
          >
            <span class="seg-btn-title">Falabella</span>
            <span class="seg-btn-sub">Cuenta Propia</span>
          </button>
        </div>
      </div>

      <div class="field-group" role="group" aria-labelledby="label-type">
        <span class="field-label" id="label-type">Tipo de gasto</span>
        <div class="segmented-grid">
          <button
            id="btn-type-operacional"
            type="button"
            class="seg-btn ${formState.type === 'operacional' ? 'is-active' : ''}"
            aria-pressed="${formState.type === 'operacional'}"
            data-type="operacional"
          >
            <span class="seg-btn-title">Operacional</span>
            <span class="seg-btn-sub">Fondo común / hogar</span>
          </button>
          <button
            id="btn-type-propio"
            type="button"
            class="seg-btn ${formState.type === 'propio' ? 'is-active' : ''}"
            aria-pressed="${formState.type === 'propio'}"
            data-type="propio"
          >
            <span class="seg-btn-title">Propio</span>
            <span class="seg-btn-sub">Gasto personal</span>
          </button>
        </div>
      </div>

      <div class="field-group" role="group" aria-labelledby="label-split">
        <span class="field-label" id="label-split">Modalidad</span>
        <div class="segmented-grid">
          <button
            id="btn-split-individual"
            type="button"
            class="seg-btn ${formState.split === 'individual' ? 'is-active' : ''}"
            aria-pressed="${formState.split === 'individual'}"
            data-split="individual"
          >
            <span class="seg-btn-title">Individual</span>
            <span class="seg-btn-sub">100%</span>
          </button>
          <button
            id="btn-split-shared_50"
            type="button"
            class="seg-btn ${formState.split === 'shared_50' ? 'is-active is-shared' : ''}"
            aria-pressed="${formState.split === 'shared_50'}"
            data-split="shared_50"
          >
            <span class="seg-btn-title">Compartido</span>
            <span class="seg-btn-sub">50% / 50%</span>
          </button>
        </div>
      </div>

      <div class="${banner.cls}" id="live-impact-preview" role="status" aria-live="polite">
        ${banner.icon}
        <span class="tabular">${escapeHtml(banner.text)}</span>
      </div>

      <div class="field-group">
        <label class="field-label" for="input-description">Descripción breve (opcional)</label>
        <input
          id="input-description"
          class="text-input"
          type="text"
          maxlength="80"
          placeholder="Ej. ${escapeHtml(formState.category)} del mes"
          value="${escapeHtml(formState.description)}"
        />
      </div>

      <div class="field-group" role="group" aria-labelledby="label-category">
        <span class="field-label" id="label-category">Categoría</span>
        <div class="category-chips">
          ${EXPENSE_CATEGORIES.map(
            (cat) => `
            <button
              id="btn-cat-${cat.toLowerCase()}"
              type="button"
              class="chip-btn ${formState.category === cat ? 'is-active' : ''}"
              aria-pressed="${formState.category === cat}"
              data-category="${escapeHtml(cat)}"
            >${escapeHtml(cat)}</button>`,
          ).join('')}
        </div>
      </div>

      <div class="field-group">
        <label class="field-label" for="input-date">Fecha</label>
        <input
          id="input-date"
          class="text-input tabular"
          type="date"
          value="${escapeHtml(formState.date)}"
        />
      </div>

      <p class="form-error" id="expense-form-error" role="alert" ${error ? '' : 'hidden'}>${escapeHtml(error)}</p>

      <div class="form-actions-row">
        ${isEdit ? '<button id="btn-cancel-expense" type="button" class="btn-secondary" style="flex:1">Cancelar</button>' : ''}
        <button id="btn-submit-expense" type="submit" class="btn-primary" style="flex:${isEdit ? '1.4' : '1'}">
          ${icons.check(18)}
          <span>${isEdit ? 'Guardar cambios' : 'Guardar gasto'}</span>
        </button>
      </div>
    </form>
  `;
}

export function renderSummaryView(summary) {
  const recent = summary.monthExpenses.slice(0, 3);
  return `
    <div class="view-enter" style="display:flex;flex-direction:column;gap:16px">
      ${renderTransferHeroCard(summary)}
      ${renderMonthBreakdown(summary)}
      ${
        recent.length > 0
          ? `
        <section aria-label="Últimos movimientos">
          <div class="section-header" style="padding-inline:2px">
            <h2 class="section-title">Últimos gastos</h2>
            <button id="btn-see-all-movements" type="button" class="today-pill" style="display:inline-flex;align-items:center;gap:2px">
              <span>Ver todos (${summary.expenseCount})</span>
              ${icons.chevronRight(13)}
            </button>
          </div>
          <div class="expense-list">
            ${recent.map(renderExpenseItem).join('')}
          </div>
        </section>`
          : ''
      }
    </div>
  `;
}

export function renderAddView(formState, error) {
  return `
    <section class="card view-enter" aria-label="Ingresar nuevo gasto">
      <div class="section-header">
        <h2 class="section-title" style="font-size:17px">Ingresar gasto</h2>
        <span class="section-meta">Cálculo automático</span>
      </div>
      ${renderExpenseForm(formState, { isEdit: false, error })}
    </section>
  `;
}

export function renderBottomNav(activeTab) {
  return `
    <nav class="bottom-nav" aria-label="Navegación principal">
      <button id="nav-summary" type="button" class="nav-tab ${activeTab === 'summary' ? 'is-active' : ''}" ${activeTab === 'summary' ? 'aria-current="page"' : ''}>
        ${icons.wallet(21)}
        <span>Resumen</span>
      </button>
      <button id="nav-add" type="button" class="nav-tab ${activeTab === 'add' ? 'is-active' : ''}" ${activeTab === 'add' ? 'aria-current="page"' : ''}>
        <span class="nav-add-circle">${icons.plus(20)}</span>
        <span>Ingresar</span>
      </button>
      <button id="nav-history" type="button" class="nav-tab ${activeTab === 'history' ? 'is-active' : ''}" ${activeTab === 'history' ? 'aria-current="page"' : ''}>
        ${icons.listOrdered(21)}
        <span>Movimientos</span>
      </button>
    </nav>
  `;
}

export function renderSettlementModal(summary, settlementState) {
  const dirLabel =
    summary.pendingDirection === 'FAL_TO_BE'
      ? 'Falabella → Banco Estado'
      : 'Banco Estado → Falabella';

  return `
    <div class="sheet-backdrop" id="backdrop-settlement" role="dialog" aria-modal="true" aria-labelledby="settlement-modal-title">
      <div class="sheet-panel">
        <div class="sheet-header">
          <h2 class="sheet-title" id="settlement-modal-title">Liquidar transferencia</h2>
          <button id="btn-close-settlement" type="button" class="btn-icon-subtle" aria-label="Cerrar">${icons.x(20)}</button>
        </div>

        <p class="backup-block-desc" style="font-size:13px">
          Registra la transferencia realizada en <strong>${escapeHtml(formatMonthLabel(summary.monthKey))}</strong>
          de <strong>${dirLabel}</strong>. Puedes ingresar un monto parcial si aún no transfieres el total (${formatClp(summary.pendingAmount)}).
        </p>

        <form class="expense-form" id="settlement-form" novalidate>
          <div class="field-group">
            <label class="field-label" for="input-settlement-amount">Monto transferido (CLP)</label>
            <div class="amount-box">
              <span class="amount-prefix" aria-hidden="true">$</span>
              <input
                id="input-settlement-amount"
                class="amount-input tabular"
                type="text"
                inputmode="numeric"
                value="${escapeHtml(formatClpInputValue(settlementState.amount))}"
              />
            </div>
          </div>

          <div class="field-group">
            <label class="field-label" for="input-settlement-note">Nota opcional</label>
            <input
              id="input-settlement-note"
              class="text-input"
              type="text"
              maxlength="80"
              placeholder="Ej. Comprobante #123 o abono parcial"
              value="${escapeHtml(settlementState.note)}"
            />
          </div>

          <p class="form-error" id="settlement-form-error" role="alert" ${settlementState.error ? '' : 'hidden'}>${escapeHtml(settlementState.error)}</p>

          <div class="form-actions-row">
            <button id="btn-cancel-settlement" type="button" class="btn-secondary" style="flex:1">Cancelar</button>
            <button id="btn-confirm-settlement" type="submit" class="btn-primary" style="flex:1.4">
              ${icons.check(18)}
              <span>Confirmar</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  `;
}

export function renderBackupSheet({ selectedMonth, monthExpenses, allExpenses, allSettlements, pendingBackup, importError }) {
  return `
    <div class="sheet-backdrop" id="backdrop-backup" role="dialog" aria-modal="true" aria-labelledby="backup-sheet-title">
      <div class="sheet-panel">
        <div class="sheet-header">
          <h2 class="sheet-title" id="backup-sheet-title">Respaldo y exportación</h2>
          <button id="btn-close-backup" type="button" class="btn-icon-subtle" aria-label="Cerrar">${icons.x(20)}</button>
        </div>

        <div class="backup-block">
          <h3 class="backup-block-title">Respaldo completo (JSON)</h3>
          <p class="backup-block-desc">
            Tus datos viven localmente en este navegador (${allExpenses.length} ${allExpenses.length === 1 ? 'gasto' : 'gastos'} y ${allSettlements.length} ${allSettlements.length === 1 ? 'liquidación' : 'liquidaciones'}). Guarda una copia periódica para no perderlos.
          </p>
          <button id="btn-export-json" type="button" class="btn-primary">
            ${icons.download(18)}
            <span>Descargar respaldo JSON</span>
          </button>

          <input id="input-import-json" type="file" accept=".json,application/json" class="sr-only" />
          <button id="btn-trigger-import" type="button" class="btn-secondary">
            ${icons.upload(16)}
            <span>Importar respaldo JSON</span>
          </button>

          ${importError ? `<p class="form-error" role="alert">${escapeHtml(importError)}</p>` : ''}

          ${
            pendingBackup
              ? `<div class="backup-preview-box">
                  <span>Archivo válido: ${pendingBackup.expenses.length} ${pendingBackup.expenses.length === 1 ? 'gasto' : 'gastos'} y ${pendingBackup.settlements.length} ${pendingBackup.settlements.length === 1 ? 'liquidación' : 'liquidaciones'}. ¿Cómo deseas importarlo?</span>
                  <div class="form-actions-row">
                    <button id="btn-import-merge" type="button" class="btn-primary">Combinar</button>
                    <button id="btn-import-replace" type="button" class="btn-danger-outline">Reemplazar todo</button>
                  </div>
                </div>`
              : ''
          }
        </div>

        <div class="backup-block">
          <h3 class="backup-block-title">Exportar planilla (CSV / Excel)</h3>
          <p class="backup-block-desc">
            Incluye banco, tipo, modalidad 50%, monto a transferir y referencias en formato compatible con Excel en español.
          </p>
          <button id="btn-export-csv-month" type="button" class="btn-secondary" ${monthExpenses.length === 0 ? 'disabled' : ''}>
            ${icons.fileSpreadsheet(16)}
            <span>CSV de ${escapeHtml(formatMonthLabel(selectedMonth))}</span>
          </button>
          <button id="btn-export-csv-all" type="button" class="btn-secondary" ${allExpenses.length === 0 ? 'disabled' : ''}>
            ${icons.fileSpreadsheet(16)}
            <span>CSV histórico completo</span>
          </button>
        </div>

        <div class="backup-block">
          <h3 class="backup-block-title">Instalar en el celular (PWA)</h3>
          <ol class="pwa-steps">
            <li><strong>iPhone (Safari):</strong> toca Compartir → <em>Agregar a inicio</em>.</li>
            <li><strong>Android (Chrome):</strong> toca el menú (⋮) → <em>Instalar app</em> o <em>Agregar a pantalla principal</em>.</li>
          </ol>
        </div>
      </div>
    </div>
  `;
}

export function renderEditModal(formState, error) {
  return `
    <div class="sheet-backdrop" id="backdrop-edit" role="dialog" aria-modal="true" aria-labelledby="edit-expense-title">
      <div class="sheet-panel">
        <div class="sheet-header">
          <h2 class="sheet-title" id="edit-expense-title">Editar gasto</h2>
          <button id="btn-close-edit" type="button" class="btn-icon-subtle" aria-label="Cerrar">${icons.x(20)}</button>
        </div>
        ${renderExpenseForm(formState, { isEdit: true, error })}
      </div>
    </div>
  `;
}

export function renderDeleteModal(expense) {
  return `
    <div class="sheet-backdrop" id="backdrop-delete" role="dialog" aria-modal="true" aria-labelledby="delete-expense-title">
      <div class="sheet-panel">
        <div class="sheet-header">
          <h2 class="sheet-title" id="delete-expense-title">¿Eliminar gasto?</h2>
          <button id="btn-close-delete" type="button" class="btn-icon-subtle" aria-label="Cerrar">${icons.x(20)}</button>
        </div>
        <p class="backup-block-desc" style="font-size:14px">
          Se eliminará <strong>${escapeHtml(expense.description)}</strong> por <strong class="tabular">${formatClp(expense.amount)}</strong> y se recalculará la transferencia del mes.
        </p>
        <div class="form-actions-row">
          <button id="btn-cancel-delete" type="button" class="btn-secondary" style="flex:1">Cancelar</button>
          <button id="btn-confirm-delete" type="button" class="btn-danger-outline" style="flex:1">Eliminar</button>
        </div>
      </div>
    </div>
  `;
}
