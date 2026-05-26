// Cabeçalho compartilhado: logo + dados da empresa

import type { RequerimentoCancelamentoData } from '../types';

export default function RequerimentoCancelamentoHeader({ data }: { data: RequerimentoCancelamentoData }) {
  const addressParts = data.school_address?.split(' - ').map((s) => s.trim()).filter(Boolean) ?? [];
  const streetLine = addressParts[0];
  const cityStateLine =
    addressParts.length >= 3
      ? `${addressParts[addressParts.length - 2]} – ${addressParts[addressParts.length - 1]}`
      : addressParts.length === 2
        ? addressParts[1]
        : data.issue_location
          ? `${data.issue_location} – SP`
          : '';

  return (
    <div className="flex justify-between items-start gap-6 mb-8">
      <div className="flex-shrink-0 w-[160px]">
        {data.school_logo ? (
          <img src={data.school_logo} alt="Logo" className="max-h-[72px] w-auto object-contain" />
        ) : (
          <div className="leading-tight">
            <p className="text-base font-bold text-orange-600">SOL INSTITUTO</p>
            <p className="text-[9pt] text-green-700">Escola de Formação Profissional</p>
          </div>
        )}
      </div>
      <div className="text-right text-[10pt] italic leading-snug max-w-[300px]">
        <p>{data.school_name}</p>
        {data.school_cnpj && <p>CNPJ: {data.school_cnpj}</p>}
        {streetLine && <p>{streetLine}</p>}
        {cityStateLine && <p>{cityStateLine}</p>}
      </div>
    </div>
  );
}
