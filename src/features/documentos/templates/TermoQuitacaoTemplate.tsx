// =============================================
// TEMPLATE: TERMO DE QUITAÇÃO
// Confirma que o aluno quitou todas as parcelas
// =============================================

import type { TermoQuitacaoData } from '../types';

interface Props {
  data: TermoQuitacaoData;
}

function formatMoney(n: number | null | undefined): string {
  if (n == null) return '-';
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(n);
}

export default function TermoQuitacaoTemplate({ data }: Props) {
  return (
    <div className="w-[210mm] min-h-[297mm] bg-white p-10 font-sans text-gray-800" id="termo-quitacao-template">
      {/* Cabeçalho */}
      <div className="text-center mb-10 pb-6 border-b-2 border-green-600">
        {data.school_logo ? (
          <img src={data.school_logo} alt="Logo" className="h-20 object-contain mx-auto mb-4" />
        ) : (
          <div className="h-20 flex items-center justify-center">
            <span className="text-2xl font-bold text-gray-700">{data.school_name}</span>
          </div>
        )}
        <h1 className="text-3xl font-bold text-green-700 mt-4">TERMO DE QUITAÇÃO</h1>
      </div>

      {/* Corpo do documento */}
      <div className="text-base leading-8 text-justify space-y-6">
        <p>
          <strong>{data.school_name}</strong>, inscrita no CNPJ sob nº <strong>{data.school_cnpj || '_______________'}</strong>, 
          com sede em <strong>{data.school_address || '_______________________________________________'}</strong>, 
          neste ato representada por seu(sua) Diretor(a), declara para os devidos fins que:
        </p>

        <div className="bg-green-50 border border-green-200 rounded-lg p-6 my-8">
          <p className="text-center text-lg">
            <strong>{data.student_name}</strong>
          </p>
          <div className="flex justify-center gap-8 mt-4 text-sm">
            <span>CPF: <strong>{data.student_cpf || '_______________'}</strong></span>
            <span>RG: <strong>{data.student_rg || '_______________'}</strong></span>
          </div>
          <div className="flex justify-center gap-8 mt-2 text-sm">
            <span>Matrícula: <strong>{data.matricula || '_______________'}</strong></span>
          </div>
        </div>

        <p>
          Aluno(a) regularmente matriculado(a) no curso de <strong>{data.course_name}</strong>, 
          turma <strong>{data.turma_name}</strong>, encontra-se em situação de <strong className="text-green-700">QUITAÇÃO TOTAL</strong> junto 
          a esta instituição de ensino, não havendo débitos pendentes em seu nome até a presente data.
        </p>

        {(data.num_parcelas || data.valor_total_pago) && (
          <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 my-6">
            <h3 className="font-semibold text-gray-700 mb-3">Resumo Financeiro:</h3>
            <div className="grid grid-cols-2 gap-4 text-sm">
              {data.num_parcelas && (
                <div><span className="text-gray-600">Total de Parcelas Pagas:</span> <strong>{data.num_parcelas}</strong></div>
              )}
              {data.valor_total_pago && (
                <div><span className="text-gray-600">Valor Total Pago:</span> <strong>{formatMoney(data.valor_total_pago)}</strong></div>
              )}
              {data.data_ultima_parcela && (
                <div><span className="text-gray-600">Data da Última Parcela:</span> <strong>{data.data_ultima_parcela}</strong></div>
              )}
            </div>
          </div>
        )}

        <p>
          O presente termo é emitido a pedido do(a) interessado(a) para os fins que se fizerem necessários.
        </p>
      </div>

      {/* Data e local */}
      <div className="text-center mt-12 mb-12">
        <p className="text-base">
          __________________________, {data.issue_date}
        </p>
        <p className="text-sm text-gray-500">(Local e data)</p>
      </div>

      {/* Assinatura */}
      <div className="mt-16 text-center">
        <div className="inline-block">
          {data.director_signature_url ? (
            <div className="h-14 flex items-end justify-center mb-2">
              <img
                src={data.director_signature_url}
                alt="Assinatura do Diretor"
                className="max-h-12 w-auto object-contain"
              />
            </div>
          ) : null}
          <div className="border-t border-gray-400 pt-2 px-16">
            <p className="font-semibold">{data.director_name || data.school_name}</p>
            <p className="text-sm text-gray-600">
              {data.director_name ? `Diretor(a) - ${data.school_name}` : `CNPJ: ${data.school_cnpj || '-'}`}
            </p>
          </div>
        </div>
      </div>

      <p className="text-xs text-gray-400 mt-12 text-center">Documento gerado em {data.issue_date}</p>
    </div>
  );
}
