const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
let page='home',selected='',filter='All',scale=localStorage.getItem('units')||'C',timer
const dialog=$('dialog')
const nav={home:'Overview',batches:'Batches',inventory:'Inventory',fridge:'Fridge',star:'Tastings'}
const count=(n,label)=>n+' '+label+(n===1?'':'s')
const fmt=(s,time=false)=>new Date(s.length===10?s+'T12:00':s).toLocaleString('en-US',{month:'short',day:'numeric',...(time?{hour:'numeric',minute:'2-digit'}:{year:'numeric'})})
const temp=n=>+(scale==='F'?n*1.8+32:n).toFixed(1)
function notify(message){
 const box=$('#toast')
 box.textContent=message
 box.hidden=false
 clearTimeout(timer)
 timer=setTimeout(()=>box.hidden=true,4200)
}
const button=(act,label,cls='',id='')=>`<button type="button" class="${cls}" ${cls==='round'?'aria-label="'+(act==='close'?'Close':'View fridge')+'"':''} data-act="${act}" data-id="${id}">${label}</button>`
const add=(act,label,id='')=>button(act,icon('plus')+label,'primary',id)
const empty=s=>`<p class="empty">${s}</p>`
const head=(name,action='')=>`<div class="head"><h2>${name}</h2>${action}</div>`
const logo=`<span class="logo"><img src="icon.svg" alt="">Rind</span>`
const title=(s,a)=>`<div class="head title"><h1>${s}</h1>${a}</div>`
function render(){
 $('header').innerHTML=`<div class="bar">${button('home',logo,'brand')}<nav>${Object.entries(nav).map(([k,v])=>button(k,icon(k)+v,page===k?'active':'')).join('')}</nav>
 ${button('data',icon('data',20)+(demo?'Sample journal':syncKey?'Sync on':'Local only')+icon('down',14),'status')}</div>`
 const batches=all('batch'),active=batches.filter(b=>stages.indexOf(stage(b))<4),ready=batches.filter(b=>stage(b)==='Ready')
 const readings=all('reading'),ratings=all('rating').filter(r=>find(r.batch))
 let html=''
 if(page==='home'){
  html=`<section class="hero"><div><div class="eyebrow">${icon('leaf',16)} Plant-based cheese journal</div>
   <h1>My creamery</h1><p>${active.length} active batch${active.length===1?'':'es'} <span>·</span> ${ready.length} ready to taste</p>
   ${add('new','New batch')}</div>${illustration}</section>
   <div class="grid"><div class="panel">${head('Active batches',button('batches','View all '+icon('arrow',16),'link'))}
   ${active.slice(0,4).map(batchRow).join('')||empty('Add a batch to start tracking your first wheel.')}</div>
   <div class="panel fridge">${head(icon('fridge',22)+'Wine fridge',button('fridge',icon('right'),'round'))}${chart(readings.slice(0,14))}
   ${button('reading',icon('plus')+'Log reading','outline wide')}</div></div>
   <div class="panel">${head('Ready to taste',button('star','Tastings '+icon('arrow',16),'link'))}${ready.map(batchRow).join('')||empty('Wheels marked Ready will appear here.')}</div>`
 }else if(page==='batches'&&find(selected))html=detail(find(selected))
 else if(page==='batches'){
  html=title('Batches',add('new','New batch'))+`<div class="tabs">${['All','Active','Ready','Finished'].map(f=>button('filter',f,f===filter?'active':'',f)).join('')}</div>
  <div class="panel">${batches.filter(b=>filter==='All'||(filter==='Active'?active.includes(b):stage(b)===filter)).map(batchRow).join('')||empty('No batches here yet.')}</div>`
 }else if(page==='inventory'){
  html=title('Inventory',add('item','Add item'))+'<div class="grid equal">'+['Ingredients','Equipment'].map(cat=>`<div class="panel">${head(cat)}${all('item').filter(i=>i.category===cat).map(i=>button('item',`<strong>${esc(i.name)}</strong><span class="push">${esc(i.amount)}</span>${icon('edit',16)}`,'row',i.id)).join('')||empty('No items yet.')}</div>`).join('')+'</div>'
 }else if(page==='fridge'){
  html=title('Wine fridge',add('reading','Log reading'))+`<div class="grid"><div class="panel">${head('Latest readings',button('unit','°C / °F','outline'))}${chart(readings.slice(0,30))}</div>
  <div class="panel history">${head('History')}${readings.map(r=>button('reading',`<span>${fmt(r.date,true)}<small>${r.date.slice(0,4)}</small></span><b class="push">${temp(r.temp)}°${scale} · ${r.rh}%</b>${icon('edit',16)}`,'row',r.id)).join('')||empty('No readings yet.')}</div></div>`
 }else if(page==='star'){
  html=title('Tastings',add('rating','Rate cheese'))+`<div class="panel">${head('Tasting notes',button('importRating','Add friend’s reply','link'))}${ratings.map(ratingRow).join('')||empty('Record a tasting or invite a friend from a batch.')}</div>`
 }
 $('main').innerHTML=html+`<footer>${demo?'Exploring sample data · Changes here are temporary. '+button('start','Start my journal','link'):button('data','Backup & sync','link')}</footer>`
}
function batchRow(b){
 const phase=stage(b),index=stages.indexOf(phase)
 const dayNo=1+Math.round((Date.parse(localDate().slice(0,10))-Date.parse(b.date))/day)
 const img=related('entry',b.id).find(e=>e.photo)?.photo
 return button('detail',`${img?`<img class="thumb" alt="" src="${img}">`:thumb(b.kind)}<span class="grow"><strong>${esc(b.name)}</strong><small>Day ${dayNo} &nbsp;·&nbsp; ${count(b.count,'wheel')}</small></span>
 <span class="phase p${index}">${phase}</span>${icon('right',17)}`,'row batch',b.id)
}
function ratingRow(r){
 return button('rating',`<span class="grow"><strong>${esc(find(r.batch)?.name)}</strong><small>${esc(r.who)} · ${fmt(r.date)}</small>${esc(r.note)}</span><span class="stars">${'★'.repeat(r.score)}${'☆'.repeat(5-r.score)}</span>`,'row',r.id)
}
function detail(b){
 const entries=related('entry',b.id)
 const ratings=related('rating',b.id)
 return button('batches',icon('back')+'Batches','link')+title(esc(b.name),button('new',icon('edit')+'Edit','outline',b.id))+
 `<div class="grid"><div class="panel">${head('Stage journal',add('entry','Log stage'))}
 ${entries.map(r=>button('entry',`<span class="grow"><strong>${esc(r.stage)}</strong><small>${fmt(r.date,true)} · ${r.date.slice(0,4)}</small>${esc(r.note)}${r.photo?`<img loading="lazy" decoding="async" class="photo" src="${r.photo}" alt="Stage photo">`:''}</span>${icon('edit',16)}`,'row',r.id)).join('')}</div>
 <div class="stack"><div class="panel">${head('Batch details')}${thumb(b.kind)}<p>${count(b.count,'wheel')} · Started ${fmt(b.date)}</p><strong>Ingredients</strong><p class="notes">${esc(b.ingredients)||'None recorded'}</p></div>
 <div class="panel">${head('Tastings',button('rating','Rate','link'))}${ratings.map(ratingRow).join('')}${button('invite','Invite a friend','outline wide')}
 ${button('importRating','Add friend’s reply','link wide')}</div></div></div>`
}
function chart(rs){
 if(!rs.length)return empty('Log temperature and humidity to see trends.')
 const r=rs[0],list=rs.slice().reverse()
 const series=(key,minRange,color)=>{
  const values=list.map(r=>r[key]),lo=Math.min(...values),hi=Math.max(...values)
  const points=values.map((v,i)=>[6+328*i/(values.length-1||1),54-74*(v-(lo+hi)/2)/Math.max(minRange,hi-lo)])
  return `<g stroke="${color}"><polyline fill="none" stroke-width="2.5" stroke-linejoin="round" points="${points.join(' ')}"/>${points.map(([x,y])=>`<circle cx="${x}" cy="${y}" r="2.7" fill="${color}"/>`).join('')}</g>`
 }
 return `<div class="metrics"><div><small>${icon('temp')}Temperature</small>${temp(r.temp)}°${scale}</div><div><small>${icon('drop')}Humidity</small>${r.rh}%</div></div>
 ${rs.length>1?`<svg class="graph" viewBox="0 0 340 108" role="img" aria-label="Temperature and humidity trends, independent scales, oldest first">
 <path stroke="#dedfd5" stroke-dasharray="4 4" d="M0 17h340M0 54h340M0 91h340"/>
 ${series('temp',1.5,'#cf8130') }${series('rh',8,'#428780')}</svg>
 <small class="axis">${rs.length} readings · Separate scales</small>`:''}<small>Last logged ${fmt(r.date,true)}</small>`
}
