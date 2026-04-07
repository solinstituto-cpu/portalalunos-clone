// =============================================
// TEMPLATE: CONTRATO DE MATRÍCULA (editável por modalidade)
// =============================================

import type { ContratoData, ContractClause } from '../types';

interface Props {
  data: ContratoData;
  clauses: ContractClause[];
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
    DATA_INICIO_ALUNO_TURMA: data.start_date || data.contract_date || '',
    CURSO_MATRICULADO: data.course_name || '',
    MODALIDADE: data.modalidade || '',
    VALOR_PARCELA_SEM_DESCONTO: data.valor_sem_desconto != null ? formatMoney(data.valor_sem_desconto) : '',
    VALOR_PARCELA_COM_DESCONTO: data.valor_com_desconto != null ? formatMoney(data.valor_com_desconto) : '',
    VALOR_MATRICULA: data.valor_matricula != null ? formatMoney(data.valor_matricula) : '',
    VALOR_PARCELA: data.valor_com_desconto != null ? formatMoney(data.valor_com_desconto) : '',
    NUM_PARCELAS: data.num_parcelas != null ? String(data.num_parcelas) : '',
    DATA_VENCIMENTO: data.data_vencimento || '',
    VALOR_COM_DESCONTO: data.valor_com_desconto != null ? formatMoney(data.valor_com_desconto) : '',
    VALOR_SEM_DESCONTO: data.valor_sem_desconto != null ? formatMoney(data.valor_sem_desconto) : '',
    CARGA_HORARIA: data.carga_horaria || '',
    VALOR_TOTAL_CURSO: data.valor_total_curso != null ? formatMoney(data.valor_total_curso) : '',
    VALOR_TOTAL_CURSO_COM_DESCONTO: data.valor_total_curso != null ? formatMoney(data.valor_total_curso) : '',
    VALOR_TOTAL_CURSO_SEM_DESCONTO: data.valor_total_curso_sem_desconto != null ? formatMoney(data.valor_total_curso_sem_desconto) : '',
    DISCIPLINAS: data.disciplina_names || '',
    VENDIDO_POR: data.vendido_por || '',
    RAZAO_SOCIAL: data.school_name || '',
    TELEFONE_ESCOLA: data.school_phone || '',
    CNPJ_ESCOLA: data.school_cnpj || '',
    ENDERECO_ESCOLA: data.school_address || '',
    DATA_CONTRATO: data.contract_date || '',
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

function formatDate(dateStr: string | undefined | null): string {
  if (!dateStr) return '';
  // Se já está no formato dd/mm/aaaa, retorna como está
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(dateStr)) return dateStr;
  // Se está no formato ISO (aaaa-mm-dd ou aaaa-mm-ddThh:mm:ss)
  const match = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (match) {
    return `${match[3]}/${match[2]}/${match[1]}`;
  }
  return dateStr;
}

