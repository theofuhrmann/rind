// The server only needs a verifier and encrypted bytes. Never put the key in a URL.
let syncKey='',syncing=false,syncAgain=false
async function vaultRequest(key, options = {}) {
  const token = hex(await crypto.subtle.digest('SHA-256', utf('rind:' + key)))
  return fetch('./vault', {
    ...options,
    headers: {...options.headers, Authorization: 'Bearer ' + token},
    redirect: 'error',
    cache: 'no-store',
    credentials: 'omit'
  })
}

async function sync(){
 if(!syncKey||demo)return
 if(syncing){syncAgain=true;return}
 syncing=true
 try{
  const key=syncKey
  const get = await vaultRequest(key)
  if(!get.ok)throw Error('Sync unavailable. Check the server and pairing key.')
  const etag=get.headers.get('etag')
  if(!etag)throw Error('This host does not support sync.')
  const remote=get.status===204?[]:await unseal(await get.blob(),key)
  if(key!==syncKey)return
  const next=merge(rows,remote)
  if(next.some((r,i)=>r!==rows[i])){
   await persist(next)
   if(!$('dialog').open)render()
  }
  if(merge(remote,rows).some((r,i)=>r!==remote[i])){
   const body=await seal(rows,key)
   if(key!==syncKey)return
   const put=await vaultRequest(key, {method:'PUT', body, headers:{'If-Match':etag}})
   if(put.status===412)throw Error('Another device synced. Try sync again.')
   if(!put.ok)throw Error('Upload failed. Check the connection and 64 MiB limit.')
  }
  if(key===syncKey)notify('Journal synced')
 }catch(e){notify(e.message)}
 finally{syncing=false;if(syncAgain){syncAgain=false;sync()}}
}
