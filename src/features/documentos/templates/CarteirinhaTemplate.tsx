// Carteirinha de Estudante — cada face = tamanho completo de um cartão (ISO 7810)
// Uma face = 340 × 214 px. Frente tem esse tamanho inteiro; verso tem esse tamanho inteiro.
// Documento total = duas “folhas” do mesmo tamanho (frente + verso).

import type { CarteirinhaData } from '../types';

interface Props {
  data: CarteirinhaData;
}

const W = 340;
const H = 214; // altura de UM lado do cartão (85,6mm × 53,98mm)
const BG = 'linear-gradient(180deg, #f8f5f0 0%, #efe9e0 100%)';
const BAR = 'linear-gradient(90deg, #e07c3e 0%, #c45a2b 50%, #a84a22 100%)'; // faixa superior laranja (degradê)

export default function CarteirinhaTemplate({ data }: Props) {
  return (
    <div className="flex flex-col font-sans gap-0" id="carteirinha-template" style={{ width: W }}>
      {/* ========== FRENTE — tamanho inteiro de um cartão ========== */}
      <div
        className="rounded-t-lg shadow-lg border border-stone-200 overflow-hidden flex flex-col flex-shrink-0"
        style={{ width: W, height: H, background: BG }}
      >
        <div className="px-3 py-2 flex items-center gap-2 flex-shrink-0" style={{ background: BAR }}>
          {data.school_logo ? (
            <img src={data.school_logo} alt="Logo" className="w-9 h-9 object-contain bg-white rounded p-1 flex-shrink-0" />
          ) : (
            <div className="w-9 h-9 bg-white rounded flex items-center justify-center text-amber-800 font-bold text-sm flex-shrink-0">IS</div>
          )}
          <div className="min-w-0 flex-1">
            <div className="text-white font-bold text-xs leading-tight line-clamp-2 break-words">{data.school_name}</div>
            <div className="text-amber-100/90 text-[10px]">Carteira de Estudante</div>
          </div>
        </div>
        <div className="flex-1 px-3 py-2 flex gap-3 min-h-0">
          {/* Foto maior e bem definida */}
          <div className="w-[72px] h-[88px] rounded-lg overflow-hidden flex-shrink-0 bg-stone-200 border border-stone-300 shadow-inner">
            {data.student_photo ? (
              <img src={data.student_photo} alt="Foto do aluno" className="w-full h-full object-cover object-top" />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-stone-500 text-2xl font-bold bg-stone-100">
                {data.student_name.charAt(0)}
              </div>
            )}
          </div>
          <div className="flex-1 min-w-0 text-stone-800 flex flex-col justify-start space-y-1">
            <div>
              <div className="text-[9px] text-stone-500 uppercase tracking-wide font-medium">Nome</div>
              <div className="text-xs font-semibold leading-tight line-clamp-2 break-words">{data.student_name}</div>
            </div>
            <div>
              <div className="text-[9px] text-stone-500 uppercase tracking-wide font-medium">Curso</div>
              <div className="text-[11px] leading-tight line-clamp-2 break-words">{data.course_name}</div>
            </div>
            <div>
              <div className="text-[9px] text-stone-500 uppercase tracking-wide font-medium">Turma</div>
              <div className="text-[11px] leading-tight line-clamp-2 break-words">{data.turma_name}</div>
            </div>
            <div>
              <div className="text-[9px] text-stone-500 uppercase tracking-wide font-medium">Matrícula</div>
              <div className="text-xs font-mono font-semibold">{data.matricula}</div>
            </div>
          </div>
        </div>
      </div>

      {/* ========== VERSO — mesmo tamanho inteiro de um cartão ========== */}
      <div
        className="rounded-b-lg shadow-lg border border-t-0 border-stone-200 overflow-hidden flex flex-col flex-shrink-0"
        style={{ width: W, height: H, background: BG }}
      >
        <div className="p-4 flex flex-col h-full text-stone-700">
          <div className="text-xs font-semibold uppercase tracking-wide text-stone-600 mb-2">
            Verso — Regulamento de uso
          </div>
          <ul className="text-[11px] text-stone-600 list-disc list-inside leading-relaxed space-y-1">
            <li>Documento de uso pessoal e intransferível.</li>
            <li>Perda/extravio: solicitar 2ª via na secretaria.</li>
            <li>Não amassar, plastificar ou alterar.</li>
            <li>Válido apenas com foto e dados legíveis.</li>
          </ul>
          <div className="mt-4 pt-3 border-t border-stone-300 flex justify-between items-center text-xs text-stone-600">
            <span>Emitido em: {data.issue_date}</span>
            <span>Válida até: {data.validity_date}</span>
          </div>
          <p className="mt-2 text-[10px] text-stone-500 text-center leading-tight">
            Carteirinha emitida nos termos da Lei nº 12.933, de Dezembro de 2013
          </p>
        </div>
      </div>
    </div>
  );
}
