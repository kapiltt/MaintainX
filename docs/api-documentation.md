# MaintainX — Phase 1 API Documentation (`/api/v1`)

## Base URL
- Local development: `http://localhost:3000/api/v1`

## Standardized Response Format

### Success
```json
{
  "success": true,
  "data": { ... }
}
```

### Error
```json
{
  "success": false,
  "error": {
    "code": "validation_error",
    "message": "Human-readable summary",
    "details": { "email": ["has already been taken"] }
  }
}
```

## Authentication & Token Lifecycle

- **Access Token**: JWT (`HS256`), expires in **15 minutes** (`JWT_ACCESS_TTL_MINUTES`). Sent in `Authorization: Bearer <token>`.
- **Refresh Token**: Opaque 48-byte URL-safe token, expires in **7 days** (`JWT_REFRESH_TTL_DAYS`). Stored in an `HttpOnly`, `SameSite=Lax`, `Secure` (production) cookie scoped to `/api/v1/auth`.
- **Rotation**: `POST /api/v1/auth/refresh` revokes the current refresh token and issues a new one. Replaying a revoked refresh token revokes the entire token family.
- **Logout**: `DELETE /api/v1/auth/logout` revokes the refresh token in PostgreSQL and blacklists the access token `jti` in Redis until its expiration.
- **Rate Limiting**: `Rack::Attack` throttles `/auth/login`, `/auth/register`, and `/auth/refresh` returning `429 Too Many Requests` (`code: "rate_limited"`).

## Endpoints

### Authentication
| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/api/v1/auth/register` | Public | Register a new user, return access token, set refresh cookie |
| `POST` | `/api/v1/auth/login` | Public | Authenticate user, return access token, set refresh cookie |
| `POST` | `/api/v1/auth/refresh` | Refresh Cookie | Rotate refresh token and return new access token |
| `DELETE` | `/api/v1/auth/logout` | Optional Bearer + Cookie | Revoke refresh token and denylist access token |
| `GET` | `/api/v1/auth/me` | Bearer | Get current user profile and active organization memberships |

### Organizations & Memberships
| Method | Path | Auth & Role | Description |
| --- | --- | --- | --- |
| `GET` | `/api/v1/organizations` | Bearer (any active user) | List organizations user belongs to |
| `POST` | `/api/v1/organizations` | Bearer (any active user) | Create organization (creator becomes `building_admin`) |
| `GET` | `/api/v1/organizations/:id` | Bearer (active member) | Get organization details |
| `PATCH` | `/api/v1/organizations/:id` | Bearer (`building_admin` / `super_admin`) | Update organization profile |
| `GET` | `/api/v1/organizations/:id/members` | Bearer (`building_admin`, `treasurer`, `owner`, `viewer`) | List organization members |
| `POST` | `/api/v1/organizations/:id/members` | Bearer (`building_admin` / `super_admin`) | Add user to organization with role |
| `PATCH` | `/api/v1/organizations/:id/members/:membership_id` | Bearer (`building_admin` / `super_admin`) | Update member role or status |

### Health
| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/v1/health` | Public | Database & Redis connectivity check |

### Phase 2 — Buildings, Structure, Units & Building Roles
| Method | Path | Auth & Role | Description |
| --- | --- | --- | --- |
| `GET` | `/api/v1/organizations/:organization_id/buildings` | Active org member | List buildings in organization |
| `POST` | `/api/v1/organizations/:organization_id/buildings` | `building_admin` / `super_admin` | Create building |
| `GET` | `/api/v1/organizations/:organization_id/buildings/:id` | Active org/building member | Get building details & effective role |
| `PATCH` | `/api/v1/organizations/:organization_id/buildings/:id` | Building `building_admin` / `super_admin` | Update building |
| `GET` | `/api/v1/organizations/:organization_id/buildings/:building_id/structure` | Active org/building member | Get regions, wings, and floors |
| `POST/DELETE` | `/api/v1/organizations/:organization_id/buildings/:building_id/{regions,wings,floors}` | Building `building_admin` | Manage regions, wings, and floors |
| `GET` | `/api/v1/organizations/:organization_id/buildings/:building_id/units` | Active org/building member | List/filter units (`unit_type`, `floor_id`, `wing_id`, `region_id`) |
| `POST/PATCH/DELETE` | `/api/v1/organizations/:organization_id/buildings/:building_id/units` | Building `building_admin` | Create, update, or delete units & recalculate area |
| `GET/POST` | `/api/v1/organizations/:organization_id/buildings/:building_id/members` | Building `building_admin` (POST) | List or assign building-specific role overrides |

