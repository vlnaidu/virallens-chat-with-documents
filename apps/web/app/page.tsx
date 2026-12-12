'use client';
import { useEffect, useRef, useState } from 'react';
import { FileText, UploadCloud, MessageSquare, LogOut, Trash2, Send, ShieldCheck, Sparkles, Plus, Loader2, BookOpen, PanelLeftClose } from 'lucide-react';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
type User = { id: string; email: string };
type Doc = { id: string; name: string; size: number; version: number; status: string; chunks: number; updatedAt: string };
type Citation = { source: number; documentId: string; documentName: string; page: number | null; chunkIndex: number; excerpt: string; score: number };
type Message = { role: 'user' | 'assistant'; content: string; citations?: Citation[] };

export default function Home() {
  const [token, setToken] = useState(''); const [user, setUser] = useState<User | null>(null);
  const [mode, setMode] = useState<'login'|'register'>('register');
  const [email, setEmail] = useState(''); const [password, setPassword] = useState('');
  const [docs, setDocs] = useState<Doc[]>([]); const [messages, setMessages] = useState<Message[]>([]);
  const [question, setQuestion] = useState(''); const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  const [uploading, setUploading] = useState(false); const [selected, setSelected] = useState<string[]>([]);
  const fileRef = useRef<HTMLInputElement>(null); const chatEnd = useRef<HTMLDivElement>(null);

  async function request(path: string, options: RequestInit = {}) {
    const headers = new Headers(options.headers || {});
    if (token) headers.set('Authorization', `Bearer ${token}`);
    const response = await fetch(`${API}${path}`, { ...options, headers });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || 'Request failed');
    return data;
  }
  async function refreshDocs() { const data = await request('/api/documents'); setDocs(data.documents); }
  useEffect(() => { const t = localStorage.getItem('vl_token'); if (t) setToken(t); }, []);
  useEffect(() => { if (!token) return; request('/api/me').then((d) => { setUser(d.user); return refreshDocs(); }).catch(() => { localStorage.removeItem('vl_token'); setToken(''); }); }, [token]);
  useEffect(() => { chatEnd.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages, busy]);

  async function authenticate(e: React.FormEvent) {
    e.preventDefault(); setError(''); setBusy(true);
    try {
      const data = await fetch(`${API}/api/auth/${mode}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) }).then(async r => { const d = await r.json(); if (!r.ok) throw new Error(d.error); return d; });
      localStorage.setItem('vl_token', data.token); setToken(data.token); setUser(data.user);
    } catch (e: any) { setError(e.message); } finally { setBusy(false); }
  }
  function logout() { localStorage.removeItem('vl_token'); setToken(''); setUser(null); setDocs([]); setMessages([]); }
  async function uploadFile(file?: File) {
    if (!file) return; setError(''); setUploading(true);
    const form = new FormData(); form.append('file', file);
    try { const data = await request('/api/documents', { method: 'POST', body: form }); await refreshDocs(); setMessages(m => [...m, { role: 'assistant', content: `${data.document.name} is ready. I indexed ${data.document.chunks} text chunks. Ask me anything about it.` }]); }
    catch (e: any) { setError(e.message); } finally { setUploading(false); if (fileRef.current) fileRef.current.value = ''; }
  }
  async function deleteDoc(id: string) {
    if (!confirm('Delete this document and all its indexed content?')) return;
    try { await request(`/api/documents/${id}`, { method: 'DELETE' }); await refreshDocs(); setSelected(s => s.filter(x => x !== id)); }
    catch (e: any) { setError(e.message); }
  }
  async function sendQuestion(e: React.FormEvent) {
    e.preventDefault(); if (!question.trim() || busy) return;
    const q = question.trim(); setQuestion(''); setMessages(m => [...m, { role: 'user', content: q }]); setBusy(true); setError('');
    try { const data = await request('/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ question: q }) }); setMessages(m => [...m, { role: 'assistant', content: data.answer, citations: data.citations }]); }
    catch (e: any) { setMessages(m => [...m, { role: 'assistant', content: `I couldn't complete that request: ${e.message}` }]); }
    finally { setBusy(false); }
  }
  if (!token || !user) return <main className="min-h-screen grid lg:grid-cols-2">
    <section className="hidden lg:flex bg-[#101b35] text-white p-14 flex-col justify-between">
      <div className="flex items-center gap-3 text-xl font-semibold"><div className="w-10 h-10 rounded-xl bg-indigo-500 grid place-items-center"><Sparkles size={22}/></div> ViralLens</div>
      <div><p className="text-indigo-300 font-semibold mb-4">YOUR KNOWLEDGE, IN CONTEXT</p><h1 className="text-5xl leading-tight font-semibold max-w-xl">Every document has an answer.</h1><p className="text-slate-300 text-lg mt-6 max-w-lg">A private workspace to ask questions, find evidence and make confident decisions from your files.</p><div className="mt-12 flex gap-3 text-sm text-slate-300"><ShieldCheck className="text-emerald-400"/> Your documents are isolated to your account.</div></div>
      <p className="text-slate-500 text-sm">Private by design · Evidence-led answers</p>
    </section>
    <section className="flex items-center justify-center p-6"><form onSubmit={authenticate} className="w-full max-w-md bg-white p-9 rounded-2xl shadow-sm border border-slate-100">
      <div className="flex items-center gap-2 font-semibold text-xl mb-8 lg:hidden"><Sparkles className="text-indigo-600"/> ViralLens</div>
      <p className="text-sm text-indigo-600 font-semibold">{mode === 'register' ? 'GET STARTED' : 'WELCOME BACK'}</p><h2 className="text-3xl font-semibold mt-2">{mode === 'register' ? 'Create your account' : 'Sign in'}</h2><p className="text-slate-500 mt-2 mb-8">Chat with your documents, privately.</p>
      <label className="block text-sm font-medium mb-2">Email address</label><input type="email" required value={email} onChange={e=>setEmail(e.target.value)} className="w-full border rounded-lg p-3 mb-5 outline-none focus:ring-2 focus:ring-indigo-200" placeholder="you@example.com"/>
      <label className="block text-sm font-medium mb-2">Password</label><input type="password" required minLength={8} value={password} onChange={e=>setPassword(e.target.value)} className="w-full border rounded-lg p-3 mb-5 outline-none focus:ring-2 focus:ring-indigo-200" placeholder="At least 8 characters"/>
      {error && <p className="text-sm text-red-600 mb-4">{error}</p>}
      <button disabled={busy} className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-lg py-3 font-semibold">{busy ? 'Please wait…' : mode === 'register' ? 'Create account' : 'Sign in'}</button>
      <p className="text-sm text-center text-slate-500 mt-6">{mode === 'register' ? 'Already have an account?' : 'New to ViralLens?'} <button type="button" className="text-indigo-600 font-semibold" onClick={()=>{setMode(mode==='register'?'login':'register');setError('')}}>{mode==='register'?'Sign in':'Create an account'}</button></p>
    </form></section>
  </main>;

  return <main className="min-h-screen flex flex-col">
    <header className="h-16 bg-white border-b flex items-center justify-between px-5 lg:px-8">
      <div className="flex items-center gap-3"><div className="w-9 h-9 rounded-xl bg-indigo-600 text-white grid place-items-center"><Sparkles size={19}/></div><span className="font-semibold text-lg">ViralLens</span><span className="hidden sm:inline text-xs text-slate-400 border-l pl-3 ml-1">Document workspace</span></div>
      <div className="flex items-center gap-3"><span className="hidden sm:block text-sm text-slate-500">{user.email}</span><button onClick={logout} className="text-slate-500 hover:text-slate-900 flex items-center gap-2 text-sm"><LogOut size={16}/> Sign out</button></div>
      <input ref={fileRef} type="file" accept="application/pdf,.pdf" className="hidden" onChange={e=>uploadFile(e.target.files?.[0])}/>
    </header>
    <div className="flex-1 flex min-h-[calc(100vh-64px)]">
      <aside className="w-72 bg-white border-r p-5 hidden md:flex flex-col">
        <div className="flex items-center justify-between mb-4"><h2 className="font-semibold">Your documents</h2><span className="text-xs text-slate-400">{docs.length}</span></div>
        <button onClick={()=>fileRef.current?.click()} disabled={uploading} className="w-full border border-dashed border-indigo-300 bg-indigo-50/50 text-indigo-700 rounded-xl py-4 flex flex-col items-center gap-2 hover:bg-indigo-50 disabled:opacity-50"><UploadCloud size={22}/><span className="text-sm font-semibold">{uploading?'Processing…':'Upload a PDF'}</span><span className="text-xs text-slate-500">PDF · up to 20 MB</span></button>
        <div className="mt-6 space-y-2 overflow-y-auto flex-1">{docs.map(d=><div key={d.id} className="group rounded-lg p-3 bg-slate-50 border border-transparent hover:border-slate-200"><div className="flex gap-2 items-start"><FileText size={17} className="text-indigo-600 mt-0.5 shrink-0"/><div className="min-w-0 flex-1"><p className="text-sm font-medium truncate" title={d.name}>{d.name}</p><p className="text-xs text-slate-500 mt-1">{d.chunks} chunks · v{d.version} · {d.status}</p></div><button title="Delete document" onClick={()=>deleteDoc(d.id)} className="text-slate-400 hover:text-red-600"><Trash2 size={15}/></button></div></div>)}</div>
        <div className="text-xs text-slate-400 border-t pt-4 flex gap-2"><ShieldCheck size={15} className="text-emerald-600 shrink-0"/> Only you can access your indexed documents.</div>
      </aside>
      <section className="flex-1 flex flex-col max-w-5xl mx-auto w-full">
        <div className="px-5 lg:px-10 py-8 border-b bg-white"><p className="text-indigo-600 text-xs font-bold tracking-widest">AI DOCUMENT ASSISTANT</p><h1 className="text-2xl font-semibold mt-2">Ask your documents</h1><p className="text-slate-500 mt-1 text-sm">Answers are grounded in your files and include source excerpts.</p>
          <div className="md:hidden mt-5 flex gap-2"><button onClick={()=>fileRef.current?.click()} className="bg-indigo-50 text-indigo-700 px-4 py-2 rounded-lg text-sm flex items-center gap-2"><UploadCloud size={16}/> Upload PDF</button><span className="text-xs text-slate-500 self-center">{docs.length} documents</span></div>
        </div>
        {error && <div className="mx-5 lg:mx-10 mt-4 bg-red-50 border border-red-100 text-red-700 rounded-lg p-3 text-sm">{error}<button className="float-right font-bold" onClick={()=>setError('')}>×</button></div>}
        <div className="flex-1 overflow-y-auto px-5 lg:px-10 py-7 space-y-6">
          {messages.length===0 && <div className="max-w-2xl mx-auto mt-10 text-center"><div className="w-14 h-14 rounded-2xl bg-indigo-100 text-indigo-600 grid place-items-center mx-auto"><BookOpen size={26}/></div><h2 className="text-xl font-semibold mt-5">Your documents, ready to talk</h2><p className="text-slate-500 mt-2 text-sm leading-6">Upload a PDF using the left panel, then ask a question. Try asking for a summary, a date, a policy requirement or a comparison.</p><div className="grid sm:grid-cols-2 gap-3 mt-7 text-left">{['What are the key points in this document?','What deadlines or dates are mentioned?','Summarize the obligations and exceptions.','What evidence supports this conclusion?'].map(t=><button key={t} onClick={()=>setQuestion(t)} className="bg-white border rounded-xl p-4 text-sm text-slate-600 hover:border-indigo-300 hover:text-indigo-700">{t}</button>)}</div>{docs.length===0&&<p className="text-xs text-amber-700 mt-6">No documents yet — upload a PDF to begin.</p>}</div>}
          {messages.map((m,i)=><div key={i} className={`flex ${m.role==='user'?'justify-end':'justify-start'}`}><div className={`max-w-3xl rounded-2xl px-5 py-4 ${m.role==='user'?'bg-indigo-600 text-white':'bg-white border shadow-sm'}`}><div className="flex items-center gap-2 text-xs font-semibold mb-2 opacity-70">{m.role==='user'?'YOU':'VIRALLENS AI'}</div><p className="text-sm leading-7 whitespace-pre-wrap">{m.content}</p>{m.citations && m.citations.length>0 && <div className="mt-4 pt-3 border-t border-slate-100"><p className="text-xs font-semibold text-slate-500 mb-2">SOURCES ({m.citations.length})</p><div className="space-y-2">{m.citations.map(c=><div key={c.source} className="bg-slate-50 rounded-lg p-3 text-xs text-slate-600"><p className="font-semibold text-indigo-700">[{`Source ${c.source}`}] {c.documentName} · {c.page ? `Page ${c.page}` : 'Page not available'}</p><p className="mt-1 leading-5">{c.excerpt}{c.excerpt.length>=360?'…':''}</p></div>)}</div></div>}</div></div>)}
          {busy&&<div className="flex items-center gap-2 text-sm text-slate-500"><Loader2 size={16} className="animate-spin"/> Searching your documents…</div>}
          <div ref={chatEnd}/>
        </div>
        <form onSubmit={sendQuestion} className="p-5 lg:px-10 bg-white border-t"><div className="max-w-4xl mx-auto flex items-end gap-3 border rounded-2xl p-2 shadow-sm focus-within:ring-2 focus-within:ring-indigo-100 focus-within:border-indigo-300"><textarea value={question} onChange={e=>setQuestion(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();sendQuestion(e as any)}}} placeholder="Ask a question about your documents…" rows={2} className="flex-1 resize-none outline-none p-2 text-sm max-h-32"/><button disabled={!question.trim()||busy} className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white rounded-xl p-3 mb-0.5"><Send size={18}/></button></div><p className="text-center text-xs text-slate-400 mt-2">AI can make mistakes. Verify important answers against the cited source.</p></form>
      </section>
    </div>
  </main>;
}
