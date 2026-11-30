import { PropertyPurpose, SiteSettings } from '../types/property';

export const MILLIOLI_CONTACT = {
  brandName: 'Millioli Imóveis',
  phoneDisplay: '(27) 99968-1043',
  phoneHref: 'tel:+5527999681043',
  whatsappNumber: '5527999681043',
  whatsappBaseUrl: 'https://wa.me/5527999681043',
  email: 'millioli.imoveis.consultoria@outlook.com',
  emailHref: 'mailto:millioli.imoveis.consultoria@outlook.com',
  addressLine1: 'Av. Antônio Guimarães, 508 - Itapebussu',
  addressLine2: 'Guarapari - ES, 29210-190',
  fullAddress: 'Av. Antônio Guimarães, 508 - Itapebussu, Guarapari - ES, 29210-190',
  mapsUrl:
    'https://www.google.com/maps/search/?api=1&query=Av.+Ant%C3%B4nio+Guimar%C3%A3es,+508+-+Itapebussu,+Guarapari+-+ES,+29210-190',
} as const;

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  brandName: 'Millioli Imóveis',
  logoUrl: '/assets/millioli-emblem.png',
  qrCodeUrl: '/assets/millioli-qrcode.png',
  phoneDisplay: '(27) 99968-1043',
  whatsappNumber: '5527999681043',
  email: 'millioli.imoveis.consultoria@outlook.com',
  addressLine1: 'Av. Antônio Guimarães, 508 - Itapebussu',
  addressLine2: 'Guarapari - ES, 29210-190',
  aboutText:
    'A Millioli Imóveis atua no mercado imobiliário oferecendo oportunidades para quem deseja comprar ou alugar um imóvel. Nosso compromisso é proporcionar um atendimento transparente, profissional e próximo de cada cliente, auxiliando na busca pelo imóvel ideal.',
  aboutSecondaryText:
    'Trabalhamos exclusivamente com venda de imóveis e locação tradicional residencial ou comercial, priorizando segurança jurídica, clareza nas informações e respeito ao momento de decisão de cada família ou empresa.',
  facebookUrl: 'https://www.facebook.com',
  instagramUrl: '',
  catalogInitialized: false,
};

export function formatCurrencyBRL(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatPropertyPrice(value: number, purpose: PropertyPurpose): string {
  const formatted = formatCurrencyBRL(value);
  return purpose === 'aluguel' ? `${formatted}/mês` : formatted;
}

export function formatBrazilianPhoneInput(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 11);
  if (digits.length === 0) return '';
  if (digits.length <= 2) return `(${digits}`;
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length <= 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  }
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

export function buildWhatsAppUrl(
  message?: string,
  whatsappNumber: string = MILLIOLI_CONTACT.whatsappNumber,
): string {
  const cleanNumber = whatsappNumber.replace(/\D/g, '') || MILLIOLI_CONTACT.whatsappNumber;
  const base = `https://wa.me/${cleanNumber}`;
  if (!message) return base;
  return `${base}?text=${encodeURIComponent(message)}`;
}

export function buildPhoneHref(phoneDisplay: string): string {
  const digits = phoneDisplay.replace(/\D/g, '');
  if (!digits) return MILLIOLI_CONTACT.phoneHref;
  const withCountry = digits.startsWith('55') ? digits : `55${digits}`;
  return `tel:+${withCountry}`;
}

export function buildMapsUrl(address1: string, address2: string): string {
  const full = `${address1}, ${address2}`.trim();
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(full)}`;
}
