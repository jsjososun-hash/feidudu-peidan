export const storage='feidudu-jielong-v1'

export function freshState(now=new Date()){
  const next=new Date(now)
  next.setDate(next.getDate()+1)
  const date=new Date(next.getTime()-next.getTimezoneOffset()*60000).toISOString().slice(0,10)
  return {date,source:'',parsed:'',rows:[],done:{},stock:{},view:'stock'}
}

export function readState(raw){
  if(raw===null)return freshState()
  const x=JSON.parse(raw)
  if(!x || typeof x.source!=='string' || typeof x.parsed!=='string' ||
    !/^\d{4}-\d{2}-\d{2}$/.test(x.date) || !['stock','client'].includes(x.view) ||
    ![x.done,x.stock].every(v=>v && typeof v==='object' && !Array.isArray(v)) ||
    !Array.isArray(x.rows) || !x.rows.every(r=>r && Number.isInteger(r.line) &&
      Array.isArray(r.issues) && Array.isArray(r.items) && r.items.every(i=>i &&
        typeof i.name==='string' && typeof i.unit==='string' && (i.quantity===null || Number.isFinite(i.quantity))))) {
    throw Error('清单格式不正确')
  }
  return x
}

export function storeState(next,store,expected){
  const raw=next && (next.source || next.parsed || next.rows.length) ? JSON.stringify(next):null
  if(expected!==undefined && store.getItem(storage)!==expected)throw Error('清单已在其他页面更改')
  if(raw!==expected){
    if(raw===null)store.removeItem(storage)
    else store.setItem(storage,raw)
  }
  return raw
}

export function cleanState(current,mode,store,expected){
  if(mode==='progress'){
    const next={...current,done:{},stock:{}}
    storeState(next,store,expected)
    return next
  }
  if(mode!=='all') throw Error('未知清理范围')
  storeState(null,store,expected)
  return freshState()
}
