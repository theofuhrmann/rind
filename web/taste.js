const form=document.querySelector('form'),reply=document.querySelector('section')
try{
 const [id,name]=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(location.hash.slice(1)),c=>c.charCodeAt(0))))
 if(!/^[0-9a-f-]{36}$/.test(id)||typeof name!=='string')throw Error()
 document.querySelector('h1').textContent=name
 form.hidden=false
 form.onsubmit=e=>{
  e.preventDefault()
  const f=Object.fromEntries(new FormData(form))
  const bytes=new TextEncoder().encode(JSON.stringify([id,f.who,+f.score,f.note]))
  const text='RIND-'+btoa(String.fromCharCode(...bytes))
  reply.hidden=false
  reply.querySelector('textarea').value=text
  const btn=reply.querySelector('button')
  if(!navigator.share)btn.textContent='Copy reply'
  btn.onclick=async()=>{
   try{
    if(navigator.share)return await navigator.share({text})
    await navigator.clipboard.writeText(text)
    reply.querySelector('[role=status]').textContent='Copied'
   }catch{reply.querySelector('textarea').select()}
  }
 }
}catch{form.hidden=true}
