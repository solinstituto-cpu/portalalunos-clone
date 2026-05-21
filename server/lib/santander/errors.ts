export function formatSantanderApiError(status: number, body: string, parsed?: Record<string, unknown>): string {
  const fault = parsed?.fault as { faultstring?: string; detail?: { errorcode?: string } } | undefined;
  if (fault?.faultstring) {
    const code = fault.detail?.errorcode || '';
    if (code === 'messaging.adaptors.http.flow.ApplicationNotFound') {
      return (
        `PIX Santander (HTTP ${status}): rota não habilitada na sua aplicação do portal (` +
        `ApplicationNotFound). O produto "Pix - Geração de QR Code" usa o Hub de Cobrança, não /pix/v2/cob. ` +
        `Defina SANTANDER_PIX_API_MODE=collection e configure SANTANDER_WORKSPACE_ID e SANTANDER_COVENANT_CODE.`
      );
    }
    return `PIX Santander (HTTP ${status}): ${fault.faultstring}${code ? ` (${code})` : ''}`;
  }

  const msg =
    (parsed?.message as string) ||
    (parsed?.detail as string) ||
    (parsed?.error as string) ||
    body.slice(0, 400);
  return `PIX Santander (HTTP ${status}): ${msg}`;
}
