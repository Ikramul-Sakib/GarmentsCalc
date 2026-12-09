import {useRef,useState} from 'react';
import {ScrollView} from 'react-native';
import {Button, Text} from 'react-native-paper';
import {File,Paths} from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as Picker from 'expo-document-picker';
import {useSQLiteContext} from 'expo-sqlite';
import {usePreferences} from '@/localization/preferences';
import {exportBackup,maxBackupBytes,parseBackup,replaceBackup,type Backup} from '@/services/backup';

export default function BackupScreen(){
  const db=useSQLiteContext();
  const {labels:l,reload}=usePreferences();
  const [preview,setPreview]=useState<Backup>();
  const [status,setStatus]=useState<'failed'|'restored'>();
  const [busy,setBusy]=useState(false);
  const lock=useRef(false);
  async function run(action:()=>Promise<void>){
    if(lock.current)return;
    lock.current=true;setBusy(true);setStatus(undefined);
    try{await action();}catch{setStatus('failed');}finally{lock.current=false;setBusy(false);}
  }
  async function share(){
    let data='';
    await db.withExclusiveTransactionAsync(async tx=>{data=JSON.stringify(await exportBackup(tx));});
    if(new TextEncoder().encode(data).length>maxBackupBytes)throw new Error('Size limit');
    const file=new File(Paths.cache,'garmentscalc-'+Date.now()+'.json');
    file.create();
    file.write(data);
    // Android recipients can read the shared cache URI after the chooser closes.
    await Sharing.shareAsync(file.uri,{mimeType:'application/json'});
  }
  async function pick(){
    setPreview(undefined);
    const result=await Picker.getDocumentAsync({type:'application/json',copyToCacheDirectory:true});
    if(result.canceled)return;
    const file=new File(result.assets[0].uri);
    if(file.size>maxBackupBytes)throw new Error('Size limit');
    setPreview(await parseBackup(db,await file.text()));
  }
  return <ScrollView contentContainerStyle={{padding:16,gap:16}}>
    <Text>{l.warning}</Text><Button disabled={busy} onPress={()=>run(share)}>{l.exportFile}</Button>
    <Text>{l.limit}</Text><Button disabled={busy} onPress={()=>run(pick)}>{l.importFile}</Button>
    {preview && <><Text>{l.history}: {preview.history.length} · {l.favorites}: {preview.favorites.length} · {l.settings}: {Object.keys(preview.settings).length}</Text>
      <Text>{l.replaceWarning}</Text><Button disabled={busy} onPress={()=>setPreview(undefined)}>{l.cancel}</Button>
      <Button icon="restore" disabled={busy} onPress={()=>run(async()=>{
        await db.withExclusiveTransactionAsync(tx=>replaceBackup(tx,preview));setPreview(undefined);await reload();setStatus('restored');
      })}>{l.replace}</Button></>}
    {status && <Text accessibilityLiveRegion="polite">{l[status]}</Text>}
  </ScrollView>;
}
