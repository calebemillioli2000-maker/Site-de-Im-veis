import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { User } from 'firebase/auth';
import { INITIAL_LAUNCHED_PROPERTIES } from '../data/initialCatalog';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  AuditLogEntry,
  CloudinarySettings,
  ContactMessage,
  ContactNotificationStatus,
  ContactStatus,
  PriceRangeKey,
  Property,
  PropertyCreateInput,
  PropertyFilters,
  SiteSettings,
  SortOption,
} from '../types/property';
import { DEFAULT_SITE_SETTINGS } from '../utils/formatters';

const BOOTSTRAP_ADMIN_EMAILS = new Set([
  'calebe.millioli.2000@gmail.com',
  'millioli.imoveis.consultoria@outlook.com',
]);

function toIsoString(val: unknown): string {
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

export function slugifyText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

function mapPropertyDoc(id: string, data: Record<string, unknown>): Property {
  return {
    id,
    slug: String(data.slug ?? id),
    code: String(data.code ?? ''),
    title: String(data.title ?? ''),
    purpose: data.purpose === 'aluguel' ? 'aluguel' : 'venda',
    type: (data.type as Property['type']) ?? 'Outros',
    status: (data.status as Property['status']) ?? 'disponivel',
    publishedStatus: (data.publishedStatus as Property['publishedStatus']) ?? 'publicado',
    featured: Boolean(data.featured),
    featuredOrder: Number(data.featuredOrder ?? 99),
    isDemo: Boolean(data.isDemo),
    price: Number(data.price ?? 0),
    condoFee: typeof data.condoFee === 'number' ? data.condoFee : undefined,
    iptuAnnual: typeof data.iptuAnnual === 'number' ? data.iptuAnnual : undefined,
    otherFees: typeof data.otherFees === 'number' ? data.otherFees : undefined,
    state: String(data.state ?? 'ES'),
    city: String(data.city ?? ''),
    neighborhood: String(data.neighborhood ?? ''),
    street: typeof data.street === 'string' ? data.street : undefined,
    streetNumber: typeof data.streetNumber === 'string' ? data.streetNumber : undefined,
    complement: typeof data.complement === 'string' ? data.complement : undefined,
    zipCode: typeof data.zipCode === 'string' ? data.zipCode : undefined,
    showFullAddress: Boolean(data.showFullAddress),
    addressHint: String(data.addressHint ?? ''),
    areaSqm: Number(data.areaSqm ?? 0),
    builtAreaSqm: typeof data.builtAreaSqm === 'number' ? data.builtAreaSqm : undefined,
    bedrooms: Number(data.bedrooms ?? 0),
    suites: typeof data.suites === 'number' ? data.suites : undefined,
    bathrooms: Number(data.bathrooms ?? 0),
    garageSpots: Number(data.garageSpots ?? 0),
    livingRooms: typeof data.livingRooms === 'number' ? data.livingRooms : undefined,
    otherCharacteristics:
      typeof data.otherCharacteristics === 'string' ? data.otherCharacteristics : undefined,
    shortSummary: String(data.shortSummary ?? ''),
    description: String(data.description ?? ''),
    features: Array.isArray(data.features) ? data.features.map(String) : [],
    additionalInfo: typeof data.additionalInfo === 'string' ? data.additionalInfo : undefined,
    photos: Array.isArray(data.photos) ? (data.photos as Property['photos']) : [],
    createdBy: typeof data.createdBy === 'string' ? data.createdBy : undefined,
    createdAt: toIsoString(data.createdAt),
    updatedAt: toIsoString(data.updatedAt),
  };
}

function sanitizePropertyPayload(
  input: Partial<PropertyCreateInput> & { slug: string; createdBy: string },
  isCreate: boolean,
): Record<string, unknown> {
  const payload: Record<string, unknown> = {
    code: String(input.code ?? '').trim().slice(0, 32),
    slug: String(input.slug).trim().slice(0, 180),
    title: String(input.title ?? '').trim().slice(0, 140),
    purpose: input.purpose === 'aluguel' ? 'aluguel' : 'venda',
    type: input.type ?? 'Casa',
    status: input.status ?? 'disponivel',
    publishedStatus: input.publishedStatus ?? 'publicado',
    featured: Boolean(input.featured),
    featuredOrder: Math.min(9999, Math.max(0, Number(input.featuredOrder ?? 99))),
    isDemo: Boolean(input.isDemo),
    state: String(input.state ?? 'ES').trim().slice(0, 40),
    city: String(input.city ?? '').trim().slice(0, 80),
    neighborhood: String(input.neighborhood ?? '').trim().slice(0, 80),
    showFullAddress: Boolean(input.showFullAddress),
    areaSqm: Math.max(0, Number(input.areaSqm ?? 0)),
    bedrooms: Math.min(50, Math.max(0, Number(input.bedrooms ?? 0))),
    bathrooms: Math.min(50, Math.max(0, Number(input.bathrooms ?? 0))),
    garageSpots: Math.min(50, Math.max(0, Number(input.garageSpots ?? 0))),
    price: Math.max(1, Number(input.price ?? 1)),
    description: String(input.description ?? '').trim().slice(0, 5000),
    features: (input.features ?? []).map((f) => String(f).trim()).filter(Boolean).slice(0, 30),
    photos: (input.photos ?? []).slice(0, 20).map((p, idx) => ({
      id: String(p.id || `photo-${idx + 1}`),
      url: String(p.url),
      ...(p.storagePath ? { storagePath: String(p.storagePath) } : {}),
      ...(p.publicId ? { publicId: String(p.publicId) } : {}),
      alt: String(p.alt || input.title || 'Fotografia do imóvel').slice(0, 200),
      isPrimary: idx === 0 ? true : Boolean(p.isPrimary),
      order: idx,
      ...(p.kind ? { kind: p.kind } : {}),
    })),
    createdBy: input.createdBy,
    updatedAt: serverTimestamp(),
  };

  if (isCreate) {
    payload.createdAt = serverTimestamp();
  }

  // Optional string fields bounded strictly to blueprint maxLength
  const optionalStrings: Array<[keyof PropertyCreateInput, number]> = [
    ['street', 160],
    ['streetNumber', 20],
    ['complement', 80],
    ['zipCode', 16],
    ['addressHint', 200],
    ['otherCharacteristics', 500],
    ['shortSummary', 320],
    ['additionalInfo', 1500],
  ];
  for (const [key, maxLen] of optionalStrings) {
    const val = input[key];
    if (typeof val === 'string' && val.trim().length > 0) {
      payload[key] = val.trim().slice(0, maxLen);
    }
  }

  // Optional numeric fields
  const optionalNumbers: Array<keyof PropertyCreateInput> = [
    'builtAreaSqm',
    'suites',
    'livingRooms',
    'condoFee',
    'iptuAnnual',
    'otherFees',
  ];
  for (const key of optionalNumbers) {
    const val = input[key];
    if (typeof val === 'number' && !Number.isNaN(val) && val >= 0) {
      payload[key] = val;
    }
  }

  return payload;
}

export async function checkIsAdminUser(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified) return false;
  if (user.email && BOOTSTRAP_ADMIN_EMAILS.has(user.email.toLowerCase())) {
    return true;
  }
  try {
    const adminDoc = await getDoc(doc(db, 'admins', user.uid));
    return adminDoc.exists() && adminDoc.data()?.active === true;
  } catch {
    return false;
  }
}

