# Problemas y Soluciones - Fase 01 Autenticación y Gestión de Tickets

> Este documento contiene los detalles técnicos de los problemas encontrados durante las pruebas UAT y sus soluciones. Referencia: `01-UAT.md`

---

## Problema 1: Registro devuelve 500 Error en el servidor

### Fecha: 2026-04-10
### Prueba afectada: Test 1 - Registro de Usuario

### Síntomas
- Al hacer clic en "Registrarse", el API responde con 500 Internal Server Error
- El mensaje en la UI muestra "Error en el servidor"

### Análisis
1. PocketBase no estaba iniciado correctamente
2. La aplicación estaba apuntando a una instancia de PocketBase sin datos
3. La base de datos local en el proyecto (`pb_data/`) estaba vacía/inactiva
4. Había dos ejecutables de PocketBase:
   - `GSD-Ejercicio/pocketbase.exe` -sin datos-
   - `Documents/pocketbase/pocketbase.exe` -con datos correctos-

### Solución
1. **Eliminé** el directorio `pb_data/` local del proyecto (estaba vacío)
2. **Configuré** `.env.local` para apuntar a la URL correcta
3. **Creé** superuser en PocketBase: `sandra.pineda@softtek.com / Pocketbase123!`
4. **Verifiqué** que la DB tiene 10 usuarios y 3 departamentos

### Comandos útiles
```bash
# Iniciar PocketBase con la DB correcta
cd "C:\Users\sandra.pineda\OneDrive - Softtek\Documents\pocketbase"
./pocketbase serve --http=127.0.0.1:8090

# Crear superuser
cd "C:\Users\sandra.pineda\OneDrive - Softtek\Documents\pocketbase"
./pocketbase superuser create sandra.pineda@softtek.com "Pocketbase123!"
```

### Archivos modificados
- `src/components/AuthForm.tsx` - agregado `credentials: 'include'` a los fetch
- `.env.local` - creado con configuración de PocketBase

---

## Problema 2: Login retorna "Credenciales inválidas"

### Fecha: 2026-04-10
### Prueba afectada: Test 2 - Inicio de Sesión

### Síntomas
- El registro parecía exitoso (redirigía al dashboard)
- Pero al hacer logout e intentar login, retornaba "Credenciales inválidas" (401)
- Los usuarios no persistían en PocketBase

### Análisis
1. El formulario de registro no incluía credenciales en el fetch
2. La cookie de sesión no se estaba enviando correctamente
3. PocketBase estaba apuntando a una base de datos vacía

### Solución
1. **Agregué** `credentials: 'include'` en el fetch de `AuthForm.tsx`:
```typescript
const res = await fetch(endpoint, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  credentials: 'include',  // <-- AGREGADO
  body: JSON.stringify(body),
});
```

2. **Verifiqué** conexión a la base de datos correcta

### Archivo modificado
- `src/components/AuthForm.tsx` (líneas 75-79)

---

## Problema 3: Fetch calls missing credentials

### Fecha: 2026-04-10
### Prueba afectada: Varias (sesión no persiste)

### Síntomas
- Al hacer refresh de la página, la sesión se perdía
- GET /api/auth/me retornaba 401 después de refresh

### Análisis
Los fetch en el frontend no incluía credenciales, por lo que las cookies no se enviaban.

### Solución
Agregar `credentials: 'include'` a todos los fetch que interactúan con APIs que requieren autenticación.

### Referencias
- `.planning/debug/session-persistence-on-refresh.md`

---

## Problema 4: Fecha "Invalid Date" en lista de tickets

### Fecha: 2026-04-10
### Prueba afectada: Test 5 - Crear Ticket, Test 6 - Ver Lista de Tickets

### Síntomas
- En la lista de tickets, el campo Fecha muestra "Invalid Date"

### Análisis
1. La API `/api/tickets` retornaba los campos `created` y `updated` de PocketBase
2. El frontend esperaba `createdAt` y `updatedAt`
3. El campo `departmentName` no se mapeaba correctamente

### Solución
**Archivo:** `src/app/api/tickets/route.ts`

