import React,{useState,useEffect,useRef} from 'react'
import {Link} from 'react-router-dom'
import './journal.css'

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
  return <section className="journal section-light"><div className="journal-heading"><h2>Blogs</h2><Link to="/admin">Admin sign in ↗</Link></div>
    {error || (!posts?'Loading posts…':!posts.length?'The studio’s first post is on its way.':'')}
    {posts?.map(post=><article key={post.id}><small>{new Date(post.created).toLocaleDateString()}</small><h3>{post.title}</h3>
      {post.hasImage===1 && <img loading="lazy" alt="" src={'/api/blogs/'+post.id+'/image'}/>}
      <p>{post.body}</p>{youtube(post.link) && <iframe loading="lazy" title={post.title} allowFullScreen src={'https://www.youtube-nocookie.com/embed/'+youtube(post.link)}/>}
      {post.link && <a href={post.link} target="_blank" rel="noreferrer">{post.link} ↗</a>}</article>)}</section>
}
const profiles={Instagram:'https://www.instagram.com/thuk.studio/',LinkedIn:'https://www.linkedin.com/company/thukstudio'}
function Feed({name,items}) {
  const rail=useRef(null)
  function scroll(direction){rail.current.scrollBy({left:direction*(rail.current.firstElementChild.offsetWidth+16),behavior:'smooth'})}
  return <div className="feed"><div className="journal-heading"><h3>{name}</h3><a href={profiles[name]} target="_blank" rel="noreferrer">View profile ↗</a>
    {items?.length>1 && <div><button aria-label={'Previous '+name+' post'} onClick={()=>scroll(-1)}>←</button><button aria-label={'Next '+name+' post'} onClick={()=>scroll(1)}>→</button></div>}</div>
    {items?.length ? <div className="social-rail" ref={rail}>{items.map(item=><article key={item.url}>{item.video?<video controls playsInline preload="none" poster={item.image} src={item.video}/>:item.image && <img loading="lazy" alt="" src={item.image}/>}<p>{item.text}</p><a href={item.url} target="_blank" rel="noreferrer">Open post ↗</a></article>)}</div>:<p>{items===undefined?'Loading posts…':items===null?'See the latest posts on our profile.':'No public posts yet.'}</p>}</div>
}
export function Social(){
  const [feeds,setFeeds]=useState({})
  useEffect(()=>{api('social').then(setFeeds).catch(()=>setFeeds({Instagram:null,LinkedIn:null}))},[])
  return <section className="journal section-dark"><h2>Social</h2>{Object.keys(profiles).map(name=><Feed key={name} name={name} items={feeds[name]}/>)}</section>
}
export function Admin(){
  const [signed,setSigned]=useState(false),[message,setMessage]=useState(''),[busy,setBusy]=useState(false)
  useEffect(()=>{api('session').then(data=>setSigned(data.signedIn)).catch(e=>setMessage(e.message))},[])
  async function submit(event){
    event.preventDefault()
    const form=event.currentTarget,data=new FormData(form)
    setBusy(true);setMessage('')
    try{
      if(!signed){await api('login',{password:data.get('password')});setSigned(true)}
      else {
        const file=data.get('image')
        if(file.size>2*1024*1024) throw Error('Choose an image under 2 MB.')
        const image=file.size?await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(Error('Could not read the image.'));reader.readAsDataURL(file)}):''
        await api('blogs',{title:data.get('title'),body:data.get('body'),link:data.get('link'),image})
        form.reset();setMessage('Published. Your post is now in Blogs.')
      }
    }catch(e){setMessage(e.message)}finally{setBusy(false)}
  }
  return <main className="journal journal-page section-light"><div className="journal-heading"><h2>{signed?'Write a blog':'Admin sign in'}</h2><Link to="/blogs">View blogs ↗</Link></div>
    <form key={String(signed)} onSubmit={submit}>{signed?<><label>Title<input required maxLength={180} name="title"/></label><label>Post text<textarea name="body" rows={8} maxLength={50000}/></label><label>Image (up to 2 MB)<input type="file" accept="image/png,image/jpeg,image/webp,image/gif" name="image"/></label><label>Link or YouTube video<input type="url" name="link" placeholder="https://"/></label></>:<label>Password<input type="password" name="password" required autoComplete="current-password"/></label>}
    <button disabled={busy}>{busy?'Please wait…':signed?'Publish post':'Sign in'}</button></form>
    <p role="status">{message}</p>{signed && <button onClick={async()=>{try{await api('logout',{});setSigned(false);setMessage('')}catch(e){setMessage(e.message)}}}>Sign out</button>}</main>
}
