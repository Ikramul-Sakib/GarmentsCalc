// Exercise the production SQL against SQLite, not a mock of query results.
const { DatabaseSync } = process.getBuiltinModule('node:sqlite');
const { initialize } = require('../src/database/init');
const { listCategories, listFormulas } = require('../src/repositories/formulas');
const { addFavorite, listFavorites } = require('../src/repositories/favorites');
const { insertHistory, getHistory } = require('../src/repositories/history');

let sqlite, db;
beforeEach(async () => {
  sqlite = new DatabaseSync(':memory:');
  db = {
    execAsync: async sql => sqlite.exec(sql),
    runAsync: async (sql,...values) => sqlite.prepare(sql).run(...values),
    getFirstAsync: async (sql,...values) => sqlite.prepare(sql).get(...values) ?? null,
    getAllAsync: async (sql,...values) => sqlite.prepare(sql).all(...values),
  };
  await initialize(db);
});
afterEach(() => sqlite.close());

test('repeat initialization retains 8 categories and 50 versioned formulas', async () => {
  await initialize(db);
  expect(await listCategories(db)).toHaveLength(8);
  const formulas = await listFormulas(db);
  expect(formulas).toHaveLength(50);
  expect(formulas.filter(f=>f.status==='approved')).toHaveLength(24);
});
test('duplicate favorite is ignored and survives seed', async () => {
  await addFavorite(db,'Y01');
  await addFavorite(db,'Y01');
  await initialize(db);
  expect(await listFavorites(db)).toHaveLength(1);
  await expect(addFavorite(db,'missing')).rejects.toThrow();
});
test('saved snapshot is immutable and survives repeat seed', async () => {
  const snapshot = {id:'one',formula_id:'Y01',formula_name:'Yarn length',formula_version:1,
    inputs:[{key:'mass',value:0.1,unit:'kg',canonicalValue:100,canonicalUnit:'g'}],
    outputs:[{key:'length',value:5000,unit:'m'}],expression_snapshot:'example',created_at:new Date().toISOString()};
  await insertHistory(db,snapshot);
  await expect(insertHistory(db,snapshot)).rejects.toThrow();
  await initialize(db);
  expect(await getHistory(db,'one')).toEqual(snapshot);
});

const {exportBackup,parseBackup,replaceBackup}=require('../src/services/backup');
const {setSetting}=require('../src/repositories/settings');

test('version 1 backup round trip restores snapshots, favorites and settings',async()=>{
  await addFavorite(db,'Y01');
  await setSetting(db,'locale','bn');
  await insertHistory(db,{id:'saved',formula_id:'Y01',formula_version:1,formula_name:'Yarn length',
    inputs:[{key:'mass',value:1,unit:'kg',canonicalValue:1000,canonicalUnit:'g'}],
    outputs:[{key:'result',value:50000,unit:'m'}],expression_snapshot:'stored',created_at:new Date().toISOString()});
  const original=await exportBackup(db);
  const preview=await parseBackup(db,JSON.stringify(original));
  sqlite.exec('DELETE FROM favorites; DELETE FROM settings; DELETE FROM calculation_history; BEGIN IMMEDIATE');
  await replaceBackup(db,preview);
  sqlite.exec('COMMIT');
  expect({...await exportBackup(db),exportedAt:original.exportedAt}).toEqual(original);
});

test('malformed JSON and future versions are rejected without writes',async()=>{
  await addFavorite(db,'F01');
  const original=await exportBackup(db);
  await expect(parseBackup(db,'{')).rejects.toThrow();
  await expect(parseBackup(db,JSON.stringify({...original,schemaVersion:2}))).rejects.toThrow();
  expect(await listFavorites(db)).toHaveLength(1);
});

test('failed replacement rolls back its deletes',async()=>{
  await addFavorite(db,'Y01');
  const original=await exportBackup(db);
  sqlite.exec("CREATE TRIGGER fail_restore BEFORE INSERT ON settings BEGIN SELECT RAISE(ABORT,'failure'); END");
  sqlite.exec('BEGIN IMMEDIATE');
  try{await replaceBackup(db,{...original,favorites:[]});throw new Error('Expected failure');}
  catch(error){sqlite.exec('ROLLBACK');expect(error.message).toMatch(/failure/);}
  expect(await listFavorites(db)).toHaveLength(1);
});
