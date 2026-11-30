export type PropertyPurpose = 'venda' | 'aluguel';

export type PropertyType =
  | 'Casa'
  | 'Apartamento'
  | 'Terreno'
  | 'Sala Comercial'
  | 'Loja'
  | 'Galpão'
  | 'Outros';

export type PropertyStatus = 'disponivel' | 'reservado' | 'vendido' | 'alugado' | 'inativo';

export type PublishedStatus = 'publicado' | 'rascunho' | 'inativo';

export type PriceRangeKey =
  | 'all'
  | 'venda_up_to_500k'
  | 'venda_500k_1m'
  | 'venda_above_1m'
  | 'aluguel_up_to_2500'
  | 'aluguel_2500_4000'
  | 'aluguel_above_4000';

export type SortOption = 'relevancia' | 'menor_preco' | 'maior_preco' | 'maior_area';

export interface PropertyPhoto {
  id: string;
  url: string;
  storagePath?: string;
  publicId?: string;
  alt: string;
  isPrimary?: boolean;
  order?: number;
  kind?: 'photo' | 'lot_blueprint';
}

export interface Property {
  id: string;
  slug: string;
  code: string;
  title: string;
  purpose: PropertyPurpose;
  type: PropertyType;
  status: PropertyStatus;
  publishedStatus: PublishedStatus;
  featured: boolean;
  featuredOrder: number;
  isDemo: boolean;
  price: number;
  condoFee?: number;
  iptuAnnual?: number;
  otherFees?: number;
  state: string;
  city: string;
  neighborhood: string;
  street?: string;
  streetNumber?: string;
  complement?: string;
  zipCode?: string;
  showFullAddress: boolean;
  addressHint: string;
  areaSqm: number;
  builtAreaSqm?: number;
  bedrooms: number;
  suites?: number;
  bathrooms: number;
  garageSpots: number;
  livingRooms?: number;
  otherCharacteristics?: string;
  shortSummary: string;
  description: string;
  features: string[];
  additionalInfo?: string;
  photos: PropertyPhoto[];
  createdBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PropertyFilters {
  purpose?: PropertyPurpose | 'all';
  type?: PropertyType | 'all';
  city?: string;
  neighborhood?: string;
  priceRange?: PriceRangeKey;
  minBedrooms?: number;
  searchQuery?: string;
}

export type PropertyCreateInput = Omit<Property, 'id' | 'slug' | 'createdAt' | 'updatedAt'>;
export type PropertyUpdateInput = Partial<PropertyCreateInput>;

export type ContactStatus = 'novo' | 'em_atendimento' | 'aguardando_retorno' | 'concluido';

export type ContactNotificationStatus = 'pending' | 'sent' | 'failed' | 'disabled';

export interface ContactMessage {
  id: string;
  name: string;
  phone: string;
  email: string;
  subject: string;
  message: string;
  propertyId?: string;
  propertyCode?: string;
  propertyTitle?: string;
  contactDate: string;
  contactTime: string;
  status: ContactStatus;
  internalNotes: string;
  emailNotified: boolean;
  notificationStatus: ContactNotificationStatus;
  createdAt: string;
  updatedAt: string;
}

export interface SiteSettings {
  brandName: string;
  logoUrl: string;
  qrCodeUrl: string;
  phoneDisplay: string;
  whatsappNumber: string;
  email: string;
  addressLine1: string;
  addressLine2: string;
  aboutText: string;
  aboutSecondaryText: string;
  facebookUrl: string;
  instagramUrl: string;
  catalogInitialized: boolean;
  updatedAt?: string;
}

export interface CloudinarySettings {
  cloudName: string;
  uploadPreset: string;
  folder?: string;
  updatedAt?: string;
}

export interface AuditLogEntry {
  id: string;
  actorUid: string;
  actorEmail: string;
  action: string;
  entityType: 'property' | 'contact' | 'settings' | 'auth';
  entityId?: string;
  summary: string;
  createdAt: string;
}
