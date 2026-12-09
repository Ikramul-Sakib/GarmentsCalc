import type { Category, Formula } from '../repositories/formulas';
import { registry } from '../formulas';

const normalize=(value:string)=>value.normalize('NFKC').toLowerCase().trim();
const aliases:Record<string,string>={
  Y:'yarn thread সুতা তন্তু',F:'fabric cloth textile বস্ত্র কাপড়',P:'production output উৎপাদন',
  C:'costing price খরচ দাম',K:'cutting কাটিং কর্তন',I:'industrial engineering IE প্রকৌশল',
  Q:'quality control QC গুণমান',U:'unit conversion একক পরিবর্তন',
};
export function matchesFormula(item:Formula,category:Category,query:string) {
  const fields=registry.get(item.id)?.inputs??[];
  const text=normalize([item.id,item.name,item.name_bn,item.description_en,item.description_bn,
    category.name,category.name_bn,aliases[category.id],...fields.flatMap(f=>[f.key,...Object.keys(f.factors)])].join(' '));
  return normalize(query).split(/\s+/).every(term=>text.includes(term));
}
