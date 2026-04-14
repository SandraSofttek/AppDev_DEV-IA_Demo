# Roadmap: Help Desk

**Fases:** 2 | **Requisitos v1:** 42 | **Modo:** YOLO

## Phase 1: Autenticación y Gestión de Tickets

**Goal:** Implementar autenticación, creación y gestión básica de tickets para clientes y agentes.

**Requisitos:** AUTH-01, AUTH-02, AUTH-03, AUTH-04, AUTH-05, AUTH-06, TICK-01, TICK-02, TICK-03, TICK-04, TICK-05, TICK-06, TICK-07, TICK-08, TICK-09, CMNT-01, CMNT-02, CMNT-03, CMNT-04, GTA-01, GTA-02, GTA-03, GTA-04, GTA-05, GTA-06, GTA-07, GTA-08, BUSQ-01, BUSQ-02, BUSQ-03, BUSQ-04, BUSQ-05

**Success Criteria:**
1. Usuario puede registrarse e iniciar sesión con diferentes roles
2. Cliente puede crear tickets con adjuntos
3. Cliente puede ver, filtrar y buscar sus tickets
4. Cliente puede ver detalle de ticket con comentarios
5. Cliente y agente pueden agregar comentarios
6. Agente puede gestionar tickets asignados y del departamento
7. Transiciones de estado válidas implementadas
8. Historial de cambios registra modificaciones
9. Búsqueda avanzada con filtros combinables

**Plans:** 4 plans
- [ ] 01-01-PLAN.md — Autenticación (register, login, logout, recovery)
- [ ] 01-02-PLAN.md — Tickets (CRUD, list, detail)
- [ ] 01-03-PLAN.md — Comentarios, historial, búsqueda
- [ ] 01-04-PLAN.md — Gestión agente (view, take, transition, reassign)

**Depends on:** —

---

## Phase 2: Dashboard y Gestión de Departamentos

**Goal:** Implementar dashboard de métricas para supervisores y gestión de departamentos.

**Requisitos:** DEPT-01, DEPT-02, DEPT-03, DEPT-04, DEPT-05, DEPT-06, DSB-01, DSB-02, DSB-03, DSB-04, DSB-05, DSB-06

**Success Criteria:**
1. Supervisor puede crear, editar y desactivar departamentos
2. Restricción: no desactivar departamento con tickets abiertos
3. Supervisor puede gestionar agentes por departamento
4. Dashboard muestra métricas por estado
5. Dashboard muestra distribución por prioridad
6. Dashboard muestra carga de trabajo por agente
7. Dashboard muestra tiempo promedio de resolución
8. Dashboard lista tickets abiertos > 7 días

**Plans:** 2 plans
- [x] 02-01-PLAN.md — Gestión de Departamentos (CRUD, lista, formulario, agentes)
- [x] 02-02-PLAN.md — Dashboard de Supervisor (KPIs, métricas, tickets viejos)

**Depends on:** Phase 1

---

## Resumen

| # | Phase | Goal | Requisitos | Success Criteria |
|---|-------|------|-------------|-------------------|
| 1 | Autenticación y Gestión de Tickets | Autenticación, tickets, comentarios, búsqueda | 31 | 9 |
| 2 | Dashboard y Gestión de Departamentos | Dashboard supervisor, gestión departamentos | 11 | 8 |

---

*Roadmap created: 2026-04-07*