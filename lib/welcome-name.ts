export function welcomeName(profileName:unknown,metadata:Record<string,unknown>={}){
  for(const value of [profileName,metadata.first_name,metadata.given_name,metadata.full_name,metadata.name]){
    if(typeof value!=='string')continue
    const name=value.replace(/[\u0000-\u001f\u007f]/g,'').trim()
    if(!name || name.includes('@') || name.toLowerCase()==='your name')continue
    return Array.from(name).slice(0,40).join('')
  }
  return null
}
