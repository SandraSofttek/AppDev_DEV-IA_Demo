---
status: completed
phase: 02-dashboard-y-gesti-n-de-departamentos
source: 02-01-SUMMARY.md, 02-02-SUMMARY.md
started: 2026-04-13T21:30:00Z
updated: 2026-04-15
---

## Current Test

number: 13
name: Actualizar Métricas
result: PASS
completed: 2026-04-15

---

## Tests

### 1. Crear Departamento
expected: Iniciar sesión como supervisor. Navegar a la página de departamentos. Hacer clic en "Crear Departamento". Llenar nombre, descripción, email de contacto. Guardar. Verificar que el nuevo departamento aparezca en la lista con estado activo.
result: PASS

### 2. Editar Departamento
expected: En la lista de departamentos, hacer clic en el botón de editar. Modificar el nombre o descripción. Guardar. Verificar que los cambios se reflejen.
result: PASS

### 3. Desactivar Departamento (sin tickets abiertos)
expected: Seleccionar un departamento que NO tenga tickets abiertos. Hacer clic en "Desactivar". Confirmar. Verificar que el departamento cambie a inactivo.
result: PASS

### 4. Desactivar Departamento (con tickets abiertos)
expected: Seleccionar un departamento que TENGA tickets abiertos. Hacer clic en "Desactivar". Verificar mensaje de error y que NO se desactive.
result: PASS
evidence: Mensaje "No se puede desactivar el departamento porque tiene 1 ticket(s) abierto(s)"

### 5. Ver Lista de Agentes por Departamento
expected: En la lista de departamentos, hacer clic. Verificar que se muestre lista de agentes con nombre y email.
result: PASS
note: Funcionalidad "Ver Agentes" fue implementada durante las pruebas

### 6. Asignar Agente a Departamento
expected: En la vista de agentes, hacer clic en "Asignar Agente". Seleccionar un agente. Verificar que aparezca en la lista.
result: PASS

### 7. Desasignar Agente de Departamento
expected: En la lista de agentes, hacer clic en "Desasignar". Confirmar. Verificar que ya no aparezca.
result: PASS

### 8. Ver Dashboard KPIs
expected: Verificar 5 cards con conteo de tickets por estado (NUEVO, EN_PROCESO, EN_ESPERA, RESUELTO, CERRADO).
result: PASS

### 9. Ver Distribución por Prioridad
expected: Verificar distribución de tickets por prioridad con códigos de color (verde/amarillo/naranja/rojo).
result: PASS

### 10. Ver Carga por Agente
expected: Verificar tabla con carga de trabajo: email, tickets asignados, abiertos, resueltos, tasa resolución.
result: PASS
note: Muestra nombre en lugar de email (mejora futura)

### 11. Ver Tiempo Promedio de Resolución
expected: Verificar KPI con tiempo promedio de resolución en horas o días.
result: PASS
note: Se muestra en horas

### 12. Ver Tickets Abiertos > 7 Días
expected: Verificar lista de tickets abiertos > 7 días con enlace al detalle.
result: PASS
note: Lista vacía (no hay tickets viejos en BD)

### 13. Actualizar Métricas
expected: Recargar página (F5). Verificar que las métricas se actualicen correctamente.
result: PASS

---

## Summary

total: 13
passed: 13
issues: 0
pending: 0
skipped: 0
blocked: 0

## Bugs Corregidos Durante Testing

1. **Auto-cancelación en APIs departments** - SDK PocketBase cancelaba peticiones concurrentes
2. **Dropdown departamentos no funcionaba** - API requería rol supervisor, pero clientes también lo usan
3. **Departamentos inactivos visibles** - Dropdown mostraba todos incluyendo inactivos
4. **Sin botón "Ver Agentes"** - Funcionalidad no existía, fue implementada
5. **Sin botón Volver** - Faltaban botones de navegación en páginas de supervisor

## Mejoras Identificadas

- Página `/tickets` no existe para supervisores (pendiente)
- Tabla de carga por agente muestra nombre en lugar de email
- Considerar agregar botón de "Ver Agentes" también en el modal de edición

---

## Gaps

[none]

---
*UAT completada: 2026-04-15*
