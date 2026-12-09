import type {Connection} from '../database/init';
import {insertHistory,type Snapshot} from '../repositories/history';
import {defaults,readSettings,valid,type Settings} from '../repositories/settings';

export const maxBackupBytes=5*1024*1024;
interface Favorite {formula_id:string;created_at:string}
export interface Backup {
  format:'garmentscalc-backup';schemaVersion:1;exportedAt:string;
  history:Snapshot[];favorites:Favorite[];settings:Settings;
}
function check(ok:unknown):asserts ok {if(!ok)throw new Error('Invalid backup');}
function object(v:unknown):v is Record<string,unknown>{return v!==null && typeof v==='object' && !Array.isArray(v);}
function string(v:unknown):v is string{return typeof v==='string' && !!v.trim();}
function date(v:unknown){return string(v) && Number.isFinite(Date.parse(v)) && new Date(v).toISOString()===v;}
function quantity(v:unknown){return object(v)&&string(v.key)&&typeof v.unit==='string'&&Number.isFinite(v.value);}
function validate(value:unknown,ids:Set<string>):asserts value is Backup {
  check(object(value)&&value.format==='garmentscalc-backup'&&value.schemaVersion===1&&date(value.exportedAt));
  check(Array.isArray(value.history)&&Array.isArray(value.favorites)&&object(value.settings));
  const settings=value.settings;
  check(Object.keys(settings).length===4 && (Object.keys(defaults) as (keyof Settings)[]).every(k=>valid(k,settings[k])));
  const seen=new Set<string>();
  for(const h of value.history){
    check(object(h)&&string(h.id)&&!seen.has(h.id)&&string(h.formula_id)&&ids.has(h.formula_id));
    check(Number.isSafeInteger(h.formula_version)&&Number(h.formula_version)>0&&string(h.formula_name)&&typeof h.expression_snapshot==='string'&&date(h.created_at));
    check(Array.isArray(h.inputs)&&h.inputs.length&&h.inputs.every(i=>quantity(i)&&typeof i.canonicalUnit==='string'&&Number.isFinite(i.canonicalValue)));
    check(Array.isArray(h.outputs)&&h.outputs.length&&h.outputs.every(quantity));
    seen.add(h.id);
  }
  seen.clear();
  for(const f of value.favorites){
    check(object(f)&&string(f.formula_id)&&ids.has(f.formula_id)&&!seen.has(f.formula_id)&&date(f.created_at));
    seen.add(f.formula_id);
  }
}
async function ids(db:Connection){return new Set((await db.getAllAsync<{id:string}>('SELECT id FROM formulas')).map(f=>f.id));}
export async function parseBackup(db:Connection,text:string){
  check(text.length<=maxBackupBytes && new TextEncoder().encode(text).length<=maxBackupBytes);
  const value:unknown=JSON.parse(text);
  validate(value,await ids(db));
  return value;
}
export async function exportBackup(db:Connection):Promise<Backup>{
  const rows=await db.getAllAsync<Omit<Snapshot,'inputs'|'outputs'>&{inputs_json:string;result_json:string}>('SELECT * FROM calculation_history ORDER BY id');
  return {format:'garmentscalc-backup',schemaVersion:1,exportedAt:new Date().toISOString(),
    history:rows.map(({inputs_json,result_json,...rest})=>({...rest,inputs:JSON.parse(inputs_json),outputs:JSON.parse(result_json)})),
    favorites:await db.getAllAsync<Favorite>('SELECT formula_id,created_at FROM favorites ORDER BY formula_id'),settings:await readSettings(db)};
}
// The caller supplies an exclusive transaction; errors must escape to roll back all deletes and inserts.
export async function replaceBackup(tx:Connection,b:Backup){
  validate(b,await ids(tx));
  await tx.execAsync('DELETE FROM calculation_history; DELETE FROM favorites; DELETE FROM settings;');
  for(const h of b.history)await insertHistory(tx,h);
  for(const f of b.favorites)await tx.runAsync('INSERT INTO favorites(formula_id,created_at) VALUES(?,?)',f.formula_id,f.created_at);
  for(const [key,value] of Object.entries(b.settings))await tx.runAsync('INSERT INTO settings(key,value_json) VALUES(?,?)',key,JSON.stringify(value));
}
