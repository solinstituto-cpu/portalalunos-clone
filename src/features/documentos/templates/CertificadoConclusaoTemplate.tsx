import type { CertificadoConclusaoData } from '../types';

interface Props {
  data: CertificadoConclusaoData;
}

export default function CertificadoConclusaoTemplate({ data }: Props) {
  const periodText = data.period_start && data.period_end
    ? `${data.period_start} a ${data.period_end}`
    : data.period_month && data.period_year
      ? `${data.period_month} de ${data.period_year}`
      : '—';

  return (
    <div className="font-serif text-gray-800" id="certificado-conclusao-template">

      {/* =================== FRENTE =================== */}
      <div
        className="relative box-border overflow-hidden break-after-page bg-white"
        style={{ width: '297mm', height: '210mm', padding: '6mm' }}
      >
        {/* Bordas decorativas */}
        <div className="pointer-events-none absolute inset-[4mm] border-[2.5px] border-amber-600" />
        <div className="pointer-events-none absolute inset-[6mm] border border-emerald-700" />

        {/* Conteúdo – justify-between distribui uniformemente */}
        <div className="relative z-10 flex flex-col justify-between" style={{ height: '100%', padding: '10mm 14mm' }}>

          {/* Cabeçalho: logo + nome da escola */}
          <div className="flex items-center justify-center gap-3">
            {data.school_logo ? (
              <img src={data.school_logo} alt="Logo" className="h-14 w-14 flex-shrink-0 object-contain" />
            ) : (
              <div className="flex h-14 w-14 flex-shrink-0 items-center justify-center rounded bg-gray-200 text-xl font-bold text-gray-500">
                {data.school_name?.charAt(0) || ''}
              </div>
            )}
            <div className="text-center">
              <h2 className="text-base font-bold uppercase tracking-wide text-gray-800">
                {data.school_name}
              </h2>
              {data.school_subtitle && (
                <p className="mt-0.5 text-[11px] text-gray-500">{data.school_subtitle}</p>
              )}
            </div>
          </div>

          {/* Título */}
          <div className="text-center">
            <h1 className="text-4xl font-bold uppercase tracking-[0.2em] text-gray-900">
              Certificado
            </h1>
          </div>

          {/* Corpo do texto */}
          <div className="px-2 text-center text-[15px] leading-8">
            <p>
              Certificamos que <strong>{data.student_name}</strong> participou,
              com aproveitamento e frequência, do curso de{' '}
              <strong>{data.course_name}</strong>, realizado no período de{' '}
              <strong>{periodText}</strong>, com a duração total de{' '}
              <strong>{data.total_hours}</strong> horas, promovido e organizado
              por <strong>{data.school_name}</strong>
              {data.campus_location ? ` — Campus ${data.campus_location}` : ''}.
            </p>
          </div>

          {/* Local e data */}
          <div className="text-center text-sm">
            <p>{data.issue_city}, {data.issue_date}</p>
          </div>

          {/* Assinaturas */}
          <div className="grid grid-cols-3 gap-6 border-t border-gray-300 pt-3">
            {/* Instrutor */}
            <div className="text-center">
              {data.instructor_signature_url ? (
                <img src={data.instructor_signature_url} alt="" className="mx-auto mb-1 h-9 object-contain" />
              ) : (
                <div className="mx-auto mb-1 h-9 w-36 border-b border-gray-600" />
              )}
              <p className="text-xs font-semibold">{data.instructor_name || 'Nome'}</p>
              <p className="text-[10px] text-gray-500">Docente / Instrutor(a)</p>
            </div>
            {/* Coordenador */}
            <div className="text-center">
              {data.coordinator_signature_url ? (
                <img src={data.coordinator_signature_url} alt="" className="mx-auto mb-1 h-9 object-contain" />
              ) : (
                <div className="mx-auto mb-1 h-9 w-36 border-b border-gray-600" />
              )}
              <p className="text-xs font-semibold">{data.coordinator_name || 'Nome'}</p>
              <p className="text-[10px] text-gray-500">Coordenador(a)</p>
            </div>
            {/* Diretor */}
            <div className="text-center">
              {data.director_signature_url ? (
                <img src={data.director_signature_url} alt="" className="mx-auto mb-1 h-9 object-contain" />
              ) : (
                <div className="mx-auto mb-1 h-9 w-36 border-b border-gray-600" />
              )}
              <p className="text-xs font-semibold">{data.director_name || 'Nome'}</p>
              <p className="text-[10px] text-gray-500">Diretor(a) Geral</p>
            </div>
          </div>
        </div>
      </div>

      {/* =================== VERSO =================== */}
      <div
        className="relative box-border overflow-hidden bg-white"
        style={{ width: '297mm', height: '210mm', padding: '6mm' }}
      >
        <div className="pointer-events-none absolute inset-[4mm] border-[2.5px] border-amber-600" />
        <div className="pointer-events-none absolute inset-[6mm] border border-emerald-700" />

        <div className="relative z-10 flex flex-col justify-between" style={{ height: '100%', padding: '10mm 14mm' }}>

          {/* Título */}
          <h2 className="text-center text-xl font-bold text-gray-800">
            Programa do Curso
          </h2>

          {/* Tabela de conteúdos */}
          <div>
            <table className="w-full border-collapse border border-gray-400 text-sm">
              <thead>
                <tr className="bg-emerald-800 text-white">
                  <th className="border border-gray-400 px-3 py-1.5 text-left font-semibold">
                    Conteúdos Ministrados
                  </th>
                  <th className="w-28 border border-gray-400 px-3 py-1.5 text-center font-semibold">
                    Carga Horária
                  </th>
                </tr>
              </thead>
              <tbody>
                {(data.program_contents?.length
                  ? data.program_contents
                  : [{ content: '—', workload: 0 }]
                ).map((row, i) => (
                  <tr key={i} className={i % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                    <td className="border border-gray-400 px-3 py-1">{row.content}</td>
                    <td className="border border-gray-400 px-3 py-1 text-center">{row.workload}h</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-1 text-right text-sm font-semibold">
              TOTAL: {data.total_hours} horas
            </p>
          </div>

          {/* Bloco de registro */}
          <div className="flex items-end justify-between">
            <div className="w-80 rounded border border-gray-400 p-4 text-sm">
              <p>Registrado sob o n° _________________</p>
              <p className="mt-2">
                {data.registration_city || data.issue_city}, {data.registration_date || '___/___/______'}
              </p>
              <div className="mt-4 grid grid-cols-2 gap-6 border-t border-gray-300 pt-3">
                <div className="text-center">
                  <div className="mx-auto mb-1 h-7 w-24 border-b border-gray-600" />
                  <p className="text-[10px] text-gray-500">Secretaria</p>
                </div>
                <div className="text-center">
                  <div className="mx-auto mb-1 h-7 w-24 border-b border-gray-600" />
                  <p className="text-[10px] text-gray-500">Coordenador(a)</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
