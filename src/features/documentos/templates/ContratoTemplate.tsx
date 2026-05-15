// =============================================
// TEMPLATE: CONTRATO DE MATRÍCULA (editável por modalidade)
// Layout em tabelas + estilos inline: html2pdf/html2canvas renderizam melhor que só Tailwind/grid.
// =============================================

import type { ReactNode } from 'react';
import type { ContratoData, ContractClause } from '../types';

interface Props {
  data: ContratoData;
  clauses: ContractClause[];
  sectionInformacoesGerais?: string;
  sectionContratado?: string;
  sectionContratante?: string;
}

function replacePlaceholders(text: string, data: ContratoData): string {
  const map: Record<string, string> = {
    NOME_ALUNO: data.student_name || '',
    EMAIL_ALUNO: data.student_email || '',
    TELEFONE_CELULAR_ALUNO: data.student_phone || '',
    ENDERECO_ALUNO: data.student_address || '',
    ENDERECO_ALUNO_CEP: data.student_zip_code || '',
    DATA_NASCIMENTO_ALUNO: formatDate(data.student_birth_date),
    CPF_ALUNO: data.student_cpf || '',
    RG_ALUNO: data.student_rg || '',
    CODIGO_MATRICULA_ALUNO: data.matricula || '',
    DATA_INICIO_ALUNO_TURMA: formatDate(data.start_date || data.contract_date || ''),
    CURSO_MATRICULADO: data.course_name || '',
    MATRICULA_CURSO: (data.matricula_curso && String(data.matricula_curso).trim()) || data.course_name || '',
    NUMERO_SEMESTRE: data.numero_semestres != null ? String(data.numero_semestres) : '',
    NUMERO_SEMESTRES: data.numero_semestres != null ? String(data.numero_semestres) : '',
    QUANTIDADE_AULAS: data.quantidade_aulas != null ? String(data.quantidade_aulas) : '',
    DURACAO_CURSO: data.course_duration || '',
    MODALIDADE: data.modalidade || '',
    VALOR_PARCELA_SEM_DESCONTO: data.valor_sem_desconto != null ? formatMoney(data.valor_sem_desconto) : '',
    VALOR_PARCELA_COM_DESCONTO: data.valor_com_desconto != null ? formatMoney(data.valor_com_desconto) : '',
    VALOR_MATRICULA: data.valor_matricula != null ? formatMoney(data.valor_matricula) : '',
    VALOR_PARCELA: data.valor_com_desconto != null ? formatMoney(data.valor_com_desconto) : '',
    NUM_PARCELAS: data.num_parcelas != null ? String(data.num_parcelas) : '',
    DATA_VENCIMENTO: formatDate(data.data_vencimento || ''),
    DIA_VENCIMENTO: formatInstallmentDueDay(data.dia_vencimento_parcelas, data.data_vencimento || ''),
    DIA_VENCIMENTO_PARCELA: formatInstallmentDueDay(data.dia_vencimento_parcelas, data.data_vencimento || ''),
    VALOR_COM_DESCONTO: data.valor_com_desconto != null ? formatMoney(data.valor_com_desconto) : '',
    VALOR_SEM_DESCONTO: data.valor_sem_desconto != null ? formatMoney(data.valor_sem_desconto) : '',
    CARGA_HORARIA: data.carga_horaria || '',
    VALOR_TOTAL_CURSO: data.valor_total_curso != null ? formatMoney(data.valor_total_curso) : '',
    VALOR_TOTAL_CURSO_COM_DESCONTO: data.valor_total_curso != null ? formatMoney(data.valor_total_curso) : '',
    VALOR_TOTAL_CURSO_SEM_DESCONTO:
      data.valor_total_curso_sem_desconto != null ? formatMoney(data.valor_total_curso_sem_desconto) : '',
    DISCIPLINAS: data.disciplina_names || '',
    VENDIDO_POR: data.vendido_por || '',
    RAZAO_SOCIAL: data.school_name || '',
    TELEFONE_ESCOLA: data.school_phone || '',
    CNPJ_ESCOLA: data.school_cnpj || '',
    ENDERECO_ESCOLA: data.school_address || '',
    DATA_CONTRATO: formatDate(data.contract_date || ''),
  };
  let out = text;
  Object.entries(map).forEach(([key, value]) => {
    out = out.replace(new RegExp(`\\{\\{${key}\\}\\}`, 'gi'), value);
  });
  return out;
}

function formatMoney(n: number | null | undefined): string {
  if (n == null) return '';
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(n);
}

