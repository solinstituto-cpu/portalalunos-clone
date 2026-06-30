// =============================================
// CATEGORIAS DE DOCUMENTOS — DEFAULTS E EXCLUSÕES
// =============================================

import type { DocumentType } from '../types';
import { DOCUMENT_TYPE_LABELS } from '../types';
import type { DocumentCategoryConfig, DocumentCategoryScope } from '../types';

/** Tipos que já possuem fluxo dedicado e não entram nas categorias manuais. */
export const EXCLUDED_DOCUMENT_CATEGORY_TYPES: DocumentType[] = [
  'contrato',
  'declaracao',
  'carteirinha',
];

export const DOCUMENT_CATEGORY_SCOPES: Record<DocumentType, DocumentCategoryScope> = {
  carteirinha: 'student',
  contrato: 'student',
  historico: 'student',
  boletim: 'student',
  declaracao: 'student',
  declaracao_matricula_pos: 'student',
  atestado: 'student',
  ficha_matricula: 'student',
  termo_quitacao: 'student',
  requerimento_cancelamento: 'student',
  requerimento_cancelamento_tx_quitada: 'student',
  termo_trancamento: 'student',
  termo_trancamento_ped_fin: 'student',
  autorizacao_imagem: 'student',
  declaracao_conclusao: 'student',
  certificado_conclusao: 'student',
  lista_chamada: 'turma',
  plano_estudos: 'student',
  grade_horarios: 'turma',
  ficha_cadastral: 'student',
  grade_curso: 'course',
  diario_classe: 'turma',
};

export function getConfigurableDocumentTypes(): DocumentType[] {
  return (Object.keys(DOCUMENT_TYPE_LABELS) as DocumentType[]).filter(
    (t) => !EXCLUDED_DOCUMENT_CATEGORY_TYPES.includes(t)
  );
}

function baseIntro(): string {
  return (
    '{{RAZAO_SOCIAL}}, inscrita no CNPJ sob nº {{CNPJ_ESCOLA}}, com sede em {{ENDERECO_ESCOLA}}, ' +
    'neste ato representada por seu(sua) Diretor(a), declara para os devidos fins que:'
  );
}

function studentBlock(): string {
  return (
    'O(A) aluno(a) {{NOME_ALUNO}}, portador(a) do CPF nº {{CPF_ALUNO}}, RG nº {{RG_ALUNO}}, ' +
    'matrícula nº {{CODIGO_MATRICULA_ALUNO}}, regularmente matriculado(a) no curso de {{CURSO_MATRICULADO}}, ' +
    'turma {{TURMA_NOME}}.'
  );
}

const DEFAULT_CLOSING =
  'Por ser expressão da verdade, firmamos o presente documento para que produza os efeitos legais cabíveis.';

function makeDefault(
  documentType: DocumentType,
  extra: Partial<DocumentCategoryConfig> = {}
): DocumentCategoryConfig {
  const title = DOCUMENT_TYPE_LABELS[documentType].toUpperCase();
  return {
    document_type: documentType,
    enabled: true,
    scope: DOCUMENT_CATEGORY_SCOPES[documentType],
    template_source: 'system',
    title,
    intro_text: baseIntro(),
    body_sections: [studentBlock()],
    closing_text: DEFAULT_CLOSING,
    manual_fields: [],
    customized: false,
    ...extra,
  };
}

