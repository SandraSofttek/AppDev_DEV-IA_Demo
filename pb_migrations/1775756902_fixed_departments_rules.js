/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("pbc_3865025440")

  // Departments permissions:
  // - Create: only supervisors
  // - Read: authenticated users
  // - Update/Delete: only supervisors
  
  unmarshal({
    "createRule": "@request.auth.role = 'supervisor'",
    "deleteRule": "@request.auth.role = 'supervisor'",
    "listRule": "@request.auth.id != ''",
    "updateRule": "@request.auth.role = 'supervisor'",
    "viewRule": "@request.auth.id != ''"
  }, collection)

  return app.save(collection)
}, (app) => {
  const collection = app.findCollectionByNameOrId("pbc_3865025440")

  unmarshal({
    "createRule": "",
    "deleteRule": "",
    "listRule": "",
    "updateRule": "",
    "viewRule": ""
  }, collection)

  return app.save(collection)
})