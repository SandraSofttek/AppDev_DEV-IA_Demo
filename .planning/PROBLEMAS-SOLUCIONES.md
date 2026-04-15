# Problemas y Soluciones

**Proyecto:** Help Desk - GSD-Ejercicio

---

## Phase 1: Autenticación y Gestión de Tickets

**Fecha:** 2026-04-08

---

## Problema 1: Login fallaba con credenciales válidas

### Síntomas
- POST /api/auth/register → 201 OK (usuario creado)
- POST /api/auth/login → 401 "Credenciales inválidas"

### Causa Raíz
El registro usaba bcrypt para hashear la password antes de guardarla en PocketBase:
```typescript
// Antes (incorrecto)
const passwordHash = await hashPassword(password);
await pb.collection('users').create({ password: passwordHash, ... });
```

PocketBase internamente hashea las passwords con bcrypt. Al pasar un hash ya calculado, PocketBase hacía double-hash, lo que resultaba en un hash diferente al esperado.

### Solución
Cambiar el login para usar el método nativo de PocketBase `authWithPassword()`:
```typescript
// Después (correcto)
const authData = await pb.collection('users').authWithPassword(email, password);
user = authData.record;
```

---

## Problema 2: Filtros de PocketBase fallaban en servidor

### Síntomas
- GET /api/tickets → 500 "Something went wrong while processing your request"
- El error ocurría solo desde el servidor de Next.js, no desde curl directo

### Causa Raíz
El singleton de PocketBase en `src/lib/pocketbase.ts` conservaba estado de autenticación de requests anteriores, causando conflictos cuando se hacía queries desde el servidor.

### Solución
Crear una instancia fresca de PocketBase en cada API route:
```typescript
// Crear una nueva instancia sin estado de auth
const pbServer = new PocketBase(process.env.NEXT_PUBLIC_POCKETBASE_URL || 'http://127.0.0.1:8090');
```

 adicional, usar filtrado client-side como workaround temporal:
```typescript
const allTickets = await pbServer.collection('tickets').getFullList();
// Filtrar en JavaScript
let filtered = allTickets.filter(t => t.client === user.id);
```

---

## Problema 3: JWT token no incluía departmentId

### Síntomas
- El token JWT no tenía el campo departmentId
- Las queries de tickets para agentes fallaban porque no podían filtrar por departamento

### Causa Raíz
La función `generateToken` no incluía `departmentId` en el payload del JWT.

### Solución
Agregar departmentId al generar el token:
```typescript
export async function generateToken(user: User): Promise<string> {
  const token = await new SignJWT({
    id: user.id,
    // ... otros campos
    departmentId: user.departmentId || '',
    active: user.active ?? true,
  })
  // ...
}
```

---

## Problema 4: UI muestra 404 después de login exitoso

### Síntomas
- Login desde la UI era exitoso (devuelve user data y cookies)
- Después del login, la página mostraba "404 This page could not be found"

### Causa Raíz
El componente AuthForm usaba `router.push('/dashboard')` pero:
1. La ruta `/dashboard` no existía
2. Además, Next.js client-side navigation no funcionaba bien con el cambio de estado de auth

### Solución
Cambiar la navegación para forzar recarga completa de página:
```typescript
// Antes (incorrecto)
router.push('/dashboard');

// Después (correcto)  
window.location.replace('/');
```

Esto fuerza que el navegador haga una solicitud completa a la raíz, donde el componente `page.tsx` hace la verificación de auth y muestra el Dashboard correctamente.

---

## Problema 5: Comments API fallaba

### Síntomas
- POST /api/tickets/[id]/comments → "Failed to create record"
- GET /api/tickets/[id]/comments → 500 "Something went wrong"

### Causas Raíz
1. **Creación:** El campo `esInterno` en PocketBase estaba marcado como `required: true`, pero PocketBase no aceptaba el valor booleano correctamente
2. **Lectura:** Los filtros de PocketBase fallaban desde el servidor (mismo problema que tickets)

### Solución
1. Actualizar la colección en PocketBase para que `esInterno` no sea requerido
2. Usar filtrado client-side:
```typescript
const allComments = await pb.collection('comments').getFullList();
let filtered = allComments.filter(c => c.ticket === id);
```

---

## Estado Actual

- [x] Registro de usuarios funciona
- [x] Login funciona  
- [x] Sesión persiste (JWT en cookie httpOnly)
- [x] Crear tickets funciona
- [x] Listar tickets funciona (con workaround de filtrado client-side)
- [x] UI funciona en navegador (Dashboard muestra correctamente)
- [x] Crear comentarios funciona
- [x] Listar comentarios funciona

