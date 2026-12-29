/// <reference types="vite/client" />
import {useEffect,useState} from 'react'
interface AndroidFiles{
 start(name:string):boolean
 append(data:string):boolean
 finish():void
 cancel():void
}
const native=(window as Window & {RadiofolioFiles?:AndroidFiles}).RadiofolioFiles
type Install=Event & {prompt:()=>Promise<void>}
let installer:Install|undefined
window.addEventListener('beforeinstallprompt',e=>{
 installer=e as Install
 window.dispatchEvent(new Event('radiofolio-install'))
})
if(!native&&'serviceWorker' in navigator&&location.protocol!=='file:'&&import.meta.env.PROD){
 navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).catch(()=>{})
}
export function Device(){
 const [offline,ready]=useState(false)
 const [install,set]=useState<Install|undefined>(installer)
 const [standalone,launched]=useState(matchMedia('(display-mode: standalone)').matches)
 useEffect(()=>{
 if(native)return
 let active=true
 navigator.serviceWorker?.ready.then(()=>{if(active)ready(true)})
 function update(){set(installer)}
 function installed(){launched(true)}
 addEventListener('radiofolio-install',update)
 addEventListener('appinstalled',installed)
 return ()=>{active=false;removeEventListener('radiofolio-install',update);removeEventListener('appinstalled',installed)}
 },[])
 return <div className="panel"><aside>Radiofolio 0.3.0 · {native?'Android preview':standalone?'Installed web app':'Web app'}</aside>
 <h3>{native||offline?'Available offline':'Preparing offline access'}</h3>
 {!native&&!standalone&&(install?<button className="download" onClick={async()=>{await install.prompt();installer=undefined;set(undefined)}}>Install Radiofolio</button>:<small>Use your browser’s Install app or Add to Home Screen option when available.</small>)}
 <p>Each device keeps its own copy. Transfer a backup to bring changes across.</p></div>
}
export async function saveFile(blob:Blob,name:string){
 if(!native){
 const url=URL.createObjectURL(blob)
 const a=document.createElement('a');a.href=url;a.download=name;a.click()
 setTimeout(()=>URL.revokeObjectURL(url),60000)
 return
 }
 if(!native.start(name)){alert('Finish the previous save and try again.');return}
 try{
 for(let pos=0;pos<blob.size;pos+=49152){
 const bytes=new Uint8Array(await blob.slice(pos,pos+49152).arrayBuffer())
 let binary=''
 for(let offset=0;offset<bytes.length;offset+=4096)binary+=String.fromCharCode(...bytes.subarray(offset,offset+4096))
 if(!native.append(btoa(binary)))throw Error()
 }
 native.finish()
 }catch{native.cancel();alert('Could not prepare this file. Check storage and try again.')}
}
