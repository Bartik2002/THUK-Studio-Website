import React,{useState,useEffect} from 'react'
import {Link} from 'react-router-dom'
import {Eye, EyeOff} from 'lucide-react'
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
  return <section className="journal section-light"><div className="journal-heading"><h2>Blogs</h2></div>
    {error || (!posts?'Loading posts…':!posts.length?'The studio’s first post is on its way.':'')}
    {posts?.map(post=><article key={post.id}><small>{new Date(post.created).toLocaleDateString()}</small><h3>{post.title}</h3>
      <div className="blog-gallery">{Array.from({length:post.imageCount ?? post.hasImage},(_,index)=>
        <img key={index} loading="lazy" alt={post.title+' — image '+(index+1)} src={'/api/blogs/'+post.id+'/image'+(index?'/'+index:'')}/>
      )}</div>
      <p>{post.body}</p>{youtube(post.link) && <iframe loading="lazy" title={post.title} allowFullScreen src={'https://www.youtube-nocookie.com/embed/'+youtube(post.link)}/>}
      {post.link && <a href={post.link} target="_blank" rel="noreferrer">{post.link} ↗</a>}</article>)}</section>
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
  const [signed,setSigned]=useState(false),[message,setMessage]=useState(''),[busy,setBusy]=useState(false)
  useEffect(()=>{api('session').then(data=>setSigned(data.signedIn)).catch(e=>setMessage(e.message))},[])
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
        await api('blogs',{title:data.get('title'),body:data.get('body'),link:data.get('link'),images})
        form.reset();setMessage('Published. Your post is now in Blogs.')
      }
    }catch(e){setMessage(e.message)}finally{setBusy(false)}
  }
  return <main className="journal journal-page section-light"><div className="journal-heading"><h2>{signed?'Write a blog':'Admin sign in'}</h2><Link to="/blogs">View blogs ↗</Link></div>
    <form key={String(signed)} onSubmit={submit}>{signed?<><label>Title<input required maxLength={180} name="title"/></label><label>Post text<textarea name="body" rows={8} maxLength={50000}/></label><label>Images (up to 12, 2 MB each, 3 MB total)<input type="file" accept="image/png,image/jpeg,image/webp,image/gif" name="images" multiple/></label><label>Link or YouTube video<input type="url" name="link" placeholder="https://"/></label></>:<div><label htmlFor="admin-password">Password</label><div className="password-row"><input id="admin-password" type={visible?'text':'password'} name="password" required autoComplete="current-password"/><button type="button" aria-label={visible?'Hide password':'Show password'} onClick={()=>setVisible(!visible)}>{visible?<EyeOff size={20}/>:<Eye size={20}/>}</button></div></div>}
    <button disabled={busy}>{busy?'Please wait…':signed?'Publish post':'Sign in'}</button></form>
    <p role="status">{message}</p>{signed && <button onClick={async()=>{try{await api('logout',{});setSigned(false);setMessage('')}catch(e){setMessage(e.message)}}}>Sign out</button>}</main>
}
