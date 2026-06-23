import { useState, useEffect } from 'react';
import {
  getNotificationTypes,
  upsertNotificationType,
  deleteNotificationType,
  getNotificationConfig,
  setNotificationConfig,
  triggerSendNotifications,
  type NotificationTypeItem,
  type NotificationTypeKind,
} from '../lib/supabaseService';
import { sendNotificationTestEmail } from '../lib/notificationTestService';

const TYPE_LABELS: Record<NotificationTypeKind, string> = {
  frequencia: 'Frequência',
  aniversario: 'Aniversário',
  feriados_ferias: 'Feriados e Férias',
  financeiro: 'Financeiro',
  matricula: 'Matrícula (boas-vindas)',
  custom: 'Personalizado',
};

const TYPE_ORDER: NotificationTypeKind[] = [
  'aniversario',
  'matricula',
  'feriados_ferias',
  'frequencia',
  'financeiro',
  'custom',
];

function sortNotificationItems(list: NotificationTypeItem[]): NotificationTypeItem[] {
  return [...list].sort((a, b) => {
    const orderA = TYPE_ORDER.indexOf(a.type);
    const orderB = TYPE_ORDER.indexOf(b.type);
    if (orderA !== orderB) return orderA - orderB;
    const systemFirst = (a.is_system ? 0 : 1) - (b.is_system ? 0 : 1);
    if (systemFirst !== 0) return systemFirst;
    return (a.name || '').localeCompare(b.name || '', 'pt-BR');
  });
}

const PLACEHOLDERS: Record<string, string> = {
  nome_aluno: 'Nome do aluno',
  quantidade_faltas: 'Número de faltas',
  nome_evento: 'Nome do feriado/férias',
  data_inicio: 'Data de início prevista do curso (campo da matrícula; em feriados/férias: início do período)',
  data_fim: 'Data de término',
  descricao: 'Descrição do período',
  parcelas_em_atraso: 'Quantidade de parcelas em atraso',
  parcelas_vencendo: 'Quantidade de parcelas vencendo em breve',
  total_devido: 'Total devido (R$)',
  detalhes_parcelas: 'Lista de parcelas (número, vencimento, valor, status)',
  nome_curso: 'Nome do curso',
  nome_turma: 'Nome da turma',
  data_matricula: 'Data da matrícula (dd/mm/aaaa; se omitida no envio, usa a data corrente no servidor)',
  nome_escola: 'Nome da escola (Configurações da escola)',
  link_portal: 'URL do portal do aluno (montada no envio: Origin ou PORTAL_PUBLIC_URL / VITE_APP_URL + base path)',
  email_contato: 'E-mail de contato da escola',
  link_email_contato: 'Href do link de e-mail (mailto:… ou # se não houver e-mail)',
  telefone_contato: 'Telefone da escola',
  nome_remetente: 'Nome na assinatura (coordenador da escola ou "Secretaria Acadêmica")',
};

