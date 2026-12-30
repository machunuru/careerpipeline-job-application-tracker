export const stages=['saved','applied','screening','interview','offer','rejected','withdrawn']
export const labels={saved:'Saved',applied:'Applied',screening:'Screening',interview:'Interview',offer:'Offer',rejected:'Rejected',withdrawn:'Withdrawn'}
export const transitions={
  saved:['applied','withdrawn'],applied:['screening','interview','offer','rejected','withdrawn'],
  screening:['interview','offer','rejected','withdrawn'],interview:['offer','rejected','withdrawn'],
  offer:['withdrawn'],rejected:[],withdrawn:[]
}
export class InputError extends Error {}
export class MissingError extends Error {}
export class ConflictError extends Error {}
export function isoDate(value) {
  if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date=new Date(value+'T00:00:00Z')
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0,10)===value
}
export function dateOffset(base, days) {
  const date=new Date(base+'T00:00:00Z')
  date.setUTCDate(date.getUTCDate()+days)
  return date.toISOString().slice(0,10)
}
export function validateDate(value, field) {
  if(value===undefined||value===null||value==='') return null
  if(!isoDate(value)) throw new InputError(field+' must be a valid YYYY-MM-DD date.')
  return value
}
function string(input,field,max,required=false) {
  const v=input?.[field]
  if(v===undefined||v===null) {
    if(required) throw new InputError(field+' is required.')
    return ''
  }
  if(typeof v!=='string'||v.trim().length>max|| (required&&!v.trim())) throw new InputError(field+' must be '+(required?'1–':'0–')+max+' characters.')
  return v.trim()
}
export function validateApplication(input) {
  if(!input||typeof input!=='object'||Array.isArray(input)) throw new InputError('Application object is required.')
  const link=string(input,'link',500)
  if(link) {
    try {const url=new URL(link); if(!['http:','https:'].includes(url.protocol)||url.username||url.password) throw Error()}
    catch {throw new InputError('Link must be a valid HTTP or HTTPS URL without credentials.')}
  }
  const priority=input.priority??'normal'
  if(!['normal','high'].includes(priority)) throw new InputError('Invalid priority.')
  return {company:string(input,'company',100,true),role:string(input,'role',100,true),location:string(input,'location',100),
    source:string(input,'source',60),link,priority,notes:string(input,'notes',2000),
    followUp:validateDate(input.followUp,'Follow-up date')}
}
export function validateStage(value) {
  if(!stages.includes(value)) throw new InputError('Invalid stage.')
  return value
}
export function csvCell(value) {
  let text=String(value??'')
  if(/^[\s]*[=+\-@]/.test(text)||/^[\t\r\n]/.test(text)) text="'"+text
  return '"'+text.replaceAll('"','""')+'"'
}
export function toCsv(items) {
  const cols=['company','role','location','source','stage','priority','appliedOn','followUp','link','notes']
  return [cols.join(','),...items.map(item=>cols.map(key=>csvCell(item[key])).join(','))].join('\r\n')+'\r\n'
}