Se agregó un mapeo explícito de los campos de PocketBase a las expectativas del frontend:
```typescript
const mappedItems = paginatedItems.map(ticket => ({
  id: ticket.id,
  ticketNumber: ticket.ticketNumber,
  title: ticket.title,
  status: ticket.status,
  priority: ticket.priority,
  category: ticket.category,
  createdAt: ticket.created || new Date().toISOString(),
  updatedAt: ticket.updated || new Date().toISOString(),
  departmentName: ticket.expand?.department?.name,
  expand: ticket.expand,
}));
```

---

## Problema 5: Número de ticket siempre es TKT-2026-00001

### Fecha: 2026-04-10
### Prueba afectada: Test 5 - Crear Ticket, Test 6 - Ver Lista de Tickets

### Síntomas
- Todos los tickets creados tienen el mismo número: TKT-2026-00001
- El número no se incrementa secuencialmente

### Análisis
1. La función `generateTicketNumber()` usaba `pbServer.collection('tickets').getList()` sin autenticación de admin
2. La `listRule` de tickets bloquea la consulta para usuarios regulares
3. La función fallaba silenciosamente y retornaba el fallback `TKT-2026-00001`

### Solución
**Archivo:** `src/app/api/tickets/route.ts`

Se reescribió `generateTicketNumber()` para:
1. Autenticar como admin en PocketBase
2. Usar `fetch` directo para evitar el SDK (que fallaba con `sort=-created`)
3. Ordenar los tickets client-side por fecha `created`
4. Extraer el último número e incrementarlo

```typescript
async function generateTicketNumber(): Promise<string> {
  const year = new Date().getFullYear();
  
  // Authenticate as admin
  const adminAuth = await pbServer.collection('_superusers').authWithPassword(adminEmail, adminPassword);
  const token = adminAuth.token;

  // Query tickets without sort (SDK fails with sort on this collection)
  const ticketsRes = await fetch(`${pbUrl}/api/collections/tickets/records?page=1&perPage=100`, {
    headers: { 'Authorization': `Bearer ${token}` },
  });
  
  // Sort client-side
  const sortedTickets = ticketsData.items.sort((a, b) => 
    new Date(b.created).getTime() - new Date(a.created).getTime()
  );
  
  // Extract and increment last number
  if (sortedTickets.length > 0 && sortedTickets[0].ticketNumber) {
    const lastNumber = parseInt(sortedTickets[0].ticketNumber.split('-')[2], 10);
    return `TKT-${year}-${String(lastNumber + 1).padStart(5, '0')}`;
  }
  
  return `TKT-${year}-00001`;
}
```

---

## Problema 6: "Ticket no encontrado" al ver detalle

### Fecha: 2026-04-10
### Prueba afectada: Test 7 - Ver Detalle de Ticket

### Síntomas
- Al hacer clic en un ticket de la lista, la vista de detalle muestra "Ticket no encontrado"
- La API `/api/tickets/[id]` retorna 403 Forbidden

### Análisis
1. El endpoint GET no autenticaba al usuario con PocketBase antes de consultar
2. La `listRule`/`viewRule` de PocketBase bloqueaba la consulta
3. Se necesitaba `pbServer.authStore.save(accessToken, null)` antes de `getOne()`

### Solución
**Archivo:** `src/app/api/tickets/[ticketId]/route.ts`

Se agregó autenticación antes de consultar PocketBase:
```typescript
// Authenticate user for PocketBase API rules
pbServer.authStore.save(accessToken, null);

// Get ticket with expand
const ticket = await pbServer.collection('tickets').getOne(id, {
  expand: 'department,createdBy,assignedTo',
});
```

---

## Problema 7: Campo incorrecto `client` vs `createdBy`

### Fecha: 2026-04-10
### Pruebas afectadas: Test 5, 6, 7 - Crear Ticket, Ver Lista, Ver Detalle

### Síntomas
- El código usaba `ticket.client` pero el PRD especifica `created_by` (`createdBy`)
- Los tickets antiguos tenían `client` poblado pero `createdBy` vacío
- Los filtros de acceso fallaban porque comparaban campos inexistentes

### Análisis
1. El PRD especifica `created_by` como el campo relation al usuario creador
2. La implementación original usó `client` por error
3. PocketBase ya tenía ambos campos en diferentes momentos de la migración
4. Al limpiar la base de datos, se estandarizó a `createdBy`

