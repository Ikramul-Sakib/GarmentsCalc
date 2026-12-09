import english from '../localization/en.json';
import { calculate, normalize, registry, type Values, type Result } from '../formulas';

export type Draft = Record<string,{text:string;unit:string}>;
export type Outcome = {result:Result;errors?:never} | {errors:Record<string,string>;result?:never};
export function submitCalculator(id:string, rows:Draft[], alternative=false, outputUnit?:string,labels=english):Outcome {
  const formula=registry.get(id);
  if(formula?.status!=='approved') return {errors:{form:labels.pending}};
  const fields=(alternative && formula.alternativeInputs) || formula.inputs;
  const errors:Record<string,string>={};
  const parsed=rows.map((row,index)=>{
    const values:Values={};
    for(const field of fields) {
      const input=row[field.key];
      const text=input?.text.trim() ?? '';
      const key=index+':'+field.key;
      if(!text) { errors[key]=labels.required; continue; }
      if(!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(text)) {
        errors[key]=labels.decimal;
        continue;
      }
      const quantity={value:Number(text),unit:input.unit};
      try {
        normalize(quantity,field);
        values[field.key]=quantity;
      } catch {
        errors[key]=field.integer?labels.whole:field.min>0?labels.positive:labels.nonnegative;
      }
    }
    return values;
  });
  if(Object.keys(errors).length) return {errors};
  try {
    return {result:calculate(id,parsed[0],{additionalTrims:parsed.slice(1),outputUnit})};
  } catch(error) {
    return {errors:{[id==='Q02'?'0:defective':'form']:id==='Q02'?labels.excess:labels.invalid}};
  }
}
