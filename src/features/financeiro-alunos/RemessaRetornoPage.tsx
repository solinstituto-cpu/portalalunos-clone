import { useEffect, useMemo, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { darBaixaEnrollmentViaApi } from './financeService';

type BoletoChargeLite = {
  id: string;
  student_id: string;
  enrollment_id?: string | null;
  parcela_numero: number;
  valor: number;
  data_vencimento?: string | null;
  txid?: string | null;
  digitable_line?: string | null;
  status?: string | null;
  created_at?: string | null;
};

type RetornoRow = Record<string, string>;

function normalizeHeader(value: string): string {
  return String(value || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, '_')
    .replace(/[^\w]/g, '');
}

function parseCsvLine(line: string, sep: string): string[] {
  const out: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (!inQuotes && c === sep) {
      out.push(cur.trim());
      cur = '';
    } else {
      cur += c;
    }
  }
  out.push(cur.trim());
  return out;
}

function parseCsv(text: string): RetornoRow[] {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (lines.length < 2) return [];
  const sep = lines[0].includes(';') ? ';' : ',';
  const headers = parseCsvLine(lines[0], sep).map(normalizeHeader);
  const rows: RetornoRow[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cells = parseCsvLine(lines[i], sep);
    const row: RetornoRow = {};
    headers.forEach((h, idx) => {
      row[h] = cells[idx] ?? '';
    });
    rows.push(row);
  }
  return rows;
}

function parseNumber(value?: string): number {
  if (!value) return 0;
  const raw = String(value).trim().replace(/\./g, '').replace(',', '.');
  const n = Number(raw);
  return Number.isFinite(n) ? n : 0;
}

function toIsoDate(value?: string): string {
  const v = String(value || '').trim();
  if (!v) return new Date().toISOString().slice(0, 10);
  if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return v;
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(v)) {
    const [d, m, y] = v.split('/');
    return `${y}-${m}-${d}`;
  }
  if (/^\d{8}$/.test(v)) {
    const d = v.slice(0, 2);
    const m = v.slice(2, 4);
    const y = v.slice(4, 8);
    return `${y}-${m}-${d}`;
  }
  return new Date().toISOString().slice(0, 10);
}

function isPaidStatus(value?: string): boolean {
  const s = String(value || '').toLowerCase().trim();
  if (!s) return true;
  return ['paid', 'pago', 'liquidado', 'liquidada', 'recebido', 'baixado', 'settled'].includes(s);
}

