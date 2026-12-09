import { usePreferences } from '@/localization/preferences';
import { StyleSheet, View } from 'react-native';
import { Button, Card, Dialog, Icon, List, Portal, Searchbar, Text, TextInput, useTheme } from 'react-native-paper';

export function AppHeader({title, subtitle}: {title:string; subtitle?:string}) {
  return <View style={styles.block}><Text accessibilityRole="header" variant="headlineSmall">{title}</Text>{subtitle && <Text>{subtitle}</Text>}</View>;
}
export function CategoryCard({name, description, icon, count, open}: {name:string; description:string; icon:string; count:number; open:()=>void}) {
  const {labels:l}=usePreferences();
  const {colors} = useTheme();
  return <Card mode="outlined" onPress={open} style={styles.tile}><Card.Content style={styles.block}>
    <Icon source={icon} size={26} color={colors.primary}/><Text variant="titleMedium">{name}</Text><Text>{description}</Text><Text style={{color:colors.primary}}>{count} {l.calculators}</Text>
  </Card.Content></Card>;
}
export function CalculatorCard({name, category, status, open}: {status:string;name:string; category:string; open:()=>void}) {
  const {labels:l}=usePreferences();
  return <List.Item title={name} description={category + ' · ' + (status==='draft'?l.pending:status==='approved'?l.approved:l.retired)} disabled={status!=='approved'} onPress={open} right={()=> <Icon source="chevron-right" size={24}/>}/>;
}
export function SearchBar({value,onChange}: {value:string; onChange:(s:string)=>void}) {
  const {labels:l}=usePreferences();
  return <Searchbar placeholder={l.searchHint} accessibilityLabel={l.searchHint} value={value} onChangeText={onChange}/>;
}
export function NumericInput({label,value,onChange,error}: {label:string; value:string; onChange:(s:string)=>void; error?:string}) {
  return <View><TextInput mode="outlined" label={label} value={value} onChangeText={onChange} keyboardType="decimal-pad" error={!!error}/>{error && <Text>{error}</Text>}</View>;
}
export function UnitSelector({units,value,onChange}: {units:string[];value:string;onChange:(s:string)=>void}) {
  return <View style={styles.wrap}>{units.map(unit=><Button key={unit} contentStyle={styles.touch} mode={unit===value?'contained':'outlined'} onPress={()=>onChange(unit)}>{unit}</Button>)}</View>;
}
export function FormulaCard({expression, note}: {expression:string; note:string}) {
  return <Card mode="outlined"><Card.Content><Text variant="titleMedium">{expression}</Text><Text>{note}</Text></Card.Content></Card>;
}
export function ResultCard({value,unit}: {value:string;unit:string}) {
  const {labels:l}=usePreferences();
  return <Card><Card.Content><Text>{l.result}</Text><Text variant="headlineMedium">{value} {unit}</Text></Card.Content></Card>;
}
export function CalculationSteps({steps}: {steps:string[]}) {
  return <View style={styles.block}>{steps.map((step,i)=><Text key={i}>{i+1}. {step}</Text>)}</View>;
}
export function HistoryCard({title, detail, open}: {title:string; detail:string; open:()=>void}) {
  return <List.Item title={title} description={detail} onPress={open}/>;
}
export function EmptyState({title,message}: {title:string; message:string}) {
  return <Card mode="outlined"><Card.Content><Text variant="titleMedium">{title}</Text><Text>{message}</Text></Card.Content></Card>;
}
export function ConfirmationDialog({visible,title,message,cancel,confirm}: {visible:boolean; title:string; message:string;cancel:()=>void;confirm:()=>void}) {
  const {labels:l}=usePreferences();
  return <Portal><Dialog visible={visible} onDismiss={cancel}><Dialog.Title>{title}</Dialog.Title><Dialog.Content><Text>{message}</Text></Dialog.Content><Dialog.Actions><Button contentStyle={styles.touch} onPress={cancel}>{l.cancel}</Button><Button contentStyle={styles.touch} onPress={confirm}>{l.confirm}</Button></Dialog.Actions></Dialog></Portal>;
}
const styles=StyleSheet.create({block:{gap:6},tile:{flexGrow:1,flexBasis:'45%'},wrap:{flexDirection:'row',flexWrap:'wrap',gap:8},touch:{minHeight:48}});
