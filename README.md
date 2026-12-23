# Orden Financiero Personal

Aplicación web móvil progresiva (**PWA**) sin dependencias externas ni paso de compilación, pensada para registrar gastos en pesos chilenos (CLP) entre **Banco Estado** (cuenta **Operacional / fondo común**) y **Falabella** (cuenta **Propia**), distinguiendo tipo de gasto (**Operacional / Propio**) y modalidad (**Individual 100% / Compartido 50%**), con cálculo automático de cuánto transferir entre cuentas cada mes.

- **Contexto de uso:** vista pensada para móvil, ingreso manual rápido.
- **Lógica de negocio:** Falabella vs. Banco Estado, gastos Operacionales vs. Propios, y el interruptor de 50% compartido.
- **Resultado esperado:** ver cuánto hay que transferir de una cuenta a la otra.

## Reglas de cálculo de transferencias

Ejemplo con un gasto de **$10.000 CLP**:

| Banco pagador | Tipo | Modalidad | Transferencia entre cuentas | Referencia / Por cobrar 50% |
|---|---|---|---|---|
| Banco Estado | Operacional | Individual | $0 | $0 |
| Banco Estado | Operacional | Compartido 50% | $0 | $5.000 (ref. fondo común) |
| Falabella | Operacional | Individual | Banco Estado → Falabella: $10.000 | $0 |
| Falabella | Operacional | Compartido 50% | Banco Estado → Falabella: $5.000 | $5.000 (asumido en Falabella) |
| Falabella | Propio | Individual | $0 | $0 |
| Falabella | Propio | Compartido 50% | $0 | $5.000 (por cobrar a tercero) |
| Banco Estado | Propio | Individual | Falabella → Banco Estado: $10.000 | $0 |
| Banco Estado | Propio | Compartido 50% | Falabella → Banco Estado: $10.000 | $5.000 (por cobrar a tercero) |

## Funcionalidades

- **Ingreso rápido móvil**: teclado numérico CLP con separador de miles en vivo, selectores táctiles para banco, tipo y modalidad, y **vista previa instantánea** del impacto antes de guardar.
- **Resumen mensual**: dirección y monto exacto pendiente de transferencia, desglose visual por banco y por tipo, y referencias de gastos compartidos al 50%.
- **Liquidaciones parciales o totales**: registra transferencias realizadas en el mes y deshazlas si hubo un error.
- **Filtros y búsqueda**: filtra por banco, tipo, 50% o solo gastos que generan transferencia.
- **Almacenamiento local + respaldo**: guardado automático en `localStorage` (`orden_financiero_v1`), respaldo/restauración en **JSON** (combinar o reemplazar) y exportación **CSV** compatible con Excel en español.
- **Instalable como PWA**: manifiesto, íconos y Service Worker offline (se activa automáticamente bajo HTTPS, por ejemplo en GitHub Pages).

## Arquitectura sin dependencias

- `index.html`, `manifest.webmanifest`, `sw.js`, `icons/` — App shell instalable lista para servir estáticamente (por ejemplo directo en **GitHub Pages** desde `main`).
- `src/styles/` — Sistema de diseño en Vanilla CSS (`tokens.css`, `global.css`, `components.css`).
- `src/domain/` — Motor financiero puro y formateo CLP/fechas (`constants.js`, `format.js`, `calculator.js`).
- `src/storage/` — Persistencia local y exportación/importación JSON y CSV (`localStore.js`, `backup.js`).
- `src/ui/` y `src/main.js` — Renderizado modular seguro (escape HTML) y actualizaciones in-place para mantener el foco en móvil.
- `tests/` — Pruebas unitarias nativas con Node (`node --test`).

## Comandos

```bash
npm test    # Ejecuta pruebas unitarias con node --test (requiere Node 20+)
npm run dev # Levanta servidor local en http://127.0.0.1:5173
```
