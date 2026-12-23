const $=s=>document.querySelector(s)
const uid=()=>crypto.randomUUID()
const day=86400000
function localDate(d=new Date()){
 return new Date(+d-d.getTimezoneOffset()*60000).toISOString().slice(0,16)
}
const dateAgo=n=>localDate(new Date(Date.now()-day*n))
const stages=['Preparation','Fermentation','Blooming','Aging','Ready','Finished']
const kinds=['Natural','Golden','Herbed','Ash']
function samples(){
 const rows=[]
 function add(type,data){rows.push({type,id:uid(),updated:Date.now(),...data})}
 ;[
 ['Cashew Camembert',0,19,3,'Raw cashews, water, sea salt, mesophilic culture, P. candidum','Even white rind. Turned the wheel.'],
 ['Smoked Almond',1,9,2,'Blanched almonds, smoked salt, culture','First white patches along the edges.'],
 ['Herb & Garlic',2,2,1,'Cashews, garlic, chives, probiotic culture','Fresh chives mixed through.'],
 ['Midnight Ash',3,36,4,'Macadamias, sea salt, culture, vegetable ash','Soft center and a clean finish.']
 ].forEach(([name,kind,n,step,ingredients,note],i)=>{
  const batch=uid()
  add('batch',{id:batch,name,kind,date:dateAgo(n).slice(0,10),ingredients,count:i===0?2:1})
  for(let j=0;j<=step;j++)add('entry',{batch,stage:stages[j],date:dateAgo(n-[0,1,4,14,29][j]),note:j===step?note:'',photo:''})
  if(i===3)add('rating',{batch,date:dateAgo(1),score:5,who:'Me',note:'Lovely with pears.'})
 })
 ;[10.7,11.1,10.8,11.2,11,10.5,10.7,11.2,10.9,11.3,11.1,10.8,11.2].forEach((temp,i)=>add('reading',{date:dateAgo(6-i/2),temp,rh:[83,82,85,85,82,84,87,84,83,85,84,87,86][i]}))
 ;[['Raw cashews','1.2 kg'],['Sea salt','300 g'],['P. candidum','1 vial'],['Bamboo mats','3'],['Cheese molds','4']].forEach(([name,amount],i)=>add('item',{name,amount,category:i<3?'Ingredients':'Equipment'}))
 return rows
}
function validate(rows){
 if(!Array.isArray(rows)||rows.length>50000)throw Error('Invalid journal.')
 const ids=new Set()
 for(const r of rows){
  const str=k=>typeof r[k]==='string'&&r[k].length<=20000
  const num=k=>Number.isFinite(r[k])
  const ref=k=>str(k)&&/^[0-9a-f-]{36}$/.test(r[k])
  const dated=str('date')&&/^\d{4}-\d\d-\d\d(T\d\d:\d\d)?$/.test(r.date)&&Number.isFinite(Date.parse(r.date))
  if(!ref('id')||ids.has(r.id)||!num('updated')||!(
   r.type==='deleted'||
   r.type==='batch'&&dated&&str('name')&&str('ingredients')&&num('count')&&Number.isInteger(r.kind)&&!!kinds[r.kind]||
   r.type==='item'&&str('name')&&str('amount')&&['Ingredients','Equipment'].includes(r.category)||
   r.type==='entry'&&dated&&ref('batch')&&stages.includes(r.stage)&&str('note')&&typeof r.photo==='string'&&(!r.photo||/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(r.photo))||
   r.type==='reading'&&dated&&num('temp')&&num('rh')&&r.rh>=0&&r.rh<=100||
   r.type==='rating'&&dated&&ref('batch')&&Number.isInteger(r.score)&&r.score>=1&&r.score<=5&&str('who')&&str('note')
  ))throw Error('Unrecognized journal record.')
  ids.add(r.id)
 }
 return rows
}
function merge(a,b){
 const records=new Map(a.map(r=>[r.id,r]))
 for(const r of b){
  const old=records.get(r.id)
  if(!old||old.updated<r.updated||old.updated===r.updated&&JSON.stringify(old)<JSON.stringify(r))records.set(r.id,r)
 }
 return [...records.values()]
}

function base64(bytes){
 let s=''
 for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192))
 return btoa(s)
}
const decode=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0))
const utf=s=>new TextEncoder().encode(s)
const unpack=b=>new TextDecoder().decode(b)
const hex=b=>Array.from(new Uint8Array(b),v=>v.toString(16).padStart(2,'0')).join('')
async function vaultKey(password,salt){
 const source=await crypto.subtle.importKey('raw',utf(password),'PBKDF2',false,['deriveKey'])
 return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',iterations:600000,salt},source,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])
}
async function seal(data,password){
 const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12))
 const encrypted=await crypto.subtle.encrypt({name:'AES-GCM',iv},await vaultKey(password,salt),utf(JSON.stringify(data)))
 return new Blob(['RIND1',salt,iv,encrypted],{type:'application/octet-stream'})
}
async function unseal(blob,password){
 if(blob.size>64*1024*1024)throw Error('This version supports files up to 64 MiB.')
 const bytes=new Uint8Array(await blob.arrayBuffer())
 if(unpack(bytes.slice(0,5))!=='RIND1')throw Error('Choose a Rind backup.')
 try{
  const key=await vaultKey(password,bytes.slice(5,21))
  const data=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.slice(21,33)},key,bytes.slice(33))
  return validate(JSON.parse(unpack(data)))
 }catch{throw Error('Wrong key or damaged journal.')}
}