export async function recordAuditLog(
  actor: User,
  action: string,
  entityType: AuditLogEntry['entityType'],
  summary: string,
  entityId?: string,
): Promise<void> {
  const path = 'audit_logs';
  const id = `log-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  try {
    await setDoc(doc(db, path, id), {
      actorUid: actor.uid,
      actorEmail: (actor.email ?? 'admin@millioli').slice(0, 120),
      action: action.slice(0, 80),
      entityType,
      ...(entityId ? { entityId: entityId.slice(0, 128) } : {}),
      summary: summary.slice(0, 300),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `${path}/${id}`);
  }
}

export function subscribePublishedProperties(
  onData: (properties: Property[]) => void,
  onError?: (err: Error) => void,
): () => void {
  const path = 'properties';
  const q = query(
    collection(db, path),
    where('publishedStatus', '==', 'publicado'),
    where('status', '==', 'disponivel'),
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) =>
        mapPropertyDoc(d.id, d.data() as Record<string, unknown>),
      );
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError?.(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
}

export function subscribeAllPropertiesAdmin(
  onData: (properties: Property[]) => void,
  onError?: (err: Error) => void,
): () => void {
  const path = 'properties';
  const q = query(collection(db, path), orderBy('updatedAt', 'desc'));

  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) =>
        mapPropertyDoc(d.id, d.data() as Record<string, unknown>),
      );
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError?.(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
}

export function subscribeSiteSettings(
  onData: (settings: SiteSettings) => void,
): () => void {
  const path = 'site_settings/main';
  return onSnapshot(
    doc(db, 'site_settings', 'main'),
    (snapshot) => {
      if (!snapshot.exists()) {
        onData(DEFAULT_SITE_SETTINGS);
        return;
      }
      const d = snapshot.data() as Record<string, unknown>;
      const rawQrCodeUrl = String(d.qrCodeUrl ?? DEFAULT_SITE_SETTINGS.qrCodeUrl);
      const resolvedQrCodeUrl =
        rawQrCodeUrl === '/assets/millioli-qrcode.png'
          ? DEFAULT_SITE_SETTINGS.qrCodeUrl
          : rawQrCodeUrl;
      onData({
        brandName: String(d.brandName ?? DEFAULT_SITE_SETTINGS.brandName),
        logoUrl: String(d.logoUrl ?? DEFAULT_SITE_SETTINGS.logoUrl),
        qrCodeUrl: resolvedQrCodeUrl,
        phoneDisplay: String(d.phoneDisplay ?? DEFAULT_SITE_SETTINGS.phoneDisplay),
        whatsappNumber: String(d.whatsappNumber ?? DEFAULT_SITE_SETTINGS.whatsappNumber),
        email: String(d.email ?? DEFAULT_SITE_SETTINGS.email),
        addressLine1: String(d.addressLine1 ?? DEFAULT_SITE_SETTINGS.addressLine1),
        addressLine2: String(d.addressLine2 ?? DEFAULT_SITE_SETTINGS.addressLine2),
        aboutText: String(d.aboutText ?? DEFAULT_SITE_SETTINGS.aboutText),
        aboutSecondaryText: String(
          d.aboutSecondaryText ?? DEFAULT_SITE_SETTINGS.aboutSecondaryText,
        ),
        facebookUrl: String(d.facebookUrl ?? DEFAULT_SITE_SETTINGS.facebookUrl),
        instagramUrl: String(d.instagramUrl ?? DEFAULT_SITE_SETTINGS.instagramUrl),
        catalogInitialized: Boolean(d.catalogInitialized),
        updatedAt: d.updatedAt ? toIsoString(d.updatedAt) : undefined,
      });
    },
    () => {
      onData(DEFAULT_SITE_SETTINGS);
    },
  );
}

export function generateUniquePropertyCode(existingProperties: Property[], purpose: 'venda' | 'aluguel'): string {
  const prefix = purpose === 'aluguel' ? 'MI-L' : 'MI-V';
  const existingCodes = new Set(existingProperties.map((p) => p.code.toUpperCase()));
  let num = existingProperties.length + 1;
  while (num < 9999) {
    const candidate = `${prefix}${String(num).padStart(2, '0')}`;
    if (!existingCodes.has(candidate)) return candidate;
    num += 1;
  }
  return `${prefix}${Date.now().toString().slice(-4)}`;
}

export async function createPropertyAdmin(
  input: PropertyCreateInput,
  actor: User,
): Promise<string> {
  const id = `prop-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const slug = `${slugifyText(input.title)}-${id.slice(-4)}`;
  const payload = sanitizePropertyPayload(
    { ...input, slug, createdBy: actor.uid },
    true,
  );
  const path = `properties/${id}`;
  try {
    await setDoc(doc(db, 'properties', id), payload);
    const settingsSnap = await getDoc(doc(db, 'site_settings', 'main')).catch(() => null);
    if (!settingsSnap || !settingsSnap.exists()) {
      await setDoc(doc(db, 'site_settings', 'main'), {
        ...DEFAULT_SITE_SETTINGS,
        catalogInitialized: true,
        updatedAt: serverTimestamp(),
      });
    } else if (settingsSnap.data()?.catalogInitialized !== true) {
      await updateDoc(doc(db, 'site_settings', 'main'), {
        catalogInitialized: true,
        updatedAt: serverTimestamp(),
      });
    }
    await recordAuditLog(
      actor,
      'property_create',
      'property',
      `Cadastrou imóvel ${input.code} — ${input.title}`,
      id,
    );
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updatePropertyAdmin(
  propertyId: string,
  input: PropertyCreateInput,
  existing: Property,
  actor: User,
): Promise<void> {
  const slug = existing.slug || `${slugifyText(input.title)}-${propertyId.slice(-4)}`;
  const payload = sanitizePropertyPayload(
    {
      ...input,
      isDemo: false,
      slug,
      createdBy: existing.createdBy || actor.uid,
    },
    false,
  );
  // Ensure immutable fields are preserved or omitted from update
  delete payload.createdAt;
  delete payload.createdBy;

  const path = `properties/${propertyId}`;
  try {
    await updateDoc(doc(db, 'properties', propertyId), payload);
    await recordAuditLog(
      actor,
      'property_update',
      'property',
      `Atualizou imóvel ${input.code} (${input.status} · ${input.publishedStatus})`,
      propertyId,
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function duplicatePropertyAdmin(
  source: Property,
  allProperties: Property[],
  actor: User,
): Promise<string> {
  const nextCode = generateUniquePropertyCode(allProperties, source.purpose);
  return createPropertyAdmin(
    {
      ...source,
      code: nextCode,
      title: `${source.title} (Cópia)`.slice(0, 140),
      status: 'disponivel',
      publishedStatus: 'rascunho',
      featured: false,
      isDemo: false,
    },
    actor,
  );
}

export async function deletePropertyAdmin(property: Property, actor: User): Promise<void> {
  const path = `properties/${property.id}`;
  try {
    await deleteDoc(doc(db, 'properties', property.id));
    await recordAuditLog(
      actor,
      'property_delete',
      'property',
      `Excluiu imóvel ${property.code} — ${property.title}`,
      property.id,
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

let catalogSyncPromise: Promise<void> | null = null;

/**
 * Ensures the initial portfolio exists in Firestore as real, launched, editable properties
 * (`isDemo: false`) and upgrades any previously imported `isDemo: true` records.
 */
export async function ensureLaunchedCatalogAdmin(
  actor: User,
  currentProperties: Property[],
  currentSettings: SiteSettings,
): Promise<void> {
  if (catalogSyncPromise) return catalogSyncPromise;

  const demoProperties = currentProperties.filter((p) => p.isDemo);
  const shouldSeedInitial = currentProperties.length === 0 && !currentSettings.catalogInitialized;
  const needsQrMigration = currentSettings.qrCodeUrl === '/assets/millioli-qrcode.png';

  if (!shouldSeedInitial && demoProperties.length === 0 && !needsQrMigration) {
    return;
  }

  catalogSyncPromise = (async () => {
    try {
      const settingsSnap = await getDoc(doc(db, 'site_settings', 'main')).catch(() => null);
      const alreadyInitialized = settingsSnap?.exists() && settingsSnap.data()?.catalogInitialized === true;

      if (currentProperties.length === 0 && !alreadyInitialized) {
        const batch = writeBatch(db);
        for (const item of INITIAL_LAUNCHED_PROPERTIES) {
          const slug = `${slugifyText(item.title)}-${item.code.toLowerCase()}`;
          const payload = sanitizePropertyPayload(
            {
              ...item,
              isDemo: false,
              slug,
              createdBy: actor.uid,
            },
            true,
          );
          batch.set(doc(db, 'properties', item.id), payload);
        }

        if (!settingsSnap || !settingsSnap.exists()) {
          batch.set(doc(db, 'site_settings', 'main'), {
            ...DEFAULT_SITE_SETTINGS,
            catalogInitialized: true,
            updatedAt: serverTimestamp(),
          });
        } else {
          batch.update(doc(db, 'site_settings', 'main'), {
            qrCodeUrl: DEFAULT_SITE_SETTINGS.qrCodeUrl,
            catalogInitialized: true,
            updatedAt: serverTimestamp(),
          });
        }

        await batch.commit();
        await recordAuditLog(
          actor,
          'catalog_launch_init',
          'property',
          'Disponibilizou os imóveis iniciais no Firestore como anúncios lançados e editáveis',
        ).catch(() => undefined);
      } else if (demoProperties.length > 0) {
        const batch = writeBatch(db);
        for (const prop of demoProperties) {
          batch.update(doc(db, 'properties', prop.id), {
            isDemo: false,
            updatedAt: serverTimestamp(),
          });
        }
        await batch.commit();
        await recordAuditLog(
          actor,
          'catalog_promote_launched',
          'property',
          `Converteu ${demoProperties.length} imóvel(is) demonstrativo(s) em imóveis lançados editáveis`,
        ).catch(() => undefined);
      } else if (
        settingsSnap?.exists() &&
        settingsSnap.data()?.qrCodeUrl === '/assets/millioli-qrcode.png'
      ) {
        await updateDoc(doc(db, 'site_settings', 'main'), {
          qrCodeUrl: DEFAULT_SITE_SETTINGS.qrCodeUrl,
          updatedAt: serverTimestamp(),
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'properties');
    } finally {
      catalogSyncPromise = null;
    }
  })();

  return catalogSyncPromise;
}

function formatContactDateParts(date: Date): { contactDate: string; contactTime: string } {
  try {
    const contactDate = new Intl.DateTimeFormat('pt-BR', {
      timeZone: 'America/Sao_Paulo',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    }).format(date);
    const contactTime = new Intl.DateTimeFormat('pt-BR', {
      timeZone: 'America/Sao_Paulo',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(date);
    return { contactDate, contactTime };
  } catch {
    return {
      contactDate: date.toISOString().slice(0, 10),
      contactTime: date.toISOString().slice(11, 16),
    };
  }
}

export async function submitPublicContact(input: {
  name: string;
  phone: string;
  email: string;
  subject: string;
  message: string;
  propertyId?: string;
  propertyCode?: string;
  propertyTitle?: string;
}): Promise<{ id: string }> {
  const id = `contact-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const path = `contacts/${id}`;
  const { contactDate, contactTime } = formatContactDateParts(new Date());

  const payload: Record<string, unknown> = {
    name: input.name.trim().slice(0, 120),
    phone: input.phone.trim().slice(0, 30),
    email: input.email.trim().slice(0, 120),
    subject: input.subject.trim().slice(0, 160),
    message: input.message.trim().slice(0, 3000),
    contactDate,
    contactTime,
    status: 'novo',
    internalNotes: '',
    emailNotified: false,
    notificationStatus: 'pending',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (input.propertyId) payload.propertyId = input.propertyId.slice(0, 128);
  if (input.propertyCode) payload.propertyCode = input.propertyCode.slice(0, 32);
  if (input.propertyTitle) payload.propertyTitle = input.propertyTitle.slice(0, 140);

  try {
    await setDoc(doc(db, 'contacts', id), payload);
    return { id };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export function subscribeContactsAdmin(
  onData: (contacts: ContactMessage[]) => void,
  onError?: (err: Error) => void,
): () => void {
  const path = 'contacts';
  const q = query(collection(db, path), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: ContactMessage[] = snapshot.docs.map((d) => {
        const data = d.data() as Record<string, unknown>;
        const createdAt = toIsoString(data.createdAt);
        const fallbackParts = formatContactDateParts(new Date(createdAt));
        return {
          id: d.id,
          name: String(data.name ?? ''),
          phone: String(data.phone ?? ''),
          email: String(data.email ?? ''),
          subject: String(data.subject ?? ''),
          message: String(data.message ?? ''),
          propertyId: typeof data.propertyId === 'string' ? data.propertyId : undefined,
          propertyCode: typeof data.propertyCode === 'string' ? data.propertyCode : undefined,
          propertyTitle:
            typeof data.propertyTitle === 'string' ? data.propertyTitle : undefined,
          contactDate:
            typeof data.contactDate === 'string' && data.contactDate
              ? data.contactDate
              : fallbackParts.contactDate,
          contactTime:
            typeof data.contactTime === 'string' && data.contactTime
              ? data.contactTime
              : fallbackParts.contactTime,
          status: (data.status as ContactStatus) ?? 'novo',
          internalNotes: String(data.internalNotes ?? ''),
          emailNotified: Boolean(data.emailNotified),
          notificationStatus:
            (data.notificationStatus as ContactNotificationStatus) ??
            (data.emailNotified ? 'sent' : 'disabled'),
          createdAt,
          updatedAt: toIsoString(data.updatedAt),
        };
      });
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError?.(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
}

export async function updateContactAdmin(
  contactId: string,
  patch: { status: ContactStatus; internalNotes: string },
  actor: User,
): Promise<void> {
  const path = `contacts/${contactId}`;
  try {
    await updateDoc(doc(db, 'contacts', contactId), {
      status: patch.status,
      internalNotes: patch.internalNotes.slice(0, 3000),
      updatedAt: serverTimestamp(),
    });
    await recordAuditLog(
      actor,
      'contact_update',
      'contact',
      `Atualizou atendimento do contato (${patch.status})`,
      contactId,
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteContactAdmin(contactId: string, actor: User): Promise<void> {
  const path = `contacts/${contactId}`;
  try {
    await deleteDoc(doc(db, 'contacts', contactId));
    await recordAuditLog(
      actor,
      'contact_delete',
      'contact',
      'Removeu registro de contato',
      contactId,
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveSiteSettingsAdmin(
  settings: SiteSettings,
  actor: User,
): Promise<void> {
  const path = 'site_settings/main';
  try {
    await setDoc(doc(db, 'site_settings', 'main'), {
      brandName: settings.brandName.trim().slice(0, 80),
      logoUrl: settings.logoUrl.trim().slice(0, 500),
      qrCodeUrl: settings.qrCodeUrl.trim().slice(0, 500),
      phoneDisplay: settings.phoneDisplay.trim().slice(0, 30),
      whatsappNumber: settings.whatsappNumber.replace(/\D/g, '').slice(0, 20),
      email: settings.email.trim().slice(0, 120),
      addressLine1: settings.addressLine1.trim().slice(0, 160),
      addressLine2: settings.addressLine2.trim().slice(0, 160),
      aboutText: settings.aboutText.trim().slice(0, 2000),
      aboutSecondaryText: settings.aboutSecondaryText.trim().slice(0, 2000),
      facebookUrl: settings.facebookUrl.trim().slice(0, 300),
      instagramUrl: settings.instagramUrl.trim().slice(0, 300),
      catalogInitialized: Boolean(settings.catalogInitialized),
      updatedAt: serverTimestamp(),
    });
    await recordAuditLog(
      actor,
      'settings_update',
      'settings',
      'Atualizou configurações institucionais do site',
      'main',
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function getCloudinarySettingsAdmin(): Promise<CloudinarySettings | null> {
  const path = 'site_settings/cloudinary';
  try {
    const snap = await getDoc(doc(db, 'site_settings', 'cloudinary'));
    if (!snap.exists()) return null;
    const data = snap.data() as Record<string, unknown>;
    return {
      cloudName: String(data.cloudName ?? '').trim(),
      uploadPreset: String(data.uploadPreset ?? '').trim(),
      folder: typeof data.folder === 'string' && data.folder.trim() ? data.folder.trim() : 'millioli-imoveis',
      updatedAt: toIsoString(data.updatedAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveCloudinarySettingsAdmin(
  config: CloudinarySettings,
  actor: User,
): Promise<void> {
  const path = 'site_settings/cloudinary';
  const cloudName = config.cloudName.trim();
  const uploadPreset = config.uploadPreset.trim();
  const folder = (config.folder ?? '').trim().replace(/^\/+|\/+$/g, '');

  try {
    await setDoc(doc(db, 'site_settings', 'cloudinary'), {
      cloudName: cloudName.slice(0, 100),
      uploadPreset: uploadPreset.slice(0, 120),
      folder: folder.slice(0, 120),
      updatedAt: serverTimestamp(),
    });
    await recordAuditLog(
      actor,
      'settings_cloudinary_update',
      'settings',
      `Atualizou integração de imagens no Cloudinary (${cloudName})`,
      'cloudinary',
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeAuditLogsAdmin(
  onData: (logs: AuditLogEntry[]) => void,
): () => void {
  const q = query(collection(db, 'audit_logs'), orderBy('createdAt', 'desc'), limit(40));
  return onSnapshot(
    q,
    (snapshot) => {
      onData(
        snapshot.docs.map((d) => {
          const data = d.data() as Record<string, unknown>;
          return {
            id: d.id,
            actorUid: String(data.actorUid ?? ''),
            actorEmail: String(data.actorEmail ?? ''),
            action: String(data.action ?? ''),
            entityType: (data.entityType as AuditLogEntry['entityType']) ?? 'property',
            entityId: typeof data.entityId === 'string' ? data.entityId : undefined,
            summary: String(data.summary ?? ''),
            createdAt: toIsoString(data.createdAt),
          };
        }),
      );
    },
    () => {
      onData([]);
    },
  );
}

function matchesPriceRange(price: number, range?: PriceRangeKey): boolean {
  if (!range || range === 'all') return true;
  switch (range) {
    case 'venda_up_to_500k':
      return price <= 500000;
    case 'venda_500k_1m':
      return price > 500000 && price <= 1000000;
    case 'venda_above_1m':
      return price > 1000000;
    case 'aluguel_up_to_2500':
      return price <= 2500;
    case 'aluguel_2500_4000':
      return price > 2500 && price <= 4000;
    case 'aluguel_above_4000':
      return price > 4000;
    default:
      return true;
  }
}

export function filterAndSortPublicProperties(
  properties: Property[],
  filters: PropertyFilters,
  sort: SortOption = 'relevancia',
): Property[] {
  const queryText = filters.searchQuery?.trim().toLowerCase() ?? '';

  const filtered = properties.filter((property) => {
    if (property.publishedStatus !== 'publicado' || property.status !== 'disponivel') {
      return false;
    }
    if (filters.purpose && filters.purpose !== 'all' && property.purpose !== filters.purpose) {
      return false;
    }
    if (filters.type && filters.type !== 'all' && property.type !== filters.type) {
      return false;
    }
    if (filters.city && filters.city !== 'all' && property.city !== filters.city) {
      return false;
    }
    if (
      filters.neighborhood &&
      filters.neighborhood !== 'all' &&
      property.neighborhood !== filters.neighborhood
    ) {
      return false;
    }
    if (!matchesPriceRange(property.price, filters.priceRange)) {
      return false;
    }
    if (filters.minBedrooms && filters.minBedrooms > 0 && property.bedrooms < filters.minBedrooms) {
      return false;
    }
    if (queryText) {
      const haystack = [
        property.title,
        property.code,
        property.city,
        property.neighborhood,
        property.type,
        property.shortSummary,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(queryText)) {
        return false;
      }
    }
    return true;
  });

  const sorted = [...filtered];
  switch (sort) {
    case 'menor_preco':
      sorted.sort((a, b) => a.price - b.price);
      break;
    case 'maior_preco':
      sorted.sort((a, b) => b.price - a.price);
      break;
    case 'maior_area':
      sorted.sort((a, b) => b.areaSqm - a.areaSqm);
      break;
    case 'relevancia':
    default:
      sorted.sort((a, b) => {
        if (a.featured !== b.featured) return a.featured ? -1 : 1;
        if (a.featured && b.featured && a.featuredOrder !== b.featuredOrder) {
          return a.featuredOrder - b.featuredOrder;
        }
        return b.updatedAt.localeCompare(a.updatedAt);
      });
      break;
  }
  return sorted;
}
