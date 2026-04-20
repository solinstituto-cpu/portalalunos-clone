// =============================================
// TEMPLATE: FICHA DE MATRÍCULA
// Resumo completo dos dados cadastrais do aluno
// =============================================

import type { FichaMatriculaData } from '../types';

interface Props {
  data: FichaMatriculaData;
}

function formatMoney(n: number | null | undefined): string {
  if (n == null) return '-';
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(n);
}

export default function FichaMatriculaTemplate({ data }: Props) {
  return (
    <div className="w-[210mm] min-h-[297mm] bg-white p-8 font-sans text-gray-800 text-sm" id="ficha-matricula-template">
      {/* Cabeçalho */}
      <div className="text-center mb-6 pb-4 border-b-2 border-blue-600">
        {data.school_logo ? (
          <img src={data.school_logo} alt="Logo" className="h-16 object-contain mx-auto mb-2" />
        ) : (
          <div className="h-16 flex items-center justify-center">
            <span className="text-xl font-bold text-gray-700">{data.school_name}</span>
          </div>
        )}
        <h1 className="text-2xl font-bold text-blue-800 mt-2">FICHA DE MATRÍCULA</h1>
      </div>

      {/* Foto e dados básicos */}
      <div className="flex gap-6 mb-6">
        <div className="w-32 h-40 bg-gray-100 border-2 border-gray-300 rounded flex items-center justify-center overflow-hidden flex-shrink-0">
          {data.photo_url ? (
            <img src={data.photo_url} alt="Foto" className="w-full h-full object-cover" />
          ) : (
            <span className="text-gray-400 text-xs text-center">Foto<br/>3x4</span>
          )}
        </div>
        <div className="flex-1">
          <div className="bg-blue-600 text-white px-4 py-2 font-semibold mb-2 rounded-t">
            Dados do Aluno
          </div>
          <div className="border border-blue-200 border-t-0 rounded-b p-4 space-y-2">
            <div className="grid grid-cols-2 gap-4">
              <div><span className="font-medium text-gray-600">Nome:</span> {data.student_name}</div>
              <div><span className="font-medium text-gray-600">Matrícula:</span> {data.matricula || '-'}</div>
              <div><span className="font-medium text-gray-600">CPF:</span> {data.student_cpf || '-'}</div>
              <div><span className="font-medium text-gray-600">RG:</span> {data.student_rg || '-'}</div>
              <div><span className="font-medium text-gray-600">Data Nasc.:</span> {data.student_birth_date || '-'}</div>
              <div><span className="font-medium text-gray-600">Celular:</span> {data.student_phone || '-'}</div>
              <div className="col-span-2"><span className="font-medium text-gray-600">E-mail:</span> {data.student_email || '-'}</div>
              <div className="col-span-2"><span className="font-medium text-gray-600">Endereço:</span> {data.student_address || '-'} {data.student_zip_code ? `- CEP: ${data.student_zip_code}` : ''}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Responsável */}
      {(data.guardian_name || data.guardian_cpf || data.guardian_phone) && (
        <div className="mb-6">
          <div className="bg-blue-600 text-white px-4 py-2 font-semibold mb-2 rounded-t">
            Responsável
          </div>
          <div className="border border-blue-200 border-t-0 rounded-b p-4 grid grid-cols-3 gap-4">
            <div><span className="font-medium text-gray-600">Nome:</span> {data.guardian_name || '-'}</div>
            <div><span className="font-medium text-gray-600">CPF:</span> {data.guardian_cpf || '-'}</div>
            <div><span className="font-medium text-gray-600">Telefone:</span> {data.guardian_phone || '-'}</div>
          </div>
        </div>
      )}

      {/* Dados Acadêmicos */}
      <div className="mb-6">
        <div className="bg-blue-600 text-white px-4 py-2 font-semibold mb-2 rounded-t">
          Dados Acadêmicos
        </div>
        <div className="border border-blue-200 border-t-0 rounded-b p-4 grid grid-cols-2 gap-4">
          <div><span className="font-medium text-gray-600">Curso:</span> {data.course_name}</div>
          <div><span className="font-medium text-gray-600">Turma:</span> {data.turma_name}</div>
          <div><span className="font-medium text-gray-600">Turno:</span> {data.shift || '-'}</div>
          <div><span className="font-medium text-gray-600">Modalidade:</span> {data.modalidade || '-'}</div>
          <div className="col-span-2"><span className="font-medium text-gray-600">Disciplinas:</span> {data.disciplina_names || '-'}</div>
        </div>
      </div>

      {/* Dados Financeiros */}
      <div className="mb-6">
        <div className="bg-blue-600 text-white px-4 py-2 font-semibold mb-2 rounded-t">
          Dados Financeiros
        </div>
        <div className="border border-blue-200 border-t-0 rounded-b p-4 grid grid-cols-2 gap-4">
          <div><span className="font-medium text-gray-600">Nº Parcelas:</span> {data.num_parcelas ?? '-'}</div>
          <div><span className="font-medium text-gray-600">Vencimento 1ª parcela:</span> {data.data_vencimento || '-'}</div>
          <div><span className="font-medium text-gray-600">Valor Parcela (sem desc.):</span> {formatMoney(data.valor_sem_desconto)}</div>
          <div><span className="font-medium text-gray-600">Valor Parcela (com desc.):</span> {formatMoney(data.valor_com_desconto)}</div>
          <div><span className="font-medium text-gray-600">Valor Total do Curso:</span> {formatMoney(data.valor_total_curso)}</div>
          <div><span className="font-medium text-gray-600">Vendido por:</span> {data.vendido_por || '-'}</div>
        </div>
      </div>

      {/* Assinaturas */}
      <div className="mt-12 grid grid-cols-2 gap-8">
        <div className="text-center">
          <div className="border-t border-gray-400 pt-2">
            <p className="font-medium">Assinatura do Aluno/Responsável</p>
          </div>
        </div>
        <div className="text-center">
          {data.coordinator_signature_url ? (
            <div className="h-14 flex items-end justify-center mb-2">
              <img
                src={data.coordinator_signature_url}
                alt="Assinatura da Secretaria"
                className="max-h-12 w-auto object-contain"
              />
            </div>
          ) : null}
          <div className="border-t border-gray-400 pt-2">
            <p className="font-medium">{data.coordinator_name || 'Assinatura da Secretaria'}</p>
          </div>
        </div>
      </div>

      <p className="text-xs text-gray-500 mt-8 text-center">Documento gerado em {data.issue_date}</p>
    </div>
  );
}
