async function request(path,options={}){
  const res=await fetch('/api'+path,{...options,headers:{'Content-Type':'application/json',...options.headers}})
  if(res.status===204)return null
  const data=await res.json()
  if(!res.ok)throw new Error(data.error||'Request failed.')
  return data
}
const query=filters=>new URLSearchParams(filters).toString()
const send=(path,method,data)=>request(path,{method,body:JSON.stringify(data)})
export const api={
  list:filters=>request('/applications?'+query(filters)),
  summary:asOf=>request('/summary?'+query({asOf})),
  add:data=>send('/applications','POST',data),
  update:(id,data)=>send('/applications/'+id,'PUT',data),
  stage:(id,stage,asOf)=>send('/applications/'+id+'/stage','PATCH',{stage,asOf}),
  history:id=>request('/applications/'+id+'/history'),
  remove:id=>request('/applications/'+id,{method:'DELETE'}),
  exportUrl:filters=>'/api/export.csv?'+query(filters)
}
