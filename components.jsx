import React,{useEffect,useRef,useState} from 'react'
import {labels,stages,transitions} from './domain.mjs'
export function Badge({stage}){return <span className={'badge '+stage}>{labels[stage]}</span>}
export function formatDate(date){
  if(!date)return '—'
  return new Intl.DateTimeFormat('en-IN',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}).format(new Date(date+'T00:00:00Z'))
}
export function Modal({title,subtitle,onClose,busy,children}){
  const ref=useRef(null)
  useEffect(()=>{ref.current.showModal()},[])
  return <dialog ref={ref} className="modal" aria-label={title} onCancel={e=>{e.preventDefault();if(!busy)onClose()}}>
    <header className="modal-heading"><div><h2>{title}</h2><p>{subtitle}</p></div><button type="button" onClick={onClose} className="icon-btn" aria-label="Close dialog" disabled={busy}>×</button></header>
    {children}
  </dialog>
}
const empty={company:'',role:'',location:'',source:'',link:'',notes:'',priority:'normal',followUp:''}
export function ApplicationForm({item,onClose,onSave}){
  const [form,setForm]=useState(item?{...empty,...item,followUp:item.followUp||''}:empty)
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  const change=e=>setForm(prev=>({...prev,[e.target.name]:e.target.value}))
  async function submit(e){e.preventDefault();setBusy(true);setError('');try{await onSave(form)}catch(err){setError(err.message);setBusy(false)}}
  return <Modal title={item?'Edit application':'New application'} subtitle={item?'Update opportunity details.':'Save a job opportunity to your tracker.'} onClose={onClose} busy={busy}>
    <form onSubmit={submit}>
      <div className="form-grid">
        <label>Company <input name="company" value={form.company} onChange={change} required maxLength={100} placeholder="e.g. Example Studio" autoFocus /></label>
        <label>Role <input name="role" value={form.role} onChange={change} required maxLength={100} placeholder="e.g. React Developer"/></label>
        <label>Location <input name="location" value={form.location} onChange={change} maxLength={100} placeholder="Bengaluru / Remote"/></label>
        <label>Source <input name="source" value={form.source} onChange={change} maxLength={60} placeholder="Career page, referral…"/></label>
        <label>Priority <select name="priority" value={form.priority} onChange={change}><option value="normal">Normal</option><option value="high">High</option></select></label>
        <label>Follow-up date <input type="date" name="followUp" value={form.followUp} onChange={change}/></label>
      </div>
      <label>Job posting URL <input name="link" type="url" value={form.link} onChange={change} maxLength={500} placeholder="https://…"/></label>
      <label>Notes <textarea name="notes" rows={4} value={form.notes} onChange={change} maxLength={2000} placeholder="Preparation, contacts, next steps…"/></label>
      {error&&<p className="alert" role="alert">{error}</p>}
      <div className="form-actions"><button type="button" className="secondary" onClick={onClose} disabled={busy}>Cancel</button><button className="primary" disabled={busy}>{busy?'Saving…':'Save application'}</button></div>
    </form>
  </Modal>
}
export function Metrics({summary}){
  const values=[['Total opportunities',summary?.total,'Every saved record'],['Submitted',summary?.submitted,'Applications sent'],['Active pipeline',summary?.active,'Applied through interview'],['Due follow-ups',summary?.due,'Today or overdue']]
  return <section className="metrics" aria-label="Application metrics">{values.map(([name,value,detail],i)=><article className={'metric m'+i} key={name}><p>{name}</p><strong>{value??'—'}</strong><small>{detail}</small></article>)}</section>
}
export function Pipeline({summary,onSelect,stage}){
  return <section className="pipeline"><div className="section-head"><div><h2>Application pipeline</h2><p>Track where your opportunities stand</p></div><button className="text-btn" onClick={()=>onSelect('all')}>View all ↗</button></div>
    <div className="stage-bar" aria-label="Stage distribution">{stages.map(s=>{const count=summary?.stages?.[s]??0;return count>0?<span key={s} className={'bar-segment '+s} style={{flexGrow:count}} title={labels[s]+': '+count}/>:null})}</div>
    <div className="stage-legend">{stages.map(s=><button key={s} onClick={()=>onSelect(s)} className={stage===s?'active':''}><span className={'stage-dot '+s}/>{labels[s]} <strong>{summary?.stages?.[s]??'—'}</strong></button>)}</div>
  </section>
}
export function ApplicationTable({items,loading,busy,onEdit,onDetails,onStage,onRemove,today}){
  return <div className="table-wrap"><table>
    <thead><tr><th>Company / role</th><th>Stage</th><th>Applied</th><th>Follow-up</th><th>Actions</th></tr></thead>
    <tbody>{loading?<tr><td colSpan={5} className="empty">Loading applications…</td></tr>:items.length===0?<tr><td colSpan={5} className="empty">No matching opportunities. Add a job or change your filters.</td></tr>:items.map(item=><tr key={item.id}>
      <td><div className="company-cell"><span className="company-icon" aria-hidden="true">{item.company.split(/\s+/).slice(0,2).map(w=>w[0].toUpperCase()).join('')}</span><div><button className="company-name" onClick={()=>onDetails(item)}>{item.company}</button>{item.priority==='high'&&<span title="High priority" className="priority">★</span>}<div className="role">{item.role}</div><small>{[item.location,item.source].filter(Boolean).join(' · ')||'No location or source'}</small></div></div></td>
      <td><Badge stage={item.stage}/>{transitions[item.stage].length>0&&<select className="quick-stage" aria-label={'Move '+item.company+' to stage'} value="" disabled={busy} onChange={e=>{if(e.target.value)onStage(item,e.target.value)}}><option value="">Move to…</option>{transitions[item.stage].map(s=><option key={s} value={s}>{labels[s]}</option>)}</select>}</td>
      <td className="date">{formatDate(item.appliedOn)}</td>
      <td className={'date '+(item.followUp&&item.followUp<=today&&!['offer','rejected','withdrawn'].includes(item.stage)?'due':'')}>{formatDate(item.followUp)}</td>
      <td><div className="actions"><button className="icon-btn" aria-label={'View '+item.company+' details'} title="Details" onClick={()=>onDetails(item)}>↗</button><button className="icon-btn" aria-label={'Edit '+item.company} title="Edit" disabled={busy} onClick={()=>onEdit(item)}>✎</button><button className="icon-btn delete" aria-label={'Delete '+item.company} title="Delete" disabled={busy} onClick={()=>onRemove(item)}>×</button></div></td>
    </tr>)}</tbody>
  </table></div>
}
export function Details({item,history,loading,error,onClose,onEdit}){
  return <Modal title={item.company} subtitle={item.role} onClose={onClose}>
    <div className="detail-meta"><Badge stage={item.stage}/><span>{item.priority==='high'?'★ High priority':'Normal priority'}</span></div>
    <dl className="detail-grid"><div><dt>Location</dt><dd>{item.location||'—'}</dd></div><div><dt>Source</dt><dd>{item.source||'—'}</dd></div><div><dt>Applied</dt><dd>{formatDate(item.appliedOn)}</dd></div><div><dt>Follow-up</dt><dd>{formatDate(item.followUp)}</dd></div></dl>
    {item.link&&<a className="text-btn" href={item.link} target="_blank" rel="noopener noreferrer">Open job posting ↗</a>}
    <h3>Notes</h3><p className="notes">{item.notes||'No notes added.'}</p>
    <h3>Stage history</h3>{loading?<p>Loading history…</p>:error?<p className="alert">{error}</p>:<ol className="timeline">{history.map(event=><li key={event.id}><span className={'stage-dot '+event.toStage}/><div><strong>{event.fromStage?labels[event.fromStage]+' → '+labels[event.toStage]:'Created in '+labels[event.toStage]}</strong><small>{new Date(event.changedAt).toLocaleString()}</small></div></li>)}</ol>}
    <div className="form-actions"><button className="secondary" onClick={onClose}>Close</button><button className="primary" onClick={()=>onEdit(item)}>Edit application</button></div>
  </Modal>
}
