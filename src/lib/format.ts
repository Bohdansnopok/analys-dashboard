const currencyFormatters = new Map<string, Intl.NumberFormat>();
const dateFormatters = new Map<string, Intl.DateTimeFormat>();

export function formatCurrency(
  value: number,
  options: { currency?: string; maximumFractionDigits?: number } = {},
) {
  const currency = options.currency ?? "USD";
  const maximumFractionDigits = options.maximumFractionDigits ?? 2;
  const key = `${currency}:${maximumFractionDigits}`;
  let formatter = currencyFormatters.get(key);

  if (!formatter) {
    formatter = new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      maximumFractionDigits,
    });
    currencyFormatters.set(key, formatter);
  }

  return formatter.format(value);
}

export function formatDate(
  value: string | number | Date,
  options: Intl.DateTimeFormatOptions = {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  },
) {
  const key = JSON.stringify(options);
  let formatter = dateFormatters.get(key);

  if (!formatter) {
    formatter = new Intl.DateTimeFormat("en-US", options);
    dateFormatters.set(key, formatter);
  }

  return formatter.format(value instanceof Date ? value : new Date(value));
}

export function formatCalendarDate(date: string) {
  return formatDate(new Date(`${date}T00:00:00Z`));
}
