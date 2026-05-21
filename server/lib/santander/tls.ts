/**
 * Material TLS para mTLS com a API Santander.
 * Preferência: .pfx (SANTANDER_CERT_PFX_BASE64) ou par cert+chave PEM.
 */
export type SantanderTls = {
  pfx?: Buffer;
  passphrase?: string;
  certPem?: string;
  keyPem?: string;
};

export function loadSantanderTls():
  | { ok: true; tls: SantanderTls }
  | { ok: false; error: string; hint?: string } {
  const pfxB64 = (process.env.SANTANDER_CERT_PFX_BASE64 || '').trim();
  if (pfxB64) {
    try {
      return {
        ok: true,
        tls: {
          pfx: Buffer.from(pfxB64, 'base64'),
          passphrase: process.env.SANTANDER_CERT_PASSWORD || '',
        },
      };
    } catch {
      return { ok: false, error: 'SANTANDER_CERT_PFX_BASE64 inválido (Base64).' };
    }
  }

  const certB64 = (process.env.SANTANDER_CERT_PEM_BASE64 || '').trim();
  const keyB64 = (process.env.SANTANDER_KEY_PEM_BASE64 || '').trim();

  if (certB64 && keyB64) {
    try {
      return {
        ok: true,
        tls: {
          certPem: Buffer.from(certB64, 'base64').toString('utf8'),
          keyPem: Buffer.from(keyB64, 'base64').toString('utf8'),
        },
      };
    } catch {
      return { ok: false, error: 'SANTANDER_CERT_PEM_BASE64 ou SANTANDER_KEY_PEM_BASE64 inválido.' };
    }
  }

  if (certB64 && !keyB64) {
    return {
      ok: false,
      error: 'Foi informado só o certificado público (.cer), sem a chave privada.',
      hint:
        'O arquivo .cer sozinho não autentica a API. Peça ao financeiro o arquivo .pfx/.p12 (com senha) ou o par .key (chave privada) que foi gerado junto com este certificado.',
    };
  }

  return {
    ok: false,
    error: 'Certificado TLS não configurado no servidor.',
    hint:
      'Configure SANTANDER_CERT_PFX_BASE64 (recomendado) ou SANTANDER_CERT_PEM_BASE64 + SANTANDER_KEY_PEM_BASE64 no Vercel. O .cer enviado pelo financeiro precisa da chave privada correspondente.',
  };
}

export function hasTlsMaterial(tls: SantanderTls): boolean {
  return Boolean(tls.pfx || (tls.certPem && tls.keyPem));
}
