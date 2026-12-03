/**
 * MKN Firestore Security Rules Verification Specification
 * Covers all 12 adversarial payloads defined in security_spec.md.
 */

export interface DirtyDozenCase {
  id: string;
  description: string;
  collectionPath: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  auth: { uid?: string; email?: string; email_verified?: boolean } | null;
  payload?: Record<string, unknown>;
  expectedOutcome: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_CASES: DirtyDozenCase[] = [
  {
    id: 'DD-01',
    description: 'Unauthenticated project creation must be rejected',
    collectionPath: '/projects/p_unauth',
    operation: 'create',
    auth: null,
    payload: { title: 'Unauthorized', status: 'published' },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-02',
    description: 'Non-admin user cannot create portfolio projects',
    collectionPath: '/projects/p_nonadmin',
    operation: 'create',
    auth: { uid: 'user_123', email: 'visitor@example.com', email_verified: true },
    payload: { title: 'Spoofed', status: 'published' },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-03',
    description: 'Unverified email matching admin address must be rejected',
    collectionPath: '/projects/p_unverified',
    operation: 'create',
    auth: { uid: 'spoof_uid', email: 'mnkomal4@gmail.com', email_verified: false },
    payload: { title: 'Unverified Spoof', status: 'published' },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-04',
    description: 'Shadow/ghost field on project create rejected by hasOnly()',
    collectionPath: '/projects/p_shadow',
    operation: 'create',
    auth: { uid: 'admin_1', email: 'mnkomal27@gmail.com', email_verified: true },
    payload: { title: 'Shadow', ghostField: true },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-05',
    description: 'Unfiltered public list query on /projects (exposes drafts) must fail',
    collectionPath: '/projects',
    operation: 'list',
    auth: null,
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-06',
    description: 'Public read/list on /enquiries PII must fail',
    collectionPath: '/enquiries',
    operation: 'list',
    auth: { uid: 'visitor_1', email: 'visitor@example.com', email_verified: true },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-07',
    description: 'Enquiry creation with non-new initial status must fail',
    collectionPath: '/enquiries/enq_spoof',
    operation: 'create',
    auth: null,
    payload: { fullName: 'Visitor', status: 'contacted' },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-08',
    description: 'Forged client timestamp != request.time must fail',
    collectionPath: '/enquiries/enq_time',
    operation: 'create',
    auth: null,
    payload: { fullName: 'Visitor', status: 'new', createdAt: '2020-01-01T00:00:00Z' },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-09',
    description: 'Admin update mutating immutable authorUid/createdAt must fail',
    collectionPath: '/projects/mkn-traders',
    operation: 'update',
    auth: { uid: 'admin_1', email: 'mnkomal27@gmail.com', email_verified: true },
    payload: { authorUid: 'other_uid' },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-10',
    description: 'Oversized string exceeding schema maxLength must fail',
    collectionPath: '/enquiries/enq_big',
    operation: 'create',
    auth: null,
    payload: { fullName: 'A'.repeat(200), status: 'new' },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-11',
    description: 'Invalid document ID characters must be rejected by isValidId',
    collectionPath: '/enquiries/bad$id..hack',
    operation: 'create',
    auth: null,
    payload: { fullName: 'Visitor', status: 'new' },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-12',
    description: 'Self-escalation into /admins collection must be rejected',
    collectionPath: '/admins/attacker_uid',
    operation: 'create',
    auth: { uid: 'attacker_uid', email: 'attacker@example.com', email_verified: true },
    payload: { email: 'attacker@example.com', role: 'admin' },
    expectedOutcome: 'PERMISSION_DENIED',
  },
];