### Solución
**Base de datos:**
- Se verificó que el esquema de tickets usa `createdBy` (relation)
- Se migraron todos los datos existentes de `client` → `createdBy`
- Se eliminó el campo obsoleto `client`

**Archivos modificados:**
- `src/app/api/tickets/route.ts` - `createdBy` en creación y filtrado
- `src/app/api/tickets/[ticketId]/route.ts` - `createdBy` en expand y verificación de acceso
- `src/app/api/tickets/[ticketId]/history/route.ts` - `createdBy` en verificación de acceso
- `src/components/TicketDetail.tsx` - `expand?.createdBy` en UI
- `src/components/AgentTicketList.tsx` - `expand?.createdBy` en UI

---

## Problema 8: Lista de tickets vacía para usuario autenticado

### Fecha: 2026-04-10
### Prueba afectada: Test 6 - Ver Lista de Tickets

### Síntomas
- Usuario test5 crea ticket correctamente
- Pero al ir a la lista, no aparece ningún ticket
- La API `/api/tickets` retorna `items: []`

### Análisis
1. `pbServer.getFullList()` se ejecutaba sin autenticación
2. Los tokens JWT personalizados de nuestra app no son reconocidos por el SDK de PocketBase
3. La `listRule` de tickets bloqueaba la consulta porque no hay contexto de autenticación válido
4. Se necesita autenticar como admin de PocketBase para obtener todos los tickets, luego filtrar client-side

### Solución
**Archivo:** `src/app/api/tickets/route.ts`

Se creó una instancia separada de PocketBase autenticada como admin:
```typescript
// Get admin token to bypass listRule (our JWT isn't recognized by PB SDK)
const adminPb = new PocketBase(process.env.NEXT_PUBLIC_POCKETBASE_URL);
await adminPb.collection('_superusers').authWithPassword(adminEmail, adminPassword);

// Use admin to get all tickets, then filter client-side
const allTickets = await adminPb.collection('tickets').getFullList({
  expand: 'department,createdBy,assignedTo',
});

// Client-side filtering for cliente role
if (user.role === 'cliente') {
  filtered = allTickets.filter(t => t.createdBy === user.id);
}
```

---

## Configuración de Base de Datos Actualizada

### Esquema de Tickets (actualizado)
| Campo | Tipo | Descripción |
|-------|------|-------------|
| id | text | Identificador único |
| title | text | Título del ticket |
| description | text | Descripción detallada |
| category | select | hardware, software, red, otros |
| priority | select | baja, media, alta, critica |
| status | select | nuevo, en_proceso, en_espera, resuelto, reabierto, cerrado |
| ticketNumber | text | Formato TKT-YYYY-NNNNN |
| **createdBy** | relation | Usuario creador (relación a users) |
| assignedTo | relation | Agente asignado |
| department | relation | Departamento destino |
| attachments | file | Archivos adjuntos |

### Reglas de API para Tickets
- **List rule:** `@request.auth.id != ''` (cualquier usuario autenticado)
- **View rule:** Igual que list rule
- **Create rule:** `@request.auth.id != ''`
- **Update rule:** `@request.auth.role = 'supervisor' || @request.auth.role = 'agente'`
- **Delete rule:** `@request.auth.role = 'supervisor'`

### .env.local (actualizado)
```
NEXT_PUBLIC_POCKETBASE_URL=http://127.0.0.1:8090
POCKETBASE_ADMIN_EMAIL=sandra.pineda@softtek.com
POCKETBASE_ADMIN_PASSWORD=Pocketbase123!
```

---

### Ubicación correcta de la DB
```
C:\Users\sandra.pineda\OneDrive - Softtek\Documents\pocketbase\pb_data\
```

### Contenido de la DB
- **Usuarios:** 10 (cliente@test.com, agente@test.com, supervisor@test.com, etc.)
- **Departamentos:** 3 (Soporte Tecnico, Hardware, Software)
- **Tickets:** Varios

### URL de PocketBase
```
http://127.0.0.1:8090
```

### Superuser creado
```
Email: sandra.pineda@softtek.com
Password: Pocketbase123!
```

---

## Archivos de Configuración

