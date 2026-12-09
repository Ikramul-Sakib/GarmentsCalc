import { usePreferences } from '@/localization/preferences';
import { matchesFormula } from '@/services/search';
import { useState } from 'react';
import { FlatList, KeyboardAvoidingView, Platform, StyleSheet, View } from 'react-native';
import { Button, Icon, Text } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useCatalog } from '@/hooks/use-catalog';
import { AppHeader, CalculatorCard, CategoryCard, HistoryCard, EmptyState, SearchBar } from './toolkit';

export function CatalogScreen({home=false, favorites=false, search=false, categoryId}: {home?:boolean;favorites?:boolean;search?:boolean;categoryId?:string}) {
  const {labels:l,settings}=usePreferences();
  const [query,setQuery]=useState('');
  const [filter,setFilter]=useState('');
  const {data,failed,retry}=useCatalog(favorites,home);
  if (failed) return <Button onPress={retry}>{l.catalogError}</Button>;
  if (!data) return <Text>{l.loading}</Text>;
  const {entries,categories,recent}=data;
  const localized=(item:{name:string;name_bn?:string})=>settings.locale==="bn" && item.name_bn?item.name_bn:item.name;
  const group=categories.find(g=>g.id===categoryId);
  const dashboard=home && !query.trim();
  const visible=entries.filter(item=>{
    const category=categories.find(c=>item.category_id===c.id)!;
    return (!categoryId || category.id===categoryId) && (!filter || category.id===filter)
      && matchesFormula(item,category,query);
  });
  const row=(item:typeof entries[number])=><CalculatorCard key={item.id} name={localized(item)} status={item.status} category={localized(categories.find(c=>item.category_id===c.id)!)}
    open={()=>router.push({pathname:'/calculator/[id]',params:{id:item.id}})}/>;
  return <SafeAreaView style={styles.fill} edges={['left','right',...(categoryId?['bottom' as const]:[])]}><KeyboardAvoidingView style={styles.fill} behavior={Platform.OS==='ios'?'padding':'height'}>
    <FlatList contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled" data={dashboard?[]:visible} keyExtractor={item=>item.id} renderItem={({item})=>row(item)}
      ListHeaderComponent={<View style={styles.section}>
        {home?<View style={styles.hero}><Icon source="calculator-variant-outline" color="#BBF7D0" size={36}/><Text style={styles.white}>{l.offline}</Text><Text variant="headlineMedium" style={styles.white}>{l.brand}</Text><Text style={styles.white}>{l.tagline}</Text></View>:
          <AppHeader title={categoryId?(group?localized(group):l.unavailable):favorites?l.favorites:search?l.search:l.library} subtitle={group?.name_bn??(!categoryId&&!favorites?l.browse:undefined)}/>}
         {home && <Button contentStyle={styles.touch} onPress={()=>router.push('/search')}>{l.openSearch}</Button>}
        <SearchBar value={query} onChange={setQuery}/>
        {!home && !search && !favorites && !categoryId && <View style={styles.grid}>{[{id:'',name:l.allCategories},...categories].map(c=><Button key={c.id} contentStyle={styles.touch} mode={filter===c.id?'contained':'outlined'} onPress={()=>setFilter(c.id)}>{localized(c)}</Button>)}</View>}
        {dashboard && <><AppHeader title={l.categories} subtitle={l.explore}/><Button contentStyle={styles.touch} onPress={()=>router.push('/calculators')}>{l.viewAll}</Button>
          <View style={styles.grid}>{categories.map(g=><CategoryCard key={g.id} {...g} name={localized(g)} description={settings.locale==="bn"?g.name:g.name_bn} count={entries.filter(e=>e.category_id===g.id).length} open={()=>router.push({pathname:'/category/[id]',params:{id:g.id}})}/>)}</View>
          <AppHeader title={l.frequent}/>{entries.filter(e=>['F01','P03','Y01','P01'].includes(e.id)).map(row)}
          <AppHeader title={l.recent}/>{recent.length ? recent.map(h=><HistoryCard key={h.id} title={h.formula_name} detail={h.created_at} open={()=>router.push({pathname:"/history-details/[id]",params:{id:h.id}})}/>) : <EmptyState title={l.nothing} message={l.savedHere}/>}<Button contentStyle={styles.touch} onPress={()=>router.push('/history')}>{l.viewHistory}</Button></>}
      </View>} ListEmptyComponent={dashboard?undefined:<EmptyState title={l.noMatches} message={l.tryName}/>}/>
  </KeyboardAvoidingView></SafeAreaView>;
}
const styles=StyleSheet.create({fill:{flex:1},page:{padding:16,paddingBottom:32},section:{gap:12,marginBottom:12},grid:{flexDirection:'row',flexWrap:'wrap',gap:8},hero:{padding:20,gap:8,borderRadius:16,backgroundColor:'#166534'},white:{color:'#FFFFFF'},touch:{minHeight:48}});
