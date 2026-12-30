import {DatabaseSync} from 'node:sqlite'
import {stages,transitions,validateApplication,validateStage,validateDate,isoDate,dateOffset,InputError,MissingError,ConflictError} from './domain.mjs'
import {exampleApplications} from './sample-data.mjs'
export function createStore(path=':memory:',{seed=true,clock=()=>new Date().toISOString().slice(0,10)}={}) {
  const db=new DatabaseSync(path)
  db.exec(`
  PRAGMA foreign_keys=ON;
  CREATE TABLE IF NOT EXISTS applications (
    id INTEGER PRIMARY KEY, company TEXT NOT NULL, role TEXT NOT NULL, location TEXT NOT NULL DEFAULT '',
    source TEXT NOT NULL DEFAULT '', link TEXT NOT NULL DEFAULT '', notes TEXT NOT NULL DEFAULT '',
    stage TEXT NOT NULL CHECK(stage IN ('saved','applied','screening','interview','offer','rejected','withdrawn')),
    priority TEXT NOT NULL CHECK(priority IN ('normal','high')), appliedOn TEXT, followUp TEXT,
    createdAt TEXT NOT NULL, updatedAt TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS history (
    id INTEGER PRIMARY KEY, applicationId INTEGER NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
    fromStage TEXT, toStage TEXT NOT NULL, changedAt TEXT NOT NULL);
  CREATE INDEX IF NOT EXISTS idx_app_stage ON applications(stage);
  CREATE INDEX IF NOT EXISTS idx_app_followup ON applications(followUp);
  CREATE INDEX IF NOT EXISTS idx_history_app ON history(applicationId,id);
  CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY,value TEXT NOT NULL);`)
  const now=()=>new Date().toISOString()
  const today=()=>{const d=clock(); if(!isoDate(d)) throw new Error('Invalid clock date'); return d}
  function transaction(fn) {
    db.exec('BEGIN IMMEDIATE')
    try { const result=fn(); db.exec('COMMIT'); return result }
    catch(err){db.exec('ROLLBACK');throw err}
  }
  const get=id=>{
    const row=db.prepare('SELECT * FROM applications WHERE id=?').get(id)
    if(!row) throw new MissingError('Application not found.')
    return row
  }
  const record=(id,from,to)=>db.prepare('INSERT INTO history(applicationId,fromStage,toStage,changedAt) VALUES(?,?,?,?)').run(id,from,to,now())
  function insert(input, stage='saved', appliedOn=null) {
    const d=validateApplication(input)
    validateStage(stage)
    const t=now()
    const id=Number(db.prepare('INSERT INTO applications(company,role,location,source,link,notes,stage,priority,appliedOn,followUp,createdAt,updatedAt) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)')
      .run(d.company,d.role,d.location,d.source,d.link,d.notes,stage,d.priority,appliedOn,d.followUp,t,t).lastInsertRowid)
    record(id,null,stage)
    return get(id)
  }
  if(seed&&!db.prepare('SELECT value FROM settings WHERE key=?').get('seeded')){
    transaction(()=>{for(const demo of exampleApplications(today())) insert(demo,demo.stage,demo.appliedOn??null)
      db.prepare('INSERT INTO settings VALUES(?,?)').run('seeded','yes')})
  }
  function list({q='',stage='all',priority='all',followUp='all',asOf=today()}={}) {
    if(typeof q!=='string'||q.length>120) throw new InputError('Search is limited to 120 characters.')
    if(stage!=='all')validateStage(stage)
    if(!['all','high','normal'].includes(priority))throw new InputError('Invalid priority filter.')
    if(!['all','due','upcoming'].includes(followUp))throw new InputError('Invalid follow-up filter.')
    if(!isoDate(asOf))throw new InputError('Invalid reporting date.')
    const where=[],params=[]
    if(q.trim()){
      const term='%'+q.trim().replace(/[\\%_]/g,'\\$&')+'%'
      where.push("(company LIKE ? ESCAPE '\\' OR role LIKE ? ESCAPE '\\' OR location LIKE ? ESCAPE '\\' OR source LIKE ? ESCAPE '\\')")
      params.push(term,term,term,term)
    }
    if(stage!=='all'){where.push('stage=?');params.push(stage)}
    if(priority!=='all'){where.push('priority=?');params.push(priority)}
    if(followUp!=='all'){
      where.push("stage NOT IN ('rejected','withdrawn','offer') AND followUp IS NOT NULL")
      if(followUp==='due'){where.push('followUp<=?');params.push(asOf)}
      else {where.push('followUp>? AND followUp<=?');params.push(asOf,dateOffset(asOf,7))}
    }
    return db.prepare('SELECT * FROM applications'+(where.length?' WHERE '+where.join(' AND '):'')+
      " ORDER BY CASE WHEN priority='high' THEN 0 ELSE 1 END, CASE WHEN followUp IS NULL THEN 1 ELSE 0 END, followUp, id DESC").all(...params)
  }
  function summary(asOf=today()) {
    if(!isoDate(asOf))throw new InputError('Invalid reporting date.')
    const counts=Object.fromEntries(stages.map(s=>[s,0]))
    for(const r of db.prepare('SELECT stage,COUNT(*) AS count FROM applications GROUP BY stage').all()) counts[r.stage]=r.count
    const values=db.prepare(`SELECT COUNT(*) AS total,
      COUNT(appliedOn) AS submitted,
      COALESCE(SUM(CASE WHEN stage IN ('applied','screening','interview') THEN 1 ELSE 0 END),0) AS active,
      COALESCE(SUM(CASE WHEN stage NOT IN ('rejected','withdrawn','offer') AND followUp<=? THEN 1 ELSE 0 END),0) AS due
      FROM applications`).get(asOf)
    const sources=db.prepare("SELECT CASE WHEN source='' THEN 'Unspecified' ELSE source END AS name,COUNT(*) AS count FROM applications GROUP BY name ORDER BY count DESC,name").all()
    return {...values,stages:counts,sources,asOf}
  }
  return {list,summary,get,
    history(id){get(id);return db.prepare('SELECT * FROM history WHERE applicationId=? ORDER BY id DESC').all(id)},
    add(input){return transaction(()=>insert(input))},
    update(id,input){
      const d=validateApplication(input)
      return transaction(()=>{get(id);db.prepare('UPDATE applications SET company=?,role=?,location=?,source=?,link=?,notes=?,priority=?,followUp=?,updatedAt=? WHERE id=?')
        .run(d.company,d.role,d.location,d.source,d.link,d.notes,d.priority,d.followUp,now(),id);return get(id)})
    },
    changeStage(id,to,asOf=today()){
      validateStage(to);if(!isoDate(asOf))throw new InputError('Invalid stage date.')
      return transaction(()=>{const current=get(id);if(current.stage===to)return current
        if(!transitions[current.stage].includes(to))throw new ConflictError('Cannot move from '+current.stage+' to '+to+'.')
        db.prepare('UPDATE applications SET stage=?,appliedOn=?,updatedAt=? WHERE id=?').run(to,current.appliedOn??(to==='applied'?asOf:null),now(),id)
        record(id,current.stage,to);return get(id)})
    },
    remove(id){transaction(()=>{get(id);db.prepare('DELETE FROM applications WHERE id=?').run(id)})},
    close(){db.close()}
  }
}
