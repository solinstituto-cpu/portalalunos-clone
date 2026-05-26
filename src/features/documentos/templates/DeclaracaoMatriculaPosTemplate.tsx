// =============================================
// TEMPLATE: DECLARAÇÃO DE MATRÍCULA - PÓS
// =============================================

import type { DeclaracaoMatriculaPosData } from '../types';

function applyPlaceholders(text: string, vars: Record<string, string>): string {
  let out = text;
  for (const [key, value] of Object.entries(vars)) {
    out = out.split(`{{${key}}}`).join(value ?? '');
  }
  return out;
}

interface Props {
  data: DeclaracaoMatriculaPosData;
}

export default function DeclaracaoMatriculaPosTemplate({ data }: Props) {
  const { template: tpl, template_vars: vars, institution } = data;
  const body = applyPlaceholders(tpl.body, vars);
  const lineWorkload = applyPlaceholders(tpl.line_workload, vars);
  const lineStart = applyPlaceholders(tpl.line_start, vars);
  const lineDuration = applyPlaceholders(tpl.line_duration, vars);
  const closing = applyPlaceholders(tpl.closing, vars);
  const directorTitle = applyPlaceholders(tpl.director_title, vars);

  return (
    <div
      className="w-[210mm] min-h-[297mm] bg-white px-10 py-8 text-[11pt] text-gray-900 leading-relaxed"
      id="declaracao-matricula-pos-template"
      style={{ fontFamily: '"Times New Roman", Times, serif' }}
    >
      {/* Cabeçalho: logo certificadora | dados centro | logo escola */}
      <div className="flex justify-between items-start gap-4 mb-6 min-h-[80px]">
        <div className="w-[120px] flex-shrink-0">
          {institution.logo_url ? (
            <img
              src={institution.logo_url}
              alt={institution.name}
              className="max-h-[72px] w-auto object-contain"
            />
          ) : (
            <div className="text-[9pt] text-gray-500">Logo instituição</div>
          )}
        </div>
        <div className="flex-1 text-center text-[9pt] leading-snug px-2">
          <p className="font-bold text-[11pt] uppercase">{institution.name}</p>
          {institution.legal_name && institution.legal_name !== institution.name && (
            <p>{institution.legal_name}</p>
          )}
          {institution.cnpj && <p>CNPJ: {institution.cnpj}</p>}
          {institution.mec_portaria && <p>{institution.mec_portaria}</p>}
        </div>
        <div className="w-[120px] flex-shrink-0 flex justify-end">
          {data.school_logo ? (
            <img src={data.school_logo} alt="Logo escola" className="max-h-[72px] w-auto object-contain" />
          ) : (
            <div className="text-[9pt] text-right text-orange-600 font-bold leading-tight">
              SOL
              <br />
              INSTITUTO
            </div>
          )}
        </div>
      </div>

      <p className="text-right mb-8">
        {data.issue_location}, {data.issue_day} de {data.issue_month} de {data.issue_year}.
      </p>

      <h1 className="text-center text-[14pt] font-bold underline mb-10 uppercase tracking-wide">
        {tpl.document_title}
      </h1>

      <div className="text-justify space-y-4 mb-6 px-2">
        <p>{body}</p>
        {lineWorkload.trim() && <p>{lineWorkload}</p>}
        {lineStart.trim() && <p>{lineStart}</p>}
        {lineDuration.trim() && <p>{lineDuration}</p>}
      </div>

      {closing.trim() && <p className="text-right mb-16 pr-2">{closing}</p>}

      <div className="flex justify-center mt-8">
        <div className="text-center w-80">
          {data.director_signature_url && (
            <img
              src={data.director_signature_url}
              alt="Assinatura"
              className="h-14 w-auto mx-auto object-contain mb-1"
            />
          )}
          <div className="border-t border-gray-800 pt-2 mx-4">
            <p className="font-semibold">{data.director_name}</p>
            <p className="text-sm">{directorTitle}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
