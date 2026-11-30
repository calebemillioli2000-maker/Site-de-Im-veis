import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Send,
} from 'lucide-react';
import { submitPublicContact } from '../services/firestoreService';
import { SiteSettings } from '../types/property';
import {
  buildMapsUrl,
  buildPhoneHref,
  buildWhatsAppUrl,
  formatBrazilianPhoneInput,
} from '../utils/formatters';

interface ContactSectionProps {
  settings: SiteSettings;
  initialSubject?: string;
  relatedProperty?: { id: string; code: string; title: string };
}

interface FormValues {
  name: string;
  phone: string;
  email: string;
  subject: string;
  message: string;
}

type FormErrors = Partial<Record<keyof FormValues, string>>;

export const ContactSection: React.FC<ContactSectionProps> = ({
  settings,
  initialSubject = '',
  relatedProperty,
}) => {
  const [values, setValues] = useState<FormValues>({
    name: '',
    phone: '',
    email: '',
    subject: initialSubject,
    message: '',
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (initialSubject) {
      setValues((prev) => ({
        ...prev,
        subject: initialSubject,
        message:
          prev.message ||
          `Olá, gostaria de receber mais informações sobre: ${initialSubject}.`,
      }));
      setSubmitted(false);
    }
  }, [initialSubject]);

  const validate = (data: FormValues): FormErrors => {
    const nextErrors: FormErrors = {};
    if (data.name.trim().length < 2) {
      nextErrors.name = 'Informe seu nome completo.';
    }
    const phoneDigits = data.phone.replace(/\D/g, '');
    if (phoneDigits.length < 10) {
      nextErrors.phone = 'Informe um telefone ou WhatsApp válido com DDD.';
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(data.email.trim())) {
      nextErrors.email = 'Informe um endereço de e-mail válido.';
    }
    if (data.subject.trim().length < 3) {
      nextErrors.subject = 'Informe o assunto do seu contato.';
    }
    if (data.message.trim().length < 10) {
      nextErrors.message = 'Escreva uma mensagem com pelo menos 10 caracteres.';
    }
    return nextErrors;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    const nextErrors = validate(values);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      await submitPublicContact({
        name: values.name,
        phone: values.phone,
        email: values.email,
        subject: values.subject,
        message: values.message,
        propertyId: relatedProperty?.id,
        propertyCode: relatedProperty?.code,
        propertyTitle: relatedProperty?.title,
      });
      setSubmitted(true);
    } catch {
      setSubmitError(
        'Não foi possível registrar sua mensagem no momento. Por favor, tente novamente ou fale diretamente pelo WhatsApp.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    setValues({
      name: '',
      phone: '',
      email: '',
      subject: '',
      message: '',
    });
    setErrors({});
    setSubmitError(null);
    setSubmitted(false);
  };

  return (
    <section id="contato" className="py-16 sm:py-20 bg-[#F7F5F2]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-10 sm:mb-12 space-y-2">
          <p className="text-xs font-semibold tracking-wider text-[#6A1424] uppercase">
            Atendimento
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#3F1C20] text-balance">
            Entre em contato com a {settings.brandName}
          </h2>
          <p className="text-sm sm:text-base text-[#6E5451]">
            Tire dúvidas sobre compra, venda ou locação tradicional diretamente pelos nossos
            canais oficiais ou envie uma mensagem pelo formulário.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-white border border-[#E4DDD8] rounded-lg p-6 space-y-5">
              <h3 className="font-display text-lg font-semibold text-[#3F1C20]">
                Canais diretos de atendimento
              </h3>

              <a
                href={buildWhatsAppUrl(
                  `Olá, gostaria de atendimento com a ${settings.brandName}.`,
                  settings.whatsappNumber,
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[48px] w-full flex items-center justify-center gap-2.5 px-5 py-3 text-sm font-semibold text-white bg-[#6A1424] hover:bg-[#520D1A] rounded-md transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6A1424]"
              >
                <MessageCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>Conversar pelo WhatsApp · {settings.phoneDisplay}</span>
              </a>

              <div className="space-y-4 pt-2 border-t border-[#E4DDD8]">
                <a
                  href={buildPhoneHref(settings.phoneDisplay)}
                  className="flex items-start gap-3 text-sm text-[#3F1C20] hover:text-[#6A1424] transition-colors group"
                >
                  <Phone
                    className="w-4 h-4 mt-0.5 text-[#6A1424] shrink-0"
                    aria-hidden="true"
                  />
                  <div>
                    <span className="block text-xs font-medium text-[#6E5451]">Telefone</span>
                    <span className="font-semibold tabular-nums group-hover:underline">
                      {settings.phoneDisplay}
                    </span>
                  </div>
                </a>

                <a
                  href={`mailto:${settings.email}`}
                  className="flex items-start gap-3 text-sm text-[#3F1C20] hover:text-[#6A1424] transition-colors group"
                >
                  <Mail
                    className="w-4 h-4 mt-0.5 text-[#6A1424] shrink-0"
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <span className="block text-xs font-medium text-[#6E5451]">E-mail</span>
                    <span className="font-semibold break-all group-hover:underline">
                      {settings.email}
                    </span>
                  </div>
                </a>
              </div>
            </div>

            <div className="bg-white border border-[#E4DDD8] rounded-lg p-6 space-y-4">
              <div className="flex items-start gap-3">
                <MapPin
                  className="w-5 h-5 mt-0.5 text-[#6A1424] shrink-0"
                  aria-hidden="true"
                />
                <div className="space-y-1">
                  <h3 className="font-display text-lg font-semibold text-[#3F1C20]">
                    Endereço e localização
                  </h3>
                  <p className="text-sm text-[#3F1C20] leading-relaxed">
                    {settings.addressLine1}
                    <br />
                    {settings.addressLine2}
                  </p>
                </div>
              </div>

              <a
                href={buildMapsUrl(settings.addressLine1, settings.addressLine2)}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold text-[#6A1424] bg-[#F7F5F2] hover:bg-[#F1ECE8] border border-[#E4DDD8] rounded-md transition-colors"
              >
                <span>Ver localização no mapa</span>
                <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
              </a>
            </div>
          </div>

          <div className="lg:col-span-7 bg-white border border-[#E4DDD8] rounded-lg p-6 sm:p-8">
            {submitted ? (
              <div
                role="status"
                aria-live="polite"
                className="py-8 text-center space-y-4 max-w-md mx-auto"
              >
                <div className="w-12 h-12 rounded-full bg-[#6A1424]/10 text-[#6A1424] mx-auto flex items-center justify-center">
                  <CheckCircle2 className="w-6 h-6" aria-hidden="true" />
                </div>
                <h3 className="font-display text-xl font-bold text-[#3F1C20]">
                  Mensagem enviada com sucesso
                </h3>
                <p className="text-sm text-[#6E5451] leading-relaxed">
                  Agradecemos o seu contato, {values.name}. Sua solicitação foi registrada para a
                  equipe da {settings.brandName} e retornaremos pelo telefone ou e-mail informado.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  <a
                    href={buildWhatsAppUrl(
                      `Olá, acabei de enviar uma mensagem pelo site (${values.subject}). Meu nome é ${values.name}.`,
                      settings.whatsappNumber,
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#6A1424] hover:bg-[#520D1A] rounded-md transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" aria-hidden="true" />
                    <span>Continuar no WhatsApp</span>
                  </a>
                  <button
                    type="button"
                    onClick={handleReset}
                    className="min-h-[44px] px-4 py-2.5 text-sm font-semibold text-[#3F1C20] bg-[#F7F5F2] hover:bg-[#F1ECE8] border border-[#E4DDD8] rounded-md transition-colors"
                  >
                    Enviar nova mensagem
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="space-y-4">
                <h3 className="font-display text-lg font-semibold text-[#3F1C20] pb-2 border-b border-[#E4DDD8]">
                  Formulário de contato
                </h3>

                {relatedProperty && (
                  <div className="p-3 rounded-md bg-[#F7F5F2] border border-[#E4DDD8] text-xs text-[#3F1C20]">
                    <span className="font-semibold text-[#6A1424]">Imóvel selecionado:</span>{' '}
                    {relatedProperty.code} — {relatedProperty.title}
                  </div>
                )}

                {submitError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 p-3.5 rounded-md bg-[#941529]/10 border border-[#941529]/30 text-xs sm:text-sm text-[#520D1A]"
                  >
                    <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
                    <p>{submitError}</p>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="contact-name"
                      className="block text-xs font-semibold text-[#3F1C20] mb-1.5"
                    >
                      Nome *
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      value={values.name}
                      onChange={(e) => {
                        setValues({ ...values, name: e.target.value });
                        if (errors.name) setErrors({ ...errors, name: undefined });
                      }}
                      placeholder="Seu nome completo"
                      aria-invalid={Boolean(errors.name)}
                      aria-describedby={errors.name ? 'error-contact-name' : undefined}
                      className={`w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#F7F5F2] border rounded-md text-[#3F1C20] placeholder:text-[#6E5451]/60 focus:outline-none ${
                        errors.name
                          ? 'border-[#941529] focus:border-[#941529]'
                          : 'border-[#E4DDD8] focus:border-[#6A1424]'
                      }`}
                    />
                    {errors.name && (
                      <p id="error-contact-name" className="mt-1 text-xs text-[#941529]">
                        {errors.name}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="contact-phone"
                      className="block text-xs font-semibold text-[#3F1C20] mb-1.5"
                    >
                      Telefone / WhatsApp *
                    </label>
                    <input
                      id="contact-phone"
                      type="tel"
                      value={values.phone}
                      onChange={(e) => {
                        setValues({
                          ...values,
                          phone: formatBrazilianPhoneInput(e.target.value),
                        });
                        if (errors.phone) setErrors({ ...errors, phone: undefined });
                      }}
                      placeholder="(27) 99999-9999"
                      aria-invalid={Boolean(errors.phone)}
                      aria-describedby={errors.phone ? 'error-contact-phone' : undefined}
                      className={`w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#F7F5F2] border rounded-md text-[#3F1C20] placeholder:text-[#6E5451]/60 focus:outline-none ${
                        errors.phone
                          ? 'border-[#941529] focus:border-[#941529]'
                          : 'border-[#E4DDD8] focus:border-[#6A1424]'
                      }`}
                    />
                    {errors.phone && (
                      <p id="error-contact-phone" className="mt-1 text-xs text-[#941529]">
                        {errors.phone}
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="contact-email"
                      className="block text-xs font-semibold text-[#3F1C20] mb-1.5"
                    >
                      E-mail *
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      value={values.email}
                      onChange={(e) => {
                        setValues({ ...values, email: e.target.value });
                        if (errors.email) setErrors({ ...errors, email: undefined });
                      }}
                      placeholder="voce@exemplo.com"
                      aria-invalid={Boolean(errors.email)}
                      aria-describedby={errors.email ? 'error-contact-email' : undefined}
                      className={`w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#F7F5F2] border rounded-md text-[#3F1C20] placeholder:text-[#6E5451]/60 focus:outline-none ${
                        errors.email
                          ? 'border-[#941529] focus:border-[#941529]'
                          : 'border-[#E4DDD8] focus:border-[#6A1424]'
                      }`}
                    />
                    {errors.email && (
                      <p id="error-contact-email" className="mt-1 text-xs text-[#941529]">
                        {errors.email}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="contact-subject"
                      className="block text-xs font-semibold text-[#3F1C20] mb-1.5"
                    >
                      Assunto *
                    </label>
                    <input
                      id="contact-subject"
                      type="text"
                      value={values.subject}
                      onChange={(e) => {
                        setValues({ ...values, subject: e.target.value });
                        if (errors.subject) setErrors({ ...errors, subject: undefined });
                      }}
                      placeholder="Ex.: Compra de imóvel, Locação, Informações"
                      aria-invalid={Boolean(errors.subject)}
                      aria-describedby={errors.subject ? 'error-contact-subject' : undefined}
                      className={`w-full min-h-[44px] px-3.5 py-2 text-sm bg-[#F7F5F2] border rounded-md text-[#3F1C20] placeholder:text-[#6E5451]/60 focus:outline-none ${
                        errors.subject
                          ? 'border-[#941529] focus:border-[#941529]'
                          : 'border-[#E4DDD8] focus:border-[#6A1424]'
                      }`}
                    />
                    {errors.subject && (
                      <p id="error-contact-subject" className="mt-1 text-xs text-[#941529]">
                        {errors.subject}
                      </p>
                    )}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="contact-message"
                    className="block text-xs font-semibold text-[#3F1C20] mb-1.5"
                  >
                    Mensagem *
                  </label>
                  <textarea
                    id="contact-message"
                    rows={4}
                    value={values.message}
                    onChange={(e) => {
                      setValues({ ...values, message: e.target.value });
                      if (errors.message) setErrors({ ...errors, message: undefined });
                    }}
                    placeholder="Descreva o tipo de imóvel que você procura ou como podemos ajudar."
                    aria-invalid={Boolean(errors.message)}
                    aria-describedby={errors.message ? 'error-contact-message' : undefined}
                    className={`w-full px-3.5 py-2.5 text-sm bg-[#F7F5F2] border rounded-md text-[#3F1C20] placeholder:text-[#6E5451]/60 focus:outline-none ${
                      errors.message
                        ? 'border-[#941529] focus:border-[#941529]'
                        : 'border-[#E4DDD8] focus:border-[#6A1424]'
                    }`}
                  />
                  {errors.message && (
                    <p id="error-contact-message" className="mt-1 text-xs text-[#941529]">
                      {errors.message}
                    </p>
                  )}
                </div>

                <div className="pt-2 flex flex-wrap items-center justify-between gap-4">
                  <p className="text-xs text-[#6E5451]">
                    * Campos obrigatórios para retorno do atendimento.
                  </p>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="min-h-[44px] w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 text-sm font-semibold text-white bg-[#6A1424] hover:bg-[#520D1A] disabled:opacity-60 rounded-md transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6A1424]"
                  >
                    <Send className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{submitting ? 'Enviando...' : 'Enviar mensagem'}</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
