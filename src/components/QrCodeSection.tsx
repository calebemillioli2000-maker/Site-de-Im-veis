import React from 'react';
import { MessageCircle } from 'lucide-react';
import { SiteSettings } from '../types/property';
import { buildWhatsAppUrl } from '../utils/formatters';

interface QrCodeSectionProps {
  settings: SiteSettings;
}

export const QrCodeSection: React.FC<QrCodeSectionProps> = ({ settings }) => {
  return (
    <section
      aria-labelledby="qrcode-heading"
      className="py-14 sm:py-16 bg-white border-t border-[#E4DDD8]"
    >
      <div className="max-w-3xl mx-auto px-4 sm:px-6 text-center">
        <div className="bg-[#F7F5F2] border border-[#6A1424]/25 rounded-lg px-6 py-10 sm:px-10 sm:py-12">
          <div className="max-w-md mx-auto space-y-6">
            <h2
              id="qrcode-heading"
              className="font-display text-2xl sm:text-3xl font-bold text-[#3F1C20] text-balance"
            >
              Conecte-se com a {settings.brandName}
            </h2>

            <div className="inline-block bg-white p-4 sm:p-5 border-2 border-[#6A1424] rounded-md shadow-xs">
              <img
                src={settings.qrCodeUrl}
                alt={`QR Code oficial da ${settings.brandName} para acesso aos canais de contato`}
                width={236}
                height={236}
                className="w-52 h-52 sm:w-60 sm:h-60 object-contain block mx-auto"
              />
            </div>

            <p className="text-sm sm:text-base text-[#3F1C20] leading-relaxed">
              Aponte a câmera do seu celular e acesse nossos canais de contato.
            </p>

            <div className="pt-1">
              <a
                href={buildWhatsAppUrl(
                  `Olá, acessei o QR Code da ${settings.brandName}.`,
                  settings.whatsappNumber,
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#6A1424] bg-white hover:bg-[#6A1424] hover:text-white border border-[#6A1424]/30 rounded-md transition-colors"
              >
                <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Abrir WhatsApp diretamente</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
