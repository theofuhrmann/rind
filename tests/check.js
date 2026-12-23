await ready
const assert=(cond,desc)=>{if(!cond)throw Error(desc)}
assert(demo && all('batch').length===4,'sample journal')
await dataAction('start')
assert(!demo&&!rows.length,'clean start')
edit('new','')
dialog.querySelector('[name=name]').value='<b>Sample</b>'
dialog.querySelector('form').requestSubmit()
const tick=()=>new Promise(r=>setTimeout(r,150))
await tick()
assert(all('batch').length===1&&selected,'batch')
assert(!document.querySelector('h1 b'),'escaped name')
edit('entry','')
dialog.querySelector('select').value='Aging'
dialog.querySelector('form').requestSubmit()
await tick()
assert(stage(find(selected))==='Aging','stage')
const backup=await seal(rows,'testing-1234')
const copy=await unseal(backup,'testing-1234')
assert(copy.length===rows.length&&merge(rows,copy).length===rows.length,'round trip')
let rejected=false
try{await unseal(backup,'testing-12345')}catch{rejected=true}
assert(rejected,'wrong password')
return 'Passed'
