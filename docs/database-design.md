# MaintainX — Phase 1 Database Design

## Entity-Relationship Overview

```text
users ──< organization_memberships >── organizations
  │
  └──< refresh_tokens
```

## Tables

### `users`
| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | `bigint` | PK | |
| `first_name` | `string` | `NOT NULL` | |
| `last_name` | `string` | `NOT NULL` | |
| `email` | `string` | `NOT NULL`, `UNIQUE` | Normalized lowercase |
| `encrypted_password` | `string` | `NOT NULL` | Devise bcrypt hash |
| `active` | `boolean` | `NOT NULL`, `default: true`, indexed | Soft deactivation flag |
| `super_admin` | `boolean` | `NOT NULL`, `default: false` | Platform-level permission |
| `reset_password_token` | `string` | `UNIQUE` | Devise recoverable |
| `reset_password_sent_at` | `datetime` | | |
| `remember_created_at` | `datetime` | | |
| `created_at` / `updated_at` | `datetime` | `NOT NULL` | |

### `organizations`
| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | `bigint` | PK | |
| `name` | `string` | `NOT NULL` | |
| `slug` | `string` | `NOT NULL`, `UNIQUE` | URL-safe lowercase slug |
| `status` | `string` | `NOT NULL`, `default: 'active'`, indexed | `active`, `suspended`, `archived` |
| `created_at` / `updated_at` | `datetime` | `NOT NULL` | |

### `organization_memberships`
| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | `bigint` | PK | |
| `user_id` | `bigint` | `NOT NULL`, FK -> `users.id` (`ON DELETE CASCADE`) | |
| `organization_id` | `bigint` | `NOT NULL`, FK -> `organizations.id` (`ON DELETE CASCADE`) | |
| `role` | `string` | `NOT NULL` | `building_admin`, `treasurer`, `owner`, `tenant`, `viewer`, `maintenance_staff` |
| `status` | `string` | `NOT NULL`, `default: 'active'`, indexed | `active`, `invited`, `suspended` |
| `joined_at` | `datetime` | | |
| `created_at` / `updated_at` | `datetime` | `NOT NULL` | |

**Indexes:**
- Unique composite index on `(user_id, organization_id)` prevents duplicate memberships.
- Composite index on `(organization_id, role)`.

### `refresh_tokens`
| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | `bigint` | PK | |
| `user_id` | `bigint` | `NOT NULL`, FK -> `users.id` (`ON DELETE CASCADE`) | |
| `token_digest` | `string` | `NOT NULL`, `UNIQUE` | SHA-256 hex digest of raw token |
| `family_id` | `string` | `NOT NULL`, indexed | Token rotation family identifier |
| `expires_at` | `datetime` | `NOT NULL`, indexed | |
| `revoked_at` | `datetime` | | Set on rotation or logout |
| `replaced_by_token_digest` | `string` | | Audit link to rotated token |
| `user_agent` | `string` | | Client metadata |
| `ip_address` | `string` | | Client IP |
| `created_at` / `updated_at` | `datetime` | `NOT NULL` | |

## Phase 2 Tables (Buildings, Structure, Units & Building Roles)

### `buildings`
- `organization_id` (FK -> `organizations.id`), `name`, `code` (unique per `organization_id`), `building_type` (`residential`, `commercial`, `mixed_use`, `industrial`), `status`, `total_area_sqft` (`decimal(12,2)`).

### `regions` & `wings`
- `organization_id` (FK), `building_id` (FK), `name`, `code` (unique per `building_id`).

### `floors`
- `organization_id` (FK), `building_id` (FK), `wing_id` (nullable FK), `name`, `floor_number` (unique per `(building_id, wing_id)` via partial unique indexes).

### `units`
- `organization_id` (FK), `building_id` (FK), `floor_id` (nullable FK), `wing_id` (nullable FK), `region_id` (nullable FK), `owner_user_id` (nullable FK -> `users.id`), `tenant_user_id` (nullable FK -> `users.id`).
- `unit_number` (unique per `building_id`), `unit_type` (`apartment`, `office`, `hall`, `parking`, `common_facility`), `area_sqft` (`decimal(10,2)`), `occupancy_status`, `billable`.

