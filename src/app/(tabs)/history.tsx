import { usePreferences } from '@/localization/preferences';
import { useCallback, useState } from 'react';
import { FlatList, View } from 'react-native';
import { Button, Text } from 'react-native-paper';
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { browseHistory, clearHistory, type HistorySummary } from '@/repositories/history';
import { listCategories, type Category } from '@/repositories/formulas';
import { ConfirmationDialog, HistoryCard } from '@/components/toolkit';

export default function History(){
  const {labels:l,settings}=usePreferences();
  const db=useSQLiteContext();
  const [filter,setFilter]=useState('');
  const [limit,setLimit]=useState(50);
  const [revision,refresh]=useState(0);
  const [categories,setCategories]=useState<Category[]>([]);
  const [rows,setRows]=useState<HistorySummary[]>([]);
  const [error,setError]=useState('');
  const [confirm,setConfirm]=useState(false);
  useFocusEffect(useCallback(()=>{
    let active=true;
    Promise.all([listCategories(db),browseHistory(db,filter,limit+1)]).then(([cats,records])=>{
      if(active){setCategories(cats);setRows(records);setError('');}
    }).catch(()=>{if(active)setError(l.loadError);});
    return ()=>{active=false;};
  },[db,filter,limit,revision]));
  return <><FlatList contentContainerStyle={{padding:16}} data={rows.slice(0,limit)} keyExtractor={r=>r.id}
    ListHeaderComponent={<><View style={{flexDirection:'row',flexWrap:'wrap'}}>{[{id:'',name:l.all},...categories].map(c=>
      <Button key={c.id} mode={filter===c.id?'contained':'text'} contentStyle={{minHeight:48}} onPress={()=>{setFilter(c.id);setLimit(50);}}>{settings.locale==='bn' && 'name_bn' in c?String(c.name_bn):c.name}</Button>)}</View>
      <Button onPress={()=>setConfirm(true)}>{l.clear}</Button>{!!error && <Button onPress={()=>refresh(n=>n+1)}>{error} {l.retry}</Button>}</>}
    renderItem={({item})=><HistoryCard title={item.formula_name} detail={new Date(item.created_at).toLocaleString()} open={()=>router.push({pathname:'/history-details/[id]',params:{id:item.id}})}/>}
    ListEmptyComponent={<Text>{l.emptyHistory}</Text>}
    ListFooterComponent={rows.length>limit?<Button onPress={()=>setLimit(n=>n+50)}>{l.more}</Button>:undefined}/>
    <ConfirmationDialog visible={confirm} title={l.clearTitle} message={l.clearBody} cancel={()=>setConfirm(false)}
      confirm={async()=>{setConfirm(false);try{await clearHistory(db);refresh(n=>n+1);}catch{setError(l.clearError);}}}/>
  </>;
}
