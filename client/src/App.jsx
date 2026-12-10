import { useEffect, useMemo, useRef, useState } from 'react';
import { notesApi } from './api';
import {
  LayoutGrid, StickyNote, Briefcase, GraduationCap, Coffee, Plus,
  Search, Pin, Trash2, X, Menu, ChevronDown, SlidersHorizontal, ArrowUpRight,
  CalendarDays, Check, Grid2X2, List, NotebookPen, AlertCircle, RefreshCw, Loader2
} from 'lucide-react';

const categories = [
  { name: 'Personal', icon: Coffee, color: '#c67c35' },
  { name: 'Work', icon: Briefcase, color: '#5669bd' },
  { name: 'Study', icon: GraduationCap, color: '#24856d' }
];
const blank = { title: '', content: '', category: 'Personal', tags: [], pinned: false };
const formatDate = (value) => new Date(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

function App() {
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [editorError, setEditorError] = useState('');
  const [retry, setRetry] = useState(0);
  const pending = useRef(false);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('All notes');
  const [sort, setSort] = useState('recent');
  const [view, setView] = useState('grid');
  const [mobileMenu, setMobileMenu] = useState(false);
  const [editor, setEditor] = useState(null);
  const [toast, setToast] = useState('');
  const [tagText, setTagText] = useState('');
  const searchRef = useRef(null);
  const titleRef = useRef(null);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    notesApi.list(controller.signal)
      .then(data => { if (!controller.signal.aborted) setNotes(data); })
      .catch(err => { if (!controller.signal.aborted) setError(err.message); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [retry]);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(''), 2800);
    return () => clearTimeout(timer);
  }, [toast]);
  useEffect(() => {
    const keydown = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault(); searchRef.current?.focus();
      }
      if (event.key === 'Escape' && !pending.current) { setEditor(null); setMobileMenu(false); }
    };
    window.addEventListener('keydown', keydown);
    return () => window.removeEventListener('keydown', keydown);
  }, []);
  useEffect(() => { if (editor) titleRef.current?.focus(); }, [editor?.id]);

  const visible = useMemo(() => notes.filter(note => {
    const inFilter = filter === 'All notes' || (filter === 'Pinned' ? note.pinned : note.category === filter);
    return inFilter && [note.title, note.content, note.category, ...note.tags].join(' ').toLowerCase().includes(query.toLowerCase().trim());
  }).sort((a, b) => sort === 'title' ? a.title.localeCompare(b.title) : sort === 'oldest' ? new Date(a.updatedAt) - new Date(b.updatedAt) : new Date(b.updatedAt) - new Date(a.updatedAt)), [notes, filter, query, sort]);

  const navigate = (value) => { setFilter(value); setMobileMenu(false); };
  const openEditor = (note) => { if (loading || pending.current) return; setEditorError(''); setEditor(note ? { ...note } : { ...blank, id: 'new', category: categories.some(c => c.name === filter) ? filter : 'Personal' }); setTagText(note?.tags.join(', ') || ''); };
  const saveNote = async (event) => {
    event.preventDefault();
    if (pending.current || !editor.title.trim()) return;
    pending.current = true; setSaving(true); setEditorError('');
    const data = {
      title: editor.title.trim(), content: editor.content.trim(), category: editor.category,
      tags: [...new Set(tagText.split(',').map(t => t.trim()).filter(Boolean))], pinned: editor.pinned
    };
    try {
      const creating = editor.id === 'new';
      const saved = creating ? await notesApi.create(data) : await notesApi.update(editor.id, data);
      setNotes(previous => creating ? [saved, ...previous] : previous.map(n => n.id === saved.id ? saved : n));
      setToast(creating ? 'Note created' : 'Note updated');
      setEditor(null);
    } catch (err) {
      setEditorError(err.message);
    } finally {
      pending.current = false; setSaving(false);
    }
  };
  const togglePin = async (note) => {
    if (pending.current || loading) return;
    pending.current = true; setSaving(true); setError('');
    try {
      const saved = await notesApi.update(note.id, { ...note, pinned: !note.pinned });
      setNotes(previous => previous.map(n => n.id === note.id ? saved : n));
      setToast(saved.pinned ? 'Note pinned' : 'Note unpinned');
    } catch (err) { setError(err.message); }
    finally { pending.current = false; setSaving(false); }
  };
  const deleteNote = async (note) => {
    if (pending.current || loading || !window.confirm('Delete "' + note.title + '"?')) return;
    pending.current = true; setSaving(true); setError('');
    try {
      await notesApi.remove(note.id);
      setNotes(previous => previous.filter(n => n.id !== note.id));
      setEditor(null); setToast('Note deleted');
    } catch (err) { setError(err.message); }
    finally { pending.current = false; setSaving(false); }
  };
  function NavItem({ name, icon: Icon, count, color }) {
    return <button className={'nav-item ' + (filter === name ? 'active' : '')} onClick={() => navigate(name)}>
      <Icon size={18} style={color ? { color } : undefined} /><span>{name}</span><small>{count}</small>
    </button>;
  }
  function NoteCard({ note }) {
    const category = categories.find(c => c.name === note.category) || categories[0];
    return <article className="note-card" style={{ '--category-color': category.color }}>
      <div className="note-top">
        <span className="category-label"><span />{note.category}</span>
        <div className="note-actions">
          <button className={'icon-button pin-button ' + (note.pinned ? 'is-pinned' : '')} disabled={saving || loading} title={note.pinned ? 'Unpin note' : 'Pin note'} onClick={() => togglePin(note)}><Pin size={16} /></button>
          <button className="icon-button delete-button" disabled={saving || loading} title="Delete note" onClick={() => deleteNote(note)}><Trash2 size={16} /></button>
        </div>
      </div>
      <button className="note-content" onClick={() => openEditor(note)}>
        <h3>{note.title}</h3><p>{note.content || 'No content yet.'}</p>
      </button>
      <div className="tags">{note.tags.map(t => <span key={t}>#{t}</span>)}</div>
      <div className="note-footer"><span><CalendarDays size={13} /> {formatDate(note.updatedAt)}</span><button title="Edit note" className="icon-button" onClick={() => openEditor(note)}><ArrowUpRight size={17} /></button></div>
    </article>;
  }
  const pinned = visible.filter(n => n.pinned);
  const regular = visible.filter(n => !n.pinned);

  return <div className="app">
    {mobileMenu && <div className="mobile-overlay" onClick={() => setMobileMenu(false)} />}
    <aside className={'sidebar ' + (mobileMenu ? 'open' : '')}>
      <a className="brand" href="#" onClick={e => { e.preventDefault(); navigate('All notes'); }}><span className="brand-icon"><Grid2X2 size={23} strokeWidth={2.6}/></span><span>Note<span className="brand-accent">Grid</span><small>YOUR WORKSPACE</small></span></a>
      <button className="primary sidebar-new" disabled={loading || saving} onClick={() => openEditor()}><Plus size={18} /> New note</button>
      <div className="nav-heading">WORKSPACE</div>
      <nav><NavItem name="All notes" icon={LayoutGrid} count={notes.length}/><NavItem name="Pinned" icon={Pin} count={notes.filter(n => n.pinned).length}/></nav>
      <div className="nav-heading category-heading">CATEGORIES</div>
      <nav>{categories.map(c => <NavItem key={c.name} name={c.name} icon={c.icon} color={c.color} count={notes.filter(n => n.category === c.name).length}/>)}</nav>
      <div className="sidebar-bottom"><div className="workspace-info"><span className="avatar">N</span><div><strong>My workspace</strong><small>Personal space</small></div></div><div className="version">NoteGrid · Workspace</div></div>
    </aside>
    <main className="main">
      <header className="topbar">
        <div className="breadcrumb"><button className="icon-button mobile-toggle" aria-label="Open navigation" onClick={() => setMobileMenu(true)}><Menu size={22}/></button><span>Workspace</span><span className="slash">/</span><strong>{filter}</strong></div>
        <div className="search"><Search size={18}/><input ref={searchRef} value={query} onChange={e => setQuery(e.target.value)} placeholder="Search notes..." aria-label="Search notes"/>{query ? <button className="icon-button" title="Clear search" onClick={() => setQuery('')}><X size={16}/></button> : <kbd>Ctrl K</kbd>}</div>
      </header>
      <div className="content">
        <section className="page-intro"><div><div className="eyebrow"><span className="status-dot"/> YOUR DIGITAL WORKSPACE</div><h1>{filter === 'All notes' ? 'My notes' : filter}</h1><p>Make space for your ideas, plans, and everything in between.</p></div><button className="primary" disabled={loading || saving} onClick={() => openEditor()}><Plus size={19}/> New note</button></section>
        {error && <div className="error-banner" role="alert"><AlertCircle size={19}/><span>{error}</span><button className="secondary" disabled={loading || saving} onClick={() => setRetry(n => n + 1)}><RefreshCw size={15}/> Retry</button></div>}
        <div className="summary">
          <div><span className="summary-icon blue"><StickyNote size={20}/></span><span><small>Total notes</small><strong>{notes.length}</strong></span></div>
          <div><span className="summary-icon amber"><Pin size={20}/></span><span><small>Pinned notes</small><strong>{notes.filter(n => n.pinned).length}</strong></span></div>
          <div><span className="summary-icon green"><LayoutGrid size={20}/></span><span><small>Categories</small><strong>{new Set(notes.map(n => n.category)).size}</strong></span></div>
        </div>
        <div className="toolbar"><div><strong>{query ? 'Search results' : 'Notes collection'}</strong><span className="count">{visible.length} notes</span></div><div className="toolbar-actions"><label className="sort"><SlidersHorizontal size={16}/><select aria-label="Sort notes" value={sort} onChange={e => setSort(e.target.value)}><option value="recent">Recent</option><option value="oldest">Oldest</option><option value="title">Title</option></select><ChevronDown size={14}/></label><div className="view-switch"><button aria-label="Grid view" className={view === 'grid' ? 'selected' : ''} onClick={() => setView('grid')}><LayoutGrid size={17}/></button><button aria-label="List view" className={view === 'list' ? 'selected' : ''} onClick={() => setView('list')}><List size={19}/></button></div></div></div>
        {pinned.length > 0 && <section className="notes-section"><h2><Pin size={15}/> Pinned</h2><div className={'notes-grid ' + view}>{pinned.map(n => <NoteCard key={n.id} note={n}/>)}</div></section>}
        {regular.length > 0 && <section className="notes-section"><h2><StickyNote size={16}/> {pinned.length ? 'Other notes' : 'All notes'}</h2><div className={'notes-grid ' + view}>{regular.map(n => <NoteCard key={n.id} note={n}/>)}</div></section>}
        {loading && <div className="empty" role="status"><Loader2 className="spinner" size={32}/><h2>Loading your notes</h2><p>Connecting to your workspace...</p></div>}
        {!loading && !error && !visible.length && <div className="empty"><NotebookPen size={36}/><h2>{query ? 'No matching notes' : 'Nothing here yet'}</h2><p>{query ? 'Try a different search term.' : 'Create a note to keep your thoughts organized.'}</p><button className="primary" onClick={query ? () => setQuery('') : () => openEditor()}>{query ? 'Clear search' : 'Create note'}</button></div>}
        <footer className="footer"><span>Designed for a clearer mind.</span><span>NoteGrid <span className="footer-dot">·</span> Cloud workspace</span></footer>
      </div>
    </main>
    {editor && <div className="modal-backdrop" onClick={() => { if (!saving) setEditor(null); }}><section className="modal" role="dialog" aria-modal="true" aria-labelledby="editor-title" onClick={e => e.stopPropagation()}><div className="modal-header"><div><h2 id="editor-title">{editor.id === 'new' ? 'Create a note' : 'Edit note'}</h2><p>Give your thoughts a place to stay.</p></div><button className="icon-button" aria-label="Close editor" onClick={() => { if (!saving) setEditor(null); }}><X size={22}/></button></div><form onSubmit={saveNote}>{editorError && <div className="editor-error" role="alert">{editorError}</div>}<label>Title<input ref={titleRef} disabled={saving} required maxLength={120} value={editor.title} onChange={e => setEditor({ ...editor, title: e.target.value })} placeholder="A meaningful title"/></label><label>Content<textarea disabled={saving} rows={6} maxLength={20000} value={editor.content} onChange={e => setEditor({ ...editor, content: e.target.value })} placeholder="Write your thoughts here..."/></label><label>Category<select disabled={saving} value={editor.category} onChange={e => setEditor({ ...editor, category: e.target.value })}>{categories.map(c => <option key={c.name}>{c.name}</option>)}</select></label><label>Tags <small>(comma separated)</small><input disabled={saving} value={tagText} onChange={e => setTagText(e.target.value)} placeholder="ideas, planning"/></label><div className="modal-footer"><button className="secondary" type="button" onClick={() => { if (!saving) setEditor(null); }}>Cancel</button><button className="primary" type="submit" disabled={saving}>{saving ? <Loader2 className="spinner" size={17}/> : <Check size={17}/>} {saving ? "Saving..." : "Save note"}</button></div></form></section></div>}
    {toast && <div className="toast" role="status"><span><Check size={16}/></span>{toast}</div>}
  </div>;
}

export default App;


