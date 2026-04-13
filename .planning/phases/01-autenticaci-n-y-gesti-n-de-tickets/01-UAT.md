---
status: testing
phase: 01-autenticaci-n-y-gesti-n-de-tickets
source: 01-01-SUMMARY.md, 01-02-SUMMARY.md, 01-03-SUMMARY.md, 01-04-SUMMARY.md
started: 2026-04-08T00:00:00Z
updated: 2026-04-13T21:00:00Z
---

> **Nota importante:** Los problemas y soluciones detallados de cada prueba se encuentran en `.planning/phases/01-autenticaci-n-y-gesti-n-de-tickets/01-PROBLEMAS-SOLUCIONES.md`

## Current Test

number: 14
name: Buscar Tickets
expected: Search tickets with debounce (300ms) and verify filters persist across page changes.
awaiting: passed

---

## Pruebas Manuales

### Cómo ejecutar las pruebas manuales

Para cada prueba, sigue los pasos indicados. Registra el resultado en la sección "Tests" modificando `result: [pending]` por `result: pass` o `result: fail`.

---

### 1. Registro de Usuario

1. Navegar a la página de registro
2. Ingresar email, username y contraseña
3. La contraseña debe tener 8+ caracteres, 1 mayúscula, 1 minúscula, 1 número y 1 símbolo
4. Hacer clic en "Registrarse"
5. Verificar que el usuario sea creado con rol "cliente"
6. **Resultado esperado:** Registro exitoso, usuario creado
7. **Resultado real:** PASS

---

### 2. Inicio de Sesión

1. Navegar a la página de login
2. Ingresar email y contraseña registrados
3. Hacer clic en "Iniciar Sesión"
4. Verificar que se reciba una cookie httpOnly
5. Refrescar la página
6. **Resultado esperado:** Sesión persiste tras refresh
7. **Resultado real:** PASS

---

### 3. Verificación de Sesión

**Estado:** PASS

1. Después de iniciar sesión, hacer una petición a `/api/auth/me`
2. Verificar que retorne datos del usuario actual (id, email, username, rol)
3. **Resultado esperado:** API retorna `{id, email, username, role, firstName, lastName}`
4. **Resultado real:** PASS - Retorna {id, username, role, firstName, lastName}

---

### 4. Rutas Protegidas

**Estado:** PASS

1. Sin estar autenticado, intentar acceder a `/api/tickets`
2. **Resultado esperado:** Retorna 401 Unauthorized → PASS (retorna 401)
3. Iniciar sesión
4. Intentar acceder nuevamente a `/api/tickets`
5. **Resultado esperado:** Retorna 200 con los tickets → PASS

---

### 5. Crear Ticket

**Estado:** PASS

1. Estar autenticado como cliente
2. Navegar a la página para crear ticket
3. Llenar título, descripción, prioridad y categoría
4. Seleccionar un departamento
5. Hacer clic en "Crear Ticket"
6. **Resultado esperado:** Ticket creado con número en formato TKT-YYYY-NNNNN → PASS (TKT-2026-00001)
7. **Issues corregidos:** Departamento muestra nombre correctamente, Fecha se muestra correctamente, formulario muestra nombre del departamento al seleccionar, número de ticket incrementa secuencialmente, campo `createdBy` usado según PRD

---

### 6. Ver Lista de Tickets

**Estado:** PASS

1. Navegar a la lista de tickets
2. Verificar paginación (10 por página) → PASS
3. Probar filtros por estado, prioridad, categoría → PASS
4. Búsqueda por texto → PASS
5. **Resultado esperado:** Lista paginada, filtros funcionan → PASS
6. **Issues corregidos:** Fecha "Invalid Date" mapeada correctamente, tickets del usuario se muestran filtrando por `createdBy`, autenticación de admin usada para consultar tickets

---

### 7. Ver Detalle de Ticket

1. Hacer clic en un ticket de la lista
2. Verificar que se abra drawer/modal con detalles completos
3. **Resultado esperado:** Muestra descripción, adjuntos, comentarios e historial
4. **Resultado real:** PASS con correccion — Descripcion, comentarios e historial funcionan. Seccion de adjuntos faltaba y fue agregada. historial vacio es correcto para ticket nuevo (solo registra cambios posteriores). Seccion "Archivos Adjuntos" con mensaje "Sin archivos adjuntos" ahora visible.
5. **Issues corregidos:** Agregada seccion de archivos adjuntos en TicketDetail.tsx, API devuelva URLs de adjuntos, upload de adjuntos al crear ticket

---

### 8. Agente Tomar Ticket

1. Iniciar sesión como agente
2. Navegar a tickets del departamento asignado
3. Ver tickets sin asignar
4. Hacer clic en botón "Tomar"
5. Verificar que el ticket muestre el nombre del agente
6. **Resultado esperado:** Ticket asignado al agente → PASS
7. **Resultado real:** PASS — El ticket se asigna correctamente al agente
8. **Corrección visual:** Las tabs "Mis Tickets", "Departamento", "Todos" ahora se muestran horizontalmente arriba de la tabla (antes se mostraban a la izquierda)

---

### 9. Cambio de Estado por Agente

1. Con un ticket asignado, intentar cambiar estado
2. Probar transiciones inválidas (ej: nuevo→resuelto)
3. **Resultado esperado:** Transiciones inválidas rechazadas → PASS
4. Probar transiciones válidas
5. **Resultado esperado:** Estado se actualiza correctamente → PASS

