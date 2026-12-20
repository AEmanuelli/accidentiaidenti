/**
 * Dirty Dozen security assertion catalog for firestore.rules.
 * Run against the Firebase Local Emulator Suite when verifying rules locally:
 *   firebase emulators:exec --only firestore "npx tsx firestore.rules.test.ts"
 *
 * Each payload below must be rejected with PERMISSION_DENIED by firestore.rules.
 */
export const DIRTY_DOZEN_CASES = [
  { name: '1. Unauthenticated read', path: 'users/u1/recipes/1001', auth: null, op: 'get' },
  { name: '2. Cross-user get', path: 'users/u1/recipes/1001', auth: { uid: 'u2', email_verified: true }, op: 'get' },
  { name: '3. Cross-user list', path: 'users/u1/notes', auth: { uid: 'u2', email_verified: true }, op: 'list' },
  { name: '4. Unverified email write', path: 'users/u1/notes/1', auth: { uid: 'u1', email_verified: false }, op: 'create' },
  { name: '5. Owner spoofing', path: 'users/u1/recipes/1', auth: { uid: 'u1', email_verified: true }, op: 'create', payload: { ownerId: 'u2' } },
  { name: '6. Shadow field on create', path: 'users/u1/notes/2', auth: { uid: 'u1', email_verified: true }, op: 'create', payload: { isAdmin: true } },
  { name: '7. Shadow field on update', path: 'users/u1/notes/2', auth: { uid: 'u1', email_verified: true }, op: 'update', payload: { role: 'admin' } },
  { name: '8. Immutable createdAt tamper', path: 'users/u1/cv/current', auth: { uid: 'u1', email_verified: true }, op: 'update', payload: { createdAt: 'forged' } },
  { name: '9. Client-forged updatedAt', path: 'users/u1/recipes/2', auth: { uid: 'u1', email_verified: true }, op: 'create', payload: { updatedAt: '2020-01-01' } },
  { name: '10. ID poisoning', path: 'users/u1/recipes/bad id!@#', auth: { uid: 'u1', email_verified: true }, op: 'create' },
  { name: '11. Oversized title (>160)', path: 'users/u1/notes/3', auth: { uid: 'u1', email_verified: true }, op: 'create', payload: { title: 'a'.repeat(500) } },
  { name: '12. Invalid CVVersion kind', path: 'users/u1/cvVersions/1', auth: { uid: 'u1', email_verified: true }, op: 'create', payload: { kind: 'admin' } },
] as const;
