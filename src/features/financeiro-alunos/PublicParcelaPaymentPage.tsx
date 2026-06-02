import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  gerarCobrancaViaLink,
  getPublicPaymentLinkData,
} from './paymentLinkService';

function formatCurrency(v: number): string {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v || 0);
}

export default function PublicParcelaPaymentPage() {
  const { token = '' } = useParams();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<{
    alreadyPaid?: boolean;
    schoolName?: string;
    schoolLogo?: string | null;
    studentName?: string;
    courseName?: string;
    parcelaNumero?: number;
    descricao?: string;
    valorCheio?: number;
    desconto?: number;
    valorTotal?: number;
    dataVencimento?: string | null;
  } | null>(null);
  const [method, setMethod] = useState<'pix' | 'boleto'>('pix');
  const [payLoading, setPayLoading] = useState(false);
  const [pix, setPix] = useState<{ qrCode?: string; qrCodeText?: string; expiresAt?: string | null } | null>(null);
  const [boleto, setBoleto] = useState<{ digitableLine?: string; pdfUrl?: string | null } | null>(null);

  useEffect(() => {
    void (async () => {
      setLoading(true);
      setError(null);
      const res = await getPublicPaymentLinkData(token);
      if (!res.ok) {
        setError(res.data?.error || 'Link inválido');
        setLoading(false);
        return;
      }
      setData(res.data);
      setLoading(false);
    })();
  }, [token]);

  const valorTotal = useMemo(() => Number(data?.valorTotal || 0), [data?.valorTotal]);
  const desconto = useMemo(() => Number(data?.desconto || 0), [data?.desconto]);

  const gerar = async () => {
    setPayLoading(true);
    setPix(null);
    setBoleto(null);
    const res = await gerarCobrancaViaLink(token, method);
    setPayLoading(false);
    if (!res.ok) {
      setError(res.data?.error || 'Erro ao gerar cobrança');
      return;
    }
    if (method === 'pix') {
      setPix({
        qrCode: res.data?.qrCode || '',
        qrCodeText: res.data?.qrCodeText || '',
        expiresAt: res.data?.expiresAt || null,
      });
    } else {
      setBoleto({
        digitableLine: res.data?.digitableLine || '',
        pdfUrl: res.data?.pdfUrl || null,
      });
    }
  };

  if (loading) return <div className="p-8 text-center">Carregando link de pagamento…</div>;
  if (error) return <div className="p-8 text-center text-red-600">{error}</div>;
  if (!data) return <div className="p-8 text-center text-red-600">Link inválido.</div>;
  if (data.alreadyPaid) return <div className="p-8 text-center text-green-700">Esta parcela já foi paga ✅</div>;

  return (
    <div className="min-h-screen bg-slate-100 p-4">
      <div className="max-w-xl mx-auto bg-white rounded-xl shadow border border-slate-200 overflow-hidden">
        <div className="bg-blue-500 text-white p-4">
          {data.schoolLogo ? <img src={data.schoolLogo} alt="" className="h-10 object-contain mb-2" /> : null}
          <h1 className="font-bold text-lg">Efetue o Pagamento</h1>
          <p className="text-sm opacity-90">{data.schoolName}</p>
        </div>
        <div className="p-4 border-b">
          <p className="text-slate-600 text-sm mb-3">Selecione a forma de pagamento da parcela.</p>
          <div className="grid grid-cols-[1fr_auto] gap-y-2 text-sm">
            <div className="font-medium">{data.descricao || `Parcela #${data.parcelaNumero}`}</div>
            <div>{formatCurrency(valorTotal)}</div>
          </div>
          {desconto > 0 ? (
            <div className="text-right mt-3 text-sm">
              <div>Desconto: <strong>{formatCurrency(desconto)}</strong></div>
              <div>Total: <strong>{formatCurrency(valorTotal)}</strong></div>
            </div>
          ) : null}
        </div>
        <div className="p-4 space-y-2">
          <label className="flex items-center gap-2">
            <input type="radio" checked={method === 'pix'} onChange={() => setMethod('pix')} />
            PIX
          </label>
          <label className="flex items-center gap-2">
            <input type="radio" checked={method === 'boleto'} onChange={() => setMethod('boleto')} />
            Boleto Bancário
          </label>
        </div>
        <div className="p-4 border-t">
          <button
            type="button"
            onClick={() => void gerar()}
            disabled={payLoading}
            className="w-full bg-blue-500 hover:bg-blue-600 text-white rounded-lg py-3 font-semibold disabled:opacity-60"
          >
            {payLoading ? 'Gerando…' : method === 'pix' ? 'Gerar PIX' : 'Gerar boleto'}
          </button>
        </div>

        {pix?.qrCodeText ? (
          <div className="p-4 border-t bg-slate-50">
            <h3 className="font-semibold mb-2">PIX gerado</h3>
            {pix.qrCode ? <img src={`data:image/png;base64,${pix.qrCode}`} alt="QR Code PIX" className="w-52 h-52 mx-auto mb-3" /> : null}
            <textarea readOnly value={pix.qrCodeText} className="w-full h-28 border rounded p-2 text-xs" />
          </div>
        ) : null}

        {boleto?.digitableLine ? (
          <div className="p-4 border-t bg-slate-50">
            <h3 className="font-semibold mb-2">Boleto gerado</h3>
            <textarea readOnly value={boleto.digitableLine} className="w-full h-20 border rounded p-2 text-xs" />
            {boleto.pdfUrl ? (
              <a href={boleto.pdfUrl} target="_blank" rel="noreferrer" className="inline-block mt-2 text-blue-600 underline">
                Abrir boleto (PDF)
              </a>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}
