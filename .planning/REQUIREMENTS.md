# Requirements: Help Desk

**Defined:** 2026-04-07
**Core Value:** Centralizar y automatizar la gestión de solicitudes de soporte técnico para mejorar la eficiencia del equipo y la satisfacción del cliente.

## v1 Requirements

### AUTENTICACIÓN (AUTH)

- [ ] **AUTH-01**: Usuario puede registrarse con email, username, nombre, apellido, password
- [ ] **AUTH-02**: El sistema valida email único y password con política mínima (8+ caracteres, 1 mayúscula, 1 minúscula, 1 número, 1 símbolo)
- [ ] **AUTH-03**: Al registrarse, el usuario recibe rol Cliente por defecto
- [ ] **AUTH-04**: Usuario puede iniciar sesión con email y password
- [ ] **AUTH-05**: Sesión persiste entre refreshes del navegador
- [ ] **AUTH-06**: Existe mecanismo de "Olvidé mi contraseña"

### TICKETS (TICK)

- [ ] **TICK-01**: Cliente puede crear ticket con título (max 200), descripción, categoría, prioridad, departamento
- [ ] **TICK-02**: Cliente puede adjuntar hasta 3 archivos por ticket (tipos: png, jpeg, pdf, zip; max 5MB cada uno)
- [ ] **TICK-03**: Sistema genera ticket_number único formato TKT-YYYY-NNNNN
- [ ] **TICK-04**: Ticket nuevo tiene estado inicial NUEVO
- [ ] **TICK-05**: Cliente puede ver lista de sus tickets con filtros por estado, prioridad, categoría
- [ ] **TICK-06**: Cliente puede buscar tickets por número y texto libre
- [ ] **TICK-07**: Lista de tickets paginada (10 por página)
- [ ] **TICK-08**: Cliente puede ver detalle completo de un ticket
- [ ] **TICK-09**: Indicadores visuales por prioridad y label de estado en listas

### COMENTARIOS (CMNT)

- [ ] **CMNT-01**: Cliente puede agregar comentarios a un ticket
- [ ] **CMNT-02**: Agente puede agregar comentarios públicos
- [ ] **CMNT-03**: Agente puede agregar comentarios internos (no visibles para clientes)
- [ ] **CMNT-04**: Comentarios registran autor, fecha/hora, contenido, es_interno

### GESTIÓN DE TICKETS - AGENTE (GTA)

- [ ] **GTA-01**: Agente puede ver tickets asignados a él
- [ ] **GTA-02**: Agente puede ver tickets del departamento sin asignar
- [ ] **GTA-03**: Agente puede "tomar" un ticket no asignado (establece assigned_to y cambia a EN_PROCESO)
- [ ] **GTA-04**: Agente puede cambiar estado de ticket siguiendo transiciones válidas
- [ ] **GTA-05**: Agente puede reasignar ticket a otro agente del mismo departamento
- [ ] **GTA-06**: Agente puede cambiar prioridad de ticket
- [ ] **GTA-07**: Cambios de estado, asignación y prioridad quedan registrados en historial de auditoría
- [ ] **GTA-08**: Acciones rápidas desde la lista (cambiar estado, reasignar)

### DEPARTAMENTOS (DEPT)

- [ ] **DEPT-01**: Supervisor puede crear departamento (name, description, contact_email, active)
- [ ] **DEPT-02**: Supervisor puede editar departamento
- [ ] **DEPT-03**: Supervisor puede desactivar departamento
- [ ] **DEPT-04**: No se permite desactivar departamento con tickets abiertos (distinto de CERRADO)
- [ ] **DEPT-05**: Supervisor puede ver lista de agentes por departamento
- [ ] **DEPT-06**: Supervisor puede asignar/desasignar agentes a departamentos

### DASHBOARD SUPERVISOR (DSB)

- [ ] **DSB-01**: Dashboard muestra conteo de tickets por estado
- [ ] **DSB-02**: Dashboard muestra distribución de tickets por prioridad
- [ ] **DSB-03**: Dashboard muestra tabla de carga por agente (email, cantidad asignados, abiertos, resueltos, tasa resolución)
- [ ] **DSB-04**: Dashboard muestra tiempo promedio de resolución en horas/días
- [ ] **DSB-05**: Dashboard lista tickets abiertos > 7 días con enlace al detalle
- [ ] **DSB-06**: Métricas actualizadas al recargar página

