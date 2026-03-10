// =============================================
// TEMPLATE: BOLETIM ESCOLAR
// =============================================

import type { BoletimData } from '../types';

interface Props {
  data: BoletimData;
}

export default function BoletimTemplate({ data }: Props) {
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'aprovado': return 'bg-green-100 text-green-800';
      case 'reprovado': return 'bg-red-100 text-red-800';
      case 'recuperacao': return 'bg-yellow-100 text-yellow-800';
      default: return 'bg-blue-100 text-blue-800';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'aprovado': return 'Aprovado';
      case 'reprovado': return 'Reprovado';
      case 'recuperacao': return 'Recuperação';
      default: return 'Cursando';
    }
  };

  const getGeneralStatus = () => {
    const minAvg = data.min_average_approval ?? 7.0;
    const minFreq = data.min_frequency_approval ?? 75;
    const recoveryMin = data.recovery_min_average ?? 4.0;
    
    if (data.general_average >= minAvg && data.general_frequency >= minFreq) return { label: 'APROVADO', color: 'text-green-600' };
    if (data.general_average < recoveryMin || data.general_frequency < minFreq) return { label: 'REPROVADO', color: 'text-red-600' };
    return { label: 'EM RECUPERAÇÃO', color: 'text-yellow-600' };
  };

  const generalStatus = getGeneralStatus();

  return (
    <div className="w-[210mm] min-h-[297mm] bg-white p-8 font-sans text-gray-800" id="boletim-template">
      {/* Header */}
      <div className="flex items-start justify-between mb-6 pb-4 border-b-2 border-blue-600">
        <div className="flex items-center gap-4">
          {data.school_logo ? (
            <img src={data.school_logo} alt="Logo" className="w-16 h-16 object-contain" />
          ) : (
            <div className="w-16 h-16 bg-blue-600 rounded-lg flex items-center justify-center text-white font-bold text-2xl">
              IS
            </div>
          )}
          <div>
            <h1 className="text-2xl font-bold text-blue-600">{data.school_name}</h1>
            <p className="text-gray-500 text-sm">Boletim Escolar</p>
          </div>
        </div>
        <div className="text-right">
          <div className="text-lg font-semibold text-gray-700">Período: {data.period}</div>
          <div className="text-sm text-gray-500">
            {data.issue_location && <span>{data.issue_location}, </span>}
            {data.issue_date}
          </div>
        </div>
      </div>

      {/* Dados do Aluno */}
      <div className="bg-gray-50 rounded-lg p-4 mb-6">
        <div className="grid grid-cols-3 gap-4">
          <div>
            <span className="text-xs text-gray-500 uppercase">Aluno(a)</span>
            <p className="font-semibold text-lg">{data.student_name}</p>
          </div>
          <div>
            <span className="text-xs text-gray-500 uppercase">CPF</span>
            <p className="font-medium">{data.student_cpf || '-'}</p>
          </div>
          <div>
            <span className="text-xs text-gray-500 uppercase">RG</span>
            <p className="font-medium">{data.student_rg || '-'}</p>
          </div>
          <div>
            <span className="text-xs text-gray-500 uppercase">Matrícula</span>
            <p className="font-mono font-semibold">{data.matricula}</p>
          </div>
          <div>
            <span className="text-xs text-gray-500 uppercase">Curso</span>
            <p className="font-medium">{data.course_name}</p>
          </div>
          <div>
            <span className="text-xs text-gray-500 uppercase">Turma</span>
            <p className="font-medium">{data.turma_name}</p>
          </div>
        </div>
      </div>

      {/* Tabela de Notas */}
      <div className="mb-6">
        <table className="w-full border-collapse">
          <thead>
            <tr className="bg-blue-600 text-white">
              <th className="border border-blue-700 px-3 py-2 text-left text-sm">Disciplina</th>
              <th className="border border-blue-700 px-2 py-2 text-center text-sm w-14">Prova</th>
              <th className="border border-blue-700 px-2 py-2 text-center text-sm w-14">Prática</th>
              <th className="border border-blue-700 px-2 py-2 text-center text-sm w-14">Bônus</th>
              <th className="border border-blue-700 px-2 py-2 text-center text-sm w-16">Média</th>
              <th className="border border-blue-700 px-2 py-2 text-center text-sm w-16">Freq.</th>
              <th className="border border-blue-700 px-2 py-2 text-center text-sm w-24">Situação</th>
            </tr>
          </thead>
          <tbody>
            {data.disciplinas.map((disc, index) => (
              <tr key={disc.id} className={index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                <td className="border border-gray-300 px-3 py-2">
                  <div className="font-medium text-sm">{disc.name}</div>
                  {disc.teacher_name && (
                    <div className="text-xs text-gray-500">Prof. {disc.teacher_name}</div>
                  )}
                </td>
                <td className="border border-gray-300 px-2 py-2 text-center text-sm">
                  {(disc as any).nota_prova?.toFixed(1) || '-'}
                </td>
                <td className="border border-gray-300 px-2 py-2 text-center text-sm">
                  {(disc as any).nota_pratica?.toFixed(1) || '-'}
                </td>
                <td className="border border-gray-300 px-2 py-2 text-center text-sm text-green-600 font-medium">
                  {(disc as any).bonus > 0 ? `+${(disc as any).bonus.toFixed(1)}` : '-'}
                </td>
                <td className="border border-gray-300 px-2 py-2 text-center font-bold text-sm">
                  {disc.average.toFixed(1)}
                </td>
                <td className="border border-gray-300 px-2 py-2 text-center text-sm">
                  {disc.frequency}%
                </td>
                <td className="border border-gray-300 px-2 py-2 text-center">
                  <span className={`px-2 py-1 rounded text-xs font-medium ${getStatusColor(disc.status)}`}>
                    {getStatusLabel(disc.status)}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Resumo */}
      <div className="grid grid-cols-3 gap-4 mb-8">
        <div className="bg-blue-50 rounded-lg p-4 text-center">
          <div className="text-sm text-gray-500 uppercase">Média Geral</div>
          <div className="text-3xl font-bold text-blue-600">{data.general_average.toFixed(1)}</div>
        </div>
        <div className="bg-green-50 rounded-lg p-4 text-center">
          <div className="text-sm text-gray-500 uppercase">Frequência Geral</div>
          <div className="text-3xl font-bold text-green-600">{data.general_frequency}%</div>
        </div>
        <div className="bg-gray-50 rounded-lg p-4 text-center">
          <div className="text-sm text-gray-500 uppercase">Carga Horária</div>
          <div className="text-3xl font-bold text-gray-700">{data.total_workload}h</div>
        </div>
      </div>

      {/* Situação Final */}
      <div className="bg-gray-100 rounded-lg p-6 text-center mb-8">
        <div className="text-sm text-gray-500 uppercase mb-2">Situação Final</div>
        <div className={`text-3xl font-bold ${generalStatus.color}`}>
          {generalStatus.label}
        </div>
      </div>

      {/* Legenda dos Critérios */}
      <div className="mb-8 p-4 bg-gray-50 rounded-lg border border-gray-200">
        <div className="text-xs font-semibold text-gray-600 uppercase mb-2">Critérios de Aprovação</div>
        <div className="grid grid-cols-2 gap-2 text-xs text-gray-600">
          <div>• Média mínima para aprovação: <span className="font-semibold">{data.min_average_approval ?? 7.0}</span></div>
          <div>• Frequência mínima: <span className="font-semibold">{data.min_frequency_approval ?? 75}%</span></div>
          <div>• Recuperação: média entre <span className="font-semibold">{data.recovery_min_average ?? 4.0}</span> e <span className="font-semibold">{data.recovery_max_average ?? 6.9}</span></div>
          <div>• Reprovado: média abaixo de <span className="font-semibold">{data.recovery_min_average ?? 4.0}</span> ou frequência abaixo de <span className="font-semibold">{data.min_frequency_approval ?? 75}%</span></div>
        </div>
      </div>

      {/* Assinatura */}
      <div className="mt-12 pt-8 border-t border-gray-300">
        <div className="flex justify-around">
          <div className="text-center">
            {data.coordinator_signature_url ? (
              <div className="w-48">
                <img src={data.coordinator_signature_url} alt="Assinatura" className="h-12 w-auto mx-auto object-contain" />
                <p className="text-sm font-medium mt-1">{data.coordinator_name || 'Coordenação Pedagógica'}</p>
                <p className="text-xs text-gray-500">Coordenador(a)</p>
              </div>
            ) : (
              <div className="w-48 border-t border-gray-400 pt-2">
                <p className="text-sm font-medium">{data.coordinator_name || 'Coordenação Pedagógica'}</p>
                <p className="text-xs text-gray-500">Coordenador(a)</p>
              </div>
            )}
          </div>
          <div className="text-center">
            <div className="w-48 border-t border-gray-400 pt-2">
              <p className="text-sm font-medium">Secretaria Acadêmica</p>
              <p className="text-xs text-gray-500">Carimbo e Assinatura</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
