import type { TermoTrancamentoData } from '../types';

export default function TermoTrancamentoHeader({ data }: { data: TermoTrancamentoData }) {
  return (
    <>
      <div className="relative mb-6 min-h-[72px]">
        <div className="absolute left-0 top-0 w-[140px]">
          {data.school_logo ? (
            <img src={data.school_logo} alt="Logo" className="max-h-[72px] w-auto object-contain" />
          ) : (
            <div className="leading-tight">
              <p className="text-lg font-bold text-orange-600">SOL</p>
              <p className="text-[8pt] text-gray-600">Instituto Terapêutico</p>
            </div>
          )}
        </div>
        <p
          className="text-center text-[14pt] font-bold uppercase pt-2"
          style={{ color: '#c2410c' }}
        >
          {data.school_name}
        </p>
      </div>

      <p className="mb-10">
        {data.issue_location}, {data.issue_day} de {data.issue_month} de {data.issue_year}.
      </p>
    </>
  );
}
