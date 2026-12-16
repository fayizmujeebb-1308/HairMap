export type ReportPhoto={url:string;date:string;source:string;conditions:string;note:string}
export type ReportInput={first:ReportPhoto;second:ReportPhoto;angle:string;notes:string[];routines:string[];limited:boolean}

// Image-only PDF: Unicode text is rendered by the device canvas, while PDF
// syntax contains only our numeric page/image commands, never user note text.
export function jpegPagesPdf(pages:Uint8Array[],width:number,height:number):Blob{
  const encoder=new TextEncoder(),parts:Uint8Array[]=[],offsets=[0];let length=0
  const append=(value:string|Uint8Array)=>{const bytes=typeof value==='string'?encoder.encode(value):value;parts.push(bytes);length+=bytes.length}
  const object=(id:number,body:()=>void)=>{offsets[id]=length;append(`${id} 0 obj\n`);body();append('\nendobj\n')}
  append('%PDF-1.4\n')
  object(1,()=>append('<< /Type /Catalog /Pages 2 0 R >>'))
  object(2,()=>append(`<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_,i)=>`${3+i*3} 0 R`).join(' ')}] >>`))
  pages.forEach((jpeg,index)=>{
    const page=3+index*3,image=page+1,content=page+2,commands='q 595 0 0 842 0 0 cm /Photo Do Q\n'
    object(page,()=>append(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /Photo ${image} 0 R >> >> /Contents ${content} 0 R >>`))
    object(image,()=>{append(`<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`);append(jpeg);append('\nendstream')})
    object(content,()=>append(`<< /Length ${encoder.encode(commands).length} >>\nstream\n${commands}endstream`))
  })
  const xref=length,count=3+pages.length*3
  append(`xref\n0 ${count}\n0000000000 65535 f \n`)
  for(let id=1;id<count;id++)append(`${String(offsets[id]).padStart(10,'0')} 00000 n \n`)
  append(`trailer\n<< /Size ${count} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`)
  return new Blob(parts as BlobPart[],{type:'application/pdf'})
}

export async function buildAppointmentReport(input:ReportInput):Promise<File>{
  const width=1240,height=1754,pages:Uint8Array[]=[],canvas=document.createElement('canvas');canvas.width=width;canvas.height=height
  const context=canvas.getContext('2d');if(!context)throw new Error('This device cannot prepare a report.');const ctx:CanvasRenderingContext2D=context
  let y=0,page=0
  function start(){page++;ctx.fillStyle='#fff';ctx.fillRect(0,0,width,height);ctx.fillStyle='#216f50';ctx.font='600 34px sans-serif';ctx.fillText('HairMap · Appointment record',64,76);ctx.fillStyle='#33473b';ctx.font='22px sans-serif';ctx.fillText(`Personal tracking records · Page ${page}`,64,116);y=172}
  async function flush(){ctx.fillStyle='#536158';ctx.font='18px sans-serif';ctx.fillText('Self-reported records. Not a diagnosis or evidence of treatment effect.',64,height-44);const blob=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,'image/jpeg',.88));if(!blob)throw new Error('Report image could not be created.');pages.push(new Uint8Array(await blob.arrayBuffer()));if(pages.length>8)throw new Error('This report is too large. Choose a shorter record.');start()}
  async function text(value:string,bold=false){ctx.font=`${bold?'600 ':''}24px sans-serif`;const lines:string[]=[];let line='';for(const paragraph of value.split('\n')){for(const word of paragraph.split(/\s+/).filter(Boolean)){if(ctx.measureText(word).width>1112){if(line){lines.push(line);line=''}for(const char of Array.from(word)){if(ctx.measureText(line+char).width>1112){lines.push(line);line=char}else line+=char}}else if(line&&ctx.measureText(line+' '+word).width>1112){lines.push(line);line=word}else line+=(line?' ':'')+word}lines.push(line);line=''}for(const item of lines){if(y>height-100)await flush();ctx.font=`${bold?'600 ':''}24px sans-serif`;ctx.fillStyle='#23382d';ctx.fillText(item,64,y);y+=34}y+=12}
  const excerpt=(value:string)=>value.length>400?value.slice(0,400)+'… [excerpt]':value
  start();await text(`${input.angle} · ${input.first.date} to ${input.second.date}`,true)
  await text('Two selected photos, current routine snapshot and up to 10 personal-note excerpts. This is not a complete medical record.')
  for(const [index,photo] of [input.first,input.second].entries()){
    if(y+560>height-100)await flush()
    await text(`${index?'Second':'First'} · ${photo.date} · ${photo.source}`,true)
    const response=await fetch(photo.url,{signal:AbortSignal.timeout(15000)});if(!response.ok)throw new Error('A photo preview expired. Reload and try again.')
    const blob=await response.blob();if(blob.size>8*1024*1024)throw new Error('A photo is too large to export.')
    const image=await createImageBitmap(blob)
    try{const scale=Math.min(1112/image.width,420/image.height);ctx.drawImage(image,64+(1112-image.width*scale)/2,y,image.width*scale,image.height*scale)}finally{image.close()}
    y+=444;await text(photo.conditions||'Conditions not recorded');if(photo.note)await text('Photo note: '+excerpt(photo.note))
  }
  await text('Currently active routines',true)
  await text('Current snapshot only; start dates are entered records. Past changes are not reconstructed.')
  for(const routine of input.routines.slice(0,12))await text(excerpt(routine))
  if(!input.routines.length)await text('No currently active routines recorded.')
  await text('Personal notes in the selected date range',true)
  for(const note of input.notes.slice(0,10))await text(excerpt(note))
  if(!input.notes.length)await text('No personal notes recorded in this range.')
  if(input.limited)await text('Some records are omitted by the report limits. Review the full available history in HairMap.')
  await flush()
  const pdf=jpegPagesPdf(pages,width,height)
  if(pdf.size>8*1024*1024)throw new Error('This report is too large to save. Try fewer notes.')
  return new File([pdf],'hairmap-appointment-record.pdf',{type:'application/pdf'})
}
