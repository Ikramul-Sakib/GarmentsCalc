import {test,expect} from '@jest/globals';
import {submitCalculator,type Draft} from '../src/services/calculator';

test.each<[string,[string,string,string][],number]>([
  ['Y01',[['mass','0.1','kg'],['tex','20','tex']],5000],
  ['F01',[['mass','10','g'],['area','500','cm²']],200],
  ['P07',[['target','10','pcs'],['completed','12','pcs']],0],
  ['C06',[['cost','80','currency'],['sellingPrice','100','currency']],20],
  ['Q02',[['defective','2','pcs'],['inspected','8','pcs']],25],
  ['I06',[['availableTime','1','h'],['periodDemand','20','pcs']],3],
  ['U04',[['amount','10','lb']],4.5359237],
])('%s calculates from form text and selected units',(id,fields,expected)=>{
  const row:Draft=Object.fromEntries(fields.map(([key,text,unit])=>[key,{text,unit}]));
  expect(submitCalculator(id,[row]).result?.outputs[0].value).toBeCloseTo(expected,8);
});
test('blank and zero divisor produce field errors, not a result',()=>{
  const outcome=submitCalculator('Y01',[{tex:{text:'0',unit:'tex'}}]);
  expect(Object.keys(outcome.errors??{})).toEqual(['0:mass','0:tex']);
  expect(outcome.result).toBeUndefined();
});
