import React,{useEffect,useState} from 'react'
import {createRoot} from 'react-dom/client'
import {api} from './api.js'
import {labels,stages} from './domain.mjs'
import {ApplicationForm,ApplicationTable,Details,Metrics,Pipeline} from './components.jsx'
import './styles.css'
function localDate(){const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
const defaultFilters={q:'',stage:'all',priority:'all',followUp:'all'}
function App(){
  const [filters,setFilters]=useState(defaultFilters)
  const [summary,setSummary]=useState(null)
  const [items,setItems]=useState([])
  const [loading,setLoading]=useState(true)
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  const [notice,setNotice]=useState('')
  const [form,setForm]=useState(null)
  const [details,setDetails]=useState(null)
  const [history,setHistory]=useState([])
  const [historyLoading,setHistoryLoading]=useState(false)
  const [historyError,setHistoryError]=useState('')
  const [refresh,setRefresh]=useState(0)
  const today=localDate()
  const allFilters={...filters,asOf:today}
  useEffect(()=>{
    let cancelled=false;setLoading(true)
    Promise.all([api.list({...filters,asOf:today}),api.summary(today)]).then(([rows,stats])=>{
      if(!cancelled){setItems(rows);setSummary(stats);setError('')}
    }).catch(err=>{if(!cancelled)setError(err.message)}).finally(()=>{if(!cancelled)setLoading(false)})
    return ()=>{cancelled=true}
  },[filters,refresh,today])
  useEffect(()=>{
    if(!details)return
    let cancelled=false;setHistoryLoading(true);setHistoryError('');setHistory([])
    api.history(details.id).then(rows=>{if(!cancelled)setHistory(rows)}).catch(err=>{if(!cancelled)setHistoryError(err.message)}).finally(()=>{if(!cancelled)setHistoryLoading(false)})
    return ()=>{cancelled=true}
  },[details])
  const change=(key,value)=>setFilters(prev=>({...prev,[key]:value}))
  function nav(kind){setFilters({...defaultFilters,followUp:kind})}
  function refreshed(message){setNotice(message);setError('');setRefresh(n=>n+1)}
  async function save(data){if(form.item)await api.update(form.item.id,data);else await api.add(data);setForm(null);refreshed(form.item?'Application updated.':'Opportunity saved.')}
  async function move(item,stage){setBusy(true);setError('');try{await api.stage(item.id,stage,today);refreshed(item.company+' moved to '+labels[stage]+'.')}catch(err){setError(err.message)}finally{setBusy(false)}}
  async function remove(item){if(!window.confirm('Delete '+item.company+' and its stage history?'))return;setBusy(true);try{await api.remove(item.id);refreshed('Application deleted.')}catch(err){setError(err.message)}finally{setBusy(false)}}
  const filterChanged=Object.keys(defaultFilters).some(k=>filters[k]!==defaultFilters[k])
  return <div className="shell">
    <aside className="sidebar"><div className="brand"><span className="logo">C<span>↗</span></span><div>career<span>pipeline</span><small>Job search workspace</small></div></div>
      <nav aria-label="Workspace"><p className="nav-label">WORKSPACE</p><button className={filters.followUp==='all'?'nav active':'nav'} onClick={()=>nav('all')}><span>▤</span> All applications</button><button className={filters.followUp==='due'?'nav active':'nav'} onClick={()=>nav('due')}><span>◷</span> Due follow-ups <b>{summary?.due??0}</b></button><button className={filters.followUp==='upcoming'?'nav active':'nav'} onClick={()=>nav('upcoming')}><span>▦</span> Next 7 days</button></nav>
      <div className="side-caption"><h3>Sources</h3>{summary?.sources?.map(s=><div key={s.name}><span>{s.name}</span><b>{s.count}</b></div>)}</div>
      <div className="sidebar-foot"><span className="db-dot"/><div><strong>Local SQLite database</strong><small>No external service or auto-submissions</small></div></div>
    </aside>
    <main><header className="top"><div className="breadcrumb">Workspace <span>/</span> Applications</div><span className="today">{new Date().toLocaleDateString('en-IN',{day:'numeric',month:'long',year:'numeric'})}</span></header>
      <div className="content"><div className="heading"><div><h1>Application tracker</h1><p>Organize opportunities, monitor your pipeline and stay on top of follow-ups.</p></div><button className="primary" disabled={busy} onClick={()=>setForm({item:null})}>＋ New application</button></div>
      <Metrics summary={summary}/><Pipeline summary={summary} onSelect={stage=>change('stage',stage)} stage={filters.stage}/>
      <section className="applications"><div className="section-head"><div><h2>{filters.followUp==='due'?'Due follow-ups':filters.followUp==='upcoming'?'Upcoming follow-ups':'Applications'}</h2><p>{loading?'Loading…':items.length+' '+(items.length===1?'opportunity':'opportunities')}</p></div><a className="secondary export" href={api.exportUrl(allFilters)}>↓ Export CSV</a></div>
        <div className="filters"><label className="search"><span aria-hidden="true">⌕</span><input type="search" aria-label="Search applications" value={filters.q} maxLength={120} onChange={e=>change('q',e.target.value)} placeholder="Search company or role…"/></label>
          <select aria-label="Stage filter" value={filters.stage} onChange={e=>change('stage',e.target.value)}><option value="all">All stages</option>{stages.map(s=><option key={s} value={s}>{labels[s]}</option>)}</select>
          <select aria-label="Priority filter" value={filters.priority} onChange={e=>change('priority',e.target.value)}><option value="all">All priorities</option><option value="high">High</option><option value="normal">Normal</option></select>
          {filterChanged&&<button className="text-btn" onClick={()=>setFilters(defaultFilters)}>Clear filters</button>}</div>
        {error&&<p className="alert" role="alert">{error}</p>}{notice&&<p className="notice" role="status">{notice}</p>}
        <ApplicationTable items={items} busy={busy} loading={loading} onEdit={item=>setForm({item})} onDetails={setDetails} onStage={move} onRemove={remove} today={today}/>
      </section>
      <footer>CareerPipeline is a local educational portfolio app. Seed records are fictional. It does not search job boards or submit applications.</footer>
      </div></main>
      {form&&<ApplicationForm item={form.item} onClose={()=>setForm(null)} onSave={save}/>}
      {details&&<Details item={details} history={history} loading={historyLoading} error={historyError} onClose={()=>setDetails(null)} onEdit={item=>{setDetails(null);setForm({item})}}/>}
  </div>
}
createRoot(document.getElementById('root')).render(<App/>)
