/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("pbc_3306545694")

  // Tickets permissions:
  // - Create: any authenticated user
  // - Read: cliente sees own tickets, agente sees department tickets, supervisor sees all
  // - Update: agente if assigned, supervisor can update any
  // - Delete: only supervisor
  
  unmarshal({
    "createRule": "@request.auth.id != ''",
    "deleteRule": "@request.auth.role = 'supervisor'",
    "listRule": "@request.auth.role = 'supervisor' || (@request.auth.role = 'agente' && departmentId = @request.auth.departmentId) || (@request.auth.role = 'cliente' && createdBy = @request.auth.id)",
    "updateRule": "(@request.auth.role = 'agente' && assignedTo = @request.auth.id) || @request.auth.role = 'supervisor'",
    "viewRule": "@request.auth.role = 'supervisor' || (@request.auth.role = 'agente' && departmentId = @request.auth.departmentId) || (@request.auth.role = 'cliente' && createdBy = @request.auth.id)"
  }, collection)

  return app.save(collection)
}, (app) => {
  const collection = app.findCollectionByNameOrId("pbc_3306545694")

  unmarshal({
    "createRule": "",
    "deleteRule": "",
    "listRule": "",
    "updateRule": "",
    "viewRule": ""
  }, collection)

  return app.save(collection)
})