const CATEGORY_DEFAULTS_MAP: Partial<Record<DocumentType, DocumentCategoryConfig>> = {
  historico: makeDefault('historico', {
    body_sections: [
      studentBlock(),
      'Conforme registros acadêmicos desta instituição, o histórico escolar do(a) aluno(a) encontra-se disponível e reflete a situação acadêmica atual.',
      '{{TEXTO_COMPLEMENTAR}}',
    ],
    manual_fields: [
      { key: 'TEXTO_COMPLEMENTAR', label: 'Observações complementares', type: 'textarea', placeholder: 'Informações adicionais sobre o histórico' },
    ],
  }),
  boletim: makeDefault('boletim', {
    body_sections: [
      studentBlock(),
      'O boletim escolar referente ao período letivo {{PERIODO_LETIVO}} apresenta o desempenho acadêmico do(a) aluno(a) conforme registros da instituição.',
      '{{TEXTO_COMPLEMENTAR}}',
    ],
    manual_fields: [
      { key: 'TEXTO_COMPLEMENTAR', label: 'Observações', type: 'textarea' },
    ],
  }),
  declaracao_matricula_pos: makeDefault('declaracao_matricula_pos', {
    body_sections: [
      studentBlock(),
      'Declaramos que o(a) aluno(a) encontra-se devidamente matriculado(a) no programa de pós-graduação, com carga horária de {{CARGA_HORARIA}} e duração prevista de {{DURACAO_CURSO}}.',
      '{{TEXTO_COMPLEMENTAR}}',
    ],
    manual_fields: [
      { key: 'TEXTO_COMPLEMENTAR', label: 'Texto complementar', type: 'textarea' },
    ],
  }),
  atestado: makeDefault('atestado', {
    body_sections: [
      studentBlock(),
      'Atestamos a frequência do(a) aluno(a) nesta instituição para a finalidade de: {{FINALIDADE}}.',
      '{{OBSERVACOES}}',
    ],
    manual_fields: [
      { key: 'FINALIDADE', label: 'Finalidade do atestado', type: 'text', required: true, placeholder: 'Ex.: apresentação em órgão público' },
      { key: 'OBSERVACOES', label: 'Observações', type: 'textarea' },
    ],
  }),
  ficha_matricula: makeDefault('ficha_matricula', {
    body_sections: [
      'Ficha de matrícula do(a) aluno(a) {{NOME_ALUNO}}, CPF {{CPF_ALUNO}}, matrícula {{CODIGO_MATRICULA_ALUNO}}.',
      'Curso: {{CURSO_MATRICULADO}} | Turma: {{TURMA_NOME}} | Turno: {{TURNO}}',
      'Endereço: {{ENDERECO_ALUNO}} — CEP {{ENDERECO_ALUNO_CEP}}',
      'Contato: {{TELEFONE_CELULAR_ALUNO}} | E-mail: {{EMAIL_ALUNO}}',
      '{{TEXTO_COMPLEMENTAR}}',
    ],
    manual_fields: [
      { key: 'TEXTO_COMPLEMENTAR', label: 'Informações adicionais', type: 'textarea' },
    ],
  }),
  termo_quitacao: makeDefault('termo_quitacao', {
    body_sections: [
      studentBlock(),
      'O(A) aluno(a) encontra-se em situação de QUITAÇÃO TOTAL junto a esta instituição, não havendo débitos pendentes até a presente data.',
      '{{OBSERVACOES}}',
    ],
    manual_fields: [
      { key: 'OBSERVACOES', label: 'Observações', type: 'textarea', placeholder: 'Detalhes financeiros ou observações' },
    ],
  }),
  requerimento_cancelamento: makeDefault('requerimento_cancelamento', {
    body_sections: [
      studentBlock(),
      'Solicita o cancelamento de sua matrícula pelo seguinte motivo: {{MOTIVO}}.',
      'Taxa de cancelamento: {{TAXA_CANCELAMENTO}}.',
      '{{OBSERVACOES}}',
    ],
    manual_fields: [
      { key: 'MOTIVO', label: 'Motivo do cancelamento', type: 'textarea', required: true },
      { key: 'TAXA_CANCELAMENTO', label: 'Taxa de cancelamento', type: 'textarea', required: true },
      { key: 'OBSERVACOES', label: 'Observações', type: 'textarea' },
    ],
  }),
  requerimento_cancelamento_tx_quitada: makeDefault('requerimento_cancelamento_tx_quitada', {
    body_sections: [
      studentBlock(),
      'Solicita o cancelamento de sua matrícula pelo seguinte motivo: {{MOTIVO}}.',
      'Taxa de cancelamento: {{TAXA_CANCELAMENTO}}.',
      '{{OBSERVACOES}}',
    ],
    manual_fields: [
      { key: 'MOTIVO', label: 'Motivo do cancelamento', type: 'textarea', required: true },
      { key: 'TAXA_CANCELAMENTO', label: 'Taxa de cancelamento', type: 'textarea', required: true, placeholder: 'Ex.: Quitada' },
      { key: 'OBSERVACOES', label: 'Observações', type: 'textarea' },
    ],
  }),
  termo_trancamento: makeDefault('termo_trancamento', {
    body_sections: [
      studentBlock(),
      'Solicita o trancamento de sua matrícula pelo período de {{PERIODO_TRANCAMENTO}}, pelo motivo: {{MOTIVO}}.',
      '{{OBSERVACOES}}',
    ],
    manual_fields: [
      { key: 'PERIODO_TRANCAMENTO', label: 'Período de trancamento', type: 'text', required: true },
      { key: 'MOTIVO', label: 'Motivo', type: 'textarea', required: true },
      { key: 'OBSERVACOES', label: 'Observações', type: 'textarea' },
    ],
  }),
  termo_trancamento_ped_fin: makeDefault('termo_trancamento_ped_fin', {
    body_sections: [
      studentBlock(),
      'Solicita o trancamento pedagógico e financeiro de sua matrícula pelo período de {{PERIODO_TRANCAMENTO}}, pelo motivo: {{MOTIVO}}.',
      '{{OBSERVACOES}}',
    ],
    manual_fields: [
      { key: 'PERIODO_TRANCAMENTO', label: 'Período de trancamento', type: 'text', required: true },
      { key: 'MOTIVO', label: 'Motivo', type: 'textarea', required: true },
      { key: 'OBSERVACOES', label: 'Observações', type: 'textarea' },
    ],
  }),
  autorizacao_imagem: makeDefault('autorizacao_imagem', {
    body_sections: [
      'Eu, {{NOME_ALUNO}}, CPF {{CPF_ALUNO}}, autorizo o uso de minha imagem, voz e nome pela {{NOME_ESCOLA}} para fins institucionais, promocionais e educacionais.',
      '{{TEXTO_COMPLEMENTAR}}',
    ],
    manual_fields: [
      { key: 'TEXTO_COMPLEMENTAR', label: 'Cláusulas adicionais', type: 'textarea' },
    ],
  }),
  declaracao_conclusao: makeDefault('declaracao_conclusao', {
    body_sections: [
      studentBlock(),
      'Declaramos que o(a) aluno(a) concluiu com êxito o curso de {{CURSO_MATRICULADO}}, cumprindo a carga horária de {{CARGA_HORARIA}}.',
      '{{TEXTO_COMPLEMENTAR}}',
    ],
    manual_fields: [
      { key: 'TEXTO_COMPLEMENTAR', label: 'Texto complementar', type: 'textarea' },
    ],
  }),
  certificado_conclusao: makeDefault('certificado_conclusao', {
    body_sections: [
      'Certificamos que {{NOME_ALUNO}}, CPF {{CPF_ALUNO}}, concluiu o curso de {{CURSO_MATRICULADO}} com carga horária de {{CARGA_HORARIA}}.',
      '{{TEXTO_COMPLEMENTAR}}',
    ],
    manual_fields: [
      { key: 'TEXTO_COMPLEMENTAR', label: 'Programa / observações', type: 'textarea' },
    ],
  }),
  lista_chamada: makeDefault('lista_chamada', {
    scope: 'turma',
    body_sections: [
      'Lista de chamada da turma {{TURMA_NOME}}, curso {{CURSO_MATRICULADO}}.',
      '{{TEXTO_COMPLEMENTAR}}',
    ],
    manual_fields: [
      { key: 'TEXTO_COMPLEMENTAR', label: 'Observações da lista', type: 'textarea' },
    ],
  }),
  plano_estudos: makeDefault('plano_estudos', {
    body_sections: [
      studentBlock(),
      'Plano de estudos do(a) aluno(a) para o curso {{CURSO_MATRICULADO}}, com as disciplinas: {{DISCIPLINAS}}.',
      '{{TEXTO_COMPLEMENTAR}}',
    ],
    manual_fields: [
      { key: 'TEXTO_COMPLEMENTAR', label: 'Detalhes do plano', type: 'textarea' },
    ],
  }),
  grade_horarios: makeDefault('grade_horarios', {
    scope: 'turma',
    body_sections: [
      'Grade de horários da turma {{TURMA_NOME}}, curso {{CURSO_MATRICULADO}}.',
      '{{TEXTO_COMPLEMENTAR}}',
    ],
    manual_fields: [
      { key: 'TEXTO_COMPLEMENTAR', label: 'Observações', type: 'textarea' },
    ],
  }),
  ficha_cadastral: makeDefault('ficha_cadastral', {
    body_sections: [
      'Ficha cadastral de {{NOME_ALUNO}} — CPF: {{CPF_ALUNO}} | RG: {{RG_ALUNO}} | Nascimento: {{DATA_NASCIMENTO_ALUNO}}',
      'Endereço: {{ENDERECO_ALUNO}} — CEP {{ENDERECO_ALUNO_CEP}}',
      'Curso: {{CURSO_MATRICULADO}} | Turma: {{TURMA_NOME}} | Matrícula: {{CODIGO_MATRICULA_ALUNO}}',
      '{{TEXTO_COMPLEMENTAR}}',
    ],
    manual_fields: [
      { key: 'TEXTO_COMPLEMENTAR', label: 'Informações adicionais', type: 'textarea' },
    ],
  }),
  grade_curso: makeDefault('grade_curso', {
    scope: 'course',
    body_sections: [
      'Grade curricular do curso {{CURSO_MATRICULADO}}, com carga horária total de {{CARGA_HORARIA}} e duração de {{DURACAO_CURSO}}.',
      'Disciplinas: {{DISCIPLINAS}}',
      '{{TEXTO_COMPLEMENTAR}}',
    ],
    manual_fields: [
      { key: 'TEXTO_COMPLEMENTAR', label: 'Observações', type: 'textarea' },
    ],
  }),
  diario_classe: makeDefault('diario_classe', {
    scope: 'turma',
    body_sections: [
      'Diário de classe da turma {{TURMA_NOME}}, curso {{CURSO_MATRICULADO}}.',
      '{{TEXTO_COMPLEMENTAR}}',
    ],
    manual_fields: [
      { key: 'TEXTO_COMPLEMENTAR', label: 'Registros / observações', type: 'textarea' },
    ],
  }),
};

export function getDefaultCategoryConfig(documentType: DocumentType): DocumentCategoryConfig {
  return CATEGORY_DEFAULTS_MAP[documentType] ?? makeDefault(documentType);
}

export function buildDefaultCategoryConfigs(): Record<string, DocumentCategoryConfig> {
  const configs: Record<string, DocumentCategoryConfig> = {};
  for (const type of getConfigurableDocumentTypes()) {
    configs[type] = getDefaultCategoryConfig(type);
  }
  return configs;
}