/** Valores fictícios só para pré-visualização no painel (não são enviados). */
const PREVIEW_SAMPLE_VALUES: Record<string, string> = {
  nome_aluno: 'Maria Silva (exemplo)',
  nome_curso: 'Massagem terapêutica integrativa',
  nome_turma: 'Turma A — manhã',
  data_matricula: '09/05/2026',
  quantidade_faltas: '5',
  nome_evento: 'Recesso de julho',
  data_inicio: '01/07/2026',
  data_fim: '31/07/2026',
  descricao: 'Período de recesso escolar — texto de exemplo.',
  parcelas_em_atraso: '2',
  parcelas_vencendo: '1',
  total_devido: 'R$ 1.250,00',
  detalhes_parcelas:
    '<table style="border-collapse:collapse;width:100%;max-width:480px;font-size:13px"><thead><tr style="background:#f1f5f9"><th style="border:1px solid #e2e8f0;padding:8px;text-align:left">Parcela</th><th style="border:1px solid #e2e8f0;padding:8px">Vencimento</th><th style="border:1px solid #e2e8f0;padding:8px">Valor</th><th style="border:1px solid #e2e8f0;padding:8px">Status</th></tr></thead><tbody>' +
    '<tr><td style="border:1px solid #e2e8f0;padding:8px">3/12</td><td style="border:1px solid #e2e8f0;padding:8px">05/05/2026</td><td style="border:1px solid #e2e8f0;padding:8px">R$ 450,00</td><td style="border:1px solid #e2e8f0;padding:8px">Atraso</td></tr>' +
    '<tr><td style="border:1px solid #e2e8f0;padding:8px">4/12</td><td style="border:1px solid #e2e8f0;padding:8px">12/05/2026</td><td style="border:1px solid #e2e8f0;padding:8px">R$ 450,00</td><td style="border:1px solid #e2e8f0;padding:8px">A vencer</td></tr></tbody></table>',
  nome_escola: 'Escola Sol (exemplo)',
  link_portal: 'https://exemplo.com/portalsolalunos/aluno',
  email_contato: 'secretaria@exemplo.com',
  link_email_contato: 'mailto:secretaria@exemplo.com',
  telefone_contato: '(11) 99999-0000',
  nome_remetente: 'Secretaria Acadêmica',
};

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Substitui placeholders conhecidos e marca os desconhecidos para prévia. */
function fillPlaceholdersForPreview(template: string, forHtml: boolean): string {
  let out = template;
  for (const [key, sample] of Object.entries(PREVIEW_SAMPLE_VALUES)) {
    out = out.replaceAll(`{${key}}`, sample);
  }
  if (forHtml) {
    out = out.replace(/\{([a-zA-Z0-9_]+)\}/g, (_m, key: string) => {
      return `<span style="background:#fef3c7;color:#92400e;padding:2px 6px;border-radius:4px;font-size:12px">{${key}} — sem exemplo</span>`;
    });
  } else {
    out = out.replace(/\{([a-zA-Z0-9_]+)\}/g, '[$1 — placeholder não mapeado]');
  }
  return out;
}

function buildPreviewHtmlDocument(body: string, bodyIsHtml: boolean): string {
  const filled = fillPlaceholdersForPreview(body, bodyIsHtml);
  if (bodyIsHtml) {
    const trimmed = filled.trim();
    if (/^<!DOCTYPE/i.test(trimmed) || /^<html[\s>]/i.test(trimmed)) {
      return trimmed;
    }
    return `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><base target="_blank" rel="noopener noreferrer"></head><body style="margin:0;background:#f8fafc;">${filled}</body></html>`;
  }
  return `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;font-family:system-ui,sans-serif;padding:16px;background:#f8fafc;"><pre style="white-space:pre-wrap;word-break:break-word;margin:0;font-size:14px;line-height:1.65;color:#334155;">${escapeHtml(filled)}</pre></body></html>`;
}

