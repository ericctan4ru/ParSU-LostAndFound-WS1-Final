import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom';
import { api } from './api';

const dateDisplay = (value) => value ? new Date(value).toLocaleString('en-PH', {
  month:'short', day:'numeric', year:'numeric', hour:'numeric', minute:'2-digit'
}) : '—';
const dateInputNow = () => {
  const date = new Date();
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0,16);
};

function Banner({ message, type='success', onClose }) {
  if (!message) return null;
  return <div className={`banner banner-${type}`} role={type === 'error' ? 'alert' : 'status'}>
    <span>{type === 'error' ? '!' : '✓'}</span><p>{message}</p>
    {onClose && <button className="banner-close" aria-label="Dismiss message" onClick={onClose}>×</button>}
  </div>;
}
function Status({ value }) { return <span className={`status ${value === 'Released' ? 'released' : 'stored'}`}><i />{value}</span>; }
function Spinner({ label='Loading…' }) { return <div className="loading" role="status"><span className="spinner" /> {label}</div>; }
function Shell({ children }) {
  return <>
    <header className="site-header"><div className="wrap header-inner">
      <Link to="/" className="brand" aria-label="ParSU-LostAndFound homepage">
        <img src="/parsu-logo.png" alt="" className="brand-logo" />
        <span><strong>ParSU<span className="brand-accent">LostAndFound</span></strong><small>Campus Property Management</small></span>
      </Link>
      <nav aria-label="Main navigation" className="header-nav">
        <NavLink to="/" end className={({isActive}) => isActive ? 'navlink selected' : 'navlink'}>Found Items</NavLink>
        <Link to="/items/new" className="btn btn-main nav-add"><span aria-hidden>＋</span> Log Item</Link>
      </nav>
    </div></header>
    <main id="main-content" className="wrap main-area">{children}</main>
    <footer className="footer"><div className="wrap footer-inner"><span>ParSU-LostAndFound · Web Systems 1 Final Project</span><span>Partido State University · Goa Campus</span></div></footer>
  </>;
}

function ConfirmDelete({ name, busy, onCancel, onConfirm }) {
  const cancelRef = useRef(null);
  useEffect(() => {
    cancelRef.current?.focus();
    const escape = (e) => { if (e.key === 'Escape' && !busy) onCancel(); };
    document.addEventListener('keydown', escape);
    return () => document.removeEventListener('keydown', escape);
  }, [onCancel, busy]);
  return <div className="modal-backdrop"><div role="dialog" aria-modal="true" aria-labelledby="delete-heading" aria-describedby="delete-desc" className="modal">
    <div className="danger-icon">!</div><h2 id="delete-heading">Delete this item?</h2>
    <p id="delete-desc">You are about to delete <strong>{name}</strong>. This cannot be undone. Items linked to claims or releases are protected by the database.</p>
    <div className="actions"><button ref={cancelRef} className="btn btn-muted" disabled={busy} onClick={onCancel}>Cancel</button><button className="btn btn-danger" disabled={busy} onClick={onConfirm}>{busy ? 'Deleting…' : 'Yes, delete item'}</button></div>
  </div></div>;
}

