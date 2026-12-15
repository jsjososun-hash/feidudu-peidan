import test from 'node:test'
import assert from 'node:assert/strict'
import {parse,organize,checklist} from './src/sheet.js'
import {freshState,cleanState,storeState,readState,storage} from './src/state.js'
const get=s=>organize(parse(s))
test('接龙标题和连续多行',()=>{
  const result=get('#接龙\n7.28完整预订单如下：\n1. 甲：\n猪肝1斤\n后脚2个\n2、乙 排骨1斤')
  assert.equal(result.ready.length,2)
  assert.equal(result.all.length,3)
  assert.equal(result.ready[0].line,3)
})
test('按单位累计，保留加工和全收',()=>{
  const result=get('甲 前腿肉0.1斤去皮\n乙 前腿肉0.2斤\n乙 猪肝20元\n丙 猪肝1斤\n甲 梅花肉全收')
  assert.equal(result.clients.length,3)
  assert.equal(result.total,'1.3斤 · 20元 · 全收 × 1单')
  assert.deepEqual(result.categories[0].goods[0].parts,['去皮 0.1斤','常规 0.2斤'])
})
test('缺名和重复不混入',()=>{
  const result=get('猪尾巴2个 已付定金\n甲 猪舌头✖️2\n甲 猪舌头✖️2\n乙 错字3斤')
  assert.equal(result.pending.length,3)
  assert.equal(result.total,'2个')
})
test('加工和多商品',()=>{
  const result=get('甲 黑椒肉肠20包 猪舌头✖️2，猪脑✖️2，猪腰✖️4个，罗汉肉称2片，梅花肉全都要')
  assert.equal(result.all.length,6)
  assert.equal(result.all[0].detail,'黑椒味')
  assert.match(result.total,/8个/)
})
test('整理和复制保持一致',()=>{
  const rows=parse('甲 后腿肉一斤半\n甲再加半斤后腿肉\n乙 前腿肉')
  assert.match(checklist(rows,'2026-12-15','stock'),/后腿肉  2斤/)
  assert.match(checklist(rows,'2026-12-15','client'),/待核对 1 单/)
})
test('未识别项不自动计量',()=>{
  assert.equal(get('乙 猪腰1个，陌生商品一斤').ready.length,0)
})

function exampleState(){
  const source='甲 猪肝20元'
  return {...freshState(),source,parsed:source,rows:parse(source),done:{'1-0':true},stock:{猪肝:true},view:'client'}
}
function simulatedStore(){
  const values=new Map([['unrelated','保留']])
  return {getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k)}
}
test('明日配单跨年按本机日期计算',()=>{
  assert.equal(freshState(new Date(2026,11,31,23,59)).date,'2027-01-01')
})
test('重置勾选保留原文、手工修改、日期和视图',()=>{
  const a=exampleState(), store=simulatedStore()
  a.rows[0].items[0].quantity=26
  const snapshot=storeState(a,store,null)
  const next=cleanState(a,'progress',store,snapshot)
  assert.deepEqual(next,{...a,done:{},stock:{}})
  assert.deepEqual(readState(store.getItem(storage)),next)
  assert.equal(store.getItem('unrelated'),'保留')
})
test('全部清理只移除本工具记录，旧标签不能将接龙写回',()=>{
  const a=exampleState(), store=simulatedStore()
  const snapshot=storeState(a,store,null)
  assert.deepEqual(cleanState(a,'all',store,snapshot),freshState())
  assert.throws(()=>storeState(a,store,snapshot),/其他页面/)
  assert.equal(store.getItem(storage),null)
  assert.equal(store.getItem('unrelated'),'保留')
  assert.deepEqual(readState(null),freshState())
})
test('过期确认框不能清理新清单，存储故障不产生假成功',()=>{
  const a=exampleState(), store=simulatedStore()
  const snapshot=storeState(a,store,null)
  storeState({...a,date:'2026-08-12'},store,snapshot)
  for(const mode of ['all','progress'])assert.throws(()=>cleanState(a,mode,store,snapshot),/其他页面/)
  assert.equal(readState(store.getItem(storage)).date,'2026-08-12')
  assert.throws(()=>cleanState(a,'all',{removeItem(){throw Error('不可用')}}),/不可用/)
  assert.throws(()=>readState('{"rows":[]}'))
  assert.throws(()=>readState('broken'))
  assert.equal(a.stock.猪肝,true)
})
