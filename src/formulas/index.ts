import catalog from '../database/catalog.json';

export type Quantity = {value:number; unit:string};
export type Values = Record<string,Quantity>;
export type Result = {outputs:({key:string}&Quantity)[]; steps:string[]};
export type Field = ReturnType<typeof field>;
function field(key:string, unit:string, factors:Record<string,number>={}, min=0, integer=false) {
  return {key,unit,factors:{...factors,[unit]:1},min,max:integer?Number.MAX_SAFE_INTEGER:Number.MAX_VALUE,integer};
}
const positive=Number.MIN_VALUE;
const grams=field('mass','g',{kg:1000},positive);
const kg=field('mass','kg',{g:0.001},positive);
const length=field('length','m',{cm:0.01},positive);
const tex=field('tex','tex',{},positive);
const area=field('area','m²',{'cm²':0.0001},positive);
const gsm=field('gsm','g/m²',{},positive);
const pieces=(key:string,min=0)=>field(key,'pcs',{},min,true);

function model(inputs:Field[],unit:string,evaluate:(...args:number[])=>number,sample:number[],expected:number) {
  return {inputs,unit,evaluate,example:{sample,expected}};
}
type Model=ReturnType<typeof model>;
const models:Record<string,Model>={
  Y01:model([grams,tex],'m',(g,t)=>g/t*1000,[100,20],5000),
  Y02:model([length,tex],'g',(m,t)=>m*t/1000,[5000,20],100),
  Y03:model([grams,length],'tex',(g,m)=>g/m*1000,[100,5000],20),
  Y04:model([field('cottonCount','Ne',{},positive)],'tex',ne=>590.541/ne,[30],19.6847),
  Y05:model([tex],'denier',t=>9*t,[20],180),
  F01:model([grams,area],'g/m²',(g,a)=>g/a,[10,0.05],200),
  F02:model([area,gsm],'kg',(a,g)=>a*g/1000,[10,200],2),
  F03:model([kg,gsm,field('openWidth','m',{cm:0.01},positive)],'m',(k,g,w)=>k/g/w*1000,[2,200,2],5),
  F05:model([field('original','cm',{m:100},positive),field('final','cm',{m:100})],'%',(a,b)=>(a-b)/a*100,[100,95],5),
  P05:model([pieces('actual'),pieces('target',1)],'%',(a,t)=>a/t*100,[120,100],120),
  P07:model([pieces('target'),pieces('completed')],'pcs',(t,c)=>Math.max(0,t-c),[100,120],0),
  C01:model([kg,field('price','currency/kg')],'currency',(m,p)=>m*p,[2,10],20),
  C02:model([kg,field('price','currency/kg')],'currency',(m,p)=>m*p,[3,10],30),
  C03:model([field('quantity','units/garment'),field('price','currency/unit')],'currency/garment',(q,p)=>q*p,[4,2],8),
  C06:model([field('cost','currency'),field('sellingPrice','currency',{},positive)],'%',(c,p)=>(p-c)/p*100,[80,100],20),
  Q02:model([pieces('defective'),pieces('inspected',1)],'%',(d,i)=>{
    if(d>i) throw new RangeError('Defective units exceed inspected units');
    return d/i*100;
  },[3,20],15),
  I06:model([field('availableTime','min',{h:60,s:1/60},positive),pieces('periodDemand',1)],'min/pc',(t,d)=>t/d,[480,120],4),
};
function converter(from:string,to:string,factor:number) {
  return model([field('amount',from,{[to]:1/factor})],to,n=>n*factor,[10],10*factor);
}
Object.assign(models,{
  F06:converter('in','cm',2.54),U01:converter('yd','m',0.9144),U02:converter('in','cm',2.54),
  U03:converter('kg','g',1000),U04:converter('lb','kg',0.45359237),U05:converter('dozen','pcs',12),
  U06:converter('ft','m',0.3048),
});
const lengthCost=model([length,field('price','currency/m')],'currency',(m,p)=>m*p,[5,2],10);

export function normalize(input:Quantity|undefined,f:Field) {
  if (!input || !Object.prototype.hasOwnProperty.call(f.factors,input.unit) || !Number.isFinite(input.value)) throw new RangeError('Invalid '+f.key);
  const value=input.value*f.factors[input.unit];
  if (!Number.isFinite(value)||value<f.min||value>f.max||(f.integer&&!Number.isSafeInteger(value))) throw new RangeError('Out of range: '+f.key);
  return value;
}
type Options={outputUnit?:string; additionalTrims?:Values[]};
function definition(entry:typeof catalog[number]) {
  const spec=models[entry.id];
  const base={...entry,categoryId:entry.id[0],version:1 as const};
  if(!spec) return {...base,status:'draft' as const,inputs:[],example:null};
  function compute(values:Values,options:Options={}):Result {
    const selected=entry.id==='C02' && values.length ? lengthCost : spec;
    const args=selected.inputs.map(f=>normalize(values[f.key],f));
    let value=selected.evaluate(...args);
    let unit=selected.unit;
    if(options.additionalTrims && entry.id==='C03') {
      for(const line of options.additionalTrims) value+=selected.evaluate(...selected.inputs.map(f=>normalize(line[f.key],f)));
    }
    if(options.outputUnit && options.outputUnit!==unit) {
      const f=selected.inputs[0];
      if(!(entry.id==='F06'||entry.id.startsWith('U')) || options.outputUnit!==f.unit) throw new RangeError('Unsupported output unit');
      value=args[0]; unit=f.unit;
    }
    if(!Number.isFinite(value)) throw new RangeError('Result is not finite');
    const outputs=[{key:'result',value,unit}];
    if(entry.id==='P07') outputs.push({key:'overage',value:Math.max(0,args[1]-args[0]),unit});
    return {outputs,steps:[entry.note,selected.inputs.map((f,i)=>f.key+' = '+args[i]+' '+f.unit).join('; '),value+' '+unit]};
  }
  return {...base,status:'approved' as const,inputs:spec.inputs,alternativeInputs:entry.id==='C02'?lengthCost.inputs:undefined,example:spec.example,compute};
}
export const registry=new Map(catalog.map(entry=>[entry.id,definition(entry)]));
export function calculate(id:string,values:Values,options?:Options) {
  const formula=registry.get(id);
  if(formula?.status!=='approved') throw new Error('Pending review or unknown formula');
  return formula.compute(values,options);
}
