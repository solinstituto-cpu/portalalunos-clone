import { useEffect, useState } from 'react';
import { getSchoolSettings } from '../features/documentos/services/documentService';
import type { SchoolSettings, ContactChannelConfig } from '../features/documentos/types';

function buildWhatsAppLink(phoneRaw: string, message: string): string {
  const digits = (phoneRaw || '').replace(/\D/g, '');
  if (!digits) return '#';
  const hasCountry = digits.length > 11 && digits.startsWith('55');
  const phone = hasCountry ? digits : `55${digits}`;
  const text = encodeURIComponent(message || 'Olá, sou aluno do DRM School e preciso de ajuda.');
  return `https://wa.me/${phone}?text=${text}`;
}

export default function StudentContato() {
  const [settings, setSettings] = useState<SchoolSettings | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getSchoolSettings()
      .then((s) => setSettings(s))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[200px] gap-3">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500" />
        <p className="text-sm text-gray-600">Carregando contatos da escola...</p>
      </div>
    );
  }

  if (!settings) {
    return (
      <div className="rounded-xl bg-white/80 backdrop-blur border border-red-200 p-6 text-center shadow">
        <p className="text-red-700 text-sm font-medium">Configurações da escola não encontradas. Tente novamente mais tarde.</p>
      </div>
    );
  }

  const channels: ContactChannelConfig[] = Array.isArray(settings.contact_channels)
    ? settings.contact_channels
    : [];

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="bg-white/90 backdrop-blur rounded-2xl shadow-lg border border-orange-100 p-6">
        <h1 className="text-2xl font-bold bg-gradient-to-r from-orange-600 to-amber-500 bg-clip-text text-transparent mb-1">
          Fale Conosco
        </h1>
        <p className="text-sm text-gray-600">
          Entre em contato com a escola pelos canais abaixo. Ao clicar em um botão, o WhatsApp será aberto com uma mensagem pronta.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {channels.length === 0 ? (
          <div className="md:col-span-2 rounded-2xl bg-white/80 border border-gray-200 p-4 text-sm text-gray-600">
            Nenhum canal de contato foi configurado ainda. Em caso de dúvidas, procure a secretaria da escola.
          </div>
        ) : (
          channels.map((ch, idx) => (
            <div
              key={ch.id ?? idx}
              className="rounded-2xl bg-white/90 border border-gray-200 shadow-sm p-4 flex flex-col gap-2"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-lg">📞</span>
                  <div>
                    <p className="text-sm font-semibold text-gray-900">{ch.type || 'Contato'}</p>
                    {settings.name && (
                      <p className="text-xs text-gray-500">{settings.name}</p>
                    )}
                  </div>
                </div>
              </div>
              {ch.phone && (
                <p className="text-sm text-gray-700">
                  <span className="font-medium">WhatsApp:</span> {ch.phone}
                </p>
              )}
              {ch.message && (
                <p className="text-xs text-gray-500 italic line-clamp-2">
                  &quot;{ch.message}&quot;
                </p>
              )}
              <div className="mt-2">
                <a
                  href={buildWhatsAppLink(ch.phone, ch.message)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 w-full px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-500 transition-colors"
                >
                  Abrir WhatsApp
                </a>
              </div>
            </div>
          ))
        )}
      </div>

      <div className="bg-white/80 rounded-2xl border border-gray-200 p-4 text-sm text-gray-700 space-y-1">
        {settings.address && (
          <p>
            <span className="font-medium">Endereço:</span> {settings.address}
            {settings.city && ` - ${settings.city}`}
            {settings.state && ` / ${settings.state}`}
          </p>
        )}
        {settings.phone && (
          <p>
            <span className="font-medium">Telefone fixo/secretaria:</span> {settings.phone}
          </p>
        )}
        {settings.email && (
          <p>
            <span className="font-medium">E-mail:</span> {settings.email}
          </p>
        )}
      </div>
    </div>
  );
}

