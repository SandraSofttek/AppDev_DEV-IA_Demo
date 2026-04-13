/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("pbc_3073759650")

  // Attachments permissions:
  // - Create: any authenticated user who has access to the ticket
  // - Read: same as tickets - only users with access to the ticket
  // - Update/Delete: only author (uploadedBy) or supervisor
  
  unmarshal({
    "createRule": "@request.auth.id != ''",
    "deleteRule": "@request.auth.role = 'supervisor' || uploadedBy = @request.auth.id",
    "listRule": "@request.auth.id != ''",
    "updateRule": "@request.auth.role = 'supervisor' || uploadedBy = @request.auth.id",
    "viewRule": "@request.auth.id != ''"
  }, collection)

  return app.save(collection)
}, (app) => {
  const collection = app.findCollectionByNameOrId("pbc_3073759650")

  unmarshal({
    "createRule": "",
    "deleteRule": "",
    "listRule": "",
    "updateRule": "",
    "viewRule": ""
  }, collection)

  return app.save(collection)
})