### .env.local
```
NEXT_PUBLIC_POCKETBASE_URL=http://127.0.0.1:8090
POCKETBASE_ADMIN_EMAIL=admin@example.com
POCKETBASE_ADMIN_PASSWORD=admin123456
```

### Archivos que usan PocketBase
- `src/lib/pocketbase.ts` - cliente principal
- `src/app/api/auth/register/route.ts`
- `src/app/api/auth/login/route.ts`
- `src/app/api/tickets/route.ts`
- `src/app/api/tickets/[ticketId]/route.ts`
- Y otros en `src/app/api/`

---

## Problema 9: Cambio de Estado - Route params incorrecto

### Fecha: 2026-04-13
### Prueba afectada: Test 9 - Cambio de Estado por Agente

### Síntomas
- API retorna 404 "Ticket no encontrado"
- Log muestra: `Fetching ticket: http://.../records/undefined`

### Análisis
1. El directorio de la ruta era `[ticketId]` pero el código esperaba `id` en los params
2. Next.js 15+ pasa los params como Promise que debe resolverse con await
3. El parámetro se llama `ticketId` (nombre del directorio), no `id`

### Solución
**Archivo:** `src/app/api/tickets/[ticketId]/transition/route.ts`

Se cambió de:
```typescript
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
```
A:
```typescript
export async function POST(request: NextRequest, { params }: { params: Promise<{ ticketId: string }> }) {
  const { ticketId: id } = await params;
```

---

## Problema 10: Cambio de Estado - Formato de respuesta PocketBase inconsistente

### Fecha: 2026-04-13
### Prueba afectada: Test 9 - Cambio de Estado por Agente

### Síntomas
- Error: `oldStatus` es `undefined`
- Error: `Cannot read properties of undefined (reading 'assignedTo')`

### Análisis
1. PocketBase a veces responde con `{ data: {...} }` y otras con `{...}` directamente
2. El código accedía a `ticket.data.status` pero a veces no existía `.data`

### Solución
**Archivo:** `src/app/api/tickets/[ticketId]/transition/route.ts`

Se agregó manejo defensivo:
```typescript
const ticketData = ticket.data || ticket;
const oldStatus = ticketData.status;

// Verificación de ownership con optional chaining
if (user.role === 'agente' && ticketData.assignedTo && ticketData.assignedTo !== user.id) {
```

---

## Problema 11: Transiciones de estado no conforme a PRD

### Fecha: 2026-04-13
### Prueba afectada: Test 9 - Cambio de Estado por Agente

### Síntomas
- Algunas transiciones que deberían ser válidas según PRD eran rechazadas

### Análisis
El código tenía transiciones incorrectas según el PRD:
```typescript
// Incorrecto
nuevo: ['en_proceso', 'cerrado'],
en_proceso: ['nuevo', 'en_espera', 'resuelto'],
// ...etc
```

### Solución
Se actualizaron las transiciones conforme al PRD:
```typescript
// PRD state machine transitions
const validTransitions = {
  nuevo: ['en_proceso'],
  en_proceso: ['en_espera', 'resuelto'],
  en_espera: ['en_proceso'],
  resuelto: ['cerrado', 'reabierto'],
  reabierto: ['en_proceso'],
  cerrado: [],
};
```

También se actualizó en los componentes frontend:
- `src/components/AgentTicketList.tsx`
- `src/components/TicketActions.tsx`

---

## Estado de Tests

| Test | Estado | Notas |
|------|--------|-------|
| 1. Registro de Usuario | ✅ PASS | Fix: credentials: 'include' |
| 2. Inicio de Sesión | ✅ PASS | Fix: credentials: 'include' |
| 3. Verificación de Sesión | ✅ PASS | |
| 4. Rutas Protegidas | ✅ PASS | |
| 5. Crear Ticket | ✅ PASS | Fixes: fecha, departamento, número secuencial, campo createdBy |
| 6. Ver Lista de Tickets | ✅ PASS | Fixes: fecha mapeada, auth admin para consultar, filtro por createdBy |
| 7. Ver Detalle de Ticket | ✅ PASS | Fix: auth antes de consultar PocketBase |
| 8. Agente Tomar Ticket | ✅ PASS | |
| 9. Cambio de Estado | ✅ PASS | Fix: params, formato response, transiciones PRD |
| 10. Reasignar Ticket | ✅ PASS | |
| 11. Cambiar Prioridad | ✅ PASS | |
| 12. Agregar Comentario | ✅ PASS | |
| 13. Ver Historial | ✅ PASS | Fix: fetch nativo, campos snake_case |
| 14. Buscar Tickets | ✅ PASS | Fix: debounce, skeleton solo en carga inicial |

