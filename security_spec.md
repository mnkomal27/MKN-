# MKN Security Specification & Payload-First TDD

## 1. Data Invariants
1. **Project Publication Integrity**: Public visitors may only read or list projects where `status == 'published'`. Draft projects (`status == 'draft'`) are strictly inaccessible to non-admin requests.
2. **Author & Timestamp Immutability**: On `/projects/{projectId}`, `authorUid` must match `request.auth.uid` on create, `createdAt` must equal `request.time` on create, and both `authorUid` and `createdAt` are immutable on update.
3. **Admin Authorization & Verification**: Administrative mutations across `/projects`, `/settings`, `/media`, `/enquiries`, and `/admins` require `request.auth != null`, `request.auth.token.email_verified == true`, and either an existing `/admins/{uid}` record or a verified bootstrapped admin email (`mnkomal27@gmail.com` or `mnkomal4@gmail.com`).
4. **Enquiry PII Isolation**: Client enquiries contain personal contact details (`email`, `phone`). Public visitors may create new enquiries only with `status == 'new'` and server-enforced `createdAt == request.time`, and may never read, list, update, or delete enquiries.
5. **Bounded Payload & Path Hardening**: Every document ID matches `^[a-zA-Z0-9_-]{1,128}$`, every string enforces explicit min/max length bounds, and every list (`galleryUrls`, `technologies`) is strictly capped.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Project Create**: `{ "title": "Hack", "status": "published" }` without auth -> `PERMISSION_DENIED`.
2. **Non-Admin Signed-In Project Create**: Signed in as `attacker@example.com` trying to create `/projects/hack1` -> `PERMISSION_DENIED`.
3. **Unverified Admin Email Spoof**: Signed in with `email: "mnkomal4@gmail.com"` and `email_verified: false` -> `PERMISSION_DENIED`.
4. **Shadow Field Injection on Project**: Admin create with extra key `{ ..., "isVerified": true }` -> `PERMISSION_DENIED` (`hasOnly` rejects).
5. **Public Draft Listing**: Unauthenticated `list` query on `/projects` without `where('status', '==', 'published')` -> `PERMISSION_DENIED`.
6. **Public Enquiry Read/Scrape**: Unauthenticated or non-admin `get` or `list` on `/enquiries` -> `PERMISSION_DENIED`.
7. **Enquiry Status Spoofing on Create**: Visitor creates `/enquiries/e1` with `status: "contacted"` instead of `"new"` -> `PERMISSION_DENIED`.
8. **Client Timestamp Forgery**: Creating `/enquiries/e2` or `/projects/p2` with backdated `createdAt` (`!= request.time`) -> `PERMISSION_DENIED`.
9. **Author UID Spoofing / Mutation**: Admin update attempting to alter `authorUid` or `createdAt` -> `PERMISSION_DENIED`.
10. **Denial-of-Wallet Oversized String**: Enquiry `description` exceeding 3000 characters or project `title` exceeding 120 characters -> `PERMISSION_DENIED`.
11. **Path ID Poisoning**: Document ID containing `../admin` or >128 chars -> `PERMISSION_DENIED` (`isValidId` rejects).
12. **Privilege Escalation via `/admins`**: Non-admin user attempting to write `/admins/{theirUid}` -> `PERMISSION_DENIED`.
