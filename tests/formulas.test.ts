import {expect,test} from '@jest/globals';
import {calculate,registry} from '../src/formulas';

for (const formula of registry.values()) {
  if(formula.status!=='approved') continue;
  test(formula.id+' worked example',()=>{
    const values=Object.fromEntries(formula.inputs.map((f,i)=>[f.key,{value:formula.example.sample[i],unit:f.unit}]));
    expect(calculate(formula.id,values).outputs[0].value).toBeCloseTo(formula.example.expected,8);
  });
}
test('GC-07 conversions and unit equivalence',()=>{
  expect(calculate('U01',{amount:{value:10,unit:'yd'}}).outputs[0].value).toBeCloseTo(9.144,8);
  expect(calculate('U04',{amount:{value:10,unit:'lb'}}).outputs[0].value).toBeCloseTo(4.5359237,8);
  expect(calculate('Y01',{mass:{value:0.1,unit:'kg'},tex:{value:20,unit:'tex'}}).outputs[0].value).toBe(5000);
});
test.each([0,NaN,Infinity,-1])('rejects invalid divisor %s',value=>{
  expect(()=>calculate('Y01',{mass:{value:100,unit:'g'},tex:{value,unit:'tex'}})).toThrow();
});
test('unapproved and unknown IDs cannot run',()=>{
  expect(registry.size).toBe(50);
  expect(()=>calculate('F07',{})).toThrow();
  expect(()=>calculate('unknown',{})).toThrow();
});