---

## Problema 10: Botón de reasignar no aparece en lista de tickets

### Fecha: 2026-04-13
### Prueba afectada: Test 10 - Reasignar Ticket

### Síntomas
- En la lista de tickets de agente, al hacer clic en el botón ⋯ no aparece opción "Reasignar"
- El popup muestra el ID del agente en lugar del nombre

### Análisis
1. `AgentTicketList.tsx` no pasaba las props `onReassign` y `onPriorityChange` a `TicketActions`
2. Las funciones `handleReassign` y `handlePriorityChange` no existían en el componente
3. La API `/api/agents` devuelve campos como `first_name`/`last_name` pero el componente esperaba `firstName`/`lastName`
4. El componente `SelectValue` de shadcn no muestra automáticamente el texto del `SelectItem` seleccionado

### Solución
1. **Agregué** funciones `handleReassign` y `handlePriorityChange` en `AgentTicketList.tsx`
2. **Agregué** las props a `TicketActions` en la línea 405-410
3. **Normalicé** campos en `TicketActions.tsx` línea 100-110
4. **Rendericé** manualmente el nombre en `SelectValue`

### Archivos modificados
- `src/components/AgentTicketList.tsx` - agregadas funciones y props
- `src/components/TicketActions.tsx` - normalización de campos y render de nombre

---

## Problema 11: Error 404 al reasignar ticket

### Fecha: 2026-04-13
### Prueba afectada: Test 10 - Reasignar Ticket

### Síntomas
- Al hacer clic en "Reasignar", retorna error: "Missing required record id"
- Error en `pb.collection('tickets').getOne(id)`

### Análisis
1. El directorio de la ruta era `[ticketId]` pero el código esperaba `{ id }`
2. En Next.js App Router, el nombre del directorio debe coincidir con el parámetro

### Solución
1. **Corregí** el nombre del parámetro: `const { ticketId: id } = await params`

### Archivos modificados
- `src/app/api/tickets/[ticketId]/reassign/route.ts` - corregido parámetro

---

## Problema 12: Error 404 en ticket_history

### Fecha: 2026-04-13
### Prueba afectada: Test 10 - Reasignar Ticket

### Síntomas
- La reasignación del ticket funciona pero retorna error al guardar historial
- Error: "Missing or invalid collection context"

### Análisis
1. La colección `ticket_history` no existe en PocketBase
2. El código usaba `pb.collection()` (instancia compartida sin auth de admin)
3. Otras rutas usan `pbServer` con autenticación de admin

### Solución
1. **Cambié** a usar `pbServer` con autenticación de admin
2. **Envolví** la creación de historial en try-catch para continuar si falla

### Archivos modificados
- `src/app/api/tickets/[ticketId]/reassign/route.ts` - usado pbServer con admin auth

---

## Problema 13: Error al cambiar prioridad (test 11)

### Fecha: 2026-04-13
### Prueba afectada: Test 11 - Cambiar Prioridad

### Síntomas
1. Error inicial: "Missing required record id" (404)
2. Segundo error: "Missing or invalid collection context" (colección no existía)
3. Tercer error: "Only superusers can perform this action" (API rules)
4. Cuarto error: "Failed to create record" (400)

### Análisis
1. **Directorio de ruta**: El directorio era `[ticketId]` pero el código esperaba `{ id }` en params
2. **Colección**: No existía `ticket_history`, había una colección llamada `history` con campos diferentes
3. **Nombres de campos**: No coincidían con PRD
   - Código: `ticketId`, `changedBy`, `fieldChanged`, `oldValue`, `newValue`
   - PRD: `ticket_id`, `changed_by`, `field_changed`, `old_value`, `new_value`
4. **API rules**: Colección `ticket_history` tenía reglas que impedían create
5. **Autenticación**: Código usaba `pb` (instancia compartida) en lugar de `pbServer` con admin auth

