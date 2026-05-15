/** Mensagem amigável a partir da resposta de erro da Resend. */
export function formatResendError(raw: string, context?: { from?: string }): string {
  const t = (raw || '').trim();
  if (!t) return 'Falha ao enviar e-mail (Resend sem detalhes).';

  let msg = t;
  try {
    const j = JSON.parse(t) as { message?: string };
    if (j.message) msg = j.message.trim();
  } catch {
    /* não é JSON */
  }

  if (/domain is not verified/i.test(msg)) {
    const domainMatch = msg.match(/The\s+([^\s]+)\s+domain/i);
    const domain = domainMatch?.[1] || 'seu domínio';
    const fromHint = context?.from ? `\nRemetente usado na requisição: ${context.from}` : '';
    return (
      `A Resend recusou o remetente @${domain.replace(/^@/, '')}. ` +
      `Se o domínio já aparece como "Verified" no painel da Resend, quase sempre é uma destas causas:\n\n` +
      `1) A variável RESEND_API_KEY no Vercel é de **outra conta** Resend (não a que verificou o domínio).\n` +
      `2) A API Key foi criada com permissão **"Sending access"** restrita a outro domínio — crie uma chave com acesso a ${domain} ou "Full access".\n` +
      `3) O e-mail salvo no portal tem typo ou espaço (use só: solinformativos@solinstituto.com.br).\n\n` +
      `Confira: Resend → API Keys e Resend → Domains (mesma conta).${fromHint}`
    );
  }

  if (/api key is invalid/i.test(msg)) {
    return (
      'A chave RESEND_API_KEY no Vercel está inválida ou incompleta. ' +
      'Na Resend → API Keys, crie uma chave nova (o token completo só aparece uma vez), ' +
      'copie o valor que começa com re_ e cole em Vercel → Settings → Environment Variables → RESEND_API_KEY. ' +
      'Depois faça Redeploy do projeto.'
    );
  }

  if (/only send to your own email/i.test(msg)) {
    return (
      'Conta Resend em modo teste: só envia para o e-mail da conta. ' +
      'Verifique o domínio solinstituto.com.br ou use onboarding@resend.dev para testes.'
    );
  }

  return msg.length > 400 ? `${msg.slice(0, 400)}…` : msg;
}
