/**
 * Normaliza o campo `from` para a API Resend.
 * Aceita: `email@dominio.com` ou `Nome <email@dominio.com>`.
 */
export function normalizeResendFrom(raw: string | null | undefined, displayName?: string): string {
  const fallback = 'onboarding@resend.dev';
  const t = (raw || '').trim().replace(/\s+/g, ' ');
  if (!t) {
    return displayName ? `${displayName} <${fallback}>` : fallback;
  }

  const angle = t.match(/^(.+?)\s*<([^>]+)>$/);
  if (angle) {
    const name = angle[1].trim().replace(/^["']|["']$/g, '');
    const email = angle[2].trim().toLowerCase();
    return name ? `${name} <${email}>` : email;
  }

  const emailOnly = t.match(/[\w.+-]+@[\w.-]+\.[a-z]{2,}/i);
  const email = (emailOnly ? emailOnly[0] : t).trim().toLowerCase();
  const name = (displayName || '').trim();
  return name ? `${name} <${email}>` : email;
}

/** Domínio extraído do endereço (para mensagens de erro). */
export function domainFromFromAddress(from: string): string | null {
  const m = from.match(/@([\w.-]+\.[a-z]{2,})/i);
  return m ? m[1].toLowerCase() : null;
}
