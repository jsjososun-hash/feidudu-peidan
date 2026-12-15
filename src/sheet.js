import {parseOrderText} from './parser.js'
import {productSeeds, processingSeeds} from './catalog.js'

export const products = productSeeds.concat([
  ...['大油','板油','腱子肉','猪头脸','罗汉瘦肉'].map(name=>({name,category:'肉类',unit:'斤'})),
  {name:'猪血',category:'猪头及副产品',unit:'块'},
  {name:'七寸猪脚',category:'猪脚',unit:'个',aliases:['七寸脚','七寸']},
  ...['小肚','猪尺'].map(name=>({name,category:'内脏',unit:'个'}))
])
export const units = ['斤','公斤','个','块','根','对','片','条','包','盒','份','元','全都要','全收','全部']
export const isWhole = u=>['全都要','全收','全部'].includes(u)
export const qty = i=>isWhole(i.unit)?i.unit:i.quantity+i.unit
export const category = name=>products.find(p=>p.name===name)?.category || '其他'
const heading = /^(?:#\s*接龙.*|(?:今日|明日|明天|今天|[\d年月日./-]+)?\s*(?:完整)?(?:预[订定]单|订单|接龙|预订|预定)(?:如下)?[：:！!。 ]*)$/
const numbers = /^(\d{1,4})(?:[.．](?!\d)|[、)）])\s*(.*)$/
export function split(source){
  const lines = source.replace(/\r\n?/g,'\n').split('\n').map((s,i)=>({s:s.trim(),line:i+1})).filter(({s})=>s && !heading.test(s))
  const numbered = lines.some(({s})=>numbers.test(s))
  const entries=[]
  for(const {s,line} of lines){
    const match=s.match(numbers)
    const last=entries[entries.length-1]
    if(match) entries.push({line,no:match[1],raw:match[2]})
    else if(numbered && last?.no) last.raw+='\n'+s
    else entries.push({line,raw:s})
  }
  return entries
}
function read({line,raw,no}){
  const text = raw.replace(/➕\uFE0F?/g,'+').replace(/(\d+)斤半/g,(_,n)=>n+'.5斤')
    .replace(/(大里脊|前腿肉|后腿肉)肉([丝片块])/g,'$1切$2')
    .replace(/(黑椒|香辣)味(肉肠|香肠)?/g,'$1肉肠')
    .replace(/(去皮|烧皮|带皮)(?=前腿肉|后腿肉|下五花)/g,'，$1')
    .replace(/([斤个块条片根包对元盒份])\s+(?=\d+(?:\.\d+)?(?:斤|个|块|对|包|公斤))/g,'$1，')
  const p=parseOrderText(text,products,processingSeeds)
  const items=p.items.map(i=>({
    name:i.productName, quantity:i.quantity, unit:isWhole(i.quantityText)?i.quantityText:i.unit,
    detail:[i.ratio,...i.processing,i.note].filter(Boolean).join('、')
  }))
  const notes=[p.phone,p.address,p.pickupTime && p.pickupTime+'取',p.deliveryTime && p.deliveryTime+'送',p.note].filter(Boolean)
  let rest=text.replace(p.customerName,'').replace(p.phone,'').replace(p.address,'')
  for(const item of p.items) rest=rest.replace(item.originalName,'').replace(item.quantityText,'')
  for(const part of [...processingSeeds,...p.note.split('；')]) if(part)rest=rest.replaceAll(part,'')
  rest=rest.replace(/(?:上午|下午|晚上)?\d{1,2}(?:点半?|[:：]\d{2})[前取送]?/g,'')
    .replace(/[\d一二三四五六七八九][肥瘦][\d一二三四五六七八九][肥瘦]|送到|地址|配送到|送至|再加|追加|加单|称|全瘦|不带管的?|机器[124]遍|的/g,'')
    .replace(/[\s，、,;。；:：()+（）：×✖✕*️]/g,'')
  const issues=[...p.unrecognized]
  if(!p.customerName && !issues.includes('未填写客户名')) issues.push('未填写客户名')
  if(!items.length) issues.push('没有匹配到商品')
  if(items.some(i=>!valid(i))) issues.push('请核对商品数量')
  if(rest && items.length) issues.push('请核对「'+rest+'」')
  if(/斤|公斤|[个包块片根对条]\d|¦/.test(p.customerName))issues.push('请核对客户名')
  return {line,no:no??'',raw,name:p.customerName,note:notes.join(' · '),items,issues}
}
export function valid(i){
  return i.name.trim() && units.includes(i.unit) && (isWhole(i.unit) ||
    (Number.isFinite(i.quantity) && i.quantity>0 && i.quantity<=100000 && /^\d+(\.\d{1,3})?$/.test(String(i.quantity))))
}
export function parse(source){
  const seen=new Set()
  return split(source).map(e=>{
    const row=read(e)
    const key=e.raw.replace(/\s/g,'')
    if(seen.has(key))row.issues.push('疑似重复接龙，请核实')
    seen.add(key)
    return row
  })
}
function sum(group){
  const totals=new Map()
  for(const i of group) totals.set(i.unit,(totals.get(i.unit)||0)+(isWhole(i.unit)?1:Math.round(i.quantity*1000)))
  return [...totals].map(([u,n])=>isWhole(u)?u+' × '+n+'单':n/1000+u).join(' · ')
}
function groupBy(list,fn){
  const m=new Map()
  for(const item of list){
    const key=fn(item)
    if(!m.has(key))m.set(key,[])
    m.get(key).push(item)
  }
  return [...m]
}
export function organize(rows){
  const pending=rows.filter(r=>r.issues.length)
  const ready=rows.filter(r=>!r.issues.length)
  const all=ready.flatMap(row=>row.items.map((i,n)=>({...i,client:row.name,key:row.line+'-'+n,line:row.line})))
  const clients=groupBy(ready,r=>r.name)
  const categories=groupBy(all,i=>category(i.name)).map(([name,items])=>({
    name,total:sum(items),goods:groupBy(items,i=>i.name).map(([name,goods])=>({
      name,total:sum(goods),goods,parts:groupBy(goods,i=>i.detail||'常规').map(([title,g])=>title+' '+sum(g))
    }))
  }))
  return {pending,ready,clients,categories,total:sum(all),all}
}
export function checklist(rows,date,view){
  const {pending,clients,categories}=organize(rows)
  const title=date+' '+(view==='stock'?'备货汇总':'客户配单')
  const content=view==='stock'?categories.map(c=>['【'+c.name+'】'+c.total,...c.goods.map(g=>'□ '+g.name+'  '+g.total+'\n  '+g.parts.join(' / '))].join('\n')):
    clients.map(([name,orders])=>['【'+name+'】',...orders.map(o=>[...o.items.map(i=>'□ '+i.name+'  '+qty(i)+' '+i.detail),o.note].filter(Boolean).join('\n'))].join('\n'))
  return [title,...(pending.length?['⚠ 待核对 '+pending.length+' 单未计入（原文第 '+pending.map(r=>r.line).join('、')+' 行）']:[]),...content].join('\n\n')
}
