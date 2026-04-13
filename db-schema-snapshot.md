# Database Schema Snapshot
# Generated: 2026-04-13
# Source: pb_data/data.db (SQLite PocketBase)
# 
# This file represents the CURRENT state of the PocketBase database.
# It is used by AI agents to understand the actual DB schema.
# 
# IMPORTANT: This reflects what is ACTUALLY in the database, NOT what migrations define.
# If migrations haven't been applied, this file shows the real state.

---

## Collections in Database (as of 2026-04-13)

### System Collections (internal PocketBase)
- _migrations
- _params
- _collections
- _mfas
- _otps
- _externalAuths
- _authOrigins
- _superusers

### User Collections
- users (id: _pb_users_auth_)
- departments (id: pbc_3865025440)
- tickets (id: pbc_3306545694)
- comments (id: pbc_533777971)
- ticket_history (id: pbc_211639438)
- attachments (id: pbc_3073759650)

### MISSING Collections
- None ✅

## Collection: tickets
**Type:** base  
**ID:** pbc_3306545694  

### Fields
| Name | Type | Required | Details |
|------|------|----------|---------|
| id | text | Yes | PK, 15 chars, auto-generated |
| ticketNumber | text | Yes | Unique (TKT-YYYY-NNNNN) |
| title | text | Yes | max 200 chars |
| description | text | Yes | |
| priority | select | Yes | baja, media, alta, critica |
| category | select | Yes | hardware, software, red, otros |
| status | select | Yes | nuevo, en_proceso, en_espera, resuelto, reabierto, cerrado |
| department | relation | No | → departments |
| createdBy | relation | No | → users |
| assignedTo | relation | No | → users |
| attachments | file | No | max 3 files |
| closedAt | date | No | Fecha de cierre |

### Fixed (2026-04-13)
- ✅ API code changed: `departmentId` → `department` to match DB
- ✅ Added `closedAt` field (was missing)

---

## Collection: ticket_history
**Type:** base  
**ID:** pbc_211639438  

### Fields
| Name | Type | Details |
|------|------|---------|
| id | text | PK |
| ticket_id | text | → tickets |
| field_changed | text | |
| old_value | text | |
| new_value | text | |
| changed_by | text | → users |

---

## Collection: departments
**Type:** base  
**ID:** pbc_3865025440  

### Fields
| Name | Type | Details |
|------|------|---------|
| id | text | PK |
| name | text | |
| description | text | |
| contactEmail | email | |
| active | bool | |

---

## Collection: attachments
**Type:** base  
**ID:** pbc_3073759650  
**Created:** 2026-04-13

### Fields
| Name | Type | Required | Details |
|------|------|----------|---------|
| id | text | Yes | PK, auto-generated |
| ticketId | relation | Yes | → tickets (cascadeDelete) |
| filename | text | Yes | |
| fileSize | number | Yes | bytes |
| fileType | text | Yes | MIME type |
| file | file | Yes | max 5MB, png/jpeg/pdf/zip |
| uploadedBy | relation | Yes | → users |

### Rules
- listRule: `` (open)
- viewRule: `` (open)
- createRule: `@request.auth.id != ""`
- updateRule: `@request.auth.id != ""`
- deleteRule: `@request.auth.id != ""`

---

## MISSING Collections
- None ✅ All collections from PRD are present

---

## Collection: comments
**Type:** base  
**ID:** pbc_533777971  
**Created:** 2026-04-13 (manually)

### Fields
| Name | Type | Required | Details |
|------|------|----------|---------|
| id | text | Yes | PK, 15 chars, auto-generated |
| ticketId | relation | Yes | → tickets (pbc_3306545694), cascadeDelete |
| content | text | Yes | |
| isInternal | bool | No | defaultValue: false |
| authorId | relation | Yes | → users (_pb_users_auth_) |

### Rules
- createRule: `@request.auth.id != ''`
- listRule: `@request.auth.id != ''`
- viewRule: `@request.auth.id != ''`
- updateRule: `@request.auth.role = 'supervisor' \|\| authorId = @request.auth.id`
- deleteRule: `@request.auth.role = 'supervisor' \|\| authorId = @request.auth.id`

---

## Collection: users
**Type:** auth  
**ID:** _pb_users_auth_  
**Created:** 2026-04-10 23:35:37.599Z

