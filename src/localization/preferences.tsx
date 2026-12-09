import {createContext,useContext,useCallback,useEffect,useState,type PropsWithChildren} from 'react';
import {useSQLiteContext} from 'expo-sqlite';
import {defaults,readSettings,setSetting,type Settings} from '../repositories/settings';
import en from './en.json';
import bn from './bn.json';

const Context=createContext<{settings:Settings;labels:typeof en;reload:()=>Promise<void>;update:<K extends keyof Settings>(k:K,v:Settings[K])=>Promise<void>}|null>(null);
export function Preferences({children}:PropsWithChildren){
  const db=useSQLiteContext();
  const [settings,setSettings]=useState(defaults);
  const reload=useCallback(async()=>setSettings(await readSettings(db)),[db]);
  useEffect(()=>{void reload();},[reload]);
  async function update<K extends keyof Settings>(key:K,value:Settings[K]){
    await setSetting(db,key,value);
    setSettings(old=>({...old,[key]:value}));
  }
  return <Context.Provider value={{settings,labels:settings.locale==='bn'?bn:en,reload,update}}>{children}</Context.Provider>;
}
export function usePreferences(){
  const context=useContext(Context);
  if(!context)throw new Error('Preferences provider unavailable');
  return context;
}
