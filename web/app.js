const field=(label,name,value='',type='text',attrs='required')=>`<label>${label}<input type="${type}" name="${name}" value="${esc(value)}" ${attrs} maxlength="200"></label>`
const area=(label,name,value='',attrs='')=>`<label>${label}<textarea name="${name}" ${attrs} maxlength="10000">${esc(value)}</textarea></label>`
const option=(label,name,items,value)=>`<label>${label}<select name="${name}" required>${items.map(i=>{
 const [v,t]=Array.isArray(i)?i:[i,i]
 return `<option value="${esc(v)}" ${v===value?'selected':''}>${esc(t)}</option>`
}).join('')}</select></label>`
function modal(name,body,submit='',handler,id=''){
 dialog.innerHTML=`<form><div class="head"><h2 id="title">${name}</h2>${button('close',icon('close'),'round')}</div>
 ${body}<div role="alert"></div><div class="actions">${id?button('delete','Delete','danger',id):''}
 ${submit?`<button class="primary push">${submit}</button>`:''}</div></form>`
 if(!dialog.open)dialog.showModal()
 const form=dialog.querySelector('form')
 form.onsubmit=async event=>{
  event.preventDefault()
  if(!handler)return
  const submitter=form.querySelector('button.primary')
  submitter.disabled=true;form.querySelector('[role=alert]').textContent=''
  try{await handler(Object.fromEntries(new FormData(form)))}
  catch(e){form.querySelector('[role=alert]').textContent=e.message}
  finally{submitter.disabled=false}
 }
}
async function save(changes,go){
 const next=merge(rows,changes.map(r=>({id:uid(),...r,updated:Math.max(Date.now(),(r.updated||0)+1)})))
 if(demo){validate(next);rows=next}
 else await persist(next)
 dialog.close()
 if(go){selected=go;page='batches'}
 render()
 notify(demo?'Sample changed for this preview only':'Saved on this device')
 if(syncKey)sync()
}
async function resize(file){
 if(!file?.size)return ''
 if(file.size>20000000)throw Error('Choose a photo under 20 MB.')
 const img=new Image()
 img.src=URL.createObjectURL(file)
 try{
  await img.decode()
  const factor=Math.min(1,1440/Math.max(img.width,img.height))
  const canvas=document.createElement('canvas')
  canvas.width=Math.max(1,Math.round(img.width*factor))
  canvas.height=Math.max(1,Math.round(img.height*factor))
  canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height)
  return canvas.toDataURL('image/jpeg',.82)
 }finally{URL.revokeObjectURL(img.src)}
}
function edit(act,id){
 const old=find(id)||{},date=old.date||localDate()
 const when=field('Date and time','date',date,'datetime-local')
 const submit=demo?'Save to sample':'Save'
 const commit=(type,data)=>save([{...old,type,...data}])
 if(act==='new'){
  const items=all('item').filter(i=>i.category==='Ingredients')
  modal(id?'Edit batch':'New batch',
  field('Cheese name','name',old.name,'text','required placeholder="e.g. Cashew Brie"')+
  field('Start date','date',date.slice(0,10),'date','required max="'+localDate().slice(0,10)+'"')+
  field('Wheels','count',old.count||1,'number','min="1" max="9999" required')+
  option('Rind','kind',kinds,kinds[old.kind])+
  (id?'':option('Starting stage','stage',stages,'Preparation'))+
  area('Ingredients & quantities','ingredients',old.ingredients,'placeholder="200 g raw cashews, 3 g sea salt…"')+
  (items.length?`<div class="chips">${items.map(i=>button('ingredient','+ '+esc(i.name),'outline',i.id)).join('')}</div>`:''),
  id?submit:demo?'Create sample batch':'Create batch',f=>{
   if(id&&related('entry',id).some(r=>r.date.slice(0,10)<f.date))throw Error('A stage predates this start date. Edit its timestamp first.')
   const batch=id||uid(),changes=[{...old,id:batch,type:'batch',name:f.name,date:f.date,count:+f.count,kind:kinds.indexOf(f.kind),ingredients:f.ingredients}]
   if(!id)changes.push({type:'entry',batch,date:f.date+'T00:00',stage:f.stage,note:'',photo:''})
   return save(changes,batch)
  },id)
 }else if(act==='entry'){
  modal(id?'Edit stage':'Log stage',option('Stage','stage',stages,old.stage||stage(find(selected)))+when+
   area('Notes','note',old.note)+field('Photo','image','','file','accept="image/*"')+
   (old.photo?`<img class="photo" alt="Current photo" src="${old.photo}"><label><input type="checkbox" name="remove"> Remove photo</label>`:''),
   submit,async f=>{
    if(f.date.slice(0,10)<find(selected).date)throw Error('Choose a date on or after the start date.')
    await commit('entry',{batch:selected,date:f.date,stage:f.stage,note:f.note,photo:await resize(f.image)||(f.remove?'':old.photo||'')})
   },id&&related('entry',selected).length>1?id:'')
 }else if(act==='item'){
  modal(id?'Edit item':'Add item',option('Category','category',['Ingredients','Equipment'],old.category)+field('Name','name',old.name)+field('Amount or quantity','amount',old.amount),submit,f=>commit('item',f),id)
 }else if(act==='reading'){
  modal(id?'Edit reading':'Log fridge reading',when+field('Temperature (°'+scale+')','temp',id?temp(old.temp):'','number','step="any" required')+field('Relative humidity (%)','rh',old.rh,'number','min="0" max="100" step="any" required'),submit,f=>commit('reading',{date:f.date,rh:+f.rh,temp:scale==='F'?(+f.temp-32)/1.8:+f.temp}),id)
 }else if(act==='rating'){
  if(!all('batch').length)return modal('Rate cheese','Create a batch first.')
  modal('Rate cheese',option('Batch','batch',all('batch').map(b=>[b.id,b.name+' · '+b.date]),old.batch||selected)+when+ratingFields(old),submit,f=>commit('rating',{...f,score:+f.score}),id)
 }
}
function ratingFields(r){
 return field('Taster or nickname','who',r.who??'Me','text','required maxlength="80"')+option('Rating','score',[5,4,3,2,1].map(n=>[n,'★'.repeat(n)]),r.score)+area('Tasting notes','note',r.note,'maxlength="900"')
}
function settings(){
 modal('Your journal',`<p>${demo?'Sample data resets on reload. Start an empty journal for your own batches.':'Records and photos are stored in this browser or app. Back up before clearing site data.'}</p>
 <div class="stack">${demo?button('start','Start my journal','primary'):button('backup','Export encrypted backup','outline')}
 ${button('restore','Merge a backup','outline')}
 ${location.hostname.endsWith('.github.io')?'':button('sync',syncKey?'Manage sync':'Connect private server','outline')}
 ${location.protocol==='https:'&&!window.matchMedia('(display-mode: standalone)').matches?button('install','Install on iPhone','outline'):''}</div>
 <p>Save a backup to iCloud Drive, then merge it on another device. For matching records the latest edit wins, including deletions.</p>`)
}
async function dataAction(act){
 if(act==='data')settings()
 if(act==='install')modal('Install on iPhone',
  '<p>In Safari, tap Share, then Add to Home Screen. Turn on Open as Web App and tap Add.</p><p>Launch Rind from the new icon while online, then test it in Airplane Mode. If you already started a journal in Safari, export a backup first and merge it inside the installed app.</p>')
 if(act==='start'){
  await persist([])
  page='home';selected='';dialog.close();render()
 }
 if(act==='backup'||act==='restore'){
  const restoring=act==='restore'
  modal(restoring?'Merge journal':'Encrypted backup',
  (restoring?field('Rind file','file','','file','required'):'<p>Keep your passphrase safe. It cannot be recovered.</p>')+
  field('Passphrase (12+ characters)','key','','password','required minlength="12"')+
  (restoring?'':field('Repeat passphrase','repeat','','password')),restoring?'Merge':'Download',async f=>{
   if(restoring){
    const incoming=await unseal(f.file,f.key)
    await persist(merge(demo?[]:rows,incoming))
    render();notify('Backup merged');sync()
   }else{
    if(f.key!==f.repeat)throw Error('Passphrases must match.')
    const file=await seal(rows,f.key)
    if(file.size>64*1024*1024)throw Error('Journal exceeds the 64 MiB backup limit.')
    const a=document.createElement('a')
    a.href=URL.createObjectURL(file);a.download='Rind-'+localDate().slice(0,10)+'.rind'
    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
   }
   dialog.close()
  })
 }
 if(act==='sync'){
  if(syncKey)return modal('Private sync','<p>Sync runs after edits and when you return to this tab.</p>'+button('stop','Disconnect','outline'),'Sync now',()=>{dialog.close();sync()})
  if(location.hostname.endsWith('.github.io'))return modal('Local journal','GitHub Pages hosts the app only. Use encrypted backups for transfers, or run Rind on your own private sync server.')
  if(!/^https?:$/.test(location.protocol))return modal('Private sync','Use the browser version on your private Rind server for live sync. You can move this journal using encrypted backups.')
  modal('Private sync','<p>Use only on your own Rind server. This merges your journal with the server and uploads encrypted records and photos. Reconnect each time you open the app.</p>'+field('Server pairing key','key','','password','required pattern="[a-f0-9]{64}"'), 'Connect & merge',async f=>{
   const check = await vaultRequest(f.key, {method:'HEAD'})
   if(!check.ok||!check.headers.get('etag'))throw Error('Pairing failed. Check your server and key.')
   if(demo)await persist([])
   syncKey=f.key;dialog.close();render();sync()
  })
 }
 if(act==='stop'){syncKey='';dialog.close();render()}
}
function invitation(){
 if(!location.protocol.startsWith('http')||['localhost','127.0.0.1','[::1]'].includes(location.hostname))
  return modal('Invite a friend','A shareable link needs a web host your friend can reach. For now, enter their rating here.', 'Enter rating',()=>edit('rating',''))
 const data=base64(utf(JSON.stringify([selected,find(selected).name])))
 const link=new URL('taste.html',location.href).href+'#'+data
 modal('Invite a friend','<p>This link includes the cheese name and batch ID. Anyone with it can prepare a reply. Send it privately.</p>'+area('Invitation link','link',link,'readonly'),'Copy link',async()=>{await navigator.clipboard.writeText(link);dialog.close();notify('Copied')})
}
function importRating(){
 modal('Friend’s reply',area('Paste their Rind reply','reply','','required'),'Review',f=>{
  let result
  try{result=JSON.parse(unpack(decode(f.reply.trim().replace(/^RIND-/,'') )))}
  catch{throw Error('Paste a complete Rind reply.')}
  if(!Array.isArray(result))throw Error('Invalid reply.')
  const [batch,who,score,note]=result
  if(find(batch)?.type!=='batch')throw Error('No matching batch in your journal.')
  const record={type:'rating',id:uid(),updated:Date.now(),batch,who,score,note,date:localDate()}
  validate([record])
  modal('Review reply',`<p>${esc(find(batch).name)} · ${score}/5</p><strong>${esc(who)}</strong><p>${esc(note)}</p>`,'Save rating',()=>save([record]))
 })
}
document.addEventListener('click',async e=>{
 const btn=e.target.closest('[data-act]')
 if(!btn)return
 const {act,id}=btn.dataset
 try{
  if(act in nav||act==='detail'){
   selected=id;page=id?'batches':act;filter='All';render();window.scrollTo(0,0)
  }else if(act==='filter'){filter=id;render()}
  else if(act==='close')dialog.close()
  else if(act==='unit'){scale=scale==='C'?'F':'C';localStorage.setItem('units',scale);render()}
  else if(act==='ingredient'){
   const input=dialog.querySelector('textarea')
   input.value+=(input.value?'\n':'')+find(id).name
  }else if(act==='delete'){
   const records=rows.filter(r=>r.id===id||r.batch===id)
   modal('Delete this record?',records.length>1?'All entries, ratings and photos for this batch will also be removed.':'This cannot be undone.','Delete',()=>save(records.map(r=>({id:r.id,updated:r.updated,type:'deleted'}))))
  }else if(act==='invite')invitation()
  else if(act==='importRating')importRating()
  else if(demo&&!id&&['new','reading','item'].includes(act)){
   modal('Start your journal?', '<p>Start with a blank journal to save your work here. Sample changes disappear when you reload.</p>'+button('preview','Keep exploring samples','outline',act),'Start & save here',async()=>{
    await dataAction('start')
    if(act==='item')page='inventory'
    if(act==='reading')page='fridge'
    render()
    edit(act,'')
   })
  }else if(act==='preview')edit(id,'')
  else if(['new','entry','reading','item','rating'].includes(act))edit(act,id)
  else await dataAction(act)
 }catch(e){if(dialog.open)dialog.querySelector('[role=alert]').textContent=e.message;else notify(e.message)}
})
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&syncKey&&!dialog.open)sync()})
window.addEventListener('online',()=>sync())
ready.then(()=>{
 render()
 if('serviceWorker' in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('sw.js').catch(()=>notify('Offline mode unavailable'))
}).catch(()=>{$('main').textContent='Cannot open local storage. Allow site data and reload.'})