export default function ContratoTemplate({ data, clauses }: Props) {
  return (
    <div className="w-[210mm] min-h-[297mm] bg-white p-8 font-sans text-gray-800 text-sm" id="contrato-template">
      {/* Logo da instituição (mesmo lugar que os outros documentos: Configurações da Escola) */}
      <div className="text-center mb-6 pb-4 border-b border-gray-200">
        {data.school_logo ? (
          <img src={data.school_logo} alt="Logo" className="h-16 object-contain mx-auto" />
        ) : (
          <div className="h-16 flex items-center justify-center">
            <span className="text-xl font-bold text-gray-500">{data.school_name}</span>
          </div>
        )}
      </div>

      {/* Informações gerais */}
      <div className="mb-6">
        <div className="bg-green-800 text-white px-4 py-2 font-semibold mb-3">
          Informações gerais
        </div>
        <div className="grid grid-cols-2 gap-x-6 gap-y-2 bg-green-50 p-4 rounded-b border border-green-200 border-t-0">
          <div><span className="text-gray-600">Matrícula:</span> {data.matricula || '-'}</div>
          <div><span className="text-gray-600">Data Prevista Início:</span> {data.start_date || data.contract_date || '-'}</div>
          <div><span className="text-gray-600">Curso Matriculado:</span> {data.course_name}</div>
          <div><span className="text-gray-600">Modalidade:</span> {data.modalidade}</div>
          <div><span className="text-gray-600">Valor Parcela (sem desconto):</span> {formatMoney(data.valor_sem_desconto ?? undefined) || '-'}</div>
          <div><span className="text-gray-600">Valor Parcela (com desconto):</span> {formatMoney(data.valor_com_desconto ?? undefined) || '-'}</div>
          <div><span className="text-gray-600">Valor matrícula:</span> {formatMoney(data.valor_matricula ?? undefined) || '-'}</div>
          <div><span className="text-gray-600">Nº Parcelas:</span> {data.num_parcelas ?? '-'}</div>
          <div><span className="text-gray-600">Data de Vencimento 1ª parcela:</span> {data.data_vencimento || '-'}</div>
          <div><span className="text-gray-600">Valor Total do Curso (sem desconto):</span> {formatMoney(data.valor_total_curso_sem_desconto ?? undefined) || '-'}</div>
          <div><span className="text-gray-600">Valor Total do Curso (com desconto):</span> {formatMoney(data.valor_total_curso ?? undefined) || '-'}</div>
          <div><span className="text-gray-600">Carga Horária:</span> {data.carga_horaria || '-'}</div>
          <div><span className="text-gray-600">Vendido por:</span> {data.vendido_por || '-'}</div>
          <div className="col-span-2"><span className="text-gray-600">Disciplinas:</span> {data.disciplina_names || '-'}</div>
        </div>
      </div>

      {/* Contratado (Escola) */}
      <div className="mb-6">
        <div className="bg-green-800 text-white px-4 py-2 font-semibold mb-3">
          Contratado
        </div>
        <div className="bg-green-50 p-4 rounded-b border border-green-200 border-t-0 space-y-1">
          <div><span className="text-gray-600">Razão Social:</span> {data.school_name}</div>
          <div><span className="text-gray-600">Telefone:</span> {data.school_phone || '-'}</div>
          <div><span className="text-gray-600">CNPJ:</span> {data.school_cnpj || '-'}</div>
          <div><span className="text-gray-600">Endereço:</span> {data.school_address || '-'}</div>
        </div>
      </div>

      {/* Contratante (Aluno) */}
      <div className="mb-6">
        <div className="bg-green-800 text-white px-4 py-2 font-semibold mb-3">
          Contratante
        </div>
        <div className="bg-green-50 p-4 rounded-b border border-green-200 border-t-0 grid grid-cols-2 gap-x-6 gap-y-1">
          <div><span className="text-gray-600">Nome:</span> {data.student_name}</div>
          <div><span className="text-gray-600">Endereço:</span> {data.student_address || '-'}</div>
          <div><span className="text-gray-600">CEP:</span> {data.student_zip_code || '-'}</div>
          <div><span className="text-gray-600">Celular:</span> {data.student_phone || '-'}</div>
          <div><span className="text-gray-600">E-mail:</span> {data.student_email || '-'}</div>
          <div><span className="text-gray-600">Data Nascimento:</span> {formatDate(data.student_birth_date) || '-'}</div>
          <div><span className="text-gray-600">CPF:</span> {data.student_cpf || '-'}</div>
          <div><span className="text-gray-600">RG:</span> {data.student_rg || '-'}</div>
        </div>
      </div>

      {/* Cláusulas (editáveis por modalidade) */}
      {clauses.length > 0 && (
        <div className="mb-6">
          <div className="bg-green-800 text-white px-4 py-2 font-semibold mb-3">
            Cláusulas do contrato
          </div>
          <div className="space-y-4 border border-green-200 border-t-0 rounded-b p-4 bg-white">
            {clauses.map((clause, idx) => (
              <div key={clause.id || idx}>
                {clause.title && (
                  <p className="font-semibold text-gray-800 mb-1">{replacePlaceholders(clause.title, data)}</p>
                )}
                <p className="text-justify whitespace-pre-wrap text-gray-700">{replacePlaceholders(clause.body, data)}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      <p className="text-xs text-gray-500 mt-6">Documento gerado em {data.issue_date}</p>
    </div>
  );
}
