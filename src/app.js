import {parse,split,organize,units,isWhole,valid,qty,products,checklist} from './sheet.js'
import {storage,freshState,cleanState,readState,storeState} from './state.js'
const $=id=>document.getElementById(id)
const icons={
  trash:'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7',
  help:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0 M9 9a3 3 0 1 1 4 2.8Q12 12 12 14M12 17v.1',
  day:'M4 5h16v16H4z M8 3v4M16 3v4M4 10h16M8 14h2M14 14h2',
  paste:'M9 5H5v16h14V5h-4M9 3h6v4H9zM9 12h6M9 16h4',
  list:'M4 3h16v18H4zM8 8h8M8 12h8M8 16h5',
  copy:'M8 8h12v13H8zM15 5V3H3v13h2',
  lock:'M5 10h14v11H5z M8 10V7a4 4 0 0 1 8 0v3 M12 14v2',
  box:'M3 7l9-5 9 5v10l-9 5-9-5z M3 7l9 5 9-5M12 12v10M8 4.5l9 5',
  user:'M15 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0M3 21v-2a8 6 0 0 1 16 0v2M18 5q5 3 0 6M20 14q3 2 2 6',
  print:'M6 8V3h12v5M6 17H2V8h20v9h-4M6 14h12v7H6zM18 11h.1',
  sort:'M3 5h7M3 12h7M3 19h7M14 5l2 2 4-4M14 12l2 2 4-4M14 19l2 2 4-4',
}
for(const el of document.querySelectorAll('[data-icon]'))el.insertAdjacentHTML('afterbegin','<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+icons[el.dataset.icon]+'"/></svg>')
const escape=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const source=$('source'),date=$('date'),dialog=$('dialog'),sheet=$('sheet')
// Older embedded browsers may lack native dialog support.
if(typeof dialog.showModal!=='function'){
  dialog.classList.add('fallback')
  dialog.showModal=()=>{dialog.setAttribute('open','');dialog.open=true;document.body.classList.add('modal-open')}
  dialog.close=()=>{dialog.removeAttribute('open');dialog.open=false;document.body.classList.remove('modal-open')}
}
const example=$('hint').innerHTML.replaceAll('<br>','\n')
let state=freshState(), savedRaw=null, unsaved=false
try{
  savedRaw=localStorage.getItem(storage)
  state=readState(savedRaw)
}catch{
  $('privacy').textContent='无法读取本机清单，请先检查存储权限'
}
date.value=state.date
source.value=state.source
let info, sample, timer
let clipboardRevision=0
function save(){
  try{
    savedRaw=storeState(state,localStorage,savedRaw)
    unsaved=false
  }catch{
    unsaved=true
    $('privacy').textContent='未保存：存储不可用或另一页面已更改清单。请先复制内容，再刷新。'
  }
}
function toast(msg){
  $('toast').textContent=msg
  $('toast').hidden=false
  clearTimeout(timer)
  timer=setTimeout(()=>$('toast').hidden=true,3000)
}
function modal(title,content){
  sheet.innerHTML='<div class="head"><h2>'+title+'</h2><button id="close" aria-label="关闭">×</button></div>'+content
  $('close').onclick=()=>dialog.close()
  if(!dialog.open)dialog.showModal()
  dialog.scrollTop=0
}
$('help').onclick=()=>modal('使用说明','<p>① 在微信长按复制整段接龙，回来粘贴，确认配单日期。</p><p>② 有编号时每个编号一单，可换行写商品。无编号时请一行写一单。点“一键整理”。</p><p>③ 点橙色提示核对原文，补齐后整单计入。核实特殊要求、同名客户和数量，再开始备货。</p><p>④ 按商品查看分配明细，按客户逐项打勾。两种进度各自记录。可复制清单发给同事，打印请用系统浏览器。</p><p>这台设备的当前浏览器只保留最近一份，换设备或清理缓存后无法恢复。用完可点“清理数据”，选择只重置勾选，或清空整份接龙。</p>')
function ask(title,desc,fn){
  modal(title,'<p>'+desc+'</p><div class="actions"><button id="cancel">取消</button><button class="primary" id="confirm">确认</button></div>')
  $('cancel').onclick=()=>dialog.close()
  $('confirm').onclick=()=>{dialog.close();fn()}
}
function update(persist=true){
  clipboardRevision++
  $('hint').hidden=!!source.value
  $('count').textContent=source.value.trim()? '识别到 '+split(source.value).length+' 条接龙':'支持编号接龙或一行一单'
  $('example').hidden=!!source.value
  $('start').lastChild.textContent=state.parsed===source.value && state.parsed?'查看整理结果':'一键整理'
  $('undo').hidden=!state.parsed||source.value===state.parsed
  $('result').hidden=!!(source.value||state.parsed) && source.value!==state.parsed
  state.source=source.value
  if(persist)save()
}
source.oninput=()=>{update();if(!$('result').hidden)render()}
$('undo').onclick=()=>{source.value=state.parsed;source.oninput()}
date.onchange=()=>{date.value ||= state.date;state.date=date.value;save();render()}
$('paste').onclick=async()=>{
  const revision=clipboardRevision
  try{
    const text=await navigator.clipboard.readText()
    if(revision!==clipboardRevision)return
    if(!text.trim() || text.length>30000)throw Error()
    const fill=()=>{source.value=text;source.oninput()}
    if(source.value.trim())ask('替换当前原文？','将粘贴新的接龙内容。',fill)
    else fill()
  }catch{source.focus();toast('请在原文框内长按，选择“粘贴”')}
}
$('example').onclick=()=>{source.value=example;source.oninput()}
function showCleanState(next){
  state=next
  if(dialog.open)dialog.close()
  sheet.replaceChildren()
  $('paper').replaceChildren()
  source.value=state.source
  date.value=state.date
  update(false)
  render()
  if(!state.parsed && !state.source){
    $('result').hidden=true
    $('hint').hidden=true
  }
}
$('clear').onclick=()=>{
  const count=obj=>Object.values(obj).filter(Boolean).length
  const progress=count(state.stock)+count(state.done)
  if(!state.source && !state.parsed && !state.rows.length && !progress && savedRaw===null){
    toast('当前没有接龙数据，预览仅为示例')
    return
  }
  modal('清理数据','<p>仅影响当前浏览器里这份接龙。其他设备、微信聊天记录和正式订单不受影响。</p>'+
    '<button id="resetChecks" class="clean-option" '+(progress?'':'disabled')+'>只重置勾选<span>已勾选 '+progress+' 项，保留原文、日期和修改后的清单。</span></button>'+
    '<button id="erase" class="clean-option danger">清空全部数据<span>删除本机原文、整理结果、手动修改和勾选进度，日期恢复为明天。</span></button>')
  $('resetChecks').onclick=()=>ask('重置全部勾选？','备货和配单的勾选将全部取消，订单内容不变。',()=>clean('progress'))
  $('erase').onclick=()=>ask('确认清空全部数据？','当前接龙和本机保存的清单将一并删除，无法撤销。请先复制需要保留的内容。',()=>clean('all'))
}
function clean(mode){
  try{
    const next=cleanState(state,mode,localStorage,savedRaw)
    savedRaw=mode==='all'?null:JSON.stringify(next)
    unsaved=false
    showCleanState(next)
    $('privacy').textContent='仅保存在本机，不上传订单'
    toast(mode==='all'?'本机接龙数据已清空':'已重置全部勾选，清单已保留')
  }catch{
    toast('未清理：请刷新核对最新清单及存储权限')
  }
}
function syncLocal(){
  try{
    const raw=localStorage.getItem(storage)
    if(raw===savedRaw)return
    if(unsaved || (raw!==null && dialog.open && $('edit'))){
      toast('另一页面已修改清单，请复制未保存内容后刷新')
      return
    }
    const next=readState(raw)
    savedRaw=raw
    showCleanState(next)
    toast(raw===null?'另一页面已清空接龙':'已同步本机最新清单')
  }catch{
    $('privacy').textContent='无法读取本机最新清单，请先复制当前内容'
  }
}
window.addEventListener('storage',e=>{if(e.key===storage || e.key===null)syncLocal()})
window.addEventListener('pageshow',syncLocal)
document.addEventListener('visibilitychange',()=>{if(!document.hidden)syncLocal()})
$('start').onclick=()=>{
  if(!split(source.value).length){source.focus();toast('请先粘贴含商品的订单');return}
  function submit(){
    if(source.value!==state.parsed){
      state.rows=parse(source.value)
      state.done={};state.stock={};state.parsed=source.value;state.view='stock'
    }
    update();render()
    $('result').focus({preventScroll:true})
    $('result').scrollIntoView({block:'start'})
  }
  if(state.parsed && state.parsed!==source.value)ask('重新整理？','将按当前原文重新计算，替换之前的手动修改和勾选。',submit)
  else submit()
}
function editButton(row,label='编辑'){
  return '<button class="link" data-edit="'+row.line+'">'+escape(label)+'</button>'
}
function mark(key,label){
  const checked=state[state.view==='stock'?'stock':'done'][key]
  return sample?'<span class="dummy"></span>':'<input type="checkbox" data-key="'+escape(key)+'" aria-label="'+escape(label)+'" '+(checked?'checked':'')+'>'
}
function stockHtml(){
  return info.categories.map(c=>'<section><h3>'+c.name+'<small>'+c.total+'</small></h3>'+c.goods.map(g=>
    '<div class="row">'+mark(g.name,g.name)+'<details><summary><b>'+escape(g.name)+'</b><strong>'+g.total+'</strong></summary>'+
    g.goods.map(i=>'<div class="alloc">'+(sample?escape(i.client):editButton(i,i.client))+'<span>'+escape(i.detail)+'</span><b>'+qty(i)+'</b></div>').join('')+
    '</details>'+(g.parts.length===1 && g.parts[0].startsWith('常规 ')?'':'<p>'+escape(g.parts.join('　/　'))+'</p>')+'</div>'
  ).join('')+'</section>').join('')
}
function clientHtml(){
  return info.clients.map(([name,orders])=>'<section><h3>'+escape(name)+'<small>'+orders.length+' 单</small></h3>'+
    orders.map(o=>'<div class="meta">第 '+o.line+' 行 '+(sample?'':editButton(o,'原文 / 编辑'))+'</div>'+
      o.items.map((i,n)=>'<label class="row">'+mark(o.line+'-'+n,i.name)+'<b>'+escape(i.name)+'</b><strong>'+qty(i)+'</strong>'+(i.detail?'<p>'+escape(i.detail)+'</p>':'')+'</label>').join('')+
      (o.note?'<p class="note">'+escape(o.note)+'</p>':'')).join('')+'</section>').join('')
}
function progress(){
  const boxes=$('list').querySelectorAll('input')
  const count=[...boxes].filter(el=>el.checked).length
  $('progress').textContent=sample?'':(state.view==='stock'?'已备 '+count+' / '+boxes.length+' 种 · 点商品查看分配':'已配 '+count+' / '+boxes.length+' 项')
}
function render(){
  sample=!state.parsed
  info=organize(sample?parse(example):state.rows)
  $('badge').hidden=!sample
  $('title').textContent=sample?'整理预览':date.value.slice(5).replace('-','月')+'日配单'
  const {clients,ready,categories,all,pending}=info
  $('overview').innerHTML='<div class="stats">'+[[ready.length,'已计入 / 单'],[clients.length,'客户 / 位'],[categories.reduce((n,c)=>n+c.goods.length,0),'商品 / 种']].map(([n,t])=>'<div><strong>'+n+'</strong>'+t+'</div>').join('')+'</div>'+(all.length?'<div class="totals">分类合计　<b>'+info.total+'</b></div>':'')
  $('issues').innerHTML=pending.length?'<b>待核对 '+pending.length+' 单 · 整单暂未计入</b>'+pending.map(o=>'<button data-edit="'+o.line+'"><b>第 '+o.line+' 行　'+escape(o.name||'未填写客户名')+' · 修改</b><span>'+escape(o.issues.join(' / '))+'</span><small>'+escape(o.raw)+'</small></button>').join(''):''
  for(const key of ['stock','client'])$(key).setAttribute('aria-pressed',String(state.view===key))
  $('list').innerHTML=state.view==='stock'?stockHtml():clientHtml()
  $('copy').parentElement.hidden=sample||!all.length
  $('progress').hidden=sample||!all.length
  progress()
}
for(const key of ['stock','client'])$(key).onclick=()=>{state.view=key;save();render()}
$('result').onchange=e=>{
  const el=e.target
  if(el.dataset.key){
    state[state.view==='stock'?'stock':'done'][el.dataset.key]=el.checked
    save();progress()
  }
}
$('result').onclick=e=>{
  const target=e.target.closest('[data-edit]')
  if(target)editor(state.rows.find(r=>r.line===Number(target.dataset.edit)))
}

function editor(row){
  modal('核对第 '+row.line+' 行','<div class="original">'+escape(row.raw)+'</div><p class="warning">'+escape(row.issues.join(' / '))+'</p>'+
    '<form id="edit"><label>客户名称<input id="name" required value="'+escape(row.name)+'"></label><div id="items"></div>'+
    '<button type="button" id="add">＋ 添加商品</button><label>整单备注 / 时间 / 地址<textarea id="note">'+escape(row.note)+'</textarea></label>'+
    '<datalist id="catalog">'+products.map(p=>'<option value="'+p.name+'"></option>').join('')+'</datalist>'+
    '<div id="error" role="alert"></div><button class="primary">确认并更新汇总</button></form>'+
    '<button class="remove" id="drop">移除此单</button>')
  function add(i){
    const li=document.createElement('fieldset')
    li.innerHTML='<input placeholder="商品名称" aria-label="商品名称" list="catalog" required value="'+escape(i.name)+'">'+
      '<button type="button" aria-label="移除商品">×</button>'+
      '<div><input type="number" inputmode="decimal" placeholder="数量" aria-label="数量" min="0.001" max="100000" step="0.001" required value="'+escape(i.quantity)+'">'+
      '<select aria-label="单位">'+units.map(u=>'<option '+(i.unit===u?'selected':'')+'>'+u+'</option>').join('')+'</select></div>'+
      '<input aria-label="加工要求" placeholder="加工要求、口味、备注" value="'+escape(i.detail)+'">'
    const [name,number]=li.querySelectorAll('input')
    const unit=li.querySelector('select')
    name.onchange=()=>{const match=products.find(p=>p.name===name.value);if(match){unit.value=match.unit;unit.onchange()}}
    unit.onchange=()=>{number.disabled=isWhole(unit.value);if(number.disabled)number.value=''}
    unit.onchange()
    li.querySelector('button').onclick=()=>li.remove()
    $('items').append(li)
  }
  row.items.length?row.items.forEach(add):add({})
  $('add').onclick=()=>add({})
  function reset(){
    state.stock={}
    for(const k in state.done)if(k.startsWith(row.line+'-'))delete state.done[k]
    dialog.close();save();render()
  }
  $('drop').onclick=()=>{
    if(confirm('从本次配单中移除这一单？原文仍保留。')){
      state.rows=state.rows.filter(r=>r!==row)
      reset()
    }
  }
  $('edit').onsubmit=e=>{
    e.preventDefault()
    const items=[...sheet.querySelectorAll('fieldset')].map(el=>{
      const [name,q,detail]=el.querySelectorAll('input')
      return {name:name.value.trim(),quantity:q.disabled?null:Number(q.value),unit:el.querySelector('select').value,detail:detail.value.trim()}
    })
    const name=$('name').value.trim()
    if(!items.length||!name||!items.every(valid)){
      $('error').textContent='请填写客户、商品和有效数量（最多三位小数）';return
    }
    Object.assign(row,{name,items,note:$('note').value.trim(),issues:[]})
    reset();toast('已更新，请重新核对商品备货进度')
  }
}
function output(){
  return checklist(state.rows,date.value,state.view)
}
$('copy').onclick=async()=>{
  const text=output()
  try{await navigator.clipboard.writeText(text);toast('已复制，可粘贴到微信')}
  catch{modal('长按复制清单','<textarea id="manual" readonly>'+escape(text)+'</textarea>');$('manual').select()}
}
$('print').onclick=()=>{
  $('paper').textContent=output()
  if(window.print)window.print()
  else toast('请用系统浏览器打开后打印')
}
update(false);render()
