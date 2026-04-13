# Problemas y Soluciones - Phase 1

**Fecha:** 2026-04-08
**Proyecto:** Help Desk - GSD-Ejercicio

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

## Pendiente

- [ ] Testing de flujos de agente
- [ ] Testing de detalle de tickets
- [ ] Testing de búsqueda