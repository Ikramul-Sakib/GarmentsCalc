import type { Connection } from '../database/init';

export interface Formula {
  description_en:string; description_bn:string; id:string; name:string; category_id:string; name_bn:string; status:'draft'|'approved'|'retired';
}
export interface Category { id:string; name:string; name_bn:string; icon:string }
export function listCategories(db:Connection) {
  return db.getAllAsync<Category>('SELECT id,name_en AS name,name_bn,icon FROM categories ORDER BY sort_order');
}
export function listFormulas(db:Connection) {
  return db.getAllAsync<Formula>('SELECT id,name_en AS name,name_bn,description_en,description_bn,category_id,status FROM formulas ORDER BY id');
}