### Solución
1. **Creé** colección `ticket_history` en PocketBase con campos según PRD
2. **Renombré** campos de `history` (text) a nombres correctos del PRD
3. **Actualicé** API rules: `createRule: '@request.auth.id != ""'`
4. **Corregí** código en priority/route.ts:
   - `const { ticketId: id } = await params`
   - Usar `pbServer` con admin auth para crear historial
   - Nombres de campos: `ticket_id`, `changed_by`, `field_changed`, `old_value`, `new_value`

### Archivos modificados
- `src/app/api/tickets/[ticketId]/priority/route.ts`
- `src/app/api/tickets/[ticketId]/reassign/route.ts`
- `src/app/api/tickets/[ticketId]/transition/route.ts`
- `src/app/api/tickets/[ticketId]/route.ts`
- `src/app/api/tickets/[ticketId]/history/route.ts`
- `src/components/TicketDetail.tsx`

### Colección creada en PocketBase
- Nombre: `ticket_history`
- Campos: `ticket_id`, `field_changed`, `old_value`, `new_value`, `changed_by`
- API rules: listRule, viewRule, createRule = `@request.auth.id != ""`

---

## Problema 14: Historial de ticket no se muestra (colección ticket_history rota)

### Fecha: 2026-04-13
### Prueba afectada: Test 13 - Ver Historial de Ticket

### Síntomas
- Al abrir el detalle de un ticket, la sección "Historial de Cambios" muestra "No hay cambios registrados"
- El ticket tiene cambios de estado y prioridad registrados en la base de datos
- La API `/api/tickets/[ticketId]` retorna `history: []`

### Análisis

La colección `ticket_history` en PocketBase tiene un problema grave: **cualquier query con parámetros adicionales falla con error 400** ("Something went wrong while processing your request").

Esto incluye:
- `sort`: cualquier valor (`created`, `-created`, etc.)
- `perPage`: cualquier valor
- `filter`: cualquier filtro (`ticket_id='xxx'`, `ticketId='xxx'`)
- `expand`: cualquier relación

Métodos que **NO funcionan**:
1. `pb.collection('ticket_history').getList()` - SDK falla con 400
2. `pb.send()` con parámetros de query - falla con 400
3. `fetch()` con parámetros en la URL - falla con 400
4. `pbServer` con admin auth - falla con 400
5. Instancia fresca de PocketBase - falla con 400

El **único método que funciona** es:
```typescript
globalThis.fetch(`${pbUrl}/api/collections/ticket_history/records`, {
  method: 'GET',
  headers: { 'Authorization': `Bearer ${adminToken}` },
})
```

Sin ningún parámetro de query. Luego el filtrado se hace client-side.

**Problema adicional: nombres de campos**
Las migraciones crearon los campos con nombres en camelCase (`ticketId`, `fieldChanged`, `oldValue`, `newValue`, `changedBy`) pero PocketBase los guardó como campos de texto, no como relaciones. Los campos reales en la DB son:
- `ticket_id` (text) - NO relation
- `field_changed` (text)
- `old_value` (text)
- `new_value` (text)
- `changed_by` (text) - NO relation

### Solución

**Archivo:** `src/app/api/tickets/[ticketId]/route.ts`

1. **Obtener todos los registros de historial** sin parámetros de query:
```typescript
const response = await globalThis.fetch(`${pbUrl}/api/collections/ticket_history/records`, {
  method: 'GET',
  headers: { 'Authorization': `Bearer ${adminToken}` },
});

if (response.ok) {
  const historyData = await response.json();
  // Filter client-side by ticket_id
  history = (historyData.items || [])
    .filter((item: any) => item.ticket_id === id)
    .map((item: any) => ({
      id: item.id,
      fieldChanged: item.field_changed,
      oldValue: item.old_value,
      newValue: item.new_value,
      createdAt: item.created,
    }));
}
```

2. **Endpoints de escritura corregidos** para usar snake_case:
   - `src/app/api/tickets/[ticketId]/transition/route.ts`
   - `src/app/api/tickets/[ticketId]/priority/route.ts`
   - `src/app/api/tickets/[ticketId]/reassign/route.ts`
   - `src/app/api/tickets/[ticketId]/route.ts` (PATCH handler)

