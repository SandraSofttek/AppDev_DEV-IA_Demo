/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("pbc_3306545694")

  // Add created field (autodate - set on create)
  collection.fields.addAt(0, new Field({
    "hidden": false,
    "id": "autodate_created",
    "name": "created",
    "presentable": false,
    "system": false,
    "type": "autodate",
    "options": {
      "onCreate": true,
      "onUpdate": false
    }
  }))

  // Add updated field (autodate - set on create and update)
  collection.fields.addAt(1, new Field({
    "hidden": false,
    "id": "autodate_updated",
    "name": "updated",
    "presentable": false,
    "system": false,
    "type": "autodate",
    "options": {
      "onCreate": true,
      "onUpdate": true
    }
  }))

  return app.save(collection)
}, (app) => {
  const collection = app.findCollectionByNameOrId("pbc_3306545694")
  collection.fields.removeByName("created")
  collection.fields.removeByName("updated")
  return app.save(collection)
})
