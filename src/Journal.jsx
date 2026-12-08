import React,{useState,useEffect} from 'react'
import {Link,useLocation} from 'react-router-dom'
import {Eye, EyeOff} from 'lucide-react'
import './journal.css'
import {blogId,blogPath,articleBlocks} from './blog-format.mjs'

async function api(path,data) {
  const response = await fetch('/api/'+path,data === undefined ? {} : {
    method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)
  })
  if (!response.ok) throw Error(response.status===401?'Sign in with the admin password.':response.status===429?'Too many attempts. Try again in ten minutes.':'The request failed. Please try again.')
  return response.json()
}
function youtube(link) {
  try {
    const url = new URL(link)
    const id = url.hostname==='youtu.be'?url.pathname.slice(1):['youtube.com','www.youtube.com','m.youtube.com'].includes(url.hostname)?url.searchParams.get('v') || url.pathname.match(/^\/(?:shorts|embed)\/([^/]+)/)?.[1]:null
    return /^[\w-]{11}$/.test(id || '')?id:null
  } catch {return null}
}
export function Blogs() {
  const [posts,setPosts]=useState(null),[error,setError]=useState('')
  useEffect(()=>{api('blogs').then(setPosts).catch(e=>setError(e.message))},[])
  return <section className="journal section-light"><div className="journal-heading"><h2>Blogs</h2></div>
    {error || (!posts?'Loading posts…':!posts.length?'The studio’s first post is on its way.':'')}
    <div className="blog-cards">{posts?.map(post=>{
      const excerpt=post.body.trim().slice(0,160)
      return <a className="blog-card" key={post.id} href={blogPath(post)}>
        {post.hasImage===1 && <img loading="lazy" alt="" src={'/api/blogs/'+post.id+'/image'}/>}
        <small>{new Date(post.created).toLocaleDateString()}</small>
        <h3>{post.title}</h3>
        {excerpt && <p>{excerpt}{post.body.trim().length>160?'…':''}</p>}
        <span>Read post ↗</span>
      </a>
    })}</div></section>
}
export function BlogDetail() {
  const id=blogId(useLocation().pathname.split('/').filter(Boolean).pop())
  const [post,setPost]=useState(null),[error,setError]=useState('')
  useEffect(()=>{
    const controller=new AbortController()
    setPost(null); setError('')
    fetch('/api/blogs/'+encodeURIComponent(id),{signal:controller.signal}).then(response=>{
      if (!response.ok) throw Error(response.status===404?'Post not found.':'Could not load this post.')
      return response.json()
    }).then(setPost).catch(e=>{if (!controller.signal.aborted) setError(e.message)})
    return ()=>controller.abort()
  },[id])
  const links=post?.links ?? (post?.link?[post.link]:[])
  return <main className="journal journal-page section-light"><Link to="/blogs">← All blogs</Link>
    {post?<article><small>{new Date(post.created).toLocaleDateString()}</small><h1>{post.title}</h1>
      {articleBlocks(post).map((block,i)=>block.src
        ? <img key={i} loading={i===0?'eager':'lazy'} src={block.src} alt={block.alt}/>
        : <p key={i}>{block.text}</p>)}
      {links.length>0 && <section><h2 className="references-title">References</h2><ul>{links.map((url,i)=><li key={i}><a href={url} target="_blank" rel="noreferrer">{url} ↗</a>{youtube(url) && <iframe loading="lazy" title={post.title+' — video '+(i+1)} allowFullScreen src={'https://www.youtube-nocookie.com/embed/'+youtube(url)}/>}</li>)}</ul></section>}
    </article>:<p role="status">{error || 'Loading post…'}</p>}
  </main>
}
const instagramProfile = 'https://www.instagram.com/thuk.studio/'

