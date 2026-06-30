// =============================================
// VARIÁVEIS DE MERGE PARA DOCUMENTOS ({{CHAVE}})
// =============================================

export type MergeVariableGroup =
  | 'aluno'
  | 'matricula'
  | 'escola'
  | 'financeiro'
  | 'documento'
  | 'manual';

export interface DocumentMergeVariable {
  key: string;
  description: string;
  group: MergeVariableGroup;
  example?: string;
}

export const MERGE_VARIABLE_GROUPS: Record<MergeVariableGroup, string> = {
  aluno: 'Dados do aluno',
  matricula: 'Matrícula e curso',
  escola: 'Instituição',
  financeiro: 'Financeiro',
  documento: 'Documento',
  manual: 'Campos preenchidos manualmente',
};

export const DOCUMENT_MERGE_VARIABLES: DocumentMergeVariable[] = [
  { key: 'NOME_ALUNO', description: 'Nome completo do aluno', group: 'aluno', example: 'Maria Silva' },
  { key: 'EMAIL_ALUNO', description: 'E-mail do aluno', group: 'aluno' },
  { key: 'CPF_ALUNO', description: 'CPF do aluno', group: 'aluno' },
  { key: 'RG_ALUNO', description: 'RG do aluno', group: 'aluno' },
  { key: 'DATA_NASCIMENTO_ALUNO', description: 'Data de nascimento', group: 'aluno' },
  { key: 'TELEFONE_CELULAR_ALUNO', description: 'Telefone celular', group: 'aluno' },
  { key: 'ENDERECO_ALUNO', description: 'Endereço completo', group: 'aluno' },
  { key: 'ENDERECO_ALUNO_CEP', description: 'CEP', group: 'aluno' },
  { key: 'CODIGO_MATRICULA_ALUNO', description: 'Código da matrícula', group: 'aluno' },
  { key: 'CURSO_MATRICULADO', description: 'Nome do curso', group: 'matricula' },
  { key: 'TURMA_NOME', description: 'Nome da turma', group: 'matricula' },
  { key: 'TURNO', description: 'Turno (Manhã/Tarde/Noite)', group: 'matricula' },
  { key: 'DATA_INICIO_ALUNO_TURMA', description: 'Data prevista de início', group: 'matricula' },
  { key: 'CARGA_HORARIA', description: 'Carga horária do curso', group: 'matricula' },
  { key: 'DURACAO_CURSO', description: 'Duração do curso em meses', group: 'matricula' },
  { key: 'PERIODO_LETIVO', description: 'Período letivo atual', group: 'matricula' },
  { key: 'DISCIPLINAS', description: 'Lista de disciplinas da matrícula', group: 'matricula' },
  { key: 'RAZAO_SOCIAL', description: 'Razão social da escola', group: 'escola' },
  { key: 'NOME_ESCOLA', description: 'Nome da instituição', group: 'escola' },
  { key: 'CNPJ_ESCOLA', description: 'CNPJ da escola', group: 'escola' },
  { key: 'ENDERECO_ESCOLA', description: 'Endereço da escola', group: 'escola' },
  { key: 'TELEFONE_ESCOLA', description: 'Telefone da escola', group: 'escola' },
  { key: 'EMAIL_ESCOLA', description: 'E-mail da escola', group: 'escola' },
  { key: 'DIRETOR_NOME', description: 'Nome do(a) diretor(a)', group: 'escola' },
  { key: 'COORDENADOR_NOME', description: 'Nome do(a) coordenador(a)', group: 'escola' },
  { key: 'CIDADE_ESCOLA', description: 'Cidade da escola', group: 'escola' },
  { key: 'ESTADO_ESCOLA', description: 'Estado (UF) da escola', group: 'escola' },
  { key: 'VALOR_MATRICULA', description: 'Valor da matrícula', group: 'financeiro' },
  { key: 'VALOR_PARCELA', description: 'Valor da parcela', group: 'financeiro' },
  { key: 'NUM_PARCELAS', description: 'Quantidade de parcelas', group: 'financeiro' },
  { key: 'DATA_VENCIMENTO', description: 'Data de vencimento da 1ª parcela', group: 'financeiro' },
  { key: 'VALOR_TOTAL_CURSO', description: 'Valor total do curso', group: 'financeiro' },
  { key: 'DATA_DOCUMENTO', description: 'Data de emissão (DD/MM/AAAA)', group: 'documento' },
  { key: 'DATA_DOCUMENTO_EXTENSO', description: 'Data por extenso', group: 'documento' },
  { key: 'LOCAL_DOCUMENTO', description: 'Cidade/local de emissão', group: 'documento' },
  { key: 'TITULO_DOCUMENTO', description: 'Título do documento', group: 'documento' },
  { key: 'MOTIVO', description: 'Motivo (cancelamento, trancamento, etc.)', group: 'manual' },
  { key: 'PERIODO_TRANCAMENTO', description: 'Período de trancamento', group: 'manual' },
  { key: 'TAXA_CANCELAMENTO', description: 'Taxa de cancelamento', group: 'manual' },
  { key: 'OBSERVACOES', description: 'Observações gerais', group: 'manual' },
  { key: 'TEXTO_COMPLEMENTAR', description: 'Texto complementar livre', group: 'manual' },
  { key: 'FINALIDADE', description: 'Finalidade do documento', group: 'manual' },
];

export function getMergeVariablesByGroup(): Record<MergeVariableGroup, DocumentMergeVariable[]> {
  const grouped = {} as Record<MergeVariableGroup, DocumentMergeVariable[]>;
  for (const v of DOCUMENT_MERGE_VARIABLES) {
    if (!grouped[v.group]) grouped[v.group] = [];
    grouped[v.group].push(v);
  }
  return grouped;
}
