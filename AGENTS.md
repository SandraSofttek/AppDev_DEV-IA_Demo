# Directivas para Agentes

## Idioma

- **Todas las respuestas** de los agentes deben estar en **español**.
- **Todos los documentos generados** deben estar en **español**.
- Los comentarios en código deben estar en español cuando sea posible.
- Los mensajes de commit deben seguir el formato convencional en español.

## Ejemplos

### Commits
```
feat(auth): implementar registro de usuarios con verificación de email
fix(workspace): corregir validación de slug único
docs(phase-2): agregar verificación de requisitos
```

### Documentación
```markdown
## Estado del Proyecto

| Métrica | Valor |
|---------|-------|
| Fases completadas | 1/4 |
| Planes ejecutados | 3/3 |
```

<!-- GSD:project-start source:PROJECT.md -->
## Project

**Help Desk - Sistema de Gestión de Tickets**

Sistema centralizado de gestión de tickets de soporte técnico para TechSupport Solutions S.A. Permite a clientes crear tickets de soporte, agentes gestionarlos y supervisores monitorear el rendimiento del equipo mediante dashboards y métricas.

**Core Value:** Centralizar y automatizar la gestión de solicitudes de soporte técnico para mejorar la eficiencia del equipo y la satisfacción del cliente.

### Constraints

- **Tech Stack**: Next.js + shadcn/ui + PocketBase — ya definido en PRD
- **Adjuntos**: Máximo 3 archivos por ticket, 5MB cada uno, tipos: png, jpeg, pdf, zip
- **Ticket Number Format**: TKT-YYYY-NNNNN (ej. TKT-2026-00001)
- **Auto-cierre**: Tickets resueltos cierran automáticamente después de 48h
<!-- GSD:project-end -->

<!-- GSD:stack-start source:STACK.md -->
## Technology Stack

Technology stack not yet documented. Will populate after codebase mapping or first phase.
<!-- GSD:stack-end -->

<!-- GSD:conventions-start source:CONVENTIONS.md -->
## Conventions

Conventions not yet established. Will populate as patterns emerge during development.
<!-- GSD:conventions-end -->

<!-- GSD:architecture-start source:ARCHITECTURE.md -->
## Architecture

Architecture not yet mapped. Follow existing patterns found in the codebase.
<!-- GSD:architecture-end -->

<!-- GSD:skills-start source:skills/ -->
## Project Skills

| Skill | Description | Path |
|-------|-------------|------|
| pocketbase-best-practices | PocketBase development best practices covering collection design, API rules, authentication, SDK usage, query optimization, realtime subscriptions, file handling, and deployment. Use when building PocketBase backends, designing schemas, implementing access control, setting up auth flows, or optimizing performance. | `.agents/skills/pocketbase-best-practices/SKILL.md` |
<!-- GSD:skills-end -->

<!-- GSD:workflow-start source:GSD defaults -->
## GSD Workflow Enforcement

Before using Edit, Write, or other file-changing tools, start work through a GSD command so planning artifacts and execution context stay in sync.

Use these entry points:
- `/gsd-quick` for small fixes, doc updates, and ad-hoc tasks
- `/gsd-debug` for investigation and bug fixing
- `/gsd-execute-phase` for planned phase work

Do not make direct repo edits outside a GSD workflow unless the user explicitly asks to bypass it.
<!-- GSD:workflow-end -->

<!-- GSD:profile-start -->
## Developer Profile

> Profile not yet configured. Run `/gsd-profile-user` to generate your developer profile.
> This section is managed by `generate-claude-profile` -- do not edit manually.
<!-- GSD:profile-end -->
