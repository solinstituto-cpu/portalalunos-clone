// =============================================
// TEMPLATE: AUTORIZAÇÃO DE USO DE IMAGEM
// Autoriza uso de fotos/vídeos em materiais da escola
// =============================================

import type { AutorizacaoImagemData } from '../types';

interface Props {
  data: AutorizacaoImagemData;
}

export default function AutorizacaoImagemTemplate({ data }: Props) {
  const isMenor = data.guardian_name && data.guardian_cpf;
  
  return (
    <div className="w-[210mm] min-h-[297mm] bg-white p-10 font-sans text-gray-800" id="autorizacao-imagem-template">
      {/* Cabeçalho */}
      <div className="text-center mb-10 pb-6 border-b-2 border-purple-600">
        {data.school_logo ? (
          <img src={data.school_logo} alt="Logo" className="h-20 object-contain mx-auto mb-4" />
        ) : (
          <div className="h-20 flex items-center justify-center">
            <span className="text-2xl font-bold text-gray-700">{data.school_name}</span>
          </div>
        )}
        <h1 className="text-2xl font-bold text-purple-700 mt-4">TERMO DE AUTORIZAÇÃO DE USO DE IMAGEM</h1>
      </div>

      {/* Corpo do documento */}
      <div className="text-base leading-8 text-justify space-y-6">
        {isMenor ? (
          <p>
            Eu, <strong>{data.guardian_name}</strong>, portador(a) do CPF nº <strong>{data.guardian_cpf}</strong>, 
            na qualidade de responsável legal pelo(a) menor:
          </p>
        ) : (
          <p>
            Eu, <strong>{data.student_name}</strong>, portador(a) do CPF nº <strong>{data.student_cpf || '_______________'}</strong>
            {data.student_rg && <>, RG nº <strong>{data.student_rg}</strong></>}, 
            {data.student_birth_date && <>, nascido(a) em <strong>{data.student_birth_date}</strong></>}, 
            aluno(a) regularmente matriculado(a) no curso de <strong>{data.course_name}</strong>, 
            por meio deste instrumento:
          </p>
        )}

        {isMenor && (
          <div className="bg-purple-50 border border-purple-200 rounded-lg p-6 my-4">
            <p className="text-center text-lg">
              <strong>{data.student_name}</strong>
            </p>
            <div className="flex justify-center gap-8 mt-2 text-sm">
              {data.student_cpf && <span>CPF: <strong>{data.student_cpf}</strong></span>}
              {data.student_rg && <span>RG: <strong>{data.student_rg}</strong></span>}
            </div>
            {data.student_birth_date && (
              <p className="text-center text-sm mt-2">
                Data de Nascimento: <strong>{data.student_birth_date}</strong>
              </p>
            )}
            <p className="text-center text-sm mt-2 text-gray-600">
              Curso: {data.course_name}
            </p>
          </div>
        )}

        <p className="font-semibold text-center text-lg my-6">
          AUTORIZO
        </p>

        <p>
          A <strong>{data.school_name}</strong>, inscrita no CNPJ sob nº <strong>{data.school_cnpj || '_______________'}</strong>, 
          a utilizar minha imagem {isMenor ? 'e/ou a imagem do(a) menor acima identificado(a)' : ''} (fotografia e/ou filmagem) 
          captada durante atividades realizadas na instituição, para os seguintes fins:
        </p>

        <ul className="list-disc pl-8 space-y-2 my-6">
          <li>Divulgação em website oficial da instituição;</li>
          <li>Materiais de divulgação institucional (folders, banners, cartazes);</li>
          <li>Redes sociais oficiais da instituição;</li>
          <li>Publicações em veículos de comunicação;</li>
          <li>Apresentações institucionais;</li>
          <li>Registro de atividades pedagógicas e eventos.</li>
        </ul>

        <p>
          A presente autorização é concedida a título gratuito, abrangendo o uso da imagem 
          em todo território nacional e estrangeiro, em todas as suas modalidades e, em especial, 
          fotos e filmes.
        </p>

        <p>
          Por ser expressão da minha vontade, declaro que autorizo o uso acima descrito 
          sem que nada haja a ser reclamado a título de direitos conexos à imagem ou a qualquer outro.
        </p>

        <div className="bg-yellow-50 border border-yellow-300 rounded p-4 my-6 text-sm">
          <p className="font-semibold text-yellow-800 mb-2">⚠️ Observação:</p>
          <p className="text-yellow-900">
            Esta autorização poderá ser revogada a qualquer momento mediante comunicação por escrito à instituição, 
            cessando os efeitos da autorização após o recebimento da comunicação.
          </p>
        </div>
      </div>

      {/* Data e local */}
      <div className="text-center mt-10 mb-10">
        <p className="text-base">
          __________________________, {data.issue_date}
        </p>
        <p className="text-sm text-gray-500">(Local e data)</p>
      </div>

      {/* Assinaturas */}
      <div className="mt-12 grid grid-cols-1 gap-12">
        <div className="text-center">
          <div className="border-t border-gray-400 pt-2 mx-auto w-80">
            <p className="font-medium">{isMenor ? data.guardian_name : data.student_name}</p>
            <p className="text-sm text-gray-600">CPF: {isMenor ? data.guardian_cpf : data.student_cpf || '_______________'}</p>
            {isMenor && <p className="text-xs text-gray-500">(Responsável Legal)</p>}
          </div>
        </div>
      </div>

      <p className="text-xs text-gray-400 mt-10 text-center">Documento gerado em {data.issue_date}</p>
    </div>
  );
}
