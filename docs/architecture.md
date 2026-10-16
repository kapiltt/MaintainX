# MaintainX — Phase 1 Architecture

## High-Level System Architecture

MaintainX is structured as an API-first monorepo with strict separation between the Rails 8 API backend and the React TypeScript frontend.

```text
React SPA (Vite + TS + Tailwind)
   │  HTTPS / JSON + Authorization: Bearer <access_token>
   │  Credentials: HttpOnly Refresh Cookie (/api/v1/auth)
   ▼
Rails 8 API (/api/v1/*)
   ├── Rack::Cors (Origin allowlist + credentials)
   ├── Rack::Attack (Rate limiting on auth & refresh endpoints)
   ├── Controllers (Thin HTTP boundary)
   ├── Services (Business logic + DB transactions)
   ├── Pundit Policies (Multi-tenant RBAC + IDOR protection)
   ├── Serializers (Explicit JSON projection; never expose secrets)
   └── Sidekiq + Redis (Background jobs + JWT JTI denylist)
   │
   ▼
PostgreSQL 16 (Users, Organizations, Memberships, Buildings, Units, Expenses, Allocations, Invoices, Payments, MaintenanceRequests, Notifications)
```

## Multi-Tenancy & Isolation Strategy

- **Membership-Scoped Access**: Every organization-scoped endpoint (`GET/PATCH /api/v1/organizations/:id`, `GET/POST/PATCH /api/v1/organizations/:id/members`) authorizes the authenticated `User` against the target `Organization` via Pundit (`OrganizationPolicy`, `OrganizationMembershipPolicy`).
- **IDOR Prevention**:
  - `GET /api/v1/organizations` uses `OrganizationPolicy::Scope` to return only organizations where the user holds an `active` membership (unless `super_admin`).
  - Membership updates (`/organizations/:organization_id/members/:membership_id`) query `@organization.organization_memberships.find(params[:membership_id])`, preventing cross-organization membership manipulation.
- **Super Admin Separation**: `super_admin` is a boolean platform-level attribute on `users`, completely separate from `organization_memberships.role`.

## Access-Token & Refresh-Token Security Strategy

- **Access Tokens (JWT HS256)**:
  - Short-lived (`15 minutes` default, configurable via `JWT_ACCESS_TTL_MINUTES`).
  - Stored **only in memory** on the React client (`tokenStore.ts`) — never in `localStorage` or `sessionStorage`, mitigating XSS token exfiltration.
  - Sent via `Authorization: Bearer <token>`.
  - Includes a `jti` (UUID) claim; on logout, the `jti` is written to a Redis denylist (`Authentication::TokenDenylist`) for the remainder of its TTL.
- **Refresh Tokens**:
  - Cryptographically random opaque tokens (`SecureRandom.urlsafe_base64(48)`), valid for `7 days` (`JWT_REFRESH_TTL_DAYS`).
  - **Never stored in plaintext**: PostgreSQL stores only the `SHA-256` hex digest (`token_digest`) in `refresh_tokens`.
  - Delivered to browsers via an `HttpOnly`, `SameSite=Lax`, `Secure` (in production), path-scoped (`/api/v1/auth`) cookie.
  - **Rotation & Reuse Detection**: Every `/api/v1/auth/refresh` call revokes the presented token and issues a new one in the same `family_id`. If an already-revoked token is replayed, the entire token family is immediately revoked.
