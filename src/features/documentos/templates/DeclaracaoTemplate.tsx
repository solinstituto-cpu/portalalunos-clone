// =============================================
// TEMPLATE: DECLARAÇÃO DE MATRÍCULA
// =============================================

import type { DeclaracaoData } from '../types';

interface Props {
  data: DeclaracaoData;
}

export default function DeclaracaoTemplate({ data }: Props) {
  // Extenso para números
  const getYearExtended = (year: string) => {
    const yearNum = parseInt(year.split('.')[0]);
    const extensos: Record<number, string> = {
      2024: 'dois mil e vinte e quatro',
      2025: 'dois mil e vinte e cinco',
      2026: 'dois mil e vinte e seis',
      2027: 'dois mil e vinte e sete',
    };
    return extensos[yearNum] || year;
  };

  return (
    <div className="w-[210mm] min-h-[297mm] bg-white p-12 font-serif text-gray-800" id="declaracao-template">
      {/* Header */}
      <div className="text-center mb-12">
        {data.school_logo ? (
          <img src={data.school_logo} alt="Logo" className="max-h-24 w-auto object-contain mx-auto mb-4" />
        ) : (
          <div className="w-24 h-24 bg-blue-600 rounded-full flex items-center justify-center text-white font-bold text-4xl mx-auto mb-4">
            IS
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
        <h2 className="text-3xl font-bold uppercase tracking-widest border-b-4 border-double border-gray-800 pb-4 inline-block px-8">
          Declaração de Matrícula
        </h2>
      </div>

      {/* Corpo da Declaração */}
      <div className="text-justify leading-loose text-lg mb-12 px-4">
        <p className="indent-8 mb-6">
          Declaramos, para os devidos fins, que <strong>{data.student_name}</strong>
          {data.student_cpf && <>, portador(a) do CPF nº <strong>{data.student_cpf}</strong></>}
          {data.student_rg && <>, RG nº <strong>{data.student_rg}</strong></>}
          , matrícula nº <strong className="font-mono">{data.matricula}</strong>, encontra-se 
          devidamente matriculado(a) nesta instituição de ensino.
        </p>
        
        <p className="indent-8 mb-6">
          O(A) referido(a) aluno(a) está regularmente cursando:
        </p>

        <div className="bg-gray-50 border-l-4 border-blue-600 p-6 my-6 rounded-r-lg">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <span className="text-sm text-gray-500 uppercase">Curso:</span>
              <p className="font-semibold text-lg">{data.course_name}</p>
            </div>
            <div>
              <span className="text-sm text-gray-500 uppercase">Turma:</span>
              <p className="font-semibold text-lg">{data.turma_name}</p>
            </div>
            {data.shift && (
              <div>
                <span className="text-sm text-gray-500 uppercase">Turno:</span>
                <p className="font-semibold text-lg">{data.shift}</p>
              </div>
            )}
            <div>
              <span className="text-sm text-gray-500 uppercase">Período Letivo:</span>
              <p className="font-semibold text-lg">{data.period}</p>
            </div>
          </div>
        </div>

        <p className="indent-8 mb-6">
          Por ser expressão da verdade, firmamos a presente declaração.
        </p>
      </div>

      {/* Local e Data */}
      <div className="text-center mb-16 text-lg">
        <p>
          {data.issue_location || data.school_address?.split(',')[1]?.trim() || 'São Paulo'}, {data.issue_date.split('/')[0]} de{' '}
          {(() => {
            const meses = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 
                          'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
            const mesNum = parseInt(data.issue_date.split('/')[1]) - 1;
            return meses[mesNum] || 'janeiro';
          })()}{' '}
          de {getYearExtended(data.issue_date.split('/')[2])}.
        </p>
      </div>

      {/* Assinatura */}
      <div className="flex justify-center mt-20">
        <div className="text-center">
          {data.director_signature_url ? (
            <div className="w-72">
              <img src={data.director_signature_url} alt="Assinatura" className="h-14 w-auto mx-auto object-contain" />
              <p className="font-semibold text-lg mt-2">{data.director_name || 'Diretor(a)'}</p>
              <p className="text-sm text-gray-600">Direção / Responsável</p>
              <p className="text-xs text-gray-500 mt-1">{data.school_name}</p>
            </div>
          ) : (
            <div className="w-72 border-t-2 border-gray-800 pt-3">
              <p className="font-semibold text-lg">{data.director_name || 'Diretor(a)'}</p>
              <p className="text-sm text-gray-600">Direção / Responsável</p>
              <p className="text-xs text-gray-500 mt-1">{data.school_name}</p>
            </div>
          )}
        </div>
      </div>

      {/* Rodapé com carimbo */}
      <div className="mt-20 flex justify-between items-end">
        <div className="text-xs text-gray-500">
          <p>Documento válido com carimbo e assinatura.</p>
          <p>Emitido em: {data.issue_date}</p>
        </div>
        {data.school_stamp_url ? (
          <img
            src={data.school_stamp_url}
            alt="Carimbo da Instituição"
            className="max-h-32 max-w-[160px] w-auto object-contain"
          />
        ) : (
          <div className="w-32 h-32 border-2 border-dashed border-gray-400 rounded-lg flex items-center justify-center text-gray-400 text-xs text-center p-2">
            Carimbo da Instituição
          </div>
        )}
      </div>
    </div>
  );
}
