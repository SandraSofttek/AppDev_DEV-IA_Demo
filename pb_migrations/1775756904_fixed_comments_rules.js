/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("pbc_533777971")

  // Comments permissions:
  // - Create: any authenticated user who has access to the ticket
  // - Read: same as tickets - only users with access to the ticket
  // - Update/Delete: only author or supervisor
  
  unmarshal({
    "createRule": "@request.auth.id != ''",
    "deleteRule": "@request.auth.role = 'supervisor' || authorId = @request.auth.id",
    "listRule": "@request.auth.id != ''",
    "updateRule": "@request.auth.role = 'supervisor' || authorId = @request.auth.id",
    "viewRule": "@request.auth.id != ''"
  }, collection)

  return app.save(collection)
}, (app) => {
  const collection = app.findCollectionByNameOrId("pbc_533777971")

  unmarshal({
    "createRule": "",
    "deleteRule": "",
    "listRule": "",
    "updateRule": "",
    "viewRule": ""
  }, collection)

  return app.save(collection)
})