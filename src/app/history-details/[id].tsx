import { usePreferences } from '@/localization/preferences';
import { useEffect,useState } from 'react';
import { ScrollView } from 'react-native';
import { Button,Text } from 'react-native-paper';
import { router,useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { ConfirmationDialog,AppHeader } from '@/components/toolkit';
import { deleteHistory,getHistory,type Snapshot } from '@/repositories/history';
import { registry } from '@/formulas';

export default function HistoryDetail(){
  const {labels:l,settings}=usePreferences();
  const {id}=useLocalSearchParams<{id:string}>();
  const db=useSQLiteContext();
  const [snapshot,setSnapshot]=useState<Snapshot|null>();
  const [confirm,setConfirm]=useState(false);
  const [error,setError]=useState('');
  useEffect(()=>{
    let active=true;
    getHistory(db,id).then(s=>{if(active)setSnapshot(s);}).catch(()=>{if(active)setError(l.snapshotError);});
    return ()=>{active=false;};
  },[id,db]);
  if(!snapshot || snapshot.id!==id)return <Text>{error||(snapshot===null?l.notFound:l.loading)}</Text>;
  const current=registry.get(snapshot.formula_id);
  return <ScrollView contentContainerStyle={{padding:16,gap:12}}>
    <AppHeader title={snapshot.formula_name} subtitle={l.savedVersion+snapshot.formula_version+' · '+snapshot.created_at}/>
    <Text>{snapshot.expression_snapshot}</Text><Text variant="titleMedium">{l.savedInputs}</Text>
    {snapshot.inputs.map((input,i)=><Text key={i}>{input.key}: {input.value} {input.unit} ({input.canonicalValue} {input.canonicalUnit})</Text>)}
    <Text variant="titleMedium">{l.savedResults}</Text>{snapshot.outputs.map(o=><Text key={o.key}>{o.key}: {o.value} {o.unit}</Text>)}
    <Text>{current?.status!=='approved'?l.notAvailable:current.version!==snapshot.formula_version?
      l.changed+snapshot.formula_version+' → '+current.version+l.review:l.reuseHint}</Text>
    <Button disabled={current?.status!=='approved'} onPress={()=>router.push({pathname:'/calculator/[id]',params:{id:snapshot.formula_id,reuse:id}})}>{l.reuse}</Button>
    <Button onPress={()=>setConfirm(true)}>{l.deleteRecord}</Button>{!!error && <Text>{error}</Text>}
    <ConfirmationDialog visible={confirm} title={l.deleteTitle} message={l.deleteBody} cancel={()=>setConfirm(false)}
      confirm={async()=>{setConfirm(false);try{await deleteHistory(db,id);router.replace('/history');}catch{setError(l.deleteError);}}}/>
  </ScrollView>;
}
