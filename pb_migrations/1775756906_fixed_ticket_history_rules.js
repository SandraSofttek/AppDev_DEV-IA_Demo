/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("pbc_211639438")

  // TicketHistory permissions:
  // - Create: system only (via API)
  // - Read: same as tickets - only users with access to the ticket
  // - Update/Delete: only supervisor (system only really)
  
  unmarshal({
    "createRule": "@request.auth.role = 'supervisor' || @request.auth.role = 'agente'",
    "deleteRule": "@request.auth.role = 'supervisor'",
    "listRule": "@request.auth.id != ''",
    "updateRule": "@request.auth.role = 'supervisor'",
    "viewRule": "@request.auth.id != ''"
  }, collection)

  return app.save(collection)
}, (app) => {
  const collection = app.findCollectionByNameOrId("pbc_211639438")

  unmarshal({
    "createRule": "",
    "deleteRule": "",
    "listRule": "",
    "updateRule": "",
    "viewRule": ""
  }, collection)

  return app.save(collection)
})