const BAR_COUNT = 60;

function hashCode(code: string): number {
  let hash = 2166136261;
  for (const char of code) {
    hash ^= char.codePointAt(0) ?? 0;
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

// Детерминированный «штрих-код» из строки: одна и та же бронь всегда даёт
// одинаковый рисунок полос, без внешних библиотек.
export function barcodeBars(code: string): number[] {
  let state = hashCode(code) || 1;
  const bars: number[] = [];
  for (let index = 0; index < BAR_COUNT; index += 1) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    bars.push(1 + (state % 3));
  }
  return bars;
}
