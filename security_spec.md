# Security Specification — Accidenti ai denti

## 1. Data Invariants
1. Every document lives under `/users/{userId}/...` and belongs strictly to `userId`.
2. Only an authenticated user with `request.auth.uid == userId` and `request.auth.token.email_verified == true` may read or write any document under their path.
3. No unauthenticated access or cross-user access is permitted anywhere; default-deny catch-all closes all other paths.
4. `ownerId` must equal `request.auth.uid` on `create` and remain strictly immutable on `update`.
5. `createdAt` must equal `request.time` on `create` and remain strictly immutable on `update`.
6. `updatedAt` must equal `request.time` on both `create` and `update`.
7. Document IDs must match `^[a-zA-Z0-9_\-]+$` and be ≤ 128 characters.
8. Every string field enforces strict `.size()` bounds matching `firebase-blueprint.json`.
9. Every `create` enforces `hasAll` + `hasOnly` (no shadow/ghost fields); every `update` uses `affectedKeys().hasOnly(...)` wrapped by `isValid[Entity](incoming())`.
10. `CVVersion.kind` must be strictly `'vecchio'` or `'nuovo'`.

## 2. Dirty Dozen Attack Payloads (All Must Return `PERMISSION_DENIED`)
1. **Unauthenticated read** on `/users/u1/recipes/1001` (no `auth`).
2. **Cross-user get** as `u2` reading `/users/u1/recipes/1001`.
3. **Cross-user list** as `u2` listing `/users/u1/notes`.
4. **Unverified email write** as `u1` with `email_verified: false` creating `/users/u1/notes/1`.
5. **Owner spoofing** as `u1` creating `/users/u1/recipes/1` with `ownerId: "u2"`.
6. **Shadow/ghost field on create** as `u1` creating `/users/u1/notes/2` with extra `isAdmin: true`.
7. **Shadow/ghost field on update** as `u1` updating `/users/u1/notes/2` with extra `role: "admin"`.
8. **Immutable `createdAt` tamper** as `u1` updating `/users/u1/cv/current` with a forged `createdAt`.
9. **Client-forged `updatedAt` timestamp** as `u1` creating `/users/u1/recipes/2` with `updatedAt: "2020-01-01"`.
10. **ID poisoning** as `u1` creating `/users/u1/recipes/bad id!@#` with invalid characters.
11. **Value poisoning / oversized string** as `u1` creating `/users/u1/notes/3` with `title` of 500 chars (> 160).
12. **Invalid enum on CVVersion** as `u1` creating `/users/u1/cvVersions/1` with `kind: "admin"`.
