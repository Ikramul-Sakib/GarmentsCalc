import type { Connection } from '../database/init';
import type { Formula } from './formulas';

export function listFavorites(db:Connection) {
  return db.getAllAsync<Formula>(`SELECT f.id,f.name_en AS name,f.name_bn,f.description_en,f.description_bn,f.category_id,f.status
    FROM favorites v JOIN formulas f ON f.id=v.formula_id ORDER BY v.created_at DESC,f.id`);
}
export function addFavorite(db:Connection,id:string) {
  return db.runAsync('INSERT INTO favorites(formula_id,created_at) VALUES(?,?) ON CONFLICT(formula_id) DO NOTHING',id,new Date().toISOString());
}
export function removeFavorite(db:Connection,id:string) {
  return db.runAsync('DELETE FROM favorites WHERE formula_id=?',id);
}
