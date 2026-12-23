import {packager} from '@electron/packager'
import {cp,mkdtemp,rm,writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import project from './package.json' with {type:'json'}

const dir=await mkdtemp(join(tmpdir(),'rind-stage-'))
try{
 const {name,productName,version,main}=project
 await writeFile(join(dir,'package.json'),JSON.stringify({name,productName,version,main}))
 await cp(main,join(dir,main))
 await cp('web',join(dir,'web'),{recursive:true})
 const builds=await packager({dir,name:productName,electronVersion:project.devDependencies.electron,out:resolve('dist'),asar:true,prune:false})
 console.log(builds.join('\n'))
}finally{
 await rm(dir,{recursive:true,force:true})
}
