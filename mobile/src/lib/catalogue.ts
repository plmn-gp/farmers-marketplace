import type { Farmer, Category } from '../data/farmers';

export type Mode='retail'|'wholesale'|'all';
export type Sort='default'|'newest'|'price'|'nearest';
type Spec=[string,number,string?,Exclude<Category,'Всички'>?];
const specs:Record<string,Spec>={
  Домати:['Tomato',250],Краставици:['Cucumber',180],Чушки:['Bell_pepper',240],
  Праскови:['Peach',320],Ябълки:['Apple',150],Круши:['Pear',230],Смокини:['Common_fig',490],
  Грозде:['Grape',290],Патладжани:['Eggplant',210],Череши:['Cherry',540],
  'Сини сливи':['Plum',180],Сливи:['Plum',210],Тиквички:['Zucchini',190],
  Кайсии:['Apricot',310],Картофи:['Potato',120],Моркови:['Carrot',140],
  Дини:['Watermelon',90],Пъпеши:['Cantaloupe',130],
  Яйца:['Egg_as_food',35,'бр.','Яйца и месо'],'Пилешко месо':['Chicken_as_food',630,'кг','Яйца и месо'],
  'Кисело мляко':['Yogurt',140,'400 г','Млечни продукти'],Сирене:['Feta',890,'кг','Млечни продукти'],
  Кашкавал:['Kashkaval',1280,'кг','Млечни продукти'],Извара:['Cottage_cheese',490,'кг','Млечни продукти'],
  'Козе сирене':['Goat_cheese',1190,'кг','Млечни продукти'],Масло:['Butter',380,'250 г','Млечни продукти'],
};

// Stable fixture terms for fictional sellers. Prices are integer euro cents.
export function listings(sellers:Farmer[],mode:Mode){
  return sellers.flatMap(seller=>seller.products.map(name=>{
    const spec:Spec=/мед/i.test(name)?['Honey',650,'500 г','Мед']:specs[name];
    const [photo,base,unit='кг',category='Плодове и зеленчуци']=spec;
    const wholesale=seller.sales==='wholesale'||mode==='wholesale';
    const seed=Number(seller.id)*7+name.length;
    return {seller,name,id:seller.id+'-'+name,photo,category,unit,wholesale,
      minimum:wholesale?(unit==='бр.'?90:10):1,
      cents:Math.round(base*(1+seed%5/20)*(wholesale?0.8:1)),
      updated:Date.UTC(2026,11,17-seed%14),available:seed%17!==0,delivery:seed%2===0,
      // Uploaded photos come from Storage; example listings use the bundled, credited photos.
      photoUrl:undefined as string|undefined,sample:true};
  }));
}
export type Listing=ReturnType<typeof listings>[number];
export const money=(cents:number)=>(cents/100).toFixed(2).replace('.',',')+' €';
export const price=(p:Listing)=>money(p.cents)+'/'+p.unit;
export const quantity=(p:Listing,n:number)=>n+' '+(p.unit==='кг'?'кг':'бр.');
export function sorted(items:Listing[],sort:Sort,query=''){
  if(sort==='default'){
    const terms=query.toLocaleLowerCase('bg').split(/\s+/).filter(Boolean);
    const score=(item:Listing)=>terms.filter(t=>item.name.toLocaleLowerCase('bg').includes(t)).length;
    return [...items].sort((a,b)=>score(b)-score(a)||Number(b.available)-Number(a.available));
  }
  if(sort==='newest')return [...items].sort((a,b)=>b.updated-a.updated);
  if(sort==='price')return [...items].sort((a,b)=>a.unit.localeCompare(b.unit,'bg')||a.cents-b.cents);
  return items;
}