### Fields
| Name | Type | Required | System | Details |
|------|------|----------|--------|---------|
| id | text | Yes | Yes | PK, 15 chars, auto-generated [a-z0-9] |
| password | password | Yes | Yes | min 8 chars |
| tokenKey | text | Yes | Yes | 30-60 chars, auto-generated [a-zA-Z0-9]{50} |
| email | email | Yes | Yes | unique |
| emailVisibility | bool | No | Yes | |
| verified | bool | No | Yes | |
| name | text | No | No | max 255 chars |
| avatar | file | No | No | max 1 file, types: jpeg, png, svg, gif, webp |
| created | autodate | No | Yes | onCreate |
| updated | autodate | No | Yes | onCreate, onUpdate |

### Rules
- listRule: `id = @request.auth.id`
- viewRule: `id = @request.auth.id`
- createRule: `` (open)
- updateRule: `id = @request.auth.id`
- deleteRule: `id = @request.auth.id`

### Indexes
- UNIQUE INDEX `idx_tokenKey__pb_users_auth_` ON `users` (tokenKey)
- UNIQUE INDEX `idx_email__pb_users_auth_` ON `users` (email) WHERE email != ''

---

## Migration Status

### Migration Files on Disk: 24 files in pb_migrations/
### Migrations Applied to DB: 0 (collections created manually via PocketBase UI)
### Status: ✅ Collections exist but may have schema differences

### Comments Collection - FIXED (2026-04-13)
**Problem:** Fields were named `ticket`, `author`, `esInterno` instead of `ticketId`, `authorId`, `isInternal`  
**Solution:** 
1. Added new fields: `ticketId`, `authorId`, `isInternal`
2. Deleted old fields: `ticket`, `author`, `esInterno`
3. Recreated sample comments with correct schema
4. Note: `isInternal` is optional with defaultValue=false due to PocketBase validation bug

The following collections SHOULD exist according to migrations but DON'T exist in DB:
1. **departments** (pbc_3865025440)
   - name, description, contactEmail, active
   
2. **tickets** (pbc_3306545694)
   - ticketNumber, title, description, priority, category, status
   - departmentId (relation -> departments)
   - createdBy (relation -> users)
   - assignedTo (relation -> users)
   - closedAt (date)
   
3. **comments** (pbc_533777971)
   - ticketId (relation -> tickets, cascadeDelete)
   - content (text)
   - isInternal (bool)
   - authorId (relation -> users)
   
4. **ticket_history** 
   - ticketId (relation -> tickets)
   - fieldChanged (text)
   - oldValue (text)
   - newValue (text)
   - changedBy (relation -> users)
   
5. **attachments**
   - ticketId (relation -> tickets, cascadeDelete)
   - filename, fileSize, fileType
   - uploadedBy (relation -> users)

---

## Known Issues - RESOLVED

1. ~~**Database is empty**~~ - Collections now exist (users, departments, tickets, comments, ticket_history)
2. ~~**Migrations never applied**~~ - Collections created manually via PocketBase UI
3. ~~**Manual DB changes**~~ - Comments collection schema fixed (2026-04-13)
4. ~~**Code expects fields**~~ - API code now matches DB schema
5. ~~**DB may have old fields**~~ - Old fields removed, correct fields in place

## Current Issues

- None ✅ All collections and fields are correctly aligned with the codebase

---

## Required Action

To fix the database state:

**Option A: Fresh start (recommended)**
1. Stop PocketBase server
2. Delete `pb_data/data.db`
3. Start PocketBase server (it will apply all migrations automatically)
4. Collections will be created with correct schema per migration files

**Option B: Apply migrations manually**
1. Start PocketBase server
2. Access PocketBase admin UI
3. Manually create collections matching the schema defined in migration files

---

## Field Naming Convention

This project uses **camelCase** for field names:
- ✅ Correct: `ticketId`, `authorId`, `isInternal`, `departmentId`, `createdBy`, `assignedTo`
- ❌ Wrong: `ticket_id`, `author_id`, `is_internal`, `department_id`, `created_by`, `assigned_to`
- ❌ Old/Spanish: `ticket`, `author`, `esInterno`

---

## Next Steps for AI Agent

1. Verify if PocketBase is running
2. Check if migrations have been applied
3. If not, guide user through Option A (fresh start)
4. After DB is initialized, verify comments collection has correct fields:
   - ticketId (relation)
   - content (text)
   - isInternal (bool)
   - authorId (relation)
5. Update API code to match actual DB schema
