/**
 * Utilitários para envio de mensagens via WhatsApp (link wa.me, sem API oficial).
 * Usado em Inadimplência, Alunos, Riscos, Pacientes, etc.
 */
import type { WhatsAppTemplate } from '../features/documentos/types';

/** Templates padrão quando não configurados em school_settings */
export const DEFAULT_WHATSAPP_TEMPLATES: WhatsAppTemplate[] = [
  { key: 'inadimplencia', label: 'Cobrança inadimplência', message: 'Olá {{nome}}, identificamos parcelas em aberto no valor de {{valor}}. Entre em contato para regularizar.' },
  { key: 'lembrete_parcela', label: 'Lembrete de parcela', message: 'Olá {{nome}}, sua parcela de {{valor}} vence em {{data}}. Acesse o portal para pagar.' },
  { key: 'aluno_recado', label: 'Recado geral (alunos)', message: 'Olá {{nome}}, temos um recado importante para você. Acesse o portal do aluno.' },
  { key: 'risco_cancelamento', label: 'Aluno em risco', message: 'Olá {{nome}}, estamos aqui para ajudar. Entre em contato para conversarmos sobre sua matrícula no curso {{curso}}.' },
  { key: 'paciente_consulta', label: 'Lembrete de consulta', message: 'Olá {{nome}}, lembrete: sua consulta está agendada para {{data}}. Confirme sua presença.' },
  { key: 'paciente_geral', label: 'Contato paciente', message: 'Olá {{nome}}, entramos em contato sobre seu atendimento.' },
];

/**
 * Formata o número para o link wa.me (apenas dígitos, com 55 se necessário).
 */
export function formatPhoneForWhatsApp(phoneRaw: string): string | null {
  const digits = (phoneRaw || '').replace(/\D/g, '');
  if (!digits || digits.length < 10) return null;
  const hasCountry = digits.length > 11 && digits.startsWith('55');
  return hasCountry ? digits : `55${digits}`;
}

/**
 * Substitui placeholders {{chave}} no texto pela variável correspondente.
 */
export function replacePlaceholders(text: string, vars: Record<string, string>): string {
  let result = text;
  for (const [key, value] of Object.entries(vars)) {
    if (value != null && value !== undefined) {
      result = result.replace(new RegExp(`\\{\\{${key}\\}\\}`, 'gi'), String(value));
    }
  }
  return result;
}

/**
 * Retorna a mensagem do template com placeholders substituídos.
 */
export function getTemplateMessage(
  templates: WhatsAppTemplate[] | undefined,
  key: string,
  vars: Record<string, string>
): string {
  const template = (templates || []).find(t => t.key === key)
    ?? DEFAULT_WHATSAPP_TEMPLATES.find(t => t.key === key);
  const raw = template?.message ?? '';
  return replacePlaceholders(raw, vars);
}

/**
 * Gera o link wa.me para abrir o WhatsApp com a mensagem pré-preenchida.
 */
export function buildWhatsAppLink(phoneRaw: string, message: string): string {
  const phone = formatPhoneForWhatsApp(phoneRaw);
  if (!phone) return '#';
  const text = encodeURIComponent(message || 'Olá, preciso de informações.');
  return `https://wa.me/${phone}?text=${text}`;
}