Todos usan ahora:
```typescript
await pbServer.collection('ticket_history').create({
  ticket_id: id,
  changed_by: user.id,
  field_changed: 'status', // o 'priority', 'assignedTo'
  old_value: oldStatus,
  new_value: newStatus,
});
```

3. **Frontend actualizado** (`TicketDetail.tsx`) para usar campos camelCase que la API retorna:
   - `fieldChanged`, `oldValue`, `newValue`, `createdAt`

### Archivos modificados
- `src/app/api/tickets/[ticketId]/route.ts` - lectura de historial con fetch nativo
- `src/app/api/tickets/[ticketId]/transition/route.ts` - snake_case en escritura
- `src/app/api/tickets/[ticketId]/priority/route.ts` - snake_case en escritura
- `src/app/api/tickets/[ticketId]/reassign/route.ts` - snake_case en escritura
- `src/components/TicketDetail.tsx` - interfaz History actualizada

### Lecciones aprendidas
1. **La colección `ticket_history` está corrupta/rota** en PocketBase - no acepta parámetros de query
2. **Solución workaround**: obtener todos los registros y filtrar en el servidor
3. **Campos snake_case** en la DB vs **camelCase** en el frontend - la API hace el mapeo
4. **`globalThis.fetch` nativo** funciona cuando el SDK de PocketBase falla
5. Si se necesita pagination, habrá que implementarla client-side o reparar la colección en PocketBase

---

## Problema 15: Número de ticket no incrementa (siempre TKT-2026-00002)

### Fecha: 2026-04-13
### Prueba afectada: Test 5 - Crear Ticket

### Síntomas
- Cada nuevo ticket creado siempre recibe el número TKT-2026-00002
- El número no incrementa secuencialmente (debería ser 00003, 00004, etc.)
- Todos los tickets creados después del primero tienen el mismo número

### Análisis
La función `generateTicketNumber()` intentaba obtener el último ticket ordenando por fecha `created`:
```typescript
const sortedTickets = tickets.sort((a, b) =>
  new Date(b.created).getTime() - new Date(a.created).getTime()
);
```

El problema es que **los tickets no tienen el campo `created`** cuando se consultan sin parámetros de query. El valor viene como `undefined`, por lo que el ordenamiento falla y siempre termina usando el primer ticket de la lista (`TKT-2026-00001`) como referencia, generando siempre `TKT-2026-00002`.

### Solución

**Archivo:** `src/app/api/tickets/route.ts`

En lugar de depender de la fecha `created` (que puede no estar presente), se extrae el **número máximo directamente del campo `ticketNumber`** de todos los tickets:

```typescript
// Find the maximum ticket number by parsing ticketNumber field directly
let maxNumber = 0;
for (const ticket of items) {
  const num = ticket.ticketNumber;
  if (num && num.startsWith(`TKT-${year}-`)) {
    const numPart = num.split('-')[2]; // e.g., "00002"
    const numVal = parseInt(numPart, 10);
    if (!isNaN(numVal) && numVal > maxNumber) {
      maxNumber = numVal;
    }
  }
}

const newNumber = maxNumber + 1;
const result = `TKT-${year}-${String(newNumber).padStart(5, '0')}`;
```

Esto garantiza que siempre se encuentre el número más alto existente y se incremente correctamente, independientemente del orden de los resultados o la presencia de campos de fecha.

### Archivos modificados
- `src/app/api/tickets/route.ts` - función `generateTicketNumber()` reescrita

---

## Problema 16: Input de búsqueda pierde el foco al escribir

### Fecha: 2026-04-13
### Prueba afectada: Test 14 - Buscar Tickets

### Síntomas
- Al escribir en el campo de búsqueda, el input perdía el foco en cada tecla
- El usuario tenía que hacer clic en el campo de búsqueda después de cada letra
- La búsqueda funcionaba pero era imposible escribir fluidamente

### Análisis

El problema estaba en cómo se manejaba el estado `loading` en los componentes `AgentTicketList.tsx` y `TicketList.tsx`:

