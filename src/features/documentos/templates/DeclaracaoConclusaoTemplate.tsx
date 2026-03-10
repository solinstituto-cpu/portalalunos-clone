// =============================================
// TEMPLATE: DECLARAÇÃO DE CONCLUSÃO DE CURSO
// =============================================

import type { DeclaracaoConclusaoData } from '../types';

interface Props {
  data: DeclaracaoConclusaoData;
}

export default function DeclaracaoConclusaoTemplate({ data }: Props) {
  return (
    <div className="w-[210mm] min-h-[297mm] bg-white p-12 font-serif text-gray-800" id="declaracao-conclusao-template">
      {/* Header */}
      <div className="text-center mb-12">
        {data.school_logo ? (
          <img src={data.school_logo} alt="Logo" className="w-24 h-24 object-contain mx-auto mb-4" />
        ) : (
          <div className="w-24 h-24 bg-emerald-600 rounded-full flex items-center justify-center text-white font-bold text-4xl mx-auto mb-4">
            🎓
          </div>
        )}
        <h1 className="text-2xl font-bold uppercase tracking-wider">{data.school_name}</h1>
        {data.school_cnpj && (
          <p className="text-sm text-gray-600 mt-1">CNPJ: {data.school_cnpj}</p>
        )}
        {data.school_address && (
          <p className="text-sm text-gray-600">{data.school_address}</p>
        )}
      </div>

      {/* Título */}
      <div className="text-center mb-12">
        <h2 className="text-3xl font-bold uppercase tracking-widest border-b-4 border-double border-emerald-600 pb-4 inline-block px-8">
          Declaração de Conclusão de Curso
        </h2>
      </div>

      {/* Corpo da Declaração */}
      <div className="text-justify leading-loose text-lg mb-12 px-4">
        <p className="indent-8 mb-6">
          Declaramos, para os devidos fins, que <strong>{data.student_name}</strong>
          {data.student_cpf && <>, portador(a) do CPF nº <strong>{data.student_cpf}</strong></>}
          {data.student_rg && <>, RG nº <strong>{data.student_rg}</strong></>}
          {data.student_birth_date && <>, nascido(a) em <strong>{data.student_birth_date}</strong></>}
          {data.matricula && <>, matrícula nº <strong className="font-mono">{data.matricula}</strong></>}
          , <strong className="text-emerald-700">concluiu com êxito</strong> o curso abaixo especificado nesta instituição de ensino.
        </p>

        <div className="bg-emerald-50 border-l-4 border-emerald-600 p-6 my-8 rounded-r-lg">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <span className="text-sm text-emerald-700 uppercase tracking-wide font-medium">Curso Concluído:</span>
              <p className="font-bold text-2xl text-emerald-800">{data.course_name}</p>
            </div>
            {data.course_duration && (
              <div>
                <span className="text-sm text-emerald-700 uppercase tracking-wide font-medium">Duração:</span>
                <p className="font-semibold text-lg">{data.course_duration}</p>
              </div>
            )}
            <div>
              <span className="text-sm text-emerald-700 uppercase tracking-wide font-medium">Turma:</span>
              <p className="font-semibold text-lg">{data.turma_name}</p>
            </div>
            {data.start_date && (
              <div>
                <span className="text-sm text-emerald-700 uppercase tracking-wide font-medium">Início:</span>
                <p className="font-semibold text-lg">{data.start_date}</p>
              </div>
            )}
            {data.end_date && (
              <div>
                <span className="text-sm text-emerald-700 uppercase tracking-wide font-medium">Conclusão:</span>
                <p className="font-semibold text-lg">{data.end_date}</p>
              </div>
            )}
            <div>
              <span className="text-sm text-emerald-700 uppercase tracking-wide font-medium">Carga Horária Total:</span>
              <p className="font-semibold text-lg">{data.total_workload}h</p>
            </div>
            <div>
              <span className="text-sm text-emerald-700 uppercase tracking-wide font-medium">Média Final:</span>
              <p className="font-semibold text-lg">{data.average_grade.toFixed(1)}</p>
            </div>
          </div>
        </div>

        <p className="indent-8 mb-6">
          O(A) referido(a) aluno(a) cumpriu integralmente todas as exigências curriculares e regulamentares 
          do curso, estando apto(a) a exercer as atividades correspondentes à sua formação.
        </p>

        <p className="indent-8 mb-6">
          Por ser expressão da verdade, firmamos a presente declaração.
        </p>
      </div>

      {/* Local e Data */}
      <div className="text-center mb-16 text-lg">
        <p>
          {data.issue_location || 'São Paulo'}, {data.issue_date}
        </p>
      </div>

      {/* Assinatura */}
      <div className="mt-16 pt-8 flex justify-center">
        <div className="text-center w-80">
          {data.director_signature_url ? (
            <img src={data.director_signature_url} alt="Assinatura" className="h-16 mx-auto mb-2 object-contain" />
          ) : (
            <div className="border-t-2 border-gray-800 pt-2 mb-2" />
          )}
          <p className="font-semibold">{data.director_name || 'Diretor(a)'}</p>
          <p className="text-sm text-gray-600">Direção</p>
        </div>
      </div>

      {/* Rodapé com selo */}
      <div className="absolute bottom-12 left-12 right-12 flex justify-between items-end text-xs text-gray-500">
        <div>
          <p>Documento emitido eletronicamente em {data.issue_date}</p>
          <p>Código de verificação: {data.student_id.substring(0, 8).toUpperCase()}</p>
        </div>
        <div className="w-20 h-20 border-2 border-emerald-600 rounded-full flex items-center justify-center text-emerald-600">
          <span className="text-3xl">🎓</span>
        </div>
      </div>
    </div>
  );
}
