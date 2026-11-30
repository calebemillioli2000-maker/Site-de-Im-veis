# Security Specification — Millioli Imóveis Admin

## 1. Data Invariants
1. **Admin-Only Catalog Mutations**: Only authenticated, verified administrators (`isAdmin()`) may create, update, or delete documents in `/properties/{propertyId}`, `/site_settings/{settingId}`, `/admins/{adminId}`, or `/audit_logs/{logId}`.
2. **Public Catalog Visibility Boundary**: Unauthenticated visitors may ONLY read (`get` / `list`) properties where `publishedStatus == 'publicado' && status == 'disponivel'`. Drafts (`rascunho`), inactive (`inativo`), sold (`vendido`), and rented (`alugado`) properties are denied to public readers.
3. **Contact PII Isolation**: Any visitor may submit a new contact in `/contacts/{contactId}` strictly with `status == 'novo'`, `internalNotes == ''`, `emailNotified == false`, `notificationStatus == 'pending'`, `contactDate`, `contactTime`, and server timestamp `request.time`. Public visitors can NEVER `get`, `list`, `update`, or `delete` `/contacts/{contactId}`.
4. **No Self-Promoted Admin**: Visitors can NEVER create or modify `/admins/{uid}` documents to grant themselves administrative access.
5. **No Seasonal Rentals**: `purpose` in `/properties` is strictly enumerated to `['venda', 'aluguel']`.
6. **Temporal & Key Integrity**: Every create/update strictly validates `request.time` on `createdAt`/`updatedAt`, checks allowed/required keys via `hasAll` / `hasOnly` / `affectedKeys().hasOnly()`, and enforces `.size()` limits on all strings and arrays.
7. **Admin-Only Image Storage Config (`site_settings/cloudinary`)**: Public visitors can read only `/site_settings/main`. The Cloudinary upload preset configuration (`/site_settings/cloudinary`) is strictly readable and writable by verified administrators (`isAdmin()`), while property images are hosted externally via Cloudinary HTTPS URLs.

## 2. "Dirty Dozen" Attack Payloads
1. **Unauthenticated property creation** -> `PERMISSION_DENIED`
2. **Public read of draft or sold property** -> `PERMISSION_DENIED`
3. **Public list of all properties without published+disponivel filter** -> `PERMISSION_DENIED`
4. **Public read (`get` or `list`) of `/contacts`** -> `PERMISSION_DENIED`
5. **Contact creation with pre-filled `internalNotes` or non-`'novo'` status** -> `PERMISSION_DENIED`
6. **Self-registration into `/admins/{uid}` by non-admin user** -> `PERMISSION_DENIED`
7. **Shadow update injecting unknown field `isVerified: true` into `/properties`** -> `PERMISSION_DENIED`
8. **Invalid `purpose: 'temporada'` in `/properties`** -> `PERMISSION_DENIED`
9. **Spoofed email without `email_verified == true`** -> `PERMISSION_DENIED`
10. **Document ID poisoning (>128 chars or invalid characters)** -> `PERMISSION_DENIED`
11. **Oversized string (>5000 chars description) or array (>20 photos)** -> `PERMISSION_DENIED`
12. **Mutation of immutable `createdAt` or `createdBy` during property update** -> `PERMISSION_DENIED`
