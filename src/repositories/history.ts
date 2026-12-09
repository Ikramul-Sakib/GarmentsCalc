import type { Connection } from '../database/init';

type Input = {key:string; value:number; unit:string; canonicalValue:number; canonicalUnit:string};
type Output = {key:string; value:number; unit:string};
export interface Snapshot {
  id:string; formula_id:string; formula_version:number; formula_name:string;
  inputs:Input[]; outputs:Output[]; expression_snapshot:string; created_at:string;
}
export type HistorySummary = Pick<Snapshot,'id'|'formula_name'|'created_at'>;
export function insertHistory(db:Connection,s:Snapshot) {
  if (!s.id || !s.formula_name || !s.inputs.length || !s.outputs.length ||
      !Number.isInteger(s.formula_version) || s.formula_version<1 ||
      s.inputs.some(i=>!i.key || typeof i.unit!=='string' || typeof i.canonicalUnit!=='string' || !Number.isFinite(i.value) || !Number.isFinite(i.canonicalValue)) ||
      s.outputs.some(o=>!o.key || typeof o.unit!=='string' || !Number.isFinite(o.value)) ||
      new Date(s.created_at).toISOString()!==s.created_at) throw new Error('Invalid history snapshot');
  return db.runAsync(`INSERT INTO calculation_history(id,formula_id,formula_version,formula_name,inputs_json,result_json,expression_snapshot,created_at)
    VALUES(?,?,?,?,?,?,?,?)`,s.id,s.formula_id,s.formula_version,s.formula_name,JSON.stringify(s.inputs),JSON.stringify(s.outputs),s.expression_snapshot,s.created_at);
}
export async function getHistory(db:Connection,id:string):Promise<Snapshot|null> {
  const row=await db.getFirstAsync<Omit<Snapshot,'inputs'|'outputs'>&{inputs_json:string;result_json:string}>('SELECT * FROM calculation_history WHERE id=?',id);
  if (!row) return null;
  const {inputs_json,result_json,...fields}=row;
  return {...fields,inputs:JSON.parse(inputs_json),outputs:JSON.parse(result_json)};
}
export function listHistory(db:Connection,limit=50,offset=0) {
  return db.getAllAsync<HistorySummary>('SELECT id,formula_name,created_at FROM calculation_history ORDER BY created_at DESC,id LIMIT ? OFFSET ?',limit,offset);
}

export function browseHistory(db:Connection, category:string, limit:number) {
  return db.getAllAsync<HistorySummary>(`SELECT h.id,h.formula_name,h.created_at
    FROM calculation_history h JOIN formulas f ON f.id=h.formula_id
    WHERE (?='' OR f.category_id=?) ORDER BY h.created_at DESC,h.id LIMIT ?`, category,category,limit);
}
export function deleteHistory(db:Connection,id:string) {
  return db.runAsync('DELETE FROM calculation_history WHERE id=?',id);
}
export function clearHistory(db:Connection) {
  return db.runAsync('DELETE FROM calculation_history');
}