### Phase 3 — Expense Management & Allocation Engine
| Method | Path | Auth & Role | Description |
| --- | --- | --- | --- |
| `GET/POST` | `/api/v1/organizations/:organization_id/expense_categories` | `building_admin` / `treasurer` (POST) | List or create expense categories |
| `GET` | `/api/v1/organizations/:organization_id/buildings/:building_id/expenses` | `building_admin`, `treasurer`, `owner`, `viewer` | List building expenses |
| `POST` | `/api/v1/organizations/:organization_id/buildings/:building_id/expenses` | `building_admin` / `treasurer` | Create draft expense |
| `GET` | `/api/v1/organizations/:organization_id/buildings/:building_id/expenses/:id` | `building_admin`, `treasurer`, `owner`, `viewer` | Get expense details & allocation snapshot |
| `PATCH` | `/api/v1/organizations/:organization_id/buildings/:building_id/expenses/:id` | `building_admin` / `treasurer` | Update draft expense (blocked once published) |
| `POST` | `/api/v1/organizations/:organization_id/buildings/:building_id/expenses/preview` | `building_admin` / `treasurer` | Preview unit-level allocation & exclusions without saving |
| `POST` | `/api/v1/organizations/:organization_id/buildings/:building_id/expenses/:id/publish` | `building_admin` / `treasurer` | Lock & persist immutable reconciled allocation snapshot |

### Phase 4 — Billing & Payment Management
| Method | Path | Auth & Role | Description |
| --- | --- | --- | --- |
| `GET` | `/api/v1/organizations/:organization_id/buildings/:building_id/invoices` | Building member (owners/tenants scoped to their units) | List invoices (`status`, `billing_type` filters) |
| `POST` | `/api/v1/organizations/:organization_id/buildings/:building_id/invoices` | `building_admin` / `treasurer` | Create monthly or one-time invoice |
| `POST` | `/api/v1/organizations/:organization_id/buildings/:building_id/invoices/generate_from_expense` | `building_admin` / `treasurer` | Generate unit invoices from a published expense |
| `GET` | `/api/v1/organizations/:organization_id/buildings/:building_id/invoices/:id` | Authorized unit/building member | Get invoice with line items and payments |
| `GET` | `/api/v1/organizations/:organization_id/buildings/:building_id/payments` | Building member (scoped) | List payments |
| `POST` | `/api/v1/organizations/:organization_id/buildings/:building_id/invoices/:id/void` | `building_admin`, `treasurer` | Void an invoice with no pending/verified payments |
| `POST` | `/api/v1/organizations/:organization_id/buildings/:building_id/invoices/:invoice_id/payments` | `building_admin`, `treasurer`, unit `owner`/`tenant` | Submit full or partial payment (`cash`, `upi`, `bank_transfer`, `online_gateway`) |
| `POST` | `/api/v1/organizations/:organization_id/buildings/:building_id/payments/:id/verify` | `building_admin` / `treasurer` | Verify pending payment & update invoice balance |
| `POST` | `/api/v1/organizations/:organization_id/buildings/:building_id/payments/:id/reject` | `building_admin` / `treasurer` | Reject pending payment with reason |
| `POST` | `/api/v1/organizations/:organization_id/buildings/:building_id/payments/:id/reverse` | `building_admin` / `treasurer` | Reverse verified payment with reason & restore balance |

### Phase 5 — Reports, Maintenance Work Orders & Notifications
| Method | Path | Auth & Role | Description |
| --- | --- | --- | --- |
| `GET` | `/api/v1/organizations/:organization_id/buildings/:building_id/reports/financial_summary` | `building_admin`, `treasurer`, `viewer` | Building financial & operational summary |
| `GET/POST` | `/api/v1/organizations/:organization_id/buildings/:building_id/maintenance_requests` | Building member (`owner`/`tenant` scoped) | List or submit maintenance requests |
| `PATCH` | `/api/v1/organizations/:organization_id/buildings/:building_id/maintenance_requests/:id` | `building_admin`, `maintenance_staff` | Update work order status, cost, or notes |
| `POST` | `/api/v1/organizations/:organization_id/buildings/:building_id/maintenance_requests/:id/assign` | `building_admin` | Assign work order to staff & notify |
| `GET` | `/api/v1/organizations/:organization_id/notifications` | Active org member | List current user's notifications |
| `PATCH` | `/api/v1/organizations/:organization_id/notifications/:id/mark_read` | Notification owner | Mark notification as read |
