const ZERO_DECIMAL_CURRENCIES = new Set(['JPY', 'KRW', 'VND', 'CLP', 'ISK']);
const THREE_DECIMAL_CURRENCIES = new Set(['KWD', 'BHD', 'OMR', 'JOD', 'TND']);

export function getCurrencyExponent(currency = 'USD'): number {
  const code = currency.trim().toUpperCase();
  if (ZERO_DECIMAL_CURRENCIES.has(code)) return 0;
  if (THREE_DECIMAL_CURRENCIES.has(code)) return 3;
  return 2;
}

export function roundHalfEven(value: number): number {
  if (!Number.isFinite(value)) return 0;
  const sign = value < 0 ? -1 : 1;
  const abs = Math.abs(value);
  const floor = Math.floor(abs);
  const frac = abs - floor;
  if (Math.abs(frac - 0.5) < 1e-9) {
    return sign * (floor % 2 === 0 ? floor : floor + 1);
  }
  return sign * Math.round(abs);
}

export function toMinorUnits(amount: number, currency = 'USD'): number {
  if (!Number.isFinite(amount)) return 0;
  const factor = 10 ** getCurrencyExponent(currency);
  return roundHalfEven(amount * factor);
}

export function fromMinorUnits(minor: number, currency = 'USD'): number {
  const exp = getCurrencyExponent(currency);
  const factor = 10 ** exp;
  return Number((minor / factor).toFixed(exp));
}

export function sumMinorUnits(values: number[]): number {
  let total = 0;
  for (const val of values) {
    total += Math.trunc(val);
  }
  return total;
}

export function multiplyMinorUnits(quantity: number, unitPriceMinor: number): number {
  const scaledQty = Math.round(quantity * 10_000);
  return roundHalfEven((scaledQty * Math.trunc(unitPriceMinor)) / 10_000);
}

export function formatMinorUnits(minor: number, currency = 'USD'): string {
  const exp = getCurrencyExponent(currency);
  return fromMinorUnits(minor, currency).toFixed(exp);
}