export function Social() {
  const [showFeed, setShowFeed] = useState(false)
  return (
    <section className="journal section-dark">
      <h2>Social</h2>
      <div className="feed">
        <div className="journal-heading">
          <h3>From Instagram</h3>
          <a href={instagramProfile} target="_blank" rel="noreferrer">@thuk.studio ↗</a>
        </div>
        {showFeed ? (
          <iframe className="instagram-profile" title="Latest posts from THUK Studio on Instagram"
            src={instagramProfile + 'embed/'} referrerPolicy="strict-origin-when-cross-origin" />
        ) : (
          <button onClick={() => setShowFeed(true)}>Load Instagram feed ↗</button>
        )}
      </div>
    </section>
  )
}
export function Admin(){
  const [visible,setVisible]=useState(false)
  const [editing,setEditing]=useState(null)
  const [posts,setPosts]=useState(null)
  const [revision,setRevision]=useState(0)
  const [signed,setSigned]=useState(false),[message,setMessage]=useState(''),[busy,setBusy]=useState(false)
  useEffect(()=>{api('session').then(data=>setSigned(data.signedIn)).catch(e=>setMessage(e.message))},[])
  useEffect(()=>{
    let active=true
    if(signed) api('blogs').then(list=>{if(active)setPosts(list)}).catch(e=>{if(active)setMessage(e.message)})
    return ()=>{active=false}
  },[signed,revision])
  async function submit(event){
    event.preventDefault()
    const form=event.currentTarget,data=new FormData(form)
    setBusy(true);setMessage('')
    try{
      if(!signed){await api('login',{password:data.get('password')});setVisible(false);setSigned(true)}
      else {
        const files=data.getAll('images').filter(file=>file.size)
        if(files.length>12 || files.some(file=>file.size>2*1024*1024) || files.reduce((sum,file)=>sum+file.size,0)>3*1024*1024)
          throw Error('Choose up to 12 images, 2 MB each and 3 MB total.')
        const images=await Promise.all(files.map(file=>new Promise((resolve,reject)=>{
          const reader=new FileReader()
          reader.onload=()=>resolve(reader.result)
          reader.onerror=()=>reject(Error('Could not read '+file.name))
          reader.readAsDataURL(file)
        })))
        const links=data.get('links').split(/\r?\n/).map(value=>value.trim()).filter(Boolean)
        for (const [index,link] of links.entries()) {
          try {
            if (!['https:','http:'].includes(new URL(link).protocol) || link.length>2048) throw Error()
          } catch { throw Error('Check reference '+(index+1)+'. Use a complete http:// or https:// URL.') }
        }
        const payload={title:data.get('title'),body:data.get('body'),links}
        if(!editing || files.length || data.has('removeImages')) payload.images=images
        await api(editing?'blogs/'+editing.id:'blogs',payload)
        form.reset()
        setEditing(null)
        setRevision(value=>value+1)
        setMessage(editing?'Changes saved.':'Published. Your post is now in Blogs.')
      }
    }catch(e){setMessage(e.message)}finally{setBusy(false)}
  }
  return <main className="journal journal-page section-light"><div className="journal-heading"><h2>{signed?(editing?'Edit blog':'Write a blog'):'Admin sign in'}</h2><Link to="/blogs">View blogs ↗</Link></div>
    {signed && <section className="published-posts" aria-label="Published posts">
      <h3>Published posts</h3>
      {posts===null?<p>Loading posts…</p>:posts.length===0?<p>No published posts yet.</p>:
        <ul>{posts.map(post=><li key={post.id}><span>{post.title}</span>
          <button type="button" disabled={busy} onClick={()=>{setEditing(post);setMessage('');document.getElementById('blog-editor')?.scrollIntoView({block:'start'})}}>Edit</button>
        </li>)}</ul>}
    </section>}
    <form id="blog-editor" key={String(signed)+(editing?.id ?? "new")} onSubmit={submit}>{signed?<><label>Title<input required maxLength={180} name="title" defaultValue={editing?.title ?? ""}/></label><label>Post text<textarea name="body" defaultValue={editing?.body ?? ""} rows={8} maxLength={50000}/></label>{editing && <p>Editing <strong>{editing.title}</strong>. Choose files to replace the image gallery, or leave the file picker empty to keep it.</p>}{editing?.hasImage===1 && <label><input type="checkbox" name="removeImages"/> Remove existing images</label>}<label>Images (up to 12, 2 MB each, 3 MB total)<input type="file" accept="image/png,image/jpeg,image/webp,image/gif" name="images" multiple/></label><label>Reference links or YouTube videos (one URL per line)<textarea name="links" defaultValue={(editing?.links ?? (editing?.link?[editing.link]:[])).join("\n")} rows={3} placeholder="https://"/></label></>:<div><label htmlFor="admin-password">Password</label><div className="password-row"><input id="admin-password" type={visible?'text':'password'} name="password" required autoComplete="current-password"/><button type="button" aria-label={visible?'Hide password':'Show password'} onClick={()=>setVisible(!visible)}>{visible?<EyeOff size={20}/>:<Eye size={20}/>}</button></div></div>}
    <button disabled={busy}>{busy?'Please wait…':signed?(editing?'Save changes':'Publish post'):'Sign in'}</button>{editing && <button type="button" disabled={busy} onClick={()=>{setEditing(null);setMessage('')}}>Cancel edit</button>}</form>
    <p role="status">{message}</p>{signed && <button disabled={busy} onClick={async()=>{try{await api('logout',{});setEditing(null);setPosts(null);setSigned(false);setMessage('')}catch(e){setMessage(e.message)}}}>Sign out</button>}</main>
}
