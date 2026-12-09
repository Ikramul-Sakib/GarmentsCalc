export const groups = [
 ['Yarn','spool','mint','Count, length & consumption','Yarn Length|Yarn Weight|Yarn Count|Ne to Tex Conversion|Tex to Denier Conversion|Yarn Consumption'],
 ['Fabric','layers','blue','GSM, weight & shrinkage','Fabric GSM|Fabric Weight|Fabric Length|Fabric Consumption|Fabric Shrinkage|Fabric Width Conversion|Fabric Wastage'],
 ['Production','chart','amber','Targets, output & efficiency','Daily Production Target|Hourly Production Target|Line Efficiency|Production Capacity|Production Achievement|Machine Productivity|Remaining Production'],
 ['Costing','coins','violet','Material, labor & margins','Yarn Cost|Fabric Cost|Trims Cost|CM Cost|Garments Cost|Profit Margin|Total Order Cost'],
 ['Cutting','cut','rose','Markers, ratios & wastage','Marker Efficiency|Marker Length|Cutting Ratio|Cutting Quantity|Cutting Wastage'],
 ['Industrial Engineering','gear','blue','SMV, capacity & line balance','SMV|SAM|Basic Time|Manpower Requirement|Machine Requirement|Takt Time|Line Balancing Efficiency'],
 ['Quality','shield','mint','Defects, rejections & pass rates','DHU|Defective Percentage|Rejection Rate|Quality Pass Rate|Alteration Percentage'],
 ['Unit Converter','swap','amber','Length, weight & quantity','Meter and Yard|Inch and Centimeter|Kilogram and Gram|Pound and Kilogram|Dozen and Pieces|Feet and Meter'],
].map(([name,icon,tone,desc,items])=>({name,icon,tone,desc,items:items.split('|')}));
export const entries=groups.flatMap(g=>g.items.map(name=>({name,g})));
export type Entry=typeof entries[number];
type Formula={expression:string; fields:[string,string,string?][]; sample:number[]; unit:string; math:(v:number[])=>number; note:string};
export const formulas:Record<string,Formula>={
 'Yarn Length':{expression:'Weight (g) × 1,000 ÷ linear density (tex)',fields:[['Yarn weight','g','kg'],['Linear density','tex']],sample:[250,25],unit:'m',math:([a,b])=>a*1000/b,note:'One tex is one gram per 1,000 meters of yarn.'},
 'Fabric GSM':{expression:'Sample weight (g) ÷ sample area (m²)',fields:[['Sample weight','g','kg'],['Sample area','m²','cm²']],sample:[2,0.01],unit:'g/m²',math:([a,b])=>a/b,note:'Use the measured mass and area of the same fabric sample.'},
 'Line Efficiency':{expression:'Output × SMV ÷ (operators × minutes) × 100',fields:[['Output','pcs'],['Standard minute value','min/pc'],['Operators','people'],['Time worked','min','h']],sample:[400,8,10,480],unit:'%',math:([a,b,c,d])=>a*b/(c*d)*100,note:'Divide earned standard minutes by total operator minutes for the same period.'},
 'Daily Production Target':{expression:'Operators × minutes × efficiency ÷ (100 × SMV)',fields:[['Operators','people'],['Working time','min','h'],['Target efficiency','%'],['Standard minute value','min/pc']],sample:[20,480,75,12],unit:'pcs',math:([a,b,c,d])=>Math.floor(a*b*c/(100*d)),note:'Use net working time and round down to whole garments.'},
 'DHU':{expression:'Total defects ÷ units inspected × 100',fields:[['Total defects','defects'],['Units inspected','pcs']],sample:[12,200],unit:'defects / 100 units',math:([a,b])=>a/b*100,note:'Count every defect, including multiple defects on one garment. DHU is not the percentage of defective garments.'},
 'Profit Margin':{expression:'(Selling price − total cost) ÷ selling price × 100',fields:[['Selling price','currency'],['Total cost','currency']],sample:[20,15],unit:'%',math:([a,b])=>(a-b)/a*100,note:'Use the same currency and basis for both values. Margin is measured against selling price, not cost.'},
};
for(const [name,from,to,factor] of [['Meter and Yard','m','yd',1/0.9144],['Inch and Centimeter','in','cm',2.54],['Kilogram and Gram','kg','g',1000],['Pound and Kilogram','lb','kg',0.45359237],['Dozen and Pieces','doz','pcs',12],['Feet and Meter','ft','m',0.3048]] as const) {
 formulas[name]={expression:`${from} × ${Number(factor.toPrecision(10))} = ${to}`,fields:[['Amount',from,to]],sample:[10],unit:to,math:([a])=>a*factor,note:`Convert between ${from} and ${to} using the standard conversion factor.`};
}
export const normalize=(value:number,unit:string)=>value*({kg:1000,'cm²':0.0001,h:60}[unit]??1);
export const featured=['Fabric GSM','Line Efficiency','Yarn Length','Daily Production Target'];
