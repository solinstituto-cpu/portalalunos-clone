// =============================================
// TEMPLATE GENÉRICO POR CATEGORIA DE DOCUMENTO
// =============================================

import type { GenericCategoryDocumentData } from '../types';

interface Props {
  data: GenericCategoryDocumentData;
}

export default function GenericCategoryDocumentTemplate({ data }: Props) {
  const templateId = `generic-doc-${data.document_type}`;

  return (
    <div
      className="w-[210mm] min-h-[297mm] bg-white p-12 font-serif text-gray-800"
      id={templateId}
    >
      {/* Cabeçalho institucional */}
      <div className="text-center mb-10 pb-6 border-b-2 border-slate-300">
        {data.school_logo ? (
          <img
            src={data.school_logo}
            alt="Logo"
            className="max-h-24 w-auto object-contain mx-auto mb-4"
          />
        ) : (
          <div className="h-20 flex items-center justify-center mb-4">
            <span className="text-2xl font-bold text-gray-700">{data.school_name}</span>
          </div>
        )}
        {data.school_cnpj && (
          <p className="text-sm text-gray-600">CNPJ: {data.school_cnpj}</p>
        )}
        {data.school_address && (
          <p className="text-sm text-gray-600 mt-1">{data.school_address}</p>
        )}
        <h1 className="text-2xl font-bold uppercase tracking-wider mt-6 text-slate-800">
          {data.category_title}
        </h1>
        {data.template_source === 'word' && (
          <span className="inline-block mt-2 text-xs bg-blue-100 text-blue-800 px-2 py-0.5 rounded">
            Modelo Word
          </span>
        )}
        {data.template_source === 'system' && (
          <span className="inline-block mt-2 text-xs bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded">
            Modelo interno
          </span>
        )}
      </div>

      {/* Introdução */}
      {data.intro_html.trim() && (
        <div className="text-justify leading-relaxed text-base mb-6 whitespace-pre-wrap">
          {data.intro_html}
        </div>
      )}

      {/* Bloco do aluno (quando houver) */}
      {data.student_name && (
        <div className="bg-slate-50 border border-slate-200 rounded-lg p-5 my-6">
          <p className="text-center text-lg font-semibold">{data.student_name}</p>
          <div className="flex flex-wrap justify-center gap-4 mt-3 text-sm text-gray-700">
            {data.student_cpf && <span>CPF: <strong>{data.student_cpf}</strong></span>}
            {data.student_rg && <span>RG: <strong>{data.student_rg}</strong></span>}
            {data.matricula && <span>Matrícula: <strong>{data.matricula}</strong></span>}
          </div>
          {(data.course_name || data.turma_name) && (
            <div className="flex flex-wrap justify-center gap-4 mt-2 text-sm text-gray-600">
              {data.course_name && <span>Curso: <strong>{data.course_name}</strong></span>}
              {data.turma_name && <span>Turma: <strong>{data.turma_name}</strong></span>}
            </div>
          )}
        </div>
      )}

      {/* Seções do corpo */}
      <div className="text-justify leading-relaxed text-base space-y-5 mb-8">
        {data.body_sections.map((section, i) => (
          <p key={i} className="indent-8 whitespace-pre-wrap">
            {section}
          </p>
        ))}
      </div>

      {/* Encerramento */}
      {data.closing_html.trim() && (
        <div className="text-justify leading-relaxed text-base mb-10 whitespace-pre-wrap">
          {data.closing_html}
        </div>
      )}

      {/* Local e data */}
      <div className="text-center mb-12 text-base">
        <p>
          {data.issue_location || '__________________________'}, {data.issue_date}
        </p>
      </div>

      {/* Assinaturas */}
      <div className="flex justify-around items-end mt-16 gap-8 flex-wrap">
        <div className="text-center min-w-[200px]">
          {data.director_signature_url ? (
            <img
              src={data.director_signature_url}
              alt="Assinatura diretor"
              className="h-14 w-auto mx-auto object-contain mb-2"
            />
          ) : (
            <div className="h-14" />
          )}
          <div className="border-t border-gray-400 pt-2 px-8">
            <p className="font-semibold">{data.director_name || 'Diretor(a)'}</p>
            <p className="text-sm text-gray-600">Direção</p>
          </div>
        </div>
        {data.coordinator_name && (
          <div className="text-center min-w-[200px]">
            {data.coordinator_signature_url ? (
              <img
                src={data.coordinator_signature_url}
                alt="Assinatura coordenador"
                className="h-14 w-auto mx-auto object-contain mb-2"
              />
            ) : (
              <div className="h-14" />
            )}
            <div className="border-t border-gray-400 pt-2 px-8">
              <p className="font-semibold">{data.coordinator_name}</p>
              <p className="text-sm text-gray-600">Coordenação</p>
            </div>
          </div>
        )}
      </div>

      {/* Rodapé com carimbo */}
      <div className="mt-16 flex justify-between items-end">
        <p className="text-xs text-gray-500">
          Documento gerado em {data.issue_date}
        </p>
        {data.school_stamp_url ? (
          <img
            src={data.school_stamp_url}
            alt="Carimbo"
            className="max-h-28 max-w-[140px] object-contain"
          />
        ) : (
          <div className="w-28 h-28 border-2 border-dashed border-gray-300 rounded flex items-center justify-center text-xs text-gray-400 text-center p-2">
            Carimbo
          </div>
        )}
      </div>
    </div>
  );
}
