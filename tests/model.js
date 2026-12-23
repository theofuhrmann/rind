// Run in JavaScriptCore from the project directory. No browser storage or network.
const document={querySelector:()=>({}),addEventListener:()=>{}}
const localStorage={getItem:()=>null}
const indexedDB={open:()=>({})}
const window={addEventListener:()=>{}}
let i=0
const crypto={randomUUID:()=>String(++i).padStart(36,'0')}
const assert=(cond,msg)=>{if(!cond)throw Error(msg)}
for(const path of ['web/art.js','web/store.js','web/database.js','web/catalog.js','web/sync.js','web/views.js','web/app.js'])load(path)
rows=validate(samples())
for(const tab of Object.keys(nav)){page=tab;render()}
const batch=all('batch')[0]
assert(stage(batch)==='Fermentation','stage')
const newer={...batch,name:'A & <B>',updated:batch.updated+5}
const other={type:'reading',id:uid(),updated:Date.now(),date:localDate(),temp:11,rh:80}
const joined=validate(merge(rows,[newer,other]))
assert(joined.length===rows.length+1&&merge(joined,rows).includes(newer),'independent and conflicting edits')
assert(detail(newer).includes('A &amp; &lt;B&gt;'),'escape imported labels')
const deleted={id:batch.id,type:'deleted',updated:newer.updated+1}
assert(merge([deleted],joined).includes(deleted),'deletions survive stale import')
let bad=false
try{validate([{...other,rh:108}])}catch{bad=true}
assert(bad,'reject invalid humidity')
print('Passed journal render and merge checks')

const photoEntry = {...related('entry',batch.id)[0], photo:'data:image/jpeg;base64,'+'A'.repeat(200000)}
const history = merge(rows,[{...photoEntry,updated:photoEntry.updated+1}])
const edits = changedRecords(history, merge(history, [other]))
assert(edits.length===1 && edits[0]===other,'a fridge reading must not rewrite old photos')
rows = merge(history,[{...photoEntry,id:uid(),date:'2099-01-01T00:00',stage:'Ready'}])
assert(stage(batch)==='Ready','new timeline updates cached stage')
rows = merge(rows,[deleted])
assert(!find(batch.id) && !all('batch').includes(batch),'deleted batches disappear from indexes')
print('Passed incremental writes and catalog refresh checks')
