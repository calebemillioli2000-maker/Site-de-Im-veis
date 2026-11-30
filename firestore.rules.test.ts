/**
 * Security assertions suite documenting the 12 adversarial payloads
 * verified against firestore.rules for Millioli Imóveis Admin.
 */
export interface RuleTestCase {
  id: string;
  description: string;
  collection: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  expected: 'PERMISSION_DENIED' | 'ALLOWED';
}

export const DIRTY_DOZEN_CASES: RuleTestCase[] = [
  {
    id: 'DD-01',
    description: 'Unauthenticated user attempts to create a property',
    collection: 'properties',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-02',
    description: 'Unauthenticated user attempts to read a draft or sold property',
    collection: 'properties',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-03',
    description: 'Unauthenticated user queries properties without publishedStatus == publicado and status == disponivel',
    collection: 'properties',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-04',
    description: 'Unauthenticated or non-admin user attempts to read/list contacts PII',
    collection: 'contacts',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-05',
    description: 'Public visitor attempts to submit contact with status != novo or non-empty internalNotes',
    collection: 'contacts',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-06',
    description: 'Non-admin authenticated user attempts to write to /admins/{uid}',
    collection: 'admins',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-07',
    description: 'Shadow update injecting unallowlisted key on property update',
    collection: 'properties',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-08',
    description: 'Admin payload attempting invalid purpose "temporada"',
    collection: 'properties',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-09',
    description: 'Unverified email token matching bootstrap admin email',
    collection: 'site_settings',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-10',
    description: 'Path variable ID poisoning with invalid characters or >128 chars',
    collection: 'properties',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-11',
    description: 'Oversized description string (>5000 chars) or photos array (>20 items)',
    collection: 'properties',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-12',
    description: 'Mutating immutable createdAt or createdBy on property update',
    collection: 'properties',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
  },
];
