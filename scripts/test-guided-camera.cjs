const assert=require('node:assert/strict'),{mount,find}=require('./test-collage-recovery.cjs')
async function main(){
 let stopped=0,captured=0,closed=0,draws=0,visibility
 const media={getTracks:()=>[{stop:()=>stopped++}]},video={videoWidth:1200,videoHeight:1600,play:async()=>{},srcObject:null}
 const globals={navigator:{mediaDevices:{getUserMedia:async options=>{assert.equal(options.audio,false);assert.equal(options.video.facingMode.ideal,'environment');return media}}},document:{hidden:false,addEventListener:(_name,fn)=>{visibility=fn},removeEventListener:()=>{},createElement:()=>({getContext:()=>({drawImage:source=>{assert.equal(source,video);draws++}}),toBlob:cb=>cb(new Blob(['synthetic camera'],{type:'image/jpeg'}))})},File,Blob}
 const h=mount('app/components/GuidedPhotoCamera.tsx',{reference:'https://fixture.invalid/reference',label:'Front',onCapture:file=>{assert.equal(file.type,'image/jpeg');captured++},onClose:()=>closed++},{},globals)
 h.render();h.refs[1].current=video
 let tree=await h.settle();assert.equal(captured,0);const button=find(tree,n=>n.type==='button'&&n.props.children==='Capture and save photo');assert(!button.props.disabled)
 button.props.onClick();await h.settle();assert.equal(captured,1);assert.equal(draws,1,'Only live video is drawn; the reference overlay never enters the saved photo');assert.equal(closed,1)
 globals.document.hidden=true;visibility();await h.settle();assert(stopped>=1);h.unmount()
 let resolve,lateStopped=0;const late=mount('app/components/GuidedPhotoCamera.tsx',{reference:null,label:'Top',onCapture:()=>{throw Error('No capture after close')},onClose:()=>{}},{},{...globals,document:{...globals.document,hidden:false},navigator:{mediaDevices:{getUserMedia:()=>new Promise(r=>{resolve=r})}}})
 await late.settle();late.unmount();resolve({getTracks:()=>[{stop:()=>lateStopped++}]});await new Promise(r=>setTimeout(r,0));assert.equal(lateStopped,1)
 console.log('Passed actual guided camera flow: explicit video-only request, reference excluded from captured pixels, no automatic capture, background/unmount cleanup and late-permission stream cleanup. No real camera used.')
}
main().catch(e=>{console.error(e);process.exitCode=1})
