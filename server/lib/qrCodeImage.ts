/**
 * Helper para gerar a imagem do QR Code (PNG base64) a partir do texto EMV "copia e cola" do PIX.
 *
 * O Santander (Hub de Cobrança) frequentemente devolve apenas o texto EMV, sem a imagem;
 * o Mercado Pago já devolve a imagem (qr_code_base64), mas, por segurança, também usamos
 * este helper como fallback quando a imagem vier vazia.
 */
import QRCode from 'qrcode';

/**
 * Gera PNG base64 (sem o prefixo `data:image/png;base64,`) a partir do texto EMV do PIX.
 * Retorna string vazia em caso de erro (não derruba o fluxo de geração de cobrança).
 */
export async function generatePixQrCodePngBase64(emvText: string): Promise<string> {
  const text = (emvText || '').trim();
  if (!text) return '';
  try {
    // Gera DataURL e tira o prefixo, para alinhar com o formato esperado pelo front
    // (que prefixa "data:image/png;base64," ao renderizar).
    const dataUrl = await QRCode.toDataURL(text, {
      errorCorrectionLevel: 'M',
      margin: 1,
      width: 320,
      color: { dark: '#000000', light: '#FFFFFF' },
    });
    const prefix = 'data:image/png;base64,';
    return dataUrl.startsWith(prefix) ? dataUrl.slice(prefix.length) : dataUrl;
  } catch (err) {
    console.warn('[qrCodeImage] Falha ao gerar QR Code a partir do EMV:', err);
    return '';
  }
}
