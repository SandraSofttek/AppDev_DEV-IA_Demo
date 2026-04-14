---
phase: 02-dashboard-y-gesti-n-de-departamentos
plan: 01
subsystem: departments
tags: [supervisor, crud, departments, agents]
created: 2026-04-14
duration: ~15 min
---

# Plan 02-01 Summary: Gestión de Departamentos

**Status:** Completed

**One-liner:** CRUD de departamentos con gestión de agentes y validación de tickets abiertos al desactivar.

## Objective

Implementar gestión completa de departamentos para supervisores: crear, editar, desactivar departamentos, y gestionar agentes por departamento.

## Requirements Implemented

- DEPT-01: Supervisor puede crear departamento
- DEPT-02: Supervisor puede editar departamento
- DEPT-03: Supervisor puede desactivar departamento
- DEPT-04: Validación impedisce deactivate cuando hay tickets abiertos
- DEPT-05: Supervisor puede ver lista de agentes por departamento
- DEPT-06: Supervisor puede asignar/desasignar agentes

## Key Files Created/Modified

| File | Action |
|------|--------|
| src/app/api/departments/route.ts | Modified - Added POST, auth |
| src/app/api/departments/[id]/route.ts | Created - PUT, DELETE |
| src/app/api/departments/[id]/agents/route.ts | Created - GET agents, assign |
| src/app/api/departments/[id]/agents/[agentId]/route.ts | Created - Unassign |
| src/components/DepartmentList.tsx | Created |
| src/components/DepartmentForm.tsx | Created |
| src/app/departments/page.tsx | Created |
| src/components/Dashboard.tsx | Modified - Added nav |

## Decisions Made

1. **Dialog over Drawer:** Usé Dialog de shadcn/ui para el formulario -más estándar
2. **Soft delete:** Desactivar cambia active a false, no elimina registro
3. **Validación tickets abiertos:** Verifica estado != "cerrado" antes de desactivar

## Tech Stack

- Next.js 14 App Router
- shadcn/ui (Dialog, Table, Badge, Button)
- PocketBase SDK
- JWT auth with role authorization

## Deviation Log

None - plan executed exactly as written

---

## Commits

- a2cc0cb: feat(02-01): add department CRUD and management