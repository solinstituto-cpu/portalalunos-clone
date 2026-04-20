// =============================================
// TEMPLATE: FICHA CADASTRAL DO ALUNO
// =============================================

import type { FichaCadastralData } from '../types';

interface Props {
  data: FichaCadastralData;
}

export default function FichaCadastralTemplate({ data }: Props) {
  return (
    <div className="w-[210mm] min-h-[297mm] bg-white p-8 font-sans text-gray-800" id="ficha-cadastral-template">
      {/* Header */}
      <div className="flex items-center justify-between border-b-2 border-teal-500 pb-4 mb-6">
        <div className="flex items-center gap-4">
          {data.school_logo ? (
            <img src={data.school_logo} alt="Logo" className="w-16 h-16 object-contain" />
          ) : (
            <div className="w-16 h-16 bg-teal-600 rounded flex items-center justify-center text-white font-bold text-2xl">
              📝
            </div>
          )}
          <div>
            <h1 className="text-xl font-bold">{data.school_name}</h1>
            <p className="text-sm text-gray-600">Ficha Cadastral do Aluno</p>
          </div>
        </div>
        <div className="text-right">
          {data.photo_url ? (
            <img src={data.photo_url} alt="Foto" className="w-24 h-32 object-cover border-2 border-gray-300 rounded" />
          ) : (
            <div className="w-24 h-32 bg-gray-100 border-2 border-dashed border-gray-300 rounded flex items-center justify-center text-gray-400 text-xs text-center">
              Foto<br/>3x4
            </div>
          )}
        </div>
      </div>

      {/* Dados Pessoais */}
      <div className="mb-6">
        <h3 className="text-sm font-bold mb-3 text-teal-700 bg-teal-50 p-2 rounded flex items-center gap-2">
          <span>👤</span> DADOS PESSOAIS
        </h3>
        <div className="grid grid-cols-3 gap-3 text-sm">
          <div className="col-span-2">
            <span className="text-xs text-gray-500 uppercase">Nome Completo:</span>
            <p className="font-semibold border-b border-dotted border-gray-300 pb-1">{data.student_name}</p>
          </div>
          {data.matricula && (
            <div>
              <span className="text-xs text-gray-500 uppercase">Matrícula:</span>
              <p className="font-semibold font-mono border-b border-dotted border-gray-300 pb-1">{data.matricula}</p>
            </div>
          )}
          <div>
            <span className="text-xs text-gray-500 uppercase">Data de Nascimento:</span>
            <p className="font-semibold border-b border-dotted border-gray-300 pb-1">{data.birth_date || '-'}</p>
          </div>
          <div>
            <span className="text-xs text-gray-500 uppercase">Sexo:</span>
            <p className="font-semibold border-b border-dotted border-gray-300 pb-1">{data.gender || '-'}</p>
          </div>
          <div>
            <span className="text-xs text-gray-500 uppercase">Nacionalidade:</span>
            <p className="font-semibold border-b border-dotted border-gray-300 pb-1">{data.nationality || 'Brasileira'}</p>
          </div>
          <div>
            <span className="text-xs text-gray-500 uppercase">Naturalidade:</span>
            <p className="font-semibold border-b border-dotted border-gray-300 pb-1">{data.birth_place || '-'}</p>
          </div>
          <div>
            <span className="text-xs text-gray-500 uppercase">Estado Civil:</span>
            <p className="font-semibold border-b border-dotted border-gray-300 pb-1">{data.marital_status || '-'}</p>
          </div>
          <div>
            <span className="text-xs text-gray-500 uppercase">Profissão:</span>
            <p className="font-semibold border-b border-dotted border-gray-300 pb-1">{data.profession || '-'}</p>
          </div>
        </div>
      </div>

      {/* Documentos */}
      <div className="mb-6">
        <h3 className="text-sm font-bold mb-3 text-teal-700 bg-teal-50 p-2 rounded flex items-center gap-2">
          <span>📄</span> DOCUMENTOS
        </h3>
        <div className="grid grid-cols-3 gap-3 text-sm">
          <div>
            <span className="text-xs text-gray-500 uppercase">CPF:</span>
            <p className="font-semibold font-mono border-b border-dotted border-gray-300 pb-1">{data.cpf || '-'}</p>
          </div>
          <div>
            <span className="text-xs text-gray-500 uppercase">RG:</span>
            <p className="font-semibold font-mono border-b border-dotted border-gray-300 pb-1">{data.rg || '-'}</p>
          </div>
          <div>
            <span className="text-xs text-gray-500 uppercase">Órgão Emissor:</span>
            <p className="font-semibold border-b border-dotted border-gray-300 pb-1">{data.rg_issuer || '-'}</p>
          </div>
        </div>
      </div>

      {/* Contato */}
      <div className="mb-6">
        <h3 className="text-sm font-bold mb-3 text-teal-700 bg-teal-50 p-2 rounded flex items-center gap-2">
          <span>📞</span> CONTATO
        </h3>
        <div className="grid grid-cols-3 gap-3 text-sm">
          <div className="col-span-2">
            <span className="text-xs text-gray-500 uppercase">E-mail:</span>
            <p className="font-semibold border-b border-dotted border-gray-300 pb-1">{data.email || '-'}</p>
          </div>
          <div>
            <span className="text-xs text-gray-500 uppercase">Telefone:</span>
            <p className="font-semibold font-mono border-b border-dotted border-gray-300 pb-1">{data.phone || '-'}</p>
          </div>
          <div>
            <span className="text-xs text-gray-500 uppercase">Celular:</span>
            <p className="font-semibold font-mono border-b border-dotted border-gray-300 pb-1">{data.mobile || '-'}</p>
          </div>
          {data.emergency_contact && (
            <>
              <div>
                <span className="text-xs text-gray-500 uppercase">Contato de Emergência:</span>
                <p className="font-semibold border-b border-dotted border-gray-300 pb-1">{data.emergency_contact}</p>
              </div>
              <div>
                <span className="text-xs text-gray-500 uppercase">Tel. Emergência:</span>
                <p className="font-semibold font-mono border-b border-dotted border-gray-300 pb-1">{data.emergency_phone || '-'}</p>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Endereço */}
      <div className="mb-6">
        <h3 className="text-sm font-bold mb-3 text-teal-700 bg-teal-50 p-2 rounded flex items-center gap-2">
          <span>🏠</span> ENDEREÇO
        </h3>
        <div className="grid grid-cols-4 gap-3 text-sm">
          <div className="col-span-3">
            <span className="text-xs text-gray-500 uppercase">Logradouro:</span>
            <p className="font-semibold border-b border-dotted border-gray-300 pb-1">{data.address || '-'}</p>
          </div>
          <div>
            <span className="text-xs text-gray-500 uppercase">Número:</span>
            <p className="font-semibold border-b border-dotted border-gray-300 pb-1">{data.address_number || '-'}</p>
          </div>
          <div>
            <span className="text-xs text-gray-500 uppercase">Complemento:</span>
            <p className="font-semibold border-b border-dotted border-gray-300 pb-1">{data.address_complement || '-'}</p>
          </div>
          <div>
            <span className="text-xs text-gray-500 uppercase">Bairro:</span>
            <p className="font-semibold border-b border-dotted border-gray-300 pb-1">{data.neighborhood || '-'}</p>
          </div>
          <div>
            <span className="text-xs text-gray-500 uppercase">Cidade:</span>
            <p className="font-semibold border-b border-dotted border-gray-300 pb-1">{data.city || '-'}</p>
          </div>
          <div>
            <span className="text-xs text-gray-500 uppercase">Estado:</span>
            <p className="font-semibold border-b border-dotted border-gray-300 pb-1">{data.state || '-'}</p>
          </div>
          <div>
            <span className="text-xs text-gray-500 uppercase">CEP:</span>
            <p className="font-semibold font-mono border-b border-dotted border-gray-300 pb-1">{data.zip_code || '-'}</p>
          </div>
        </div>
      </div>

      {/* Dados Acadêmicos */}
      <div className="mb-6">
        <h3 className="text-sm font-bold mb-3 text-teal-700 bg-teal-50 p-2 rounded flex items-center gap-2">
          <span>🎓</span> DADOS ACADÊMICOS
        </h3>
        <div className="grid grid-cols-3 gap-3 text-sm">
          <div>
            <span className="text-xs text-gray-500 uppercase">Curso:</span>
            <p className="font-semibold border-b border-dotted border-gray-300 pb-1">{data.course_name}</p>
          </div>
          <div>
            <span className="text-xs text-gray-500 uppercase">Turma:</span>
            <p className="font-semibold border-b border-dotted border-gray-300 pb-1">{data.turma_name}</p>
          </div>
          <div>
            <span className="text-xs text-gray-500 uppercase">Turno:</span>
            <p className="font-semibold border-b border-dotted border-gray-300 pb-1">{data.turno || '-'}</p>
          </div>
          <div>
            <span className="text-xs text-gray-500 uppercase">Data de Matrícula:</span>
            <p className="font-semibold border-b border-dotted border-gray-300 pb-1">{data.enrollment_date || '-'}</p>
          </div>
          <div>
            <span className="text-xs text-gray-500 uppercase">Status:</span>
            <p className="font-semibold border-b border-dotted border-gray-300 pb-1">
              <span className={`px-2 py-0.5 rounded text-xs ${
                data.status === 'Ativo' ? 'bg-green-100 text-green-700' :
                data.status === 'Inativo' ? 'bg-red-100 text-red-700' :
                'bg-gray-100 text-gray-700'
              }`}>
                {data.status}
              </span>
            </p>
          </div>
          {data.escolaridade && (
            <div>
              <span className="text-xs text-gray-500 uppercase">Escolaridade:</span>
              <p className="font-semibold border-b border-dotted border-gray-300 pb-1">{data.escolaridade}</p>
            </div>
          )}
        </div>
      </div>

      {/* Informações Adicionais */}
      {(data.health_info || data.observations) && (
        <div className="mb-6">
          <h3 className="text-sm font-bold mb-3 text-teal-700 bg-teal-50 p-2 rounded flex items-center gap-2">
            <span>ℹ️</span> INFORMAÇÕES ADICIONAIS
          </h3>
          <div className="grid grid-cols-1 gap-3 text-sm">
            {data.health_info && (
              <div>
                <span className="text-xs text-gray-500 uppercase">Informações de Saúde (Alergias, Medicamentos, etc.):</span>
                <p className="font-semibold border border-gray-200 rounded p-2 bg-amber-50">{data.health_info}</p>
              </div>
            )}
            {data.observations && (
              <div>
                <span className="text-xs text-gray-500 uppercase">Observações:</span>
                <p className="font-semibold border border-gray-200 rounded p-2 bg-gray-50">{data.observations}</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Termo de Responsabilidade */}
      <div className="mb-6 text-xs text-gray-600 bg-gray-50 p-3 rounded border border-gray-200">
        <p className="mb-2">
          Declaro que todas as informações fornecidas nesta ficha cadastral são verdadeiras e me responsabilizo 
          pela veracidade das mesmas. Comprometo-me a comunicar à instituição qualquer alteração nos dados aqui informados.
        </p>
        <p>
          Autorizo o uso dos meus dados pessoais para fins acadêmicos e administrativos, conforme a Lei Geral de Proteção de Dados (LGPD).
        </p>
      </div>

      {/* Assinaturas */}
      <div className="grid grid-cols-2 gap-8 mt-8">
        <div className="text-center">
          <div className="border-t-2 border-gray-400 pt-2 mt-8">
            <p className="font-semibold">{data.student_name}</p>
            <p className="text-sm text-gray-600">Aluno(a) / Responsável</p>
          </div>
        </div>
        <div className="text-center">
          {data.coordinator_signature_url ? (
            <div className="h-14 flex items-end justify-center mb-2">
              <img
                src={data.coordinator_signature_url}
                alt="Assinatura da Secretaria"
                className="max-h-12 w-auto object-contain"
              />
            </div>
          ) : null}
          <div className="border-t-2 border-gray-400 pt-2 mt-8">
            <p className="font-semibold">{data.coordinator_name || 'Secretaria'}</p>
            <p className="text-sm text-gray-600">{data.school_name}</p>
          </div>
        </div>
      </div>

      {/* Rodapé */}
      <div className="absolute bottom-6 left-8 right-8 text-xs text-gray-400 flex justify-between border-t border-gray-200 pt-2">
        <span>Ficha Cadastral - {data.student_name}</span>
        <span>Emitido em: {data.issue_date}</span>
      </div>
    </div>
  );
}
