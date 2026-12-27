export function formatRupiahInput(value: string | number | null | undefined): string {
  if (value === null || value === undefined || value === "") return "";
  const digits = String(value).replace(/\D/g, "");
  if (!digits) return "";
  const normalized = digits.replace(/^0+(?=\d)/, "");
  return normalized.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

export function parseRupiahInput(value: string | number | null | undefined): number {
  if (value === null || value === undefined || value === "") return 0;
  const digits = String(value).replace(/\D/g, "");
  return digits ? Number(digits) : 0;
}

export function applyRupiahMask(event: Event): number | "" {
  const input = event.target as HTMLInputElement;
  const cursorPos = input.selectionStart ?? input.value.length;
  const digitsBeforeCursor = input.value.slice(0, cursorPos).replace(/\D/g, "").length;
  const rawDigits = input.value.replace(/\D/g, "");
  const normalizedDigits = rawDigits.replace(/^0+(?=\d)/, "");
  const formatted = formatRupiahInput(normalizedDigits);

  input.value = formatted;

  let newPos = 0;
  let digitCount = 0;
  while (newPos < formatted.length && digitCount < digitsBeforeCursor) {
    if (/\d/.test(formatted[newPos])) digitCount++;
    newPos++;
  }
  input.setSelectionRange(newPos, newPos);

  return normalizedDigits ? Number(normalizedDigits) : "";
}
