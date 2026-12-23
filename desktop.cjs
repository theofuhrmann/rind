const {app,BrowserWindow,protocol,session,net}=require('electron')
const {join}=require('node:path')
const {pathToFileURL}=require('node:url')
protocol.registerSchemesAsPrivileged([{scheme:'rind',privileges:{standard:true,secure:true,supportFetchAPI:true}}])
function openWindow(){
 const win=new BrowserWindow({
  title:'Rind',width:1260,height:910,minWidth:380,minHeight:530,backgroundColor:'#faf9f4',
  icon:join(__dirname,'web','icon.png'),
  webPreferences:{sandbox:true,contextIsolation:true,nodeIntegration:false,webSecurity:true,webviewTag:false}
 })
 win.webContents.setWindowOpenHandler(()=>({action:'deny'}))
 win.webContents.on('will-navigate',event=>event.preventDefault())
 win.loadURL('rind://journal/index.html')
}
app.whenReady().then(()=>{
 session.defaultSession.setPermissionRequestHandler((_contents,_permission,callback)=>callback(false))
 session.defaultSession.setPermissionCheckHandler(()=>false)
 protocol.handle('rind',request=>{
  const url=new URL(request.url)
  if(url.host!=='journal'||!/^\/[a-z]+\.(html|js|css|png|svg|webmanifest)$/.test(url.pathname))
   return new Response(null,{status:404})
  return net.fetch(pathToFileURL(join(__dirname,'web',url.pathname.slice(1))).href)
 })
 openWindow()
 app.on('activate',()=>{if(!BrowserWindow.getAllWindows().length)openWindow()})
})
app.on('window-all-closed',()=>{if(process.platform!=='darwin')app.quit()})
