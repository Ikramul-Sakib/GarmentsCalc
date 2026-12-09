import {useState} from 'react';
import {Button,Text} from 'react-native-paper';
import {usePreferences} from '@/localization/preferences';
export default function Language(){
  const {settings,labels,update}=usePreferences();
  const [error,setError]=useState(false);
  return <>{(['en','bn'] as const).map(locale=><Button key={locale} mode={settings.locale===locale?'contained':'outlined'} onPress={()=>update('locale',locale).then(()=>setError(false)).catch(()=>setError(true))}>{labels[locale]}</Button>)}{error&&<Text>{labels.failed}</Text>}</>;
}
