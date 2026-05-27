/**
 * IDs de boleto/cobrança Santander (Hub de Cobrança).
 * participantCode: somente [0-9A-Za-z ] — sem hífen ou outros símbolos.
 */
export function buildBankSlipIds(studentId: string, parcelaNumero: number): {
  nsuCode: string;
  bankNumber: string;
  clientNumber: string;
  participantCode: string;
} {
  const stamp = Date.now().toString().slice(-8);
  const sid = studentId.replace(/-/g, '').slice(0, 8);
  const sidDigits = sid.replace(/\D/g, '').padStart(8, '0').slice(0, 8);
  const clientNumberDigits = `${sidDigits}${String(parcelaNumero).padStart(2, '0')}`
    .replace(/\D/g, '')
    .slice(0, 15);
  return {
    nsuCode: `${stamp}${parcelaNumero}`.replace(/\D/g, '').slice(0, 20),
    bankNumber: `${parcelaNumero}${sid}${stamp}`.replace(/\D/g, '').slice(0, 13).padStart(13, '0'),
    clientNumber: clientNumberDigits.padStart(10, '0'),
    participantCode: `${stamp}${String(parcelaNumero).padStart(2, '0')}`.replace(/\D/g, '').slice(0, 25),
  };
}