function ItemList() {
  const location = useLocation();
  const [draft, setDraft] = useState('');
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('');
  const [status, setStatus] = useState('All');
  const [items, setItems] = useState([]);
  const [lookups, setLookups] = useState({categories:[]});
  const [summary, setSummary] = useState({total:0,stored:0,released:0});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState(location.state?.notice || '');
  const [refresh, setRefresh] = useState(0);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => { const t = setTimeout(() => setQ(draft.trim()), 250); return () => clearTimeout(t); }, [draft]);
  useEffect(() => { api('/api/lookups').then(setLookups).catch(() => {}); }, []);
  useEffect(() => {
    let alive = true;
    setLoading(true); setError('');
    const params = new URLSearchParams({q,status});
    if (category) params.set('category',category);
    Promise.all([api(`/api/items?${params.toString()}`),api('/api/summary')])
      .then(([result,s]) => {if (alive) {setItems(result.items);setSummary(s);}})
      .catch(err => {if (alive) setError(err.message);})
      .finally(() => {if (alive) setLoading(false);});
    return () => {alive=false;};
  }, [q,category,status,refresh]);

  async function deleteItem() {
    if (!deleting || busy) return;
    setBusy(true);
    try {
      await api(`/api/items/${deleting.item_id}`,{method:'DELETE'});
      setDeleting(null);setNotice(`“${deleting.item_name}” was deleted successfully.`);
      setRefresh(v => v+1);
    } catch(err) {setDeleting(null);setError(err.message);}
    finally {setBusy(false);}
  }

  return <>
    <section className="hero"><div className="hero-eyebrow">CAMPUS PROPERTY REGISTRY</div>
      <h1>Every found item,<br/><em>one organized place.</em></h1>
      <p>Register found belongings, find records quickly, and keep campus property information accurate.</p>
      <Link to="/items/new" className="btn btn-light">＋ Register a found item <span aria-hidden>→</span></Link>
      <div className="hero-shape hero-shape-one" aria-hidden="true"/><div className="hero-shape hero-shape-two" aria-hidden="true"/>
    </section>
    <div className="stats" aria-label="Item summary">
      <div className="stat"><span className="stat-icon icon-total" aria-hidden>▣</span><div><span>Total items</span><strong>{summary.total}</strong></div></div>
      <div className="stat"><span className="stat-icon icon-stored" aria-hidden>□</span><div><span>In storage</span><strong>{summary.stored}</strong></div></div>
      <div className="stat"><span className="stat-icon icon-released" aria-hidden>✓</span><div><span>Released</span><strong>{summary.released}</strong></div></div>
    </div>
    <section className="panel records-panel">
      <div className="section-head"><div><div className="eyebrow">ITEM RECORDS</div><h2>Found Items</h2><p>Browse and manage the campus lost-and-found registry.</p></div><Link to="/items/new" className="btn btn-main section-add">＋ Add new item</Link></div>
      <Banner message={notice} onClose={() => setNotice('')}/>
      <Banner type="error" message={error} onClose={() => setError('')}/>
      <div className="toolbar">
        <label className="search-wrap"><span className="sr-only">Search items by name, description, or found place</span><span aria-hidden>⌕</span><input type="search" placeholder="Search items, descriptions, or places…" value={draft} onChange={e => setDraft(e.target.value)} /></label>
        <label><span className="sr-only">Filter by category</span><select value={category} onChange={e => setCategory(e.target.value)}><option value="">All categories</option>{lookups.categories.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
        <label><span className="sr-only">Filter by status</span><select value={status} onChange={e => setStatus(e.target.value)}><option>All</option><option>Stored</option><option>Released</option></select></label>
      </div>
      <div className="record-meta"><span>{loading ? 'Loading…' : `${items.length} item${items.length===1?'':'s'} found`}</span><span>Newest records first</span></div>
      {loading ? <Spinner label="Loading found items…"/> : !error && !items.length ? <div className="empty-state"><div aria-hidden>⌕</div><h3>No items found</h3><p>Try another search or clear your filters.</p><button className="btn btn-muted" onClick={()=>{setDraft('');setQ('');setCategory('');setStatus('All');}}>Clear filters</button></div> : !error ? <>
        <div className="table-scroll"><table className="items-table"><thead><tr><th>Item</th><th>Category</th><th>Found at</th><th>Status</th><th className="action-th">Actions</th></tr></thead><tbody>{items.map(item => <tr key={item.item_id}>
          <td><div className="item-title"><span className="item-thumb" aria-hidden>▣</span><div><Link to={`/items/${item.item_id}`} className="item-link">{item.item_name}</Link><small>#{item.item_id} · {item.found_place}</small></div></div></td>
          <td><span className="category-chip">{item.category_name}</span></td>
          <td className="date-cell">{dateDisplay(item.found_at)}</td>
          <td><Status value={item.item_status}/></td>
          <td><div className="table-actions"><Link className="text-action" to={`/items/${item.item_id}`}>View</Link><Link className="text-action" to={`/items/${item.item_id}/edit`}>Edit</Link><button className="text-action delete-action" onClick={()=>setDeleting(item)}>Delete</button></div></td>
        </tr>)}</tbody></table></div>
        <div className="mobile-items">{items.map(item=><article className="mobile-card" key={item.item_id}><div className="mobile-card-top"><div><small>ITEM #{item.item_id}</small><Link to={`/items/${item.item_id}`}>{item.item_name}</Link></div><Status value={item.item_status}/></div><p>{item.category_name} · {item.found_place}</p><div className="table-actions"><Link className="text-action" to={`/items/${item.item_id}`}>View</Link><Link className="text-action" to={`/items/${item.item_id}/edit`}>Edit</Link><button className="text-action delete-action" onClick={()=>setDeleting(item)}>Delete</button></div></article>)}</div>
      </> : <div className="error-box"><p>Could not load items.</p><button className="btn btn-muted" onClick={()=>setRefresh(v=>v+1)}>Retry</button></div>}
    </section>
    {deleting && <ConfirmDelete name={deleting.item_name} busy={busy} onCancel={()=>setDeleting(null)} onConfirm={deleteItem}/>}
  </>;
}

function ItemDetail() {
  const {id} = useParams();const navigate=useNavigate();
  const [item,setItem]=useState(null),[loading,setLoading]=useState(true),[error,setError]=useState(''),[deleting,setDeleting]=useState(false),[busy,setBusy]=useState(false);
  useEffect(()=>{let alive=true;setLoading(true);api(`/api/items/${id}`).then(d=>{if(alive)setItem(d);}).catch(err=>{if(alive)setError(err.message);}).finally(()=>{if(alive)setLoading(false);});return()=>{alive=false;};},[id]);
  async function remove() {setBusy(true);try{await api(`/api/items/${id}`,{method:'DELETE'});navigate('/',{state:{notice:`“${item.item_name}” was deleted successfully.`}});}catch(e){setError(e.message);setDeleting(false);}finally{setBusy(false);}}
  if (loading) return <Spinner label="Loading item details…"/>;
  if (!item) return <div className="panel pad"><Banner type="error" message={error||'Item not found.'}/><Link to="/" className="btn btn-muted">← Back to items</Link></div>;
  return <><div className="breadcrumb"><Link to="/">Found Items</Link><span>/</span><span>Item #{item.item_id}</span></div>
    <div className="page-heading"><div><div className="eyebrow">ITEM DETAIL · #{item.item_id}</div><h1>{item.item_name}</h1><Status value={item.item_status}/></div><div className="actions"><Link to={`/items/${item.item_id}/edit`} className="btn btn-main">Edit item</Link><button className="btn btn-outline-danger" onClick={()=>setDeleting(true)}>Delete</button></div></div>
    <Banner type="error" message={error} onClose={()=>setError('')}/>
    <div className="detail-grid"><section className="panel pad"><h2>Item information</h2><div className="detail-rows"><div><span>Description</span><strong>{item.description}</strong></div><div><span>Category</span><strong>{item.category_name}</strong></div><div><span>Storage location</span><strong>{item.location_name}</strong></div><div><span>Place found</span><strong>{item.found_place}</strong></div><div><span>Date and time found</span><strong>{dateDisplay(item.found_at)}</strong></div></div></section>
    <aside className="panel pad side-panel"><div className="eyebrow">RECORD DETAILS</div><h2>Registration</h2><div className="detail-rows"><div><span>Item ID</span><strong>#{item.item_id}</strong></div><div><span>Finder</span><strong>{item.finder_name}</strong></div><div><span>Received by</span><strong>{item.receiver_name}</strong></div><div><span>Current status</span><Status value={item.item_status}/></div></div><p className="hint">Items with claim or release records cannot be deleted. The PostgreSQL foreign keys enforce this rule.</p></aside></div>
    {deleting && <ConfirmDelete name={item.item_name} busy={busy} onCancel={()=>setDeleting(false)} onConfirm={remove}/>}
  </>;
}

function ItemForm({isEdit=false}) {
  const {id} = useParams();const navigate=useNavigate();
  const [lookups,setLookups]=useState({categories:[],locations:[],finders:[],staff:[]});
  const [form,setForm]=useState({item_name:'',description:'',category_id:'',location_id:'',finder_id:'',received_by:'',found_at:dateInputNow(),found_place:''});
  const [loading,setLoading]=useState(true),[saving,setSaving]=useState(false),[error,setError]=useState(''),[fieldErrors,setFieldErrors]=useState({});
  useEffect(()=>{let alive=true;(async()=>{
    setLoading(true);setError('');
    try {
      const [lists,existing] = await Promise.all([api('/api/lookups'),isEdit?api(`/api/items/${id}`):Promise.resolve(null)]);
      if(!alive)return;
      setLookups(lists);
      if(existing) setForm({item_name:existing.item_name,description:existing.description,category_id:String(existing.category_id),location_id:String(existing.location_id),finder_id:String(existing.finder_id),received_by:String(existing.received_by),found_at:existing.found_at.slice(0,16),found_place:existing.found_place});
      else setForm(f=>({...f,received_by:String(lists.staff[0]?.id||'')}));
    } catch(e) {if(alive)setError(e.message);} finally {if(alive)setLoading(false);}
  })();return()=>{alive=false;};},[isEdit,id]);
  const update=(field,value)=>{setForm(f=>({...f,[field]:value}));setFieldErrors(f=>({...f,[field]:undefined}));};
  async function submit(e) {
    e.preventDefault();setError('');setFieldErrors({});setSaving(true);
    try {
      const result=await api(isEdit?`/api/items/${id}`:'/api/items',{method:isEdit?'PUT':'POST',body:JSON.stringify(form)});
      navigate('/',{state:{notice:result.message}});
    }catch(e){setError(e.message);setFieldErrors(e.fields||{});}finally{setSaving(false);}
  }
  const selectField=(field,label,options)=><label className="field"><span>{label} <b aria-hidden="true">*</b></span><select required value={form[field]} onChange={e=>update(field,e.target.value)} aria-invalid={!!fieldErrors[field]}><option value="">Choose {label.toLowerCase()}…</option>{options.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select>{fieldErrors[field]&&<small className="field-error">{fieldErrors[field]}</small>}</label>;
  return <><div className="breadcrumb"><Link to="/">Found Items</Link><span>/</span><span>{isEdit?'Edit Item':'Log Item'}</span></div>
    <div className="page-heading"><div><div className="eyebrow">{isEdit?'UPDATE RECORD':'NEW RECORD'}</div><h1>{isEdit?'Edit found item':'Log a found item'}</h1><p>Complete the fields below to {isEdit?'update':'register'} a campus item.</p></div></div>
    {loading?<Spinner label="Preparing item form…"/>:<div className="panel pad form-panel"><Banner type="error" message={error} onClose={()=>setError('')}/>
      <form onSubmit={submit} className="item-form">
        <div className="form-section"><span className="form-step">01</span><div><h2>Item details</h2><p>Basic information about the found belonging.</p></div></div>
        <div className="form-grid"><label className="field"><span>Item name <b aria-hidden="true">*</b></span><input required maxLength={120} value={form.item_name} onChange={e=>update('item_name',e.target.value)} placeholder="e.g., Black Scientific Calculator" aria-invalid={!!fieldErrors.item_name}/>{fieldErrors.item_name&&<small className="field-error">{fieldErrors.item_name}</small>}</label>
        {selectField('category_id','Category',lookups.categories)}</div>
        <label className="field"><span>Description <b aria-hidden="true">*</b></span><textarea rows="3" maxLength={255} required value={form.description} onChange={e=>update('description',e.target.value)} placeholder="Color, distinguishing marks, or other helpful details" aria-invalid={!!fieldErrors.description}/>{fieldErrors.description&&<small className="field-error">{fieldErrors.description}</small>}</label>
        <div className="form-section section-second"><span className="form-step">02</span><div><h2>Location & registration</h2><p>Where it was found and who handled it.</p></div></div>
        <div className="form-grid">
          {selectField('location_id','Storage location',lookups.locations)}
          {selectField('finder_id','Finder',lookups.finders)}
          {selectField('received_by','Receiving staff',lookups.staff)}
          <label className="field"><span>Date and time found <b aria-hidden="true">*</b></span><input type="datetime-local" required value={form.found_at} onChange={e=>update('found_at',e.target.value)} aria-invalid={!!fieldErrors.found_at}/>{fieldErrors.found_at&&<small className="field-error">{fieldErrors.found_at}</small>}</label>
        </div>
        <label className="field"><span>Place found <b aria-hidden="true">*</b></span><input required maxLength={150} value={form.found_place} onChange={e=>update('found_place',e.target.value)} placeholder="e.g., Campus Library" aria-invalid={!!fieldErrors.found_place}/>{fieldErrors.found_place&&<small className="field-error">{fieldErrors.found_place}</small>}</label>
        <div className="form-bottom"><p><b>*</b> Required fields. All changes are saved to Supabase through the Express API.</p><div className="actions"><Link className="btn btn-muted" to={isEdit?`/items/${id}`:'/'}>Cancel</Link><button className="btn btn-main" disabled={saving}>{saving?'Saving…':isEdit?'Save changes':'Save new item'}</button></div></div>
      </form>
    </div>}
  </>;
}

export default function App(){return <Shell><Routes>
  <Route path="/" element={<ItemList/>}/>
  <Route path="/items/new" element={<ItemForm/>}/>
  <Route path="/items/:id/edit" element={<ItemForm isEdit/>}/>
  <Route path="/items/:id" element={<ItemDetail/>}/>
  <Route path="*" element={<div className="panel pad"><h1>Page not found</h1><p>The page you requested does not exist.</p><Link to="/" className="btn btn-main">Back to Found Items</Link></div>}/>
</Routes></Shell>}