### BÚSQUEDA AVANZADA (BUSQ)

- [ ] **BUSQ-01**: Búsqueda por texto en título y descripción
- [ ] **BUSQ-02**: Búsqueda por ticket_number
- [ ] **BUSQ-03**: Filtros combinables: estado, prioridad, categoría, departamento, agente, rango de fechas
- [ ] **BUSQ-04**: Filtros y búsqueda se mantienen al paginar
- **BUSQ-05**: Supervisores disponen de filtros adicionales por departamento y agente

## v2 Requirements

### NOTIFICACIONES

- **NOTF-01**: Notificaciones por email al crear ticket
- **NOTF-01**: Notificaciones por email al cambiar estado
- **NOTF-03**: Notificaciones in-app

### REPORTES

- **REPT-01**: Exportación de reportes en CSV
- **REPT-02**: Reportes en PDF

### MEJORAS

- **MEJR-01**: Modo oscuro
- **MEJR-02**: Animaciones y transiciones pulidas

## Out of Scope

| Feature | Reason |
|---------|--------|
| Chat en tiempo real (websockets) | Alta complejidad, no es requisito del negocio |
| Integración con pasarelas de pago | No es parte del modelo de negocio |
| Notificaciones por email | Puede implementarse después, no es crítico para MVP |
| Reportes en PDF | Funcionalidad opcional, puede añadirse después |
| Modo oscuro | Mejora estética, no es crítica |

## Traceability

| Requirement | Phase | Status |
|-------------|-------|--------|
| AUTH-01 | Phase 1 | Pending |
| AUTH-02 | Phase 1 | Pending |
| AUTH-03 | Phase 1 | Pending |
| AUTH-04 | Phase 1 | Pending |
| AUTH-05 | Phase 1 | Pending |
| AUTH-06 | Phase 1 | Pending |
| TICK-01 | Phase 1 | Pending |
| TICK-02 | Phase 1 | Pending |
| TICK-03 | Phase 1 | Pending |
| TICK-04 | Phase 1 | Pending |
| TICK-05 | Phase 1 | Pending |
| TICK-06 | Phase 1 | Pending |
| TICK-07 | Phase 1 | Pending |
| TICK-08 | Phase 1 | Pending |
| TICK-09 | Phase 1 | Pending |
| CMNT-01 | Phase 1 | Pending |
| CMNT-02 | Phase 1 | Pending |
| CMNT-03 | Phase 1 | Pending |
| CMNT-04 | Phase 1 | Pending |
| GTA-01 | Phase 1 | Pending |
| GTA-02 | Phase 1 | Pending |
| GTA-03 | Phase 1 | Pending |
| GTA-04 | Phase 1 | Pending |
| GTA-05 | Phase 1 | Pending |
| GTA-06 | Phase 1 | Pending |
| GTA-07 | Phase 1 | Pending |
| GTA-08 | Phase 1 | Pending |
| BUSQ-01 | Phase 1 | Pending |
| BUSQ-02 | Phase 1 | Pending |
| BUSQ-03 | Phase 1 | Pending |
| BUSQ-04 | Phase 1 | Pending |
| BUSQ-05 | Phase 1 | Pending |
| DEPT-01 | Phase 2 | Pending |
| DEPT-02 | Phase 2 | Pending |
| DEPT-03 | Phase 2 | Pending |
| DEPT-04 | Phase 2 | Pending |
| DEPT-05 | Phase 2 | Pending |
| DEPT-06 | Phase 2 | Pending |
| DSB-01 | Phase 2 | Pending |
| DSB-02 | Phase 2 | Pending |
| DSB-03 | Phase 2 | Pending |
| DSB-04 | Phase 2 | Pending |
| DSB-05 | Phase 2 | Pending |
| DSB-06 | Phase 2 | Pending |

**Coverage:**
- v1 requirements: 42 total
- Mapped to phases: 42
- Unmapped: 0 ✓

---
*Requirements defined: 2026-04-07*
*Last updated: 2026-04-07 after initial definition*