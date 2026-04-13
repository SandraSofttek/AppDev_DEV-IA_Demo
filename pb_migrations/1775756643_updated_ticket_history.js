/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("pbc_211639438")

  // add field
  collection.fields.addAt(1, new Field({
    "cascadeDelete": true,
    "collectionId": "pbc_3306545694",
    "hidden": false,
    "id": "relation133227565",
    "maxSelect": 1,
    "minSelect": 0,
    "name": "ticketId",
    "presentable": false,
    "required": true,
    "system": false,
    "type": "relation"
  }))

  // add field
  collection.fields.addAt(2, new Field({
    "autogeneratePattern": "",
    "hidden": false,
    "id": "text3208212455",
    "max": 0,
    "min": 0,
    "name": "fieldChanged",
    "pattern": "",
    "presentable": false,
    "primaryKey": false,
    "required": true,
    "system": false,
    "type": "text"
  }))

  // add field
  collection.fields.addAt(3, new Field({
    "autogeneratePattern": "",
    "hidden": false,
    "id": "text2836301454",
    "max": 0,
    "min": 0,
    "name": "oldValue",
    "pattern": "",
    "presentable": false,
    "primaryKey": false,
    "required": false,
    "system": false,
    "type": "text"
  }))

  // add field
  collection.fields.addAt(4, new Field({
    "autogeneratePattern": "",
    "hidden": false,
    "id": "text1971237878",
    "max": 0,
    "min": 0,
    "name": "newValue",
    "pattern": "",
    "presentable": false,
    "primaryKey": false,
    "required": false,
    "system": false,
    "type": "text"
  }))

  // add field
  collection.fields.addAt(5, new Field({
    "cascadeDelete": false,
    "collectionId": "_pb_users_auth_",
    "hidden": false,
    "id": "relation477368373",
    "maxSelect": 1,
    "minSelect": 0,
    "name": "changedBy",
    "presentable": false,
    "required": true,
    "system": false,
    "type": "relation"
  }))

  return app.save(collection)
}, (app) => {
  const collection = app.findCollectionByNameOrId("pbc_211639438")

  // remove field
  collection.fields.removeById("relation133227565")

  // remove field
  collection.fields.removeById("text3208212455")

  // remove field
  collection.fields.removeById("text2836301454")

  // remove field
  collection.fields.removeById("text1971237878")

  // remove field
  collection.fields.removeById("relation477368373")

  return app.save(collection)
})