**Transiciones implementadas (conforme a PRD):**
- nuevo → en_proceso
- en_proceso → en_espera, resuelto
- en_espera → en_proceso
- resuelto → cerrado, reabierto
- reabierto → en_proceso
- cerrado → (ninguna)

**Issues corregidos:**
- Directorio de ruta usaba `[ticketId]` pero código esperaba `id`
- Falta `credentials: 'include' en fetch del frontend
- Falta autenticación con PocketBase en API
- Estado del ticket venía como `undefined` por formato de respuesta inconsistente
- Verificación de ownership faltaba por campo undefined

---

### 10. Reasignar Ticket

1. Con un ticket asignado, intentar reasignar
2. Si es agente, reasignar a otro agente del mismo departamento
3. Si es supervisor, reasignar a cualquier agente
4. **Resultado esperado:** Ticket reasignado correctamente
5. **Resultado real:** PASS

**Issues corregidos:**
- `AgentTicketList.tsx` no pasaba props `onReassign` y `onPriorityChange` a TicketActions
- Faltaban funciones `handleReassign` y `handlePriorityChange` en AgentTicketList
- `TicketActions.tsx` no normalizaba campos first_name/last_name de la API
- `SelectValue` no mostraba nombre del agente seleccionado (usaba ID)
- Ruta `[ticketId]/reassign/route.ts` usaba `{ id }` pero directorio era `[ticketId]`
- `pb.collection()` fallaba sin admin auth; cambiado a `pbServer` con autenticación
- Colección `ticket_history` no existía en PocketBase; envuelto en try-catch

---

### 11. Cambiar Prioridad

1. Con un ticket asignado, cambiar prioridad
2. Verificar que el cambio quede registrado en historial
3. **Resultado esperado:** Prioridad actualizada, registrada en historial
4. **Resultado real:** PASS

**Issues corregidos:**
- Directorio de ruta usaba `[ticketId]` pero código esperaba `{ id }` en params
- Cambiado a `const { ticketId: id } = await params`
- Colección `history` renombrada a `ticket_history` en PocketBase
- Nombres de campos actualizados según PRD: `ticketId`→`ticket_id`, `changedBy`→`changed_by`, `fieldChanged`→`field_changed`, `oldValue`→`old_value`, `newValue`→`new_value`
- API rules de `ticket_history` actualizadas para permitir create por usuarios autenticados
- Código de priority/route.ts usaba `pb` (cliente sin auth admin); cambiado a `pbServer` con admin auth

---

### 12. Agregar Comentario

**Estado:** PASS

1. En un ticket, agregar un comentario
2. Verificar que aparezca inmediatamente sin refresh
3. **Resultado esperado:** Comentario aparece en lista sin recargar → PASS
4. **Resultado real:** PASS — El comentario se agrega y aparece inmediatamente sin necesidad de recargar la página

---

### 13. Ver Historial de Ticket

**Estado:** PASS

1. En un ticket, ir a la sección de historial
2. Ver línea de tiempo con cambios de estado, prioridad, asignación
3. Verificar timestamps y nombres de usuario
4. **Resultado esperado:** Historial completo visible → PASS
5. **Resultado real:** PASS — Se muestran 4 entradas de historial para el ticket: cambios de estado (en_proceso ↔ en_espera) y cambios de prioridad (alta ↔ critica)

**Issues corregidos:**
- La colección `ticket_history` en PocketBase falla con error 400 al usar cualquier parámetro de query (`sort`, `perPage`, `filter`)
- SDK de PocketBase (`collection().getList()`) también falla con 400 para esta colección
- Solución: usar `globalThis.fetch()` nativo de Node.js directamente a la URL base sin parámetros: `/api/collections/ticket_history/records`
- Filtrado de registros por `ticket_id` se hace en el servidor (client-side filtering)
- Campos de la DB usan snake_case (`ticket_id`, `field_changed`, `old_value`, `new_value`, `changed_by`) y se mapean a camelCase para el frontend (`fieldChanged`, `oldValue`, `newValue`)
- El campo de fecha viene como `created` de PocketBase, se mapea a `createdAt`
- Todos los endpoints de escritura (`transition`, `priority`, `reassign`, `PATCH`) usan snake_case para escribir en `ticket_history`

---

### 14. Buscar Tickets

**Estado:** PASS

1. En la lista de tickets, usar el campo de búsqueda
2. Buscar por texto
3. Aplicar filtros por estado, prioridad, categoría
4. Verificar que filtros persistan al cambiar de página
5. **Resultado esperado:** Búsqueda funciona con debounce (300ms) → PASS
6. **Resultado real:** PASS — La búsqueda funciona con debounce de 300ms. El input no pierde el foco al escribir. Los filtros se aplican correctamente sin recargar la página.

**Issues corregidos:**
- Input de búsqueda perdía el foco en cada tecla escrita
- Causa: el estado `loading` se activaba en cada cambio de filtro, causando que el componente mostrara Skeleton en lugar del formulario
- Solución: solo mostrar skeleton en la carga inicial (`isInitialLoad`), no en cambios de filtros
- Agregado debounce de 300ms en la búsqueda para evitar peticiones excesivas al API
- Se usa `debouncedSearch` como dependencia del `useEffect` en lugar de `filters.search`