export default function Notificadores() {
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<NotificationTypeItem[]>([]);
  const [senderEmail, setSenderEmail] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<NotificationTypeItem | null>(null);
  const [sending, setSending] = useState(false);
  const [senderSavedOk, setSenderSavedOk] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [testModalItem, setTestModalItem] = useState<NotificationTypeItem | null>(null);
  const [testEmailInput, setTestEmailInput] = useState('');
  const [testSending, setTestSending] = useState(false);
  const [form, setForm] = useState({
    name: '',
    type: 'custom' as NotificationTypeKind,
    description: '',
    faltasMin: '3',
    diasAntes: '0',
    diasAntesVencimento: '5',
    subject: '',
    body: '',
    bodyIsHtml: false,
  });

  useEffect(() => {
    load();
  }, []);

  const load = async () => {
    setLoading(true);
    const [types, email] = await Promise.all([
      getNotificationTypes(),
      getNotificationConfig('sender_email'),
    ]);
    setItems(sortNotificationItems(types));
    setSenderEmail(email || '');
    setLoading(false);
  };

  const openEdit = (item: NotificationTypeItem) => {
    setEditing(item);
    const cfg = item.config as { faltas_min?: number; dias_antes?: number; dias_antes_vencimento?: number; body_is_html?: boolean };
    setForm({
      name: item.name,
      type: item.type,
      description: item.description || '',
      faltasMin: String(cfg.faltas_min ?? 3),
      diasAntes: String(cfg.dias_antes ?? 0),
      diasAntesVencimento: String(cfg.dias_antes_vencimento ?? 5),
      subject: item.subject_template,
      body: item.body_template,
      bodyIsHtml: Boolean(cfg.body_is_html),
    });
    setShowModal(true);
  };

  const openNew = () => {
    setEditing(null);
    setForm({
      name: '',
      type: 'custom',
      description: '',
      faltasMin: '3',
      diasAntes: '0',
      diasAntesVencimento: '5',
      subject: 'Aviso',
      body: '',
      bodyIsHtml: false,
    });
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditing(null);
    setPreviewOpen(false);
  };

  const openTestModal = (item: NotificationTypeItem) => {
    setTestModalItem(item);
    setTestEmailInput(senderEmail.trim() || '');
  };

  const closeTestModal = () => {
    setTestModalItem(null);
    setTestEmailInput('');
    setTestSending(false);
  };

  const handleSendTest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!testModalItem) return;
    const email = testEmailInput.trim();
    if (!email.includes('@')) {
      alert('Digite um e-mail válido.');
      return;
    }
    setTestSending(true);
    const result = await sendNotificationTestEmail(testModalItem.id, email);
    setTestSending(false);
    if (result.ok) {
      alert(result.message || 'E-mail de teste enviado.');
      closeTestModal();
    } else {
      const detail = result.debug ? `\n\nDetalhe técnico:\n${result.debug}` : '';
      alert(`${result.error || 'Falha ao enviar o teste.'}${detail}\n\nVeja também o console (F12) — filtro: Portal API`);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      alert('Nome é obrigatório.');
      return;
    }
    if (!form.subject.trim()) {
      alert('Assunto do e-mail é obrigatório.');
      return;
    }
    const config: Record<string, unknown> = {};
    if (form.type === 'frequencia') {
      const n = parseInt(form.faltasMin, 10);
      config.faltas_min = isNaN(n) ? 3 : Math.max(1, n);
    }
    if (form.type === 'aniversario' || form.type === 'feriados_ferias') {
      const n = parseInt(form.diasAntes, 10);
      config.dias_antes = isNaN(n) ? 0 : Math.max(0, n);
    }
    if (form.type === 'financeiro') {
      const n = parseInt(form.diasAntesVencimento, 10);
      config.dias_antes_vencimento = isNaN(n) ? 5 : Math.max(1, n);
    }
    config.body_is_html = form.bodyIsHtml;
    const payload: Partial<NotificationTypeItem> = {
      id: editing?.id,
      name: form.name.trim(),
      type: form.type,
      description: form.description.trim() || undefined,
      config,
      subject_template: form.subject.trim(),
      body_template: form.body.trim(),
      is_active: editing?.is_active ?? true,
    };
    const result = await upsertNotificationType(payload);
    if (result) {
      await load();
      closeModal();
      alert(editing ? 'Aviso atualizado!' : 'Aviso criado!');
    } else {
      alert('Erro ao salvar. Verifique se a tabela notification_types existe no Supabase.');
    }
  };

  const handleToggleActive = async (item: NotificationTypeItem) => {
    const updated = await upsertNotificationType({
      ...item,
      is_active: !item.is_active,
    });
    if (updated) await load();
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Excluir este aviso?')) return;
    const ok = await deleteNotificationType(id);
    if (ok) await load();
  };

  const handleSaveSenderEmail = async () => {
    const ok = await setNotificationConfig('sender_email', senderEmail.trim());
    if (ok) {
      setSenderSavedOk(true);
      setTimeout(() => setSenderSavedOk(false), 3000);
      alert('E-mail do remetente salvo!');
    } else {
      alert('Erro ao salvar.');
    }
  };

  const cronSecret = (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_NOTIFICATION_CRON_SECRET != null)
    ? String(import.meta.env.VITE_NOTIFICATION_CRON_SECRET)
    : '';
  const handleSendNow = async () => {
    if (!cronSecret.trim()) {
      alert('Para usar "Enviar agora", configure no .env a variável VITE_NOTIFICATION_CRON_SECRET com o mesmo valor do NOTIFICATION_CRON_SECRET da Edge Function (Supabase → Edge Functions → Secrets).');
      return;
    }
    setSending(true);
    try {
      const result = await triggerSendNotifications(cronSecret.trim());
      if (result.ok) {
        const results = result.results as Array<{ type: string; sent: number; errors: string[]; found?: number; today?: string }> | undefined;
        let msg = result.message || 'Envio concluído.';
        if (results?.length) {
          const parts = results.map((r) => {
            if (r.type === 'Aniversário' && (r.found !== undefined || r.today)) {
              const dataUsada = r.today || '(hoje)';
              return `Aniversário: ${r.found ?? 0} aniversariante(s) na data ${dataUsada}, ${r.sent} enviado(s).${r.errors?.length ? ` Erros: ${r.errors.join('; ')}` : ''}`;
            }
            return `${r.type}: ${r.sent} enviado(s).${r.errors?.length ? ` Erros: ${r.errors.join('; ')}` : ''}`;
          });
          msg = `Envio concluído.\n\n${parts.join('\n')}`;
        }
        alert(msg);
      } else {
        alert(result.message || 'Erro ao enviar.');
      }
    } catch (e) {
      alert('Erro ao chamar envio: ' + (e instanceof Error ? e.message : String(e)));
    }
    setSending(false);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[200px]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500" />
      </div>
    );
  }

  return (
    <div className="space-y-6 p-4 sm:p-6">
      <div className="flex flex-col sm:flex-row sm:flex-wrap sm:justify-between sm:items-center gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Notificadores</h1>
          <p className="text-sm text-gray-500 mt-1">
            Configure avisos por e-mail: frequência, aniversários, matrícula (congratulações), feriados e personalizados.
          </p>
        </div>
        <button
          onClick={openNew}
          className="px-4 py-2 btn-primary-dynamic text-white rounded-lg font-medium self-start"
        >
          + Novo Aviso
        </button>
      </div>

      {/* Configuração de envio */}
      <div className="bg-white rounded-xl shadow border border-gray-200 p-4 sm:p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-3">Configuração de envio</h2>
        <div className="flex flex-col sm:flex-row gap-3 max-w-md mb-4">
          <input
            type="email"
            value={senderEmail}
            onChange={(e) => setSenderEmail(e.target.value)}
            placeholder="E-mail do remetente (ex.: escola@exemplo.com)"
            className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 text-sm"
          />
          <button
            onClick={handleSaveSenderEmail}
            className="px-4 py-2 bg-gray-700 text-white rounded-lg hover:bg-gray-800 text-sm"
          >
            Salvar
          </button>
        </div>
        {senderSavedOk && (
          <p className="text-sm text-green-600 font-medium mb-2">E-mail do remetente salvo com sucesso.</p>
        )}
        <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 mb-3 max-w-2xl">
          Use um e-mail do domínio verificado na{' '}
          <a href="https://resend.com/domains" target="_blank" rel="noopener noreferrer" className="underline font-medium">
            Resend
          </a>{' '}
          (ex.: <code className="text-[11px]">solinformativos@solinstituto.com.br</code>). Teste rápido:{' '}
          <code className="text-[11px]">onboarding@resend.dev</code>. Se o domínio já está Verified e ainda falha, a{' '}
          <strong>RESEND_API_KEY no Vercel</strong> provavelmente é de outra conta Resend ou está restrita a outro domínio — crie uma chave com acesso a{' '}
          <code className="text-[11px]">solinstituto.com.br</code> na mesma conta onde o domínio foi verificado.
        </p>
        <button
          type="button"
          onClick={handleSendNow}
          disabled={sending || items.filter((i) => i.is_active).length === 0}
          className="px-4 py-2 bg-green-600 hover:bg-green-700 disabled:bg-gray-400 text-white rounded-lg text-sm font-medium"
        >
          {sending ? 'Enviando...' : 'Enviar agora'}
        </button>
        {!cronSecret.trim() && (
          <p className="text-xs text-amber-600 mt-2">Defina VITE_NOTIFICATION_CRON_SECRET no .env para usar o botão acima.</p>
        )}
      </div>

      {/* Lista de avisos */}
      <div className="bg-white rounded-xl shadow border border-gray-200 overflow-hidden">
        <div className="px-4 sm:px-6 py-4 border-b border-gray-200 bg-gradient-to-r from-orange-50 to-amber-50">
          <h2 className="text-lg font-semibold text-orange-800">Tipos de aviso</h2>
          <p className="text-sm text-orange-600">Clique em um aviso para editar ou ativar/desativar.</p>
        </div>
        {items.length === 0 ? (
          <div className="p-12 text-center text-gray-500">
            <p>Nenhum tipo de aviso encontrado.</p>
            <p className="text-sm mt-2">Execute o SQL em supabase-notification-types.sql no Supabase.</p>
            <button onClick={openNew} className="mt-4 px-4 py-2 bg-orange-100 text-orange-800 rounded-lg hover:bg-orange-200">
              Criar aviso personalizado
            </button>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {items.map((item) => (
              <div
                key={item.id}
                role="button"
                tabIndex={0}
                onClick={() => openEdit(item)}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openEdit(item); } }}
                className="p-4 sm:p-6 hover:bg-orange-50/50 cursor-pointer transition-colors"
              >
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium text-gray-900">{item.name}</span>
                      <span className="text-xs px-2 py-0.5 rounded bg-gray-200 text-gray-700">
                        {TYPE_LABELS[item.type]}
                      </span>
                      {item.is_system && (
                        <span className="text-xs px-2 py-0.5 rounded bg-blue-100 text-blue-800">Sistema</span>
                      )}
                    </div>
                    {item.description && (
                      <p className="text-sm text-gray-500 mt-1">{item.description}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      onClick={() => handleToggleActive(item)}
                      className={`px-3 py-1.5 rounded text-sm font-medium ${
                        item.is_active
                          ? 'bg-green-100 text-green-800 hover:bg-green-200'
                          : 'bg-gray-200 text-gray-600 hover:bg-gray-300'
                      }`}
                    >
                      {item.is_active ? 'Ativo' : 'Inativo'}
                    </button>
                    <button
                      type="button"
                      onClick={() => openTestModal(item)}
                      className="px-3 py-1.5 rounded text-sm font-medium bg-amber-100 text-amber-900 hover:bg-amber-200 border border-amber-200"
                      title="Enviar um e-mail de teste com dados fictícios"
                    >
                      Testar envio
                    </button>
                    <button
                      type="button"
                      onClick={() => openEdit(item)}
                      className="px-3 py-1.5 bg-blue-100 text-blue-700 rounded hover:bg-blue-200 text-sm"
                    >
                      Editar
                    </button>
                    {!item.is_system && (
                      <button
                        type="button"
                        onClick={() => handleDelete(item.id)}
                        className="px-3 py-1.5 bg-red-100 text-red-700 rounded hover:bg-red-200 text-sm"
                      >
                        Excluir
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Placeholders */}
      <div className="bg-gray-50 rounded-xl border border-gray-200 p-4 sm:p-6 text-sm text-gray-600">
        <h3 className="font-semibold text-gray-800 mb-1">Placeholders disponíveis</h3>
        <p className="mb-3 text-gray-600">Use no assunto e no corpo do e-mail:</p>
        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
          {Object.entries(PLACEHOLDERS).map(([key, desc]) => (
            <li key={key}><code className="bg-white px-1 rounded">{`{${key}}`}</code> — {desc}</li>
          ))}
        </ul>
      </div>

      {/* Modal teste de envio */}
      {testModalItem && (
        <div
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-[70] p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="test-envio-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeTestModal();
          }}
        >
          <div
            className="bg-white rounded-xl w-full max-w-md shadow-xl border border-gray-200"
            onClick={(ev) => ev.stopPropagation()}
          >
            <div className="p-5 border-b border-gray-200">
              <h2 id="test-envio-title" className="text-lg font-bold text-gray-900">
                Testar envio
              </h2>
              <p className="text-sm text-gray-600 mt-1">
                Modelo: <strong>{testModalItem.name}</strong> ({TYPE_LABELS[testModalItem.type]})
              </p>
              <p className="text-xs text-gray-500 mt-2">
                Será enviado um e-mail com assunto prefixado <code className="bg-gray-100 px-1 rounded">[TESTE]</code> e
                placeholders preenchidos com dados fictícios (igual à pré-visualização do painel).
              </p>
            </div>
            <form onSubmit={handleSendTest} className="p-5 space-y-4">
              <div>
                <label htmlFor="test-envio-email" className="block text-sm font-medium text-gray-700 mb-1">
                  E-mail para receber o teste *
                </label>
                <input
                  id="test-envio-email"
                  type="email"
                  value={testEmailInput}
                  onChange={(e) => setTestEmailInput(e.target.value)}
                  placeholder="voce@exemplo.com"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 text-sm"
                  autoComplete="email"
                  required
                />
              </div>
              <div className="flex flex-col-reverse sm:flex-row gap-2 sm:justify-end">
                <button
                  type="button"
                  onClick={closeTestModal}
                  className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 text-sm"
                  disabled={testSending}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={testSending}
                  className="px-4 py-2 btn-primary-dynamic text-white rounded-lg text-sm font-medium disabled:opacity-50"
                >
                  {testSending ? 'Enviando...' : 'Enviar teste'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200 sticky top-0 bg-white">
              <h2 className="text-xl font-bold text-gray-900">
                {editing ? 'Editar aviso' : 'Novo aviso'}
              </h2>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nome *</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                  placeholder="Ex: Aviso de Frequência"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Tipo</label>
                <select
                  value={form.type}
                  onChange={(e) => setForm({ ...form, type: e.target.value as NotificationTypeKind })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                  disabled={!!editing?.is_system}
                >
                  {Object.entries(TYPE_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>{v}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Descrição</label>
                <input
                  type="text"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                  placeholder="Breve descrição"
                />
              </div>
              {form.type === 'frequencia' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Enviar quando faltas &gt;</label>
                  <input
                    type="number"
                    min={1}
                    value={form.faltasMin}
                    onChange={(e) => setForm({ ...form, faltasMin: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                  />
                </div>
              )}
              {(form.type === 'aniversario' || form.type === 'feriados_ferias') && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Dias antes do evento (0 = no dia)</label>
                  <input
                    type="number"
                    min={0}
                    value={form.diasAntes}
                    onChange={(e) => setForm({ ...form, diasAntes: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                  />
                </div>
              )}
              {form.type === 'financeiro' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Enviar quando parcela vence em até (dias)</label>
                  <input
                    type="number"
                    min={1}
                    value={form.diasAntesVencimento}
                    onChange={(e) => setForm({ ...form, diasAntesVencimento: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                  />
                  <p className="text-xs text-gray-500 mt-1">Envia lembrete para parcelas em atraso e para parcelas que vencem nos próximos X dias.</p>
                </div>
              )}
              {form.type === 'matricula' && (
                <p className="text-xs text-gray-600 bg-amber-50 border border-amber-100 rounded-lg px-3 py-2">
                  Este modelo é enviado automaticamente quando ocorre uma matrícula nova (secretaria em Turmas ou inscrição pelo portal). Ative o aviso e use os placeholders indicados abaixo.
                </p>
              )}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Assunto do e-mail *</label>
                <input
                  type="text"
                  value={form.subject}
                  onChange={(e) => setForm({ ...form, subject: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                  placeholder="Ex: Atenção: Frequência - {nome_aluno}"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Corpo do e-mail</label>
                <label className="flex items-center gap-2 mb-1.5 text-sm text-gray-600">
                  <input
                    type="checkbox"
                    checked={form.bodyIsHtml}
                    onChange={(e) => setForm({ ...form, bodyIsHtml: e.target.checked })}
                    className="rounded border-gray-300 text-orange-600 focus:ring-orange-500"
                  />
                  <span>Corpo em HTML (imagens, cores, layout — pode colar HTML aqui)</span>
                </label>
                <textarea
                  value={form.body}
                  onChange={(e) => setForm({ ...form, body: e.target.value })}
                  rows={8}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 font-mono text-sm"
                  placeholder={form.bodyIsHtml ? '<p>Olá {nome_aluno}, ...</p>' : 'Olá {nome_aluno}, ...'}
                />
                <p className="text-xs text-gray-500 mt-1">
                  {form.bodyIsHtml
                    ? 'Use HTML (ex.: &lt;p&gt;, &lt;strong&gt;, &lt;img src="..."&gt;). Placeholders como {nome_aluno} são substituídos no envio.'
                    : 'Use texto simples. Placeholders como {nome_aluno} são substituídos no envio.'}
                </p>
              </div>
              <div className="flex flex-col sm:flex-row gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setPreviewOpen(true)}
                  className="sm:flex-1 py-2 border-2 border-orange-300 text-orange-800 bg-orange-50 rounded-lg hover:bg-orange-100 font-medium text-sm"
                >
                  Pré-visualizar e-mail
                </button>
                <button
                  type="submit"
                  className="sm:flex-1 py-2 btn-primary-dynamic text-white rounded-lg font-medium"
                >
                  Salvar
                </button>
                <button
                  type="button"
                  onClick={closeModal}
                  className="sm:flex-1 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                >
                  Cancelar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Pré-visualização (por cima do modal de edição) */}
      {previewOpen && showModal && (
        <div
          className="fixed inset-0 bg-black/60 flex items-center justify-center z-[60] p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="preview-email-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPreviewOpen(false);
          }}
        >
          <div
            className="bg-white rounded-xl w-full max-w-3xl max-h-[92vh] flex flex-col shadow-xl border border-gray-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-4 sm:p-5 border-b border-gray-200 flex flex-wrap items-start justify-between gap-3 shrink-0">
              <div>
                <h2 id="preview-email-title" className="text-lg font-bold text-gray-900">
                  Pré-visualização do e-mail
                </h2>
                <p className="text-xs text-gray-500 mt-1">
                  Dados fictícios só para visualização. No envio real, cada placeholder é substituído pelos dados do aluno/evento.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewOpen(false)}
                className="px-3 py-1.5 text-sm rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50"
              >
                Fechar
              </button>
            </div>
            <div className="p-4 sm:p-5 border-b border-gray-100 bg-gray-50 shrink-0">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Assunto</p>
              <p className="text-sm sm:text-base text-gray-900 font-medium break-words">
                {fillPlaceholdersForPreview(form.subject.trim() || '(sem assunto)', false)}
              </p>
              <p className="text-xs text-gray-500 mt-2">
                Modo do corpo: <strong>{form.bodyIsHtml ? 'HTML' : 'texto simples'}</strong>
                {' · '}
                Clientes de e-mail podem exibir levemente diferente (fontes, largura, imagens externas).
              </p>
            </div>
            <div className="flex-1 min-h-0 p-4 sm:p-5 bg-slate-100">
              <iframe
                title="Prévia do corpo do e-mail"
                sandbox=""
                className="w-full min-h-[360px] sm:min-h-[420px] rounded-lg border border-gray-300 bg-white shadow-inner"
                srcDoc={buildPreviewHtmlDocument(form.body, form.bodyIsHtml)}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