### `building_memberships`
- `organization_id` (FK), `building_id` (FK), `user_id` (FK), `role`, `status`.
- Unique index on `(building_id, user_id)` allows per-building role overrides.

## Phase 3 Tables (Expenses & Allocation Engine)

### `expense_categories`
- `organization_id` (FK -> `organizations.id`), `name`, `code` (unique per `organization_id`), `description`, `active`.

### `expenses`
- `organization_id` (FK), `building_id` (FK), `expense_category_id` (FK), `created_by_user_id` (FK -> `users.id`), `published_by_user_id` (nullable FK).
- `title`, `description`, `amount` (`decimal(12,2)`, check constraint `amount > 0`), `currency`, `expense_date`, `allocation_method` (`equal`, `area_based`, `floor_based`, `region_based`, `selected_units`, `custom_percentage`, `usage_based`), `allocation_config` (`jsonb`), `receipt_url`, `receipt_reference`, `status` (`draft`, `published`, `cancelled`), `published_at`.

### `expense_allocations`
- `organization_id` (FK), `expense_id` (FK), `unit_id` (FK).
- `included` (`boolean`), `exclusion_reason` (`string`, required when `included = false`), `allocation_basis_value` (`decimal(12,4)`), `share_percentage` (`decimal(7,4)`), `amount` (`decimal(12,2)`, check constraint `amount >= 0`).
- Unique index on `(expense_id, unit_id)`. Immutable snapshot once parent expense is `published`.

## Phase 4 Tables (Billing & Payments)

### `invoices`
- `organization_id` (FK), `building_id` (FK), `unit_id` (FK), `expense_id` (nullable FK -> `expenses.id`), `created_by_user_id` (FK -> `users.id`).
- `invoice_number` (unique per `organization_id`), `billing_type` (`monthly`, `one_time`), `billing_period` (`YYYY-MM`), `total_amount` / `paid_amount` / `balance_due` (`decimal(12,2)`), `status` (`unpaid`, `partially_paid`, `paid`, `overdue`, `void`), `issued_on`, `due_on`.
- Partial unique indexes prevent duplicate `monthly` invoices per `(building_id, unit_id, billing_period)` and duplicate expense-based invoices per `(expense_id, unit_id)`.

### `invoice_line_items`
- `invoice_id` (FK), `expense_allocation_id` (nullable FK), `description`, `amount` (`decimal(12,2)`).

### `payments`
- `organization_id` (FK), `building_id` (FK), `invoice_id` (FK), `submitted_by_user_id` (FK), `verified_by_user_id` (nullable FK), `reversed_by_user_id` (nullable FK).
- `amount` (`decimal(12,2) > 0`), `payment_method` (`cash`, `upi`, `bank_transfer`, `online_gateway`), `status` (`pending`, `verified`, `rejected`, `reversed`), `reference_number`, `paid_on`, `rejection_reason`, `reversal_reason`.
- Verified and reversed payments cannot be deleted; corrections use transactional reversals.

## Phase 5 Tables (Work Orders, Notifications & Audit Logs)

### `maintenance_requests`
- `organization_id` (FK), `building_id` (FK), `unit_id` (nullable FK), `reported_by_user_id` (FK), `assigned_to_user_id` (nullable FK).
- `ticket_number` (unique per `organization_id`), `title`, `description`, `category`, `priority` (`low`, `medium`, `high`, `urgent`), `status` (`open`, `assigned`, `in_progress`, `resolved`, `closed`, `cancelled`), `estimated_cost` (`decimal(12,2)`), `actual_cost` (`decimal(12,2)`), `resolution_notes`, `resolved_at`.

### `notifications`
- `organization_id` (FK), `user_id` (FK), `title`, `body`, `notification_type`, `read_at`, `metadata` (`jsonb`).

### `audit_logs`
- `organization_id` (FK), `building_id` (nullable FK), `actor_user_id` (nullable FK), `action`, `auditable_type`, `auditable_id`, `metadata` (`jsonb`), `created_at`.
- Immutable append-only compliance trail (updates and deletes raise `ActiveRecord::ReadOnlyRecord`).
