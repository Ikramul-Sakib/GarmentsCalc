import type { Connection } from '../database/init';
export interface Settings {locale:'en'|'bn';theme:'light'|'dark'|'system';precision:number;autoSave:boolean}
export function valid(key:keyof Settings,value:unknown) {
  switch(key) {
    case 'locale': return value==='en'||value==='bn';
    case 'theme': return value==='light'||value==='dark'||value==='system';
    case 'precision': return typeof value==='number' && Number.isInteger(value) && value>=0 && value<=8;
    case 'autoSave': return typeof value==='boolean';
  }
}
export function setSetting<K extends keyof Settings>(db:Connection,key:K,value:Settings[K]) {
  if (!valid(key,value)) throw new Error('Invalid setting');
  return db.runAsync('INSERT INTO settings(key,value_json) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value_json=excluded.value_json',key,JSON.stringify(value));
}
export async function getSetting<K extends keyof Settings>(db:Connection,key:K):Promise<Settings[K]|null> {
  const row=await db.getFirstAsync<{value_json:string}>('SELECT value_json FROM settings WHERE key=?',key);
  if (!row) return null;
  const value=JSON.parse(row.value_json);
  if (!valid(key,value)) throw new Error('Invalid stored setting');
  return value;
}

export const defaults:Settings={locale:'en',theme:'system',precision:2,autoSave:false};
export async function readSettings(db:Connection):Promise<Settings>{
  const [locale,theme,precision,autoSave]=await Promise.all([
    getSetting(db,'locale'),getSetting(db,'theme'),getSetting(db,'precision'),getSetting(db,'autoSave'),
  ]);
  return {locale:locale??defaults.locale,theme:theme??defaults.theme,precision:precision??2,autoSave:autoSave??false};
}