export default function RemessaRetornoPage() {
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [charges, setCharges] = useState<BoletoChargeLite[]>([]);
  const [result, setResult] = useState<{ ok: number; skipped: number; errors: string[] } | null>(null);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      const { data, error } = await supabase
        .from('boleto_charges')
        .select('id, student_id, enrollment_id, parcela_numero, valor, data_vencimento, txid, digitable_line, status, created_at')
        .eq('status', 'pending')
        .order('created_at', { ascending: false })
        .limit(5000);
      if (error) {
        console.error('Erro ao carregar boletos pendentes:', error);
        setCharges([]);
      } else {
        setCharges((data || []) as BoletoChargeLite[]);
      }
      setLoading(false);
    };
    void load();
  }, []);

  const remessaCsv = useMemo(() => {
    const header = [
      'txid',
      'student_id',
      'enrollment_id',
      'parcela_numero',
      'valor',
      'data_vencimento',
      'linha_digitavel',
      'status',
    ];
    const rows = charges.map((c) =>
      [
        c.txid || '',
        c.student_id || '',
        c.enrollment_id || '',
        String(c.parcela_numero || ''),
        String(c.valor || 0).replace('.', ','),
        c.data_vencimento ? c.data_vencimento.slice(0, 10) : '',
        c.digitable_line || '',
        c.status || '',
      ]
        .map((v) => `"${String(v).replace(/"/g, '""')}"`)
        .join(';')
    );
    return ['\uFEFF' + header.join(';'), ...rows].join('\r\n');
  }, [charges]);

  const downloadRemessa = () => {
    const blob = new Blob([remessaCsv], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `remessa_boletos_pendentes_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const downloadTemplateRetorno = () => {
    const template = '\uFEFFtxid;student_id;enrollment_id;parcela_numero;valor_pago;data_pagamento;status\n';
    const blob = new Blob([template], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'template_retorno_baixa.csv';
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const processRetornoFile = async (file: File) => {
    setProcessing(true);
    setResult(null);
    try {
      const text = await file.text();
      const rows = parseCsv(text);
      if (rows.length === 0) {
        setResult({ ok: 0, skipped: 0, errors: ['Arquivo sem linhas válidas.'] });
        return;
      }

      const byTxid = new Map<string, BoletoChargeLite>();
      const byEnrollmentParcela = new Map<string, BoletoChargeLite>();
      const byStudentParcela = new Map<string, BoletoChargeLite>();

      for (const c of charges) {
        if (c.txid) byTxid.set(String(c.txid), c);
        if (c.enrollment_id) byEnrollmentParcela.set(`${c.enrollment_id}#${c.parcela_numero}`, c);
        byStudentParcela.set(`${c.student_id}#${c.parcela_numero}`, c);
      }

      let ok = 0;
      let skipped = 0;
      const errors: string[] = [];

      for (const [idx, row] of rows.entries()) {
        if (!isPaidStatus(row.status)) {
          skipped++;
          continue;
        }

        const txid = row.txid || row.nosso_numero || row.numerotitulo || '';
        const enrollmentId = row.enrollment_id || row.matricula_id || '';
        const studentId = row.student_id || row.aluno_id || '';
        const parcelaNumero = Number(row.parcela_numero || row.parcela || 0);

        let charge: BoletoChargeLite | undefined;
        if (txid && byTxid.has(txid)) charge = byTxid.get(txid);
        if (!charge && enrollmentId && parcelaNumero) charge = byEnrollmentParcela.get(`${enrollmentId}#${parcelaNumero}`);
        if (!charge && studentId && parcelaNumero) charge = byStudentParcela.get(`${studentId}#${parcelaNumero}`);

        if (!charge) {
          errors.push(`Linha ${idx + 2}: cobrança não encontrada (txid/enrollment/parcela).`);
          continue;
        }

        const valorPago = parseNumber(row.valor_pago || row.valor_recebido || row.valor || '') || Number(charge.valor || 0);
        const dataPagamento = toIsoDate(row.data_pagamento || row.data_credito || row.data_liquidacao || '');

        const baixa = await darBaixaEnrollmentViaApi(
          charge.enrollment_id || '',
          charge.student_id,
          charge.parcela_numero,
          valorPago,
          dataPagamento,
          Number(charge.valor || valorPago),
          charge.data_vencimento?.slice(0, 10) || undefined
        );

        if (!baixa.ok) {
          errors.push(`Linha ${idx + 2}: ${baixa.error || 'falha ao aplicar baixa'}`);
          continue;
        }

        // Melhor esforço para refletir status do boleto em telas de cobrança.
        await supabase
          .from('boleto_charges')
          .update({ status: 'paid', paid_at: new Date(dataPagamento + 'T12:00:00').toISOString() })
          .eq('id', charge.id);

        ok++;
      }

      setResult({ ok, skipped, errors });
    } catch (err) {
      console.error(err);
      setResult({ ok: 0, skipped: 0, errors: ['Erro ao processar arquivo de retorno.'] });
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-800">Remessa e Retorno</h1>

      <div className="bg-white rounded-xl border border-gray-200 p-4 space-y-3">
        <h2 className="text-lg font-semibold text-gray-800">Arquivo de Remessa (boletos pendentes)</h2>
        <p className="text-sm text-gray-600">
          Exporta um CSV com cobranças de boletos pendentes para envio/controle operacional.
        </p>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={downloadRemessa}
            disabled={loading || charges.length === 0}
            className="px-4 py-2 rounded-lg bg-blue-600 text-white font-medium hover:bg-blue-700 disabled:opacity-50"
          >
            Baixar remessa CSV
          </button>
          <span className="text-sm text-gray-500">{loading ? 'Carregando…' : `${charges.length} cobrança(s) pendente(s)`}</span>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-4 space-y-3">
        <h2 className="text-lg font-semibold text-gray-800">Arquivo de Retorno (baixas)</h2>
        <p className="text-sm text-gray-600">
          Importe um CSV de retorno para aplicar baixas automaticamente nas parcelas.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={downloadTemplateRetorno}
            className="px-4 py-2 rounded-lg bg-gray-100 text-gray-800 font-medium hover:bg-gray-200"
          >
            Baixar template de retorno
          </button>
          <label className="px-4 py-2 rounded-lg bg-green-600 text-white font-medium hover:bg-green-700 cursor-pointer">
            {processing ? 'Processando…' : 'Importar retorno CSV'}
            <input
              type="file"
              accept=".csv,.txt"
              className="hidden"
              disabled={processing}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void processRetornoFile(f);
                e.currentTarget.value = '';
              }}
            />
          </label>
        </div>

        {result && (
          <div className="mt-3 p-3 rounded-lg border border-gray-200 bg-gray-50 text-sm">
            <div className="font-medium text-gray-800">
              Processado: {result.ok} baixa(s) aplicada(s), {result.skipped} linha(s) ignorada(s)
            </div>
            {result.errors.length > 0 && (
              <div className="mt-2 text-red-700 space-y-1 max-h-40 overflow-y-auto">
                {result.errors.map((e, idx) => (
                  <div key={idx}>- {e}</div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