## Pendiente Phase 1

- [ ] Testing de flujos de agente
- [ ] Testing de detalle de tickets
- [ ] Testing de búsqueda

---

## Phase 2: Dashboard y Gestión de Departamentos

**Fecha:** 2026-04-15

---

## Problema 1: Auto-cancelación en APIs de Departments

### Síntomas
- GET /api/departments → 500 "Error al obtener departamentos"
- Error: "ClientResponseError 0: The request was aborted (most likely autocancelled)"
- Ocurría solo en el navegador, no en curl

### Causa Raíz
La instancia `pb` global en `@/lib/pocketbase` compartía estado de autenticación entre requests concurrentes. El SDK de PocketBase auto-cancela peticiones si detecta múltiples requests simultáneos con la misma instancia.

### Solución
Aplicar patrón `getAdminPB()` en las 3 APIs de departments:
```typescript
// Crear nueva instancia por request
async function getAdminPB() {
  const pb = new PocketBase(process.env.NEXT_PUBLIC_POCKETBASE_URL || 'http://127.0.0.1:8090');
  const adminEmail = process.env.POCKETBASE_ADMIN_EMAIL || 'sandra.pineda@softtek.com';
  const adminPassword = process.env.POCKETBASE_ADMIN_PASSWORD || 'Pocketbase123!';
  await pb.admins.authWithPassword(adminEmail, adminPassword);
  return pb;
}

// Usar en cada endpoint
export async function GET(request: NextRequest) {
  const pb = await getAdminPB();
  const departments = await pb.collection('departments').getList(...);
}
```

### Archivos Modificados
- `src/app/api/departments/route.ts`
- `src/app/api/departments/[id]/route.ts`
- `src/app/api/departments/[id]/agents/route.ts`

---

## Problema 2: Dropdown de Departamentos no funcionaba

### Síntomas
- En la página "Crear Nuevo Ticket", el dropdown de departamento no mostraba opciones
- No había errores en consola

### Causa Raíz
La API `/api/departments` requería rol `supervisor`, pero los clientes también necesitan ver departamentos para crear tickets.

### Solución
Modificar GET de departments para permitir cualquier usuario autenticado:
```typescript
// Todos los usuarios autenticados pueden ver departamentos
// Solo supervisores pueden crear/editar/eliminar
```

---

## Problema 3: Departamentos inactivos visibles en dropdown

### Síntomas
- El dropdown de departamentos mostraba todos, incluyendo los inactivos

### Causa Raíz
El GET de departments no filtraba por `active=true` para usuarios no-supervisores.

### Solución
Filtrar por `active=true` según rol:
```typescript
let filter = '';
if (userRole !== 'supervisor') {
  filter = 'active = true';
} else if (activeFilter !== null) {
  filter = `active = ${activeFilter === 'true'}`;
}
```

---

## Problema 4: Funcionalidad "Ver Agentes" no existía

### Síntomas
- No había forma de ver/agregar agentes a un departamento desde la UI

### Solución
1. Crear componente `DepartmentAgents.tsx` con:
   - Lista de agentes asignados
   - Botón "Asignar Agente"
   - Botón "Desasignar"
2. Crear API `/api/users` para listar agentes disponibles
3. Agregar endpoint DELETE en `/api/departments/:id/agents`
4. Agregar botón "Ver Agentes" en `DepartmentList.tsx`

### Archivos Creados
- `src/components/DepartmentAgents.tsx`
- `src/app/api/users/route.ts`

### Archivos Modificados
- `src/app/api/departments/[id]/agents/route.ts` (agregado DELETE)
- `src/components/DepartmentList.tsx`

---

## Problema 5: Faltaban botones de navegación

### Síntomas
- No había forma de volver al Dashboard desde la página de Departamentos
- Botón "Mis Tickets" iba a ruta inexistente

### Solución
Agregar botones en `departments/page.tsx`:
- "← Dashboard" → `/supervisor`
- "Cerrar Sesión"

### Pendiente
- Crear página `/tickets` para supervisores
- Eliminar botón "Mis Tickets" temporal

---

## Estado Actual Phase 2

- [x] Gestión de departamentos funciona (CRUD)
- [x] Desactivar con validación de tickets abiertos
- [x] Ver/Asignar/Desasignar agentes
- [x] Dashboard muestra KPIs, prioridad, carga, tiempo promedio
- [x] Lista de tickets > 7 días funciona
- [x] Métricas se actualizan al recargar

## Pendiente Phase 2

- [ ] Página `/tickets` para supervisores
- [ ] Mejorar tabla de carga: mostrar email en lugar de nombre
- [ ] Agregar botón "Ver Agentes" también en modal de edición