/** Exibe datas no contrato em DD/MM/AAAA (aceita ISO YYYY-MM-DD ou com hora). */
function formatDate(dateStr: string | undefined | null): string {
  if (!dateStr) return '';
  const s = String(dateStr).trim();
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(s)) return s;
  const match = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (match) {
    return `${match[3]}/${match[2]}/${match[1]}`;
  }
  return s;
}

/** Retorna apenas o dia (DD) de uma data. */
function formatDayOfMonth(dateStr: string | undefined | null): string {
  if (!dateStr) return '';
  const s = String(dateStr).trim();
  const br = s.match(/^(\d{2})\/\d{2}\/\d{4}$/);
  if (br) return br[1];
  const iso = s.match(/^\d{4}-(\d{2})-(\d{2})/);
  if (iso) return iso[2];
  return '';
}

function formatInstallmentDueDay(dayValue: number | null | undefined, fallbackDate: string | undefined | null): string {
  if (typeof dayValue === 'number' && Number.isFinite(dayValue) && dayValue >= 1 && dayValue <= 31) {
    return String(dayValue).padStart(2, '0');
  }
  return formatDayOfMonth(fallbackDate);
}

/** Separa lista de disciplinas para exibição em lista (evita parágrafo corrido). */
function parseDisciplinasList(raw: string | undefined): string[] {
  if (!raw?.trim()) return [];
  const s = raw.trim();
  if (s.includes(';')) {
    return s
      .split(';')
      .map((x) => x.trim())
      .filter(Boolean);
  }
  return s
    .split(',')
    .map((x) => x.trim())
    .filter(Boolean);
}

/** Remove bloco de assinatura digitado dentro das cláusulas para evitar duplicidade no PDF. */
function stripEmbeddedSignatureBlock(text: string): string {
  if (!text) return text;
  const normalized = text.replace(/\r\n/g, '\n');
  const signatureStartPatterns = [
    /(^|\n)\s*São Paulo,\s*\d{2}\/\d{2}\/\d{4}[\s\S]*$/i,
    /(^|\n)\s*Assinatura Contratante[\s\S]*$/i,
    /(^|\n)\s*Assinatura Contratado[\s\S]*$/i,
  ];

  let cleaned = normalized;
  for (const pattern of signatureStartPatterns) {
    cleaned = cleaned.replace(pattern, '');
  }
  // Remove sobras de fechamento do bloco (data/local + linha de assinatura).
  cleaned = cleaned
    .replace(/(^|\n)\s*São Paulo,\s*\d{2}\/\d{2}\/\d{4}\s*$/i, '')
    .replace(/(^|\n)\s*[_\-\u2014]{6,}\s*$/i, '');
  return cleaned.trimEnd();
}

const pdf = {
  outer: {
    width: '210mm',
    minHeight: '297mm',
    backgroundColor: '#ffffff',
    colorScheme: 'light',
    forcedColorAdjust: 'none',
    WebkitPrintColorAdjust: 'exact',
    printColorAdjust: 'exact',
    padding: '14mm 16mm',
    fontFamily: '"Segoe UI", system-ui, -apple-system, sans-serif',
    fontSize: '11px',
    lineHeight: 1.45,
    color: '#1f2937',
  } as const,
  sectionHeader: {
    backgroundColor: '#166534',
    color: '#ffffff',
    fontWeight: 700,
    fontSize: '12px',
    padding: '10px 12px',
    textTransform: 'uppercase' as const,
    letterSpacing: '0.02em',
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse' as const,
    marginBottom: '14px',
    border: '1px solid #bbf7d0',
  },
  tdLabel: {
    fontWeight: 600,
    color: '#374151',
    verticalAlign: 'top' as const,
    width: '36%',
    padding: '8px 10px',
    borderBottom: '1px solid #e5e7eb',
    backgroundColor: '#f9fafb',
  },
  tdValue: {
    verticalAlign: 'top' as const,
    padding: '8px 10px',
    borderBottom: '1px solid #e5e7eb',
  },
  tdFull: {
    padding: '10px 12px',
    borderBottom: '1px solid #e5e7eb',
    verticalAlign: 'top' as const,
  },
};

function Row({ label, value }: { label: string; value: ReactNode }) {
  return (
    <tr>
      <td style={pdf.tdLabel}>{label}</td>
      <td style={pdf.tdValue}>{value}</td>
    </tr>
  );
}

function renderCustomSectionBody(text: string, data: ContratoData) {
  return (
    <tr>
      <td colSpan={2} style={{ ...pdf.tdFull, backgroundColor: '#ffffff' }}>
        <p
          style={{
            margin: 0,
            textAlign: 'justify',
            whiteSpace: 'pre-wrap',
            color: '#374151',
            lineHeight: 1.55,
          }}
        >
          {stripEmbeddedSignatureBlock(replacePlaceholders(text, data))}
        </p>
      </td>
    </tr>
  );
}

