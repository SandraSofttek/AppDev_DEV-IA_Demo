/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("pbc_3306545694")

  // Fix tickets listRule to allow superusers (needed for admin queries)
  unmarshal({
    "listRule": "@request.auth.collectionName = '_superusers' || @request.auth.role = 'supervisor' || (@request.auth.role = 'agente' && departmentId = @request.auth.departmentId) || (@request.auth.role = 'cliente' && createdBy = @request.auth.id)",
  }, collection)

  return app.save(collection)
}, (app) => {
  const collection = app.findCollectionByNameOrId("pbc_3306545694")

  unmarshal({
    "listRule": "@request.auth.role = 'supervisor' || (@request.auth.role = 'agente' && departmentId = @request.auth.departmentId) || (@request.auth.role = 'cliente' && createdBy = @request.auth.id)",
  }, collection)

  return app.save(collection)
})
