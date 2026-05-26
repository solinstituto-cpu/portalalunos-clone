// =============================================
// TEMPLATE: TERMO DE TRANCAMENTO PEDAGÓGICO
// =============================================

import type { TermoTrancamentoData } from '../types';
import TermoTrancamentoHeader from './TermoTrancamentoHeader';

interface Props {
  data: TermoTrancamentoData;
}

export default function TermoTrancamentoTemplate({ data }: Props) {
  return (
    <div
      className="w-[210mm] min-h-[297mm] bg-white px-12 py-10 text-[11pt] text-gray-900 leading-relaxed"
      id="termo-trancamento-template"
      style={{ fontFamily: '"Times New Roman", Times, serif' }}
    >
      <TermoTrancamentoHeader data={data} />

      <h1 className="text-center text-[13pt] font-bold mb-10">Termo de trancamento pedagógico</h1>

      <div className="text-justify space-y-5 mb-16">
        <p>
          Eu, <strong>{data.student_name}</strong>, CPF{' '}
          <strong>{data.student_cpf || '_______________'}</strong>, aluno/a do curso de{' '}
          <strong>{data.course_name}</strong>, turma <strong>{data.turma_name}</strong>, data de
          início: <strong>{data.enrollment_start_date || '_______________'}</strong> na instituição{' '}
          <strong>{data.school_legal_name}</strong>
          {data.school_cnpj && (
            <>
              , CNPJ: <strong>{data.school_cnpj}</strong>
            </>
          )}
          , localizada na <strong>{data.school_location_text}</strong>, venho por meio deste termo
          solicitar o trancamento do meu curso e me comprometer a manter o afastamento por{' '}
          <strong>{data.periodo_trancamento || '_______________'}</strong>, por motivo de{' '}
          <strong>{data.motivo_trancamento || '_______________'}</strong>.
        </p>

        <p>
          Declaro estar ciente de que o retorno ao curso se dará automaticamente ao término do
          período de trancamento informado acima, sem necessidade de autorização ou consentimento
          adicional por parte deste(a) aluno(a).
        </p>

        <p>
          Mantenho o compromisso de cumprir com o pagamento das parcelas em seus respectivos
          vencimentos contratados pelo prazo proposto; em contrapartida o Sol Instituto Terapêutico
          se compromete a manter o acesso ao portal do aluno nesse período, acesso ao conteúdo já
          cursado, postergando as aulas presenciais e/ou onlines, garantindo a carga horária como
          reza em contrato, sem ônus adicionais a ambas as partes.
        </p>

        <p>
          É de minha ciência que no retorno das aulas presenciais e ou/onlines não será possível
          manter na mesma turma de início, sendo necessário me readequar ao cronograma das turmas
          vigentes no momento, garantindo desta forma a continuidade as aulas/disciplina que foram
          suspensas. Também compreendo que precisarei me adequar ao conteúdo programático do curso na
          época do retorno às aulas, caso haja qualquer atualização.
        </p>
      </div>

      <div className="text-right pr-4 space-y-1">
        <p className="font-bold">{data.student_name}</p>
        <p>
          CPF <strong>{data.student_cpf || '_______________'}</strong>
        </p>
      </div>
    </div>
  );
}
