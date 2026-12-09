import {useState} from 'react';
import {ScrollView} from 'react-native';
import {router} from 'expo-router';
import {Button,Text} from 'react-native-paper';
import {usePreferences} from '@/localization/preferences';
import type {Settings} from '@/repositories/settings';

export default function SettingsScreen(){
  const {settings,labels:l,update}=usePreferences();
  const [failed,setFailed]=useState(false);
  async function change<K extends keyof Settings>(k:K,v:Settings[K]){
    try{await update(k,v);setFailed(false);}catch{setFailed(true);}
  }
  return <ScrollView contentContainerStyle={{padding:16,gap:8}}>
    <Button onPress={()=>router.push('/language')}>{l.language}</Button><Text>{l.theme}</Text>
    {(['light','dark','system'] as const).map(v=><Button key={v} mode={settings.theme===v?'contained':'outlined'} onPress={()=>change('theme',v)}>{l[v]}</Button>)}
    <Text>{l.precision}: {settings.precision}</Text>
    <Button disabled={!settings.precision} onPress={()=>change('precision',settings.precision-1)}>−</Button>
    <Button disabled={settings.precision===8} onPress={()=>change('precision',settings.precision+1)}>+</Button>
    <Button onPress={()=>change('autoSave',!settings.autoSave)}>{l.autoSave}: {settings.autoSave?l.on:l.off}</Button>
    <Button onPress={()=>router.push('/backup')}>{l.backup}</Button>{failed&&<Text>{l.failed}</Text>}
  </ScrollView>;
}
