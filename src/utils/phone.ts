// utils/phone.ts
export function normalizeToE164BR(input: string): string | null {
  if (!input) return null;
  const digits = String(input).replace(/\D/g, '');
  if (!digits) return null;
  // Se já começa com 55, só prefixa o '+', senão prefixa +55
  const withCountry = digits.startsWith('55') ? digits : `55${digits}`;
  return `+${withCountry}`;
}
