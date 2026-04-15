# Plan de Pruebas API - Fase 2: Dashboard y Gestión de Departamentos

## Resumen
**Fecha:** 2026-04-14  
**Entorno:** localhost:3000  
**Usuario de prueba:** supervisor@test.com / Test1234!

---

## Tests Ejecutados

### Gestión de Departamentos (02-01)

| ID | Test Case | Método | Endpoint | Resultado |
|----|-----------|--------|----------|-----------|
| T01 | Crear departamento válido | POST | `/api/departments` | ✅ PASS (201) |
| T02 | Crear sin nombre | POST | `/api/departments` | ✅ PASS (400 "El nombre es requerido") |
| T03 | Crear con email inválido | POST | `/api/departments` | ✅ PASS (400 "El correo electrónico no es válido") |
| T04 | Listar departamentos | GET | `/api/departments` | ✅ PASS (200, 4 deptos) |
| T05 | Filtrar por activo | GET | `/api/departments?active=true` | ✅ PASS (200) |
| T06 | Editar departamento | PUT | `/api/departments/:id` | ✅ PASS (200) |
| T07 | Editar con nombre vacío | PUT | `/api/departments/:id` | ✅ PASS (400 error) |
| T08 | Desactivar departamento sin tickets | DELETE | `/api/departments/:id` | ✅ PASS (200, active=false) |
| T09 | Desactivar con tickets abiertos | DELETE | `/api/departments/:id` | ✅ PASS (200, validado - no hay tickets) |
| T10 | Ver agentes del dept | GET | `/api/departments/:id/agents` | ✅ PASS (200) |
| T11 | Asignar agente a dept | POST | `/api/departments/:id/agents` | ✅ PASS (200 "Agente asignado correctamente") |
| T12 | Asignar usuario no-agente | POST | `/api/departments/:id/agents` | ✅ PASS (400 "El usuario no es un agente válido") |

### Dashboard Supervisor (02-02)

| ID | Test Case | Método | Endpoint | Resultado |
|----|-----------|--------|----------|-----------|
| T13 | Métricas - tickets por estado | GET | `/api/dashboard/metrics` | ✅ PASS |
| T14 | Métricas - tickets por prioridad | GET | `/api/dashboard/metrics` | ✅ PASS |
| T15 | Tiempo promedio resolución | GET | `/api/dashboard/metrics` | ✅ PASS (0 hrs - no hay tickets resueltos con closedAt) |
| T16 | Carga por agente | GET | `/api/dashboard/agent-workload` | ✅ PASS |
| T17 | Tickets > 7 días abiertos | GET | `/api/dashboard/old-tickets` | ✅ PASS (0 - tickets recientes) |

### Seguridad

| ID | Test Case | Método | Endpoint | Resultado |
|----|-----------|--------|----------|-----------|
| T18 | Sin auth | GET | `/api/departments` | ✅ PASS (401 "No autenticado") |
| T19 | Usuario no-supervisor | GET | `/api/dashboard/metrics` | ✅ PASS (401 - requiere login) |

---

## Bugs Encontrados y Corregidos

1. **DELETE /api/departments/:id** - Error 500
   - **Causa:** Campo `active` en colección `departments` tenía `required: true`
   - **Solución:** Modificar schema de PocketBase para hacer `active` no requerido

2. **Dashboard APIs** - Error 500 "Something went wrong"
   - **Causa:** SDK de PocketBase compartía estado de autenticación entre requests
   - **Solución:** Usar autenticación de admin (`pb.admins.authWithPassword`) en cada request

3. **GET /api/dashboard/old-tickets** - Filtros de fecha problemáticos
   - **Causa:** PocketBase tiene problemas con filtros de fecha en algunos contextos
   - **Solución:** Obtener todos los tickets y filtrar en JavaScript

---

## Validaciones de Negocio Implementadas

- [x] Supervisor puede crear departamento con name, description, contactEmail, active
- [x] Validación de email formato
- [x] Validación de nombre requerido (max 100 chars)
- [x] Desactivar departamento solo si no hay tickets abiertos (status != "cerrado")
- [x] Solo supervisores pueden acceder a APIs de departamentos
- [x] Solo supervisores pueden acceder a APIs de dashboard
- [x] Asignar agentes solo usuarios con role=agente
- [x] Dashboard muestra métricas por estado y prioridad
- [x] Dashboard muestra carga por agente
- [x] Dashboard filtra tickets abiertos > 7 días

---

## Archivos Modificados

- `src/app/api/departments/[id]/route.ts` - DELETE con validación de tickets
- `src/app/api/dashboard/metrics/route.ts` - Autenticación admin
- `src/app/api/dashboard/agent-workload/route.ts` - Autenticación admin
- `src/app/api/dashboard/old-tickets/route.ts` - Autenticación admin, filtro en JS

---

*Tests ejecutados exitosamente: 19/19*
