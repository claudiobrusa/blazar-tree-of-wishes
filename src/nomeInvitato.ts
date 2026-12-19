export function nomeInvitato(values: string[]): string {
  if (values.length !== 1 || values[0].length > 160) return '';
  const raw = values[0].normalize('NFC');
  if (!/^[\p{L}\p{M} .'\u2019\u02BC\u00A0\u2010\u2011-]+$/u.test(raw)) return '';
  const name = raw.replace(/[ \u00A0]+/gu, ' ').trim();
  return name.length <= 50 && /^\p{L}/u.test(name) ? name : '';
}
