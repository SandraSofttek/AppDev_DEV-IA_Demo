# Phase 1 Research: Autenticación y Gestión de Tickets

**Researched:** 2026-04-07
**Status:** Complete

## Phase Context

This phase implements authentication, ticket management, and search. Key requirements:
- AUTH-01 to AUTH-06 (Authentication)
- TICK-01 to TICK-09 (Tickets)
- CMNT-01 to CMNT-04 (Comments)
- GTA-01 to GTA-08 (Agent ticket management)
- BUSQ-01 to BUSQ-05 (Search)

## Technology Stack

**Core Stack:**
- Next.js 14+ (App Router)
- shadcn/ui + Tailwind
- PocketBase 0.22+ (backend, auth, database)
- Zod (validation)
- Recharts (dashboard)

## Collection Schema (PocketBase)

### users Collection
Extend system auth collection:
- `role` (select): cliente, agente, supervisor
- `first_name` (text)
- `last_name` (text)
- `department` (relation to departments - nullable)
- `active` (bool, default true)

### tickets Collection
- `title` (text, max 200)
- `description` (editor)
- `ticket_number` (text, unique, auto-generated)
- `status` (select): nuevo, en_proceso, pendiente, resuelto, cerrado
- `priority` (select): baja, media, alta, critica
- `category` (select): hardware, software, red, otros
- `department` (relation to departments)
- `client` (relation to users, filter by role=cliente)
- `agent` (relation to users, filter by role=agente, nullable)
- `attachments` (file, max 3, mime: png,jpeg,pdf,zip, max 5MB each)
- `resolved_at` (date, nullable)

### comments Collection
- `ticket` (relation to tickets)
- `author` (relation to users)
- `content` (text)
- `es_interno` (bool, default false)
- `created` (date, auto)

### ticket_history Collection (audit log)
- `ticket` (relation to tickets)
- `user` (relation to users)
- `action` (text): estado_changed, assigned, priority_changed, etc.
- `old_value` (text, nullable)
- `new_value` (text)
- `created` (date, auto)

### departments Collection
- `name` (text)
- `description` (text)
- `contact_email` (email)
- `active` (bool, default true)

## Authentication Flow

1. **Register:** POST /api/auth/register
   - Validates with Zod: email, username, password (8+ chars, 1 upper, 1 lower, 1 number, 1 symbol)
   - Creates user with role=cliente
   - Returns JWT in httpOnly cookie

2. **Login:** POST /api/auth/login
   - Validates credentials against users collection
   - Returns JWT in httpOnly cookie (15-min access token)

3. **Password Recovery:** POST /api/auth/recover
   - Sends reset email with token
   - Token valid for 1 hour

4. **Session Maintenance:**
   - Access token: 15 min expiry
   - Refresh token: 7 days (stored in httpOnly cookie)
   - Use @pocketbase/cookies for proper SameSite attributes

## API Rules

### users Collection
- Read: `@request.auth.id != ""` (authenticated users)
- Create: `@request.body.email` (public registration)
- Update: `@request.auth.id = @collection.id`
- Delete: `@request.auth.role = "supervisor"`

### tickets Collection
- Read: 
  - Client: `@collection.client = @request.auth.id`
  - Agent: `@collection.agent = @request.auth.id || @collection.department.active = true`
  - Supervisor: always
- Create: `@request.auth.role = "cliente"`
- Update: 
  - Client: `@collection.client = @request.auth.id && @collection.status = "nuevo"`
  - Agent: `@collection.agent = @request.auth.id || @collection.department.active = true`

### comments Collection
- Read:
  - Public: `es_interno = false`
  - Internal: `@request.auth.role = "agente" || @request.auth.role = "supervisor"`
- Create: `@request.auth.id != ""`
- Update/Delete: `@collection.author = @request.auth.id`

## Ticket State Transitions

```
nuevo -> en_proceso (agent takes ticket)
en_proceso -> nuevo (reassignment to unassigned)
en_proceso -> pendiente (waiting for client response)
pendiente -> en_proceso (client provides info)
en_proceso -> resuelto (agent resolves)
resuelto -> cerrado (auto after 48h or client confirms)
resuelto -> nuevo (client reopens)
```

## Frontend Implementation (Next.js)

### Pages/Routes
- `/api/auth/register` - Registration endpoint
- `/api/auth/login` - Login endpoint
- `/api/auth/logout` - Logout endpoint
- `/api/auth/recover` - Password recovery
- `/tickets` - Ticket list for current user
- `/tickets/new` - Create ticket form
- `/tickets/[id]` - Ticket detail (Drawer)
- `/api/tickets` - Ticket CRUD endpoints
- `/api/comments` - Comment CRUD endpoints

### Components
- `AuthForm` - Login/Register form with validation
- `TicketList` - Paginated table with filters
- `TicketDetail` - Drawer with full ticket info
- `TicketForm` - Create/Edit ticket form
- `CommentThread` - Comment list with internal toggle
- `SearchFilters` - Sidebar with filters
- `StatusBadge`, `PriorityBadge` - Visual indicators

## Validation Architecture

Per Nyquist requirements for Dimension 8 (Verification):
- Unit tests for auth logic, ticket state machine
- Integration tests for API endpoints
- E2E tests for key user flows

## Security Concerns (STRIDE)

- **Spoofing:** Secure password storage with bcrypt
- **Tampering:** API rules enforce data isolation
- **Repudiation:** ticket_history provides audit trail
- **Information Disclosure:** Internal comments hidden from clients
- **Denial of Service:** Rate limiting on auth endpoints
- **Elevation of Privilege:** Role-based access control in API rules

## Implementation Order

1. users collection + auth endpoints
2. departments collection
3. tickets collection + CRUD
4. comments collection
5. ticket_history collection
6. Frontend pages
7. Search and filters