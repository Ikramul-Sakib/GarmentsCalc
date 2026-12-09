import { usePreferences } from '@/localization/preferences';
import { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Share, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, Text } from 'react-native-paper';
import { useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import * as Clipboard from 'expo-clipboard';

import { uuid } from 'expo-modules-core';
import { getHistory, insertHistory, type Snapshot } from '@/repositories/history';
import { normalize, registry } from '@/formulas';
import { submitCalculator, type Draft, type Outcome } from '@/services/calculator';
import { addFavorite, removeFavorite } from '@/repositories/favorites';
import { getSetting } from '@/repositories/settings';
import { AppHeader, NumericInput, UnitSelector, FormulaCard, CalculationSteps, EmptyState } from '@/components/toolkit';

export default function CalculatorRoute() {
  const {id,reuse}=useLocalSearchParams<{id:string;reuse?:string}>();
  return <Calculator key={id+":"+reuse} id={id} reuse={reuse}/>;
}
function Calculator({id,reuse}:{id:string;reuse?:string}) {
  const {labels:l,settings}=usePreferences();
  const db=useSQLiteContext();
  const formula=registry.get(id);
  const [rows,setRows]=useState<Draft[]>([{}]);
  const [alternative,setAlternative]=useState(false);
  const [outcome,setOutcome]=useState<Outcome>();
  const precision=settings.precision;
  const [banglaName,setBanglaName]=useState('');
  const [favorite,setFavorite]=useState<boolean>();
  const [busy,setBusy]=useState(false);
  const [feedback,setFeedback]=useState('');
  const [saved,setSaved]=useState(false);
  const pending=useRef<Snapshot|null>(null);
  const writing=useRef(new WeakSet<Snapshot>());
  const [sourceVersion,setSourceVersion]=useState<number>();
  const [restoring,setRestoring]=useState(!!reuse);
  useEffect(()=>{
    if(!reuse)return;
    let active=true;
    getHistory(db,reuse).then(record=>{
      if(!active)return;
      if(!record || record.formula_id!==id)throw new Error('Missing record');
      const restored:Draft[]=[{}];
      for(const input of record.inputs){
        let row=restored[restored.length-1];
        if(id==='C03' && row[input.key]){row={};restored.push(row);}
        row[input.key]={text:String(input.value),unit:input.unit};
      }
      setRows(restored);setAlternative(id==='C02' && !!restored[0].length);
      setSourceVersion(record.formula_version);
    }).catch(()=>{if(active)setFeedback(l.restoreInputsError);})
      .finally(()=>{if(active)setRestoring(false);});
    return ()=>{active=false;};
  },[db,id,reuse]);
  async function save(record:Snapshot){
    if(writing.current.has(record))return;
    writing.current.add(record);
    try {
      await insertHistory(db,record);
      if(pending.current===record){setSaved(true);setFeedback(l.savedNotice);}
    } catch {
      writing.current.delete(record);
      if(pending.current===record)setFeedback(l.saveError);
    }
  }
  useEffect(()=>{
    let active=true;
    Promise.all([db.getFirstAsync('SELECT formula_id FROM favorites WHERE formula_id=?',id),db.getFirstAsync<{name_bn:string}>('SELECT name_bn FROM formulas WHERE id=?',id)])
      .then(([found,entry])=>{if(active){setFavorite(!!found);setBanglaName(entry?.name_bn??'');}})
      .catch(()=>{if(active)setFeedback(l.prefError);});
    return ()=>{active=false;};
  },[db,id]);
  if(formula?.status!=='approved') return <EmptyState title={formula?.name??l.formUnavailable} message={formula?l.pending:l.unknown}/>;
  if(restoring)return <Text>{l.loadingInputs}</Text>;
  const fields=(alternative && formula.alternativeInputs)||formula.inputs;
  function invalidate(){pending.current=null;setSaved(false);setOutcome(undefined);setFeedback('');}
  function edit(index:number,key:string,text:string,unit:string) {
    invalidate();
    setRows(previous=>previous.map((row,i)=>i===index?{...row,[key]:{text,unit}}:row));
  }
  async function toggleFavorite(){
    if(favorite===undefined || busy)return;
    setBusy(true);
    try {
      await (favorite?removeFavorite:addFavorite)(db,id);
      setFavorite(!favorite);
    } catch {setFeedback(l.favError);}
    finally {setBusy(false);}
  }
  const displayed=outcome?.result?.outputs.map(o=>(o.key==='result'?l.result:l.overage)+': '+o.value.toFixed(precision)+' '+o.unit)??[];
  async function transfer(copy:boolean){
    const message=[formula?.name,...displayed].join('\n');
    try {
      if(copy){const ok=await Clipboard.setStringAsync(message);setFeedback(ok?l.copied:l.copyError);}
      else await Share.share({message});
    } catch {setFeedback(copy?l.copyError:l.shareError);}
  }
  return <SafeAreaView edges={['bottom','left','right']} style={styles.fill}><KeyboardAvoidingView style={styles.fill} behavior={Platform.OS==='ios'?'padding':'height'}>
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.page}>
      <AppHeader title={settings.locale==='bn' && banglaName?banglaName:formula.name} subtitle={l.version+formula.version}/>
      <Button disabled={busy||favorite===undefined} onPress={toggleFavorite} contentStyle={styles.touch}>{favorite?l.removeFav:l.addFav}</Button>
      {sourceVersion!==undefined && <Text>{l.reuseVersion} {sourceVersion}. {sourceVersion!==formula.version?l.changedNotice:''}{l.calculateVersion} {formula.version}.</Text>}
      <FormulaCard expression={formula.note} note={id==='F03'?l.openWidthHint:id==='I06'?l.periodHint:''}/>
      {formula.alternativeInputs && <UnitSelector units={[l.byMass,l.byLength]} value={alternative?l.byLength:l.byMass} onChange={v=>{invalidate();setAlternative(v===l.byLength);setRows([{}]);}}/>}
      {rows.map((row,index)=><View key={index} style={styles.group}>
        {id==='C03' && <Text>{l.trim} {index+1}</Text>}
        {fields.map(field=>{
          const unit=row[field.key]?.unit??field.unit;
          const text=row[field.key]?.text??'';
          const units=Object.keys(field.factors);
          return <View key={field.key}>
            <NumericInput label={l[field.key as keyof typeof l]+' ('+unit+')'} value={text} onChange={v=>edit(index,field.key,v,unit)} error={outcome?.errors?.[index+':'+field.key]}/>
            {units.length>1 && <UnitSelector units={units} value={unit} onChange={u=>edit(index,field.key,text,u)}/>}
          </View>;
        })}
        {index>0 && <Button contentStyle={styles.touch} onPress={()=>{invalidate();setRows(rows.filter((_,i)=>i!==index));}}>{l.removeTrim}</Button>}
      </View>)}
      {id==='C03' && <Button contentStyle={styles.touch} onPress={()=>{invalidate();setRows([...rows,{}]);}}>{l.addTrim}</Button>}
      {outcome?.errors?.form && <Text>{outcome.errors.form}</Text>}
      <Button mode="contained" contentStyle={styles.touch} onPress={()=>{
        setFeedback('');
        const inputUnit=rows[0].amount?.unit;
        const reverse=inputUnit && inputUnit!==fields[0].unit ? fields[0].unit : undefined;
        invalidate();
        const next=submitCalculator(id,rows,alternative,reverse,l);
        setOutcome(next);
        if(!next.result)return;
        const record:Snapshot={id:uuid.v4(),formula_id:id,formula_name:formula.name,formula_version:formula.version,
          created_at:new Date().toISOString(),expression_snapshot:formula.note,outputs:next.result.outputs,
          inputs:rows.flatMap(row=>fields.map(field=>{
            const {text,unit}=row[field.key];
            const value=Number(text);
            return {key:field.key,value,unit,canonicalUnit:field.unit,canonicalValue:normalize({value,unit},field)};
          }))};
        pending.current=record;
        getSetting(db,'autoSave').then(enabled=>{if(enabled)return save(record);})
          .catch(()=>{if(pending.current===record)setFeedback(l.autoError);});
      }}>{l.calculate}</Button>
      <Button contentStyle={styles.touch} onPress={()=>{invalidate();setRows([{}]);setAlternative(false);}}>{l.reset}</Button>
      {outcome?.result && <View style={styles.group}>
        {displayed.map(line=><Text key={line} variant="headlineSmall">{line}</Text>)}
        <CalculationSteps steps={[...outcome.result.steps.slice(0,-1),...displayed]}/>
        <Button contentStyle={styles.touch} disabled={saved} onPress={()=>pending.current && save(pending.current)}>{saved?l.saved:l.save}</Button>
        <Button contentStyle={styles.touch} onPress={()=>transfer(true)}>{l.copy}</Button>
        <Button contentStyle={styles.touch} onPress={()=>transfer(false)}>{l.share}</Button>
      </View>}
      {!!feedback && <Text accessibilityLiveRegion="polite">{feedback}</Text>}
    </ScrollView>
  </KeyboardAvoidingView></SafeAreaView>;
}
const styles=StyleSheet.create({fill:{flex:1},page:{padding:16,gap:12},group:{gap:8},touch:{minHeight:48}});
