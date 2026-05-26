// =============================================
// TEMPLATE: REQUERIMENTO DE CANCELAMENTO - TX QUITADA
// =============================================

import type { RequerimentoCancelamentoData } from '../types';
import RequerimentoCancelamentoHeader from './RequerimentoCancelamentoHeader';

interface Props {
  data: RequerimentoCancelamentoData;
}

export default function RequerimentoCancelamentoTxQuitadaTemplate({ data }: Props) {
  const cursoEm = [data.course_name, data.course_local].filter(Boolean).join(' em ');

  return (
    <div
      className="w-[210mm] min-h-[297mm] bg-white px-12 py-10 text-[11pt] text-gray-900 leading-relaxed"
      id="requerimento-cancelamento-tx-quitada-template"
      style={{ fontFamily: '"Times New Roman", Times, serif' }}
    >
      <RequerimentoCancelamentoHeader data={data} />

      <h1 className="text-center text-[13pt] font-bold tracking-wide mb-10 uppercase">
        Requerimento de Cancelamento - TX Quitada
      </h1>

      <div className="mb-8 text-[11pt]">
        <div className="flex justify-between gap-4 mb-2">
          <p>
            <strong>Nome:</strong> {data.student_name}
          </p>
          <p>
            <strong>Data:</strong> {data.enrollment_start_date || '_______________'}
          </p>
        </div>
        <div className="flex justify-between gap-4">
          <p>
            <strong>Contrato:</strong> {data.matricula || '_______________'}
          </p>
          <p className="text-right">
            <strong>Curso:</strong> {cursoEm || '_______________'}
          </p>
        </div>
      </div>

      <p className="text-justify mb-6">
        O(a) aluno(a) <strong>{data.student_name}</strong> portador(a) do CPF:{' '}
        <strong>{data.student_cpf || '_______________'}</strong> matriculado(a) no{' '}
        <strong>{data.school_name}</strong> sob n° <strong>{data.matricula || '_______________'}</strong>{' '}
        inscrito(a) no curso de <strong>{data.course_name}</strong>
        {data.course_local ? (
          <>
            {' '}
            em <strong>{data.course_local}</strong>
          </>
        ) : null}
        , vem por meio deste solicitar o cancelamento de sua matrícula pelo seguinte motivo:{' '}
        <strong>{data.motivo_cancelamento || '_______________'}</strong>
      </p>

      <p className="text-justify italic mb-8">
        O(a) aluno(a) está ciente que em caso de não quitação da taxa e valores negociados por
        inadimplência, integralmente suas parcelas e cobranças serão reativadas e o valor pago não
        será devolvido, tendo este requerimento o cancelamento automático e sua dívida reativada.
      </p>

      <p className="mb-2">
        <strong>Taxa de Cancelamento:</strong> {data.taxa_cancelamento || '_______________'}
      </p>
      <p className="mb-16">
        <strong>Obs.:</strong> {data.observacoes}
      </p>

      <p className="text-center">
        {data.issue_location}, {data.issue_day} de {data.issue_month} de {data.issue_year}.
      </p>
    </div>
  );
}