```typescript
// Problema: loading se activaba en CADA cambio de filtro
async function fetchTickets() {
  setLoading(true); // <-- Esto mostraba Skeleton en cada tecla
  
  // ... fetch ...
  
  setLoading(false);
}

// Y en el useEffect dependency:
}, [page, activeTab, filters.status, filters.priority, filters.category, filters.search]);
```

Cuando `loading` cambiaba a `true`, el componente renderizaba **solo elementos Skeleton**:
```typescript
if (loading) {
  return <Skeleton />; // input de búsqueda se desmonta completamente
}
```

Esto causaba que:
1. Al escribir una letra → `filters.search` cambia → `useEffect` se ejecuta
2. `setLoading(true)` → el input se desmonta (Skeleton toma su lugar)
3. Fetch completa → `setLoading(false)` → el input se remonta
4. El input remontado pierde el foco

### Solución

**Archivos:** `src/components/AgentTicketList.tsx`, `src/components/TicketList.tsx`

1. **Debounce en la búsqueda**: Solo trigger el fetch después de 300ms de inactividad
2. **Skeleton solo en carga inicial**: No mostrar skeleton en cambios de filtros

```typescript
const [debouncedSearch, setDebouncedSearch] = useState('');
const [isInitialLoad, setIsInitialLoad] = useState(true);
const searchTimerRef = useRef<NodeJS.Timeout | null>(null);

// Debounce search input (300ms)
const handleSearchChange = (value: string) => {
  setFilters(prev => ({ ...prev, search: value }));
  if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
  searchTimerRef.current = setTimeout(() => {
    setDebouncedSearch(value);
  }, 300);
};

// Solo skeleton en carga inicial
async function fetchTickets() {
  if (isInitialLoad) {
    setLoading(true);
  }
  // ... fetch ...
  finally {
    setLoading(false);
    setIsInitialLoad(false);
  }
}

// useEffect usa debouncedSearch en lugar de filters.search
}, [page, activeTab, filters.status, filters.priority, filters.category, debouncedSearch]);
```

### Archivos modificados
- `src/components/AgentTicketList.tsx` - debounce + skeleton condicional
- `src/components/TicketList.tsx` - debounce + skeleton condicional

### Lecciones aprendidas
1. **No usar skeleton en cada re-fetch** - solo en carga inicial
2. **Debounce en búsqueda** - evitar peticiones excesivas al API
3. **Separar estado de carga inicial de recargas** - `isInitialLoad` flag

---

1. **Siempre verificar que PocketBase esté corriendo** antes de hacer pruebas
2. **La DB correcta está en Documents/pocketbase/pb_data/**, no en el directorio del proyecto
3. **Agregar `credentials: 'include'`** en todos los fetch que interactúen con APIs autenticadas
4. **El superuser de PocketBase** es `sandra.pineda@softtek.com / Pocketbase123!`
5. **Parámetros de ruta**: Si el directorio es `[ticketId]`, el parámetro se llama `ticketId`, no `id`
6. **Consistencia con PRD**: Verificar nombres de campos contra PRD antes de crear código
7. **API rules de PocketBase**: Cuando se crea una colección, verificar que tenga las reglas correctas para allow create/read
8. **Admin auth en APIs**: Para operaciones que requieren autenticación consistente, usar `pbServer` con admin auth
9. **Colección ticket_history**: Usa fetch nativo sin parámetros, filtra client-side
10. **Campo `created` en PocketBase**: Puede no estar presente al consultar sin parámetros; no depender de él para ordenamiento
11. **No usar skeleton en cada re-fetch** - solo en carga inicial para evitar pérdida de foco
12. **Debounce en búsqueda** - evitar peticiones excesivas y mejorar UX
13. **Archivos modificados durante debug de priority:**
   - `src/app/api/tickets/[ticketId]/priority/route.ts` - corregido parámetro, usado pbServer
   - `src/app/api/tickets/[ticketId]/reassign/route.ts` - actualizados nombres de campos
   - `src/app/api/tickets/[ticketId]/transition/route.ts` - actualizados nombres de campos
   - `src/app/api/tickets/[ticketId]/route.ts` - actualizados nombres de campos
   - `src/app/api/tickets/[ticketId]/history/route.ts` - corregido parámetro y filtro
   - `src/components/TicketDetail.tsx` - actualizados nombres de campos en interfaz History