export default function ContratoTemplate({
  data,
  clauses,
  sectionInformacoesGerais,
  sectionContratado,
  sectionContratante,
}: Props) {
  const disciplinasItems = parseDisciplinasList(data.disciplina_names);
  const hasCustomInfo = !!sectionInformacoesGerais?.trim();
  const hasCustomContratado = !!sectionContratado?.trim();
  const hasCustomContratante = !!sectionContratante?.trim();

  return (
    <div id="contrato-template" style={pdf.outer}>
      {/* Cabeçalho: logo + título do documento */}
      <div style={{ textAlign: 'center', marginBottom: '18px', paddingBottom: '14px', borderBottom: '2px solid #e5e7eb' }}>
        {data.school_logo ? (
          <img src={data.school_logo} alt="Logo" style={{ maxHeight: '64px', objectFit: 'contain', margin: '0 auto' }} />
        ) : (
          <div style={{ fontSize: '18px', fontWeight: 700, color: '#4b5563' }}>{data.school_name}</div>
        )}
        <div
          style={{
            marginTop: '12px',
            fontSize: '14px',
            fontWeight: 700,
            color: '#111827',
            letterSpacing: '0.04em',
          }}
        >
          CONTRATO DE MATRÍCULA
        </div>
      </div>

      {/* Informações gerais */}
      <table style={pdf.table} aria-label="Informações gerais">
        <thead>
          <tr>
            <th colSpan={2} style={{ ...pdf.sectionHeader, textAlign: 'left' }}>
              Informações gerais
            </th>
          </tr>
        </thead>
        <tbody>
          {hasCustomInfo ? (
            renderCustomSectionBody(sectionInformacoesGerais || '', data)
          ) : (
            <>
              <Row label="Matrícula" value={data.matricula || '—'} />
              <Row label="Data prevista de início" value={formatDate(data.start_date || data.contract_date) || '—'} />
              <Row label="Curso matriculado" value={data.course_name || '—'} />
              <Row label="Modalidade" value={data.modalidade || '—'} />
              <Row label="Valor da parcela (sem desconto)" value={formatMoney(data.valor_sem_desconto ?? undefined) || '—'} />
              <Row label="Valor da parcela (com desconto)" value={formatMoney(data.valor_com_desconto ?? undefined) || '—'} />
              <Row label="Valor da matrícula" value={formatMoney(data.valor_matricula ?? undefined) || '—'} />
              <Row label="Nº de parcelas" value={data.num_parcelas != null ? String(data.num_parcelas) : '—'} />
              <Row label="Data de vencimento da 1ª parcela" value={formatDate(data.data_vencimento) || '—'} />
              <Row
                label="Valor total do curso (sem desconto)"
                value={formatMoney(data.valor_total_curso_sem_desconto ?? undefined) || '—'}
              />
              <Row label="Valor total do curso (com desconto)" value={formatMoney(data.valor_total_curso ?? undefined) || '—'} />
              <Row label="Carga horária" value={data.carga_horaria || '—'} />
              <Row label="Vendido por" value={data.vendido_por || '—'} />
              <tr>
                <td colSpan={2} style={{ ...pdf.tdFull, backgroundColor: '#f9fafb' }}>
                  <div style={{ fontWeight: 600, color: '#374151', marginBottom: '8px' }}>Disciplinas</div>
                  {disciplinasItems.length > 0 ? (
                    <ul style={{ margin: 0, paddingLeft: '20px', listStyleType: 'disc' }}>
                      {disciplinasItems.map((d, i) => (
                        <li key={i} style={{ marginBottom: '4px' }}>
                          {d}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <span>{data.disciplina_names?.trim() || '—'}</span>
                  )}
                </td>
              </tr>
            </>
          )}
        </tbody>
      </table>

      {/* Contratado */}
      <table style={pdf.table} aria-label="Contratado">
        <thead>
          <tr>
            <th colSpan={2} style={{ ...pdf.sectionHeader, textAlign: 'left' }}>
              Contratado (instituição)
            </th>
          </tr>
        </thead>
        <tbody>
          {hasCustomContratado ? (
            renderCustomSectionBody(sectionContratado || '', data)
          ) : (
            <>
              <Row label="Razão social" value={data.school_name || '—'} />
              <Row label="Telefone" value={data.school_phone || '—'} />
              <Row label="CNPJ" value={data.school_cnpj || '—'} />
              <Row label="Endereço" value={data.school_address || '—'} />
            </>
          )}
        </tbody>
      </table>

      {/* Contratante */}
      <table style={pdf.table} aria-label="Contratante">
        <thead>
          <tr>
            <th colSpan={2} style={{ ...pdf.sectionHeader, textAlign: 'left' }}>
              Contratante (aluno)
            </th>
          </tr>
        </thead>
        <tbody>
          {hasCustomContratante ? (
            renderCustomSectionBody(sectionContratante || '', data)
          ) : (
            <>
              <Row label="Nome completo" value={data.student_name || '—'} />
              <Row label="Endereço" value={data.student_address || '—'} />
              <Row label="CEP" value={data.student_zip_code || '—'} />
              <Row label="Celular" value={data.student_phone || '—'} />
              <Row label="E-mail" value={data.student_email || '—'} />
              <Row label="Data de nascimento" value={formatDate(data.student_birth_date) || '—'} />
              <Row label="CPF" value={data.student_cpf || '—'} />
              <Row label="RG" value={data.student_rg || '—'} />
            </>
          )}
        </tbody>
      </table>

      {/* Cláusulas */}
      {/* Cláusulas */}
      {clauses.length > 0 && (
        <div style={{ marginBottom: '16px' }}>
          <div style={{ ...pdf.sectionHeader, marginBottom: 0 }}>Cláusulas do contrato</div>
          <div
            style={{
              border: '1px solid #bbf7d0',
              borderTop: 'none',
              padding: '14px 16px',
              backgroundColor: '#ffffff',
            }}
          >
            {clauses.map((clause, idx) => (
              <div
                key={clause.id || idx}
                style={{
                  marginBottom: idx < clauses.length - 1 ? '16px' : 0,
                  paddingBottom: idx < clauses.length - 1 ? '16px' : 0,
                  borderBottom: idx < clauses.length - 1 ? '1px solid #e5e7eb' : 'none',
                }}
              >
                <p style={{ fontWeight: 700, margin: '0 0 8px', color: '#111827', fontSize: '11px' }}>
                  {clause.title ? (
                    replacePlaceholders(clause.title, data)
                  ) : (
                    <span style={{ color: '#6b7280' }}>Cláusula {idx + 1}</span>
                  )}
                </p>
                <p
                  style={{
                    margin: 0,
                    textAlign: 'justify',
                    whiteSpace: 'pre-wrap',
                    color: '#374151',
                    lineHeight: 1.55,
                  }}
                >
                  {stripEmbeddedSignatureBlock(replacePlaceholders(clause.body, data))}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Assinaturas */}
      <div style={{ marginTop: '18px' }}>
        <div style={{ marginBottom: '12px', color: '#111827' }}>
          São Paulo, {formatDate(data.contract_date) || data.contract_date}
        </div>
        <div style={{ display: 'table', width: '100%', tableLayout: 'fixed' as const }}>
          <div style={{ display: 'table-row' }}>
            <div style={{ display: 'table-cell', width: '50%', paddingRight: '12px', verticalAlign: 'top' }}>
              <div style={{ height: '52px' }} />
              <div style={{ borderTop: '1px solid #1f2937', paddingTop: '4px', fontSize: '10px', color: '#111827' }}>
                Assinatura Contratante
              </div>
              <div style={{ fontSize: '10px', color: '#1f2937', marginTop: '2px' }}>
                {data.student_name || '—'}
              </div>
            </div>
            <div style={{ display: 'table-cell', width: '50%', paddingLeft: '12px', verticalAlign: 'top' }}>
              {data.director_signature_url ? (
                <div style={{ height: '52px', display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
                  <img
                    src={data.director_signature_url}
                    alt="Assinatura do Diretor"
                    style={{ maxHeight: '48px', maxWidth: '100%', objectFit: 'contain' }}
                  />
                </div>
              ) : (
                <div style={{ height: '52px' }} />
              )}
              <div style={{ borderTop: '1px solid #1f2937', paddingTop: '4px', fontSize: '10px', color: '#111827' }}>
                Assinatura Contratado
              </div>
              <div style={{ fontSize: '10px', color: '#1f2937', marginTop: '2px' }}>
                Diretor: {data.director_name || 'Não informado'}
              </div>
            </div>
          </div>
        </div>
      </div>

      <p style={{ fontSize: '9px', color: '#6b7280', marginTop: '20px', borderTop: '1px solid #e5e7eb', paddingTop: '10px' }}>
        Documento gerado em {data.issue_date}
      </p>
    </div>
  );
}
