import { useEffect, useMemo, useRef, useState } from 'react';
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
  const [pixCopied, setPixCopied] = useState(false);
  const [boleto, setBoleto] = useState<{ digitableLine?: string; pdfUrl?: string | null } | null>(null);
  const pixSectionRef = useRef<HTMLDivElement>(null);
  const boletoSectionRef = useRef<HTMLDivElement>(null);

  // Container fixo com overflow próprio: rolagem confiável no iOS/Android após gerar PIX/boleto.
  const pageShellClass =
    'public-page-scroll-safe fixed inset-0 z-0 overflow-y-auto overscroll-y-contain w-full bg-slate-100 p-4 pb-10 sm:pb-8';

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

  useEffect(() => {
    if (pix?.qrCodeText) {
      window.requestAnimationFrame(() => {
        pixSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }
  }, [pix?.qrCodeText]);

  useEffect(() => {
    if (boleto?.digitableLine) {
      window.requestAnimationFrame(() => {
        boletoSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }
  }, [boleto?.digitableLine]);

  const valorTotal = useMemo(() => Number(data?.valorTotal || 0), [data?.valorTotal]);
  const desconto = useMemo(() => Number(data?.desconto || 0), [data?.desconto]);

  const gerar = async () => {
    setPayLoading(true);
    setPix(null);
    setPixCopied(false);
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

  const copyPixCode = async () => {
    const text = pix?.qrCodeText?.trim();
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setPixCopied(true);
      window.setTimeout(() => setPixCopied(false), 2500);
    } catch {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        setPixCopied(true);
        window.setTimeout(() => setPixCopied(false), 2500);
      } catch {
        setError('Não foi possível copiar o código PIX. Selecione o texto manualmente.');
      }
    }
  };

  if (loading) {
    return <div className={`${pageShellClass} flex items-center justify-center text-center`}>Carregando link de pagamento…</div>;
  }
  if (error) {
    return <div className={`${pageShellClass} flex items-center justify-center text-center text-red-600`}>{error}</div>;
  }
  if (!data) {
    return <div className={`${pageShellClass} flex items-center justify-center text-center text-red-600`}>Link inválido.</div>;
  }
  if (data.alreadyPaid) {
    return <div className={`${pageShellClass} flex items-center justify-center text-center text-green-700`}>Esta parcela já foi paga ✅</div>;
  }

  return (
    <div className={pageShellClass}>
      <div className="max-w-xl mx-auto bg-white rounded-xl shadow border border-slate-200 overflow-x-hidden">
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
          <div ref={pixSectionRef} className="p-4 border-t bg-slate-50 scroll-mt-4">
            <h3 className="font-semibold mb-2">PIX gerado</h3>
            {pix.qrCode ? (
              <img
                src={`data:image/png;base64,${pix.qrCode}`}
                alt="QR Code PIX"
                className="w-52 h-52 mx-auto mb-3 block"
              />
            ) : null}
            <button
              type="button"
              onClick={() => void copyPixCode()}
              className="w-full flex items-center justify-center gap-2 border border-sky-400 text-sky-600 hover:bg-sky-50 rounded-lg py-2.5 px-4 text-sm font-medium mb-3 transition-colors"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.5}
                stroke="currentColor"
                className="w-5 h-5 shrink-0"
                aria-hidden
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M15.666 3.888A2.25 2.25 0 0 0 13.5 2.25h-3c-1.03 0-1.9.693-2.166 1.638m7.332 0c.055.194.084.4.084.612v0a.75.75 0 0 1-.75.75H9.75a.75.75 0 0 1-.75-.75v0c0-.212.03-.418.084-.612m7.332 0c.646.049 1.288.11 1.927.184 1.1.128 1.907 1.077 1.907 2.185V19.5a2.25 2.25 0 0 1-2.25 2.25H6.75A2.25 2.25 0 0 1 4.5 19.5V6.257c0-1.108.806-2.057 1.907-2.185a48.507 48.507 0 0 1 1.927-.184"
                />
              </svg>
              {pixCopied ? 'Copiado!' : 'Copiar PIX Copia e Cola'}
            </button>
            <label className="block text-xs text-slate-600 mb-1">Código PIX (copia e cola)</label>
            <textarea readOnly value={pix.qrCodeText} className="w-full h-28 border rounded p-2 text-xs bg-white" />
          </div>
        ) : null}

        {boleto?.digitableLine ? (
          <div ref={boletoSectionRef} className="p-4 border-t bg-slate-50 scroll-mt-4">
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
