/** Tipo de chave PIX para o Hub de Cobrança Santander (dictKey). */
export function inferPixDictKeyType(pixKey: string): 'CPF' | 'CNPJ' | 'EMAIL' | 'PHONE' | 'EVP' {
  const k = pixKey.trim();
  if (k.includes('@')) return 'EMAIL';
  const digits = k.replace(/\D/g, '');
  if (digits.length === 11) return 'CPF';
  if (digits.length === 14) return 'CNPJ';
  if (/^\+?\d{10,13}$/.test(k.replace(/\s/g, ''))) return 'PHONE';
  return 'EVP';
}
