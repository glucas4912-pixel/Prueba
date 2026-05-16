// ─── Estado de la calculadora ────────────────────────────────────────────────
const state = {
  current:    '0',   // número que se muestra en pantalla
  previous:   null,  // operando anterior
  operator:   null,  // operador pendiente (+, −, ×, ÷)
  expression: '',    // texto de la expresión completa (pantalla superior)
  waitingForNext: false // si el próximo dígito reemplaza la pantalla
};

// ─── Referencias al DOM ───────────────────────────────────────────────────────
const resultEl     = document.getElementById('result');
const expressionEl = document.getElementById('expression');

// ─── Helpers ──────────────────────────────────────────────────────────────────

// Actualiza la pantalla con el estado actual
function updateDisplay() {
  // Limita a 12 caracteres para que no desborde
  const display = state.current.length > 12
    ? parseFloat(state.current).toExponential(4)
    : state.current;

  resultEl.textContent    = display;
  expressionEl.textContent = state.expression;
}

// Animación de "pop" al mostrar resultado
function popAnimation() {
  resultEl.classList.remove('pop');
  // forzar reflow para reiniciar la animación CSS
  void resultEl.offsetWidth;
  resultEl.classList.add('pop');
}

// Convierte símbolo de pantalla a operador de JS
function toJsOperator(op) {
  const map = { '÷': '/', '×': '*', '−': '-', '+': '+' };
  return map[op] || op;
}

// Calcula y devuelve el resultado como string
function calculate(a, op, b) {
  const numA = parseFloat(a);
  const numB = parseFloat(b);
  let result;

  switch (op) {
    case '÷': result = numB !== 0 ? numA / numB : 'Error'; break;
    case '×': result = numA * numB; break;
    case '−': result = numA - numB; break;
    case '+': result = numA + numB; break;
    default:  result = numB;
  }

  if (result === 'Error') return 'Error';

  // Evitar problemas de punto flotante: redondear a 10 decimales
  const rounded = parseFloat(result.toFixed(10));
  return String(rounded);
}

// ─── Acciones ─────────────────────────────────────────────────────────────────

// Ingresa un dígito
function handleNumber(value) {
  if (state.waitingForNext) {
    state.current      = value;
    state.waitingForNext = false;
  } else {
    // No permitir más de 12 dígitos
    if (state.current.replace('.', '').replace('-', '').length >= 12) return;
    state.current = state.current === '0' ? value : state.current + value;
  }
  updateDisplay();
}

// Ingresa el punto decimal
function handleDecimal() {
  if (state.waitingForNext) {
    state.current      = '0.';
    state.waitingForNext = false;
    updateDisplay();
    return;
  }
  if (!state.current.includes('.')) {
    state.current += '.';
    updateDisplay();
  }
}

// Selecciona un operador
function handleOperator(op) {
  // Quitar resalte de todos los operadores
  document.querySelectorAll('.btn-op').forEach(b => b.classList.remove('active'));

  // Si ya había un operador pendiente y no estamos esperando nuevo número,
  // calculamos primero (permite encadenar: 3 + 5 × …)
  if (state.operator && !state.waitingForNext) {
    const res = calculate(state.previous, state.operator, state.current);
    state.current    = res;
    state.expression = `${res} ${op}`;
    state.previous   = res;
  } else {
    state.expression = `${state.current} ${op}`;
    state.previous   = state.current;
  }

  state.operator       = op;
  state.waitingForNext = true;

  // Resaltar el operador seleccionado
  document.querySelectorAll('.btn-op').forEach(b => {
    if (b.dataset.value === op) b.classList.add('active');
  });

  updateDisplay();
}

// Calcula el resultado final
function handleEquals() {
  if (!state.operator || state.previous === null) return;

  const expr   = state.expression.endsWith(state.operator)
    ? `${state.expression} ${state.current}`
    : state.expression;

  const result = calculate(state.previous, state.operator, state.current);

  state.expression = `${state.previous} ${state.operator} ${state.current} =`;
  state.current    = result;
  state.previous   = null;
  state.operator   = null;
  state.waitingForNext = true;

  // Quitar resalte de operadores
  document.querySelectorAll('.btn-op').forEach(b => b.classList.remove('active'));

  popAnimation();
  updateDisplay();
}

// Limpia todo (AC)
function handleClear() {
  state.current       = '0';
  state.previous      = null;
  state.operator      = null;
  state.expression    = '';
  state.waitingForNext = false;
  document.querySelectorAll('.btn-op').forEach(b => b.classList.remove('active'));
  updateDisplay();
}

// Cambia el signo (+/−)
function handleSign() {
  if (state.current === '0' || state.current === 'Error') return;
  state.current = state.current.startsWith('-')
    ? state.current.slice(1)
    : '-' + state.current;
  updateDisplay();
}

// Convierte a porcentaje
function handlePercent() {
  if (state.current === 'Error') return;
  state.current = String(parseFloat(state.current) / 100);
  updateDisplay();
}

// ─── Event delegation (un solo listener para todos los botones) ───────────────
document.querySelector('.buttons').addEventListener('click', (e) => {
  const btn = e.target.closest('.btn');
  if (!btn) return;

  const action = btn.dataset.action;
  const value  = btn.dataset.value;

  switch (action) {
    case 'number':   handleNumber(value);   break;
    case 'decimal':  handleDecimal();        break;
    case 'operator': handleOperator(value);  break;
    case 'equals':   handleEquals();         break;
    case 'clear':    handleClear();          break;
    case 'sign':     handleSign();           break;
    case 'percent':  handlePercent();        break;
  }
});

// ─── Soporte de teclado ───────────────────────────────────────────────────────
document.addEventListener('keydown', (e) => {
  if (e.key >= '0' && e.key <= '9')  handleNumber(e.key);
  else if (e.key === '.')             handleDecimal();
  else if (e.key === '+')             handleOperator('+');
  else if (e.key === '-')             handleOperator('−');
  else if (e.key === '*')             handleOperator('×');
  else if (e.key === '/')             { e.preventDefault(); handleOperator('÷'); }
  else if (e.key === 'Enter' || e.key === '=') handleEquals();
  else if (e.key === 'Escape')        handleClear();
  else if (e.key === '%')             handlePercent();
});

// ─── Inicializar ──────────────────────────────────────────────────────────────
updateDisplay();
