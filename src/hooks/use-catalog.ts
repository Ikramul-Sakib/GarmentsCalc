import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { listCategories, listFormulas, type Category, type Formula } from '../repositories/formulas';
import { listFavorites } from '../repositories/favorites';
import { listHistory, type HistorySummary } from '../repositories/history';

export function useCatalog(favorites:boolean,home:boolean) {
  const db=useSQLiteContext();
  const [data,setData]=useState<{categories:Category[];entries:Formula[];recent:HistorySummary[]}>();
  const [failed,setFailed]=useState(false);
  const [attempt,setAttempt]=useState(0);
  useFocusEffect(useCallback(()=>{
    let active=true;
    setFailed(false);
    Promise.all([listCategories(db),favorites?listFavorites(db):listFormulas(db),home?listHistory(db,3):[]])
      .then(([categories,entries,recent])=>{if(active)setData({categories,entries,recent});})
      .catch(()=>{if(active)setFailed(true);});
    return ()=>{active=false;};
  },[db,favorites,home,attempt]));
  return {data,failed,retry:()=>setAttempt(n=>n+1)};
}
