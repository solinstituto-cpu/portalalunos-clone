/**
 * Página de Nota Fiscal — guia de integração e placeholder.
 * A emissão de NF-e/NFS-e no Brasil exige certificado digital e integração com provedor.
 */
import { useTheme } from '../../hooks/useTheme';
import { Link } from 'react-router-dom';

export default function NotaFiscalPage() {
  const { isDark } = useTheme();

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className={`text-2xl font-bold ${isDark ? 'text-gray-100' : 'text-gray-800'}`}>Nota Fiscal</h1>
        <p className={`text-sm mt-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
          Emissão de NF-e e NFS-e — guia de integração
        </p>
      </div>

      <div className={`rounded-xl p-6 border ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
        <h2 className={`font-semibold mb-3 ${isDark ? 'text-gray-200' : 'text-gray-800'}`}>O que é necessário?</h2>
        <ul className={`space-y-2 text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
          <li>• <strong>Certificado digital A1</strong> — válido e instalado no servidor</li>
          <li>• <strong>Empresa cadastrada</strong> — CNPJ, endereço, regime tributário</li>
          <li>• <strong>Provedor de NF</strong> — NFE.io, Focus NFe, Nota Fiscal.io ou similar</li>
          <li>• <strong>API Key</strong> — do provedor escolhido</li>
        </ul>
      </div>

      <div className={`rounded-xl p-6 border ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
        <h2 className={`font-semibold mb-3 ${isDark ? 'text-gray-200' : 'text-gray-800'}`}>Provedores recomendados</h2>
        <div className="space-y-3 text-sm">
          <div>
            <a href="https://nfe.io" target="_blank" rel="noopener noreferrer" className={`font-medium ${isDark ? 'text-blue-400 hover:text-blue-300' : 'text-blue-600 hover:text-blue-700'}`}>
              NFE.io
            </a>
            <p className={'text-gray-500 mt-0.5'}>API REST para NF-e, NFC-e e NFS-e. Documentação em português.</p>
          </div>
          <div>
            <a href="https://focusnfe.com.br" target="_blank" rel="noopener noreferrer" className={`font-medium ${isDark ? 'text-blue-400 hover:text-blue-300' : 'text-blue-600 hover:text-blue-700'}`}>
              Focus NFe
            </a>
            <p className={'text-gray-500 mt-0.5'}>API para emissão de documentos fiscais. Plano gratuito para testes.</p>
          </div>
          <div>
            <a href="https://notafiscal.io" target="_blank" rel="noopener noreferrer" className={`font-medium ${isDark ? 'text-blue-400 hover:text-blue-300' : 'text-blue-600 hover:text-blue-700'}`}>
              Nota Fiscal.io
            </a>
            <p className={'text-gray-500 mt-0.5'}>Solução para NFS-e com integração simplificada.</p>
          </div>
        </div>
      </div>

      <div className={`rounded-xl p-6 border ${isDark ? 'bg-amber-900/30 border-amber-700' : 'bg-amber-50 border-amber-200'}`}>
        <h2 className={`font-semibold mb-2 ${isDark ? 'text-amber-300' : 'text-amber-800'}`}>Integração futura</h2>
        <p className={`text-sm ${isDark ? 'text-amber-200/90' : 'text-amber-700'}`}>
          Para integrar a emissão de NF ao portal, será necessário criar uma API no backend que:
        </p>
        <ol className={`list-decimal list-inside mt-2 text-sm space-y-1 ${isDark ? 'text-amber-200/90' : 'text-amber-700'}`}>
          <li>Receba os dados do pagamento (aluno, parcela, valor, data)</li>
          <li>Chame a API do provedor (NFE.io, Focus NFe, etc.) com os dados necessários</li>
          <li>Armazene o ID da nota emitida e o link do PDF</li>
          <li>Exponha o PDF para download ou envio por e-mail</li>
        </ol>
        <p className={`text-sm mt-3 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
          Consulte a documentação do provedor escolhido e a seção de Nota Fiscal em{' '}
          <Link to="/gestao/documentos" className={`font-medium ${isDark ? 'text-blue-400' : 'text-blue-600'}`}>
            Documentos
          </Link>{' '}
          para configurações da escola.
        </p>
      </div>

      <div className={`rounded-xl p-4 border ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-gray-50 border-gray-200'}`}>
        <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
          <strong>Documentação:</strong> Veja o arquivo{' '}
          <code className={`px-1 rounded ${isDark ? 'bg-gray-700' : 'bg-gray-200'}`}>docs/CONFIGURACAO-FINANCEIRO.md</code>{' '}
          para variáveis de ambiente e configurações gerais do módulo financeiro.
        </p>
      </div>
    </div>
  );
}
