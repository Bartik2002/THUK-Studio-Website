import express from 'express'
import { createRequire } from 'node:module'
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'
import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'

export function localStorage(env) {
  const { DatabaseSync } = createRequire(import.meta.url)('node:sqlite')
  const directory = resolve(env.STUDIO_DATA_DIR || '.studio-data')
  mkdirSync(directory, { recursive: true, mode: 0o700 })
  const db = new DatabaseSync(resolve(directory, 'studio.sqlite'))
  db.exec('CREATE TABLE IF NOT EXISTS posts (id INTEGER PRIMARY KEY, title TEXT, body TEXT, image TEXT, link TEXT, created TEXT)')
  if (!db.prepare('PRAGMA table_info(posts)').all().some(column=>column.name==='reference_urls')) {
    db.exec('ALTER TABLE posts ADD COLUMN reference_urls TEXT')
  }
  const columns = "id,title,body,link,reference_urls,created,CASE WHEN image != '' THEN 1 ELSE 0 END AS hasImage, CASE WHEN json_valid(image) THEN json_array_length(image) WHEN image != '' THEN 1 ELSE 0 END AS imageCount"
  function decode(row) {
    if (!row) return null
    const {reference_urls,...post}=row
    return {...post,links:reference_urls?JSON.parse(reference_urls):post.link?[post.link]:[]}
  }
  return {
    listPosts: () => db.prepare('SELECT '+columns+' FROM posts ORDER BY id DESC').all().map(decode),
    post: id => decode(db.prepare('SELECT '+columns+' FROM posts WHERE id=?').get(id)),
    image: (id,index) => {
      const value = db.prepare('SELECT image FROM posts WHERE id=?').get(id)?.image
      return value?.startsWith('[') ? JSON.parse(value)[index] : index===0 && value
    },
    save: post => Number(db.prepare('INSERT INTO posts(title,body,image,link,created,reference_urls) VALUES(?,?,?,?,?,?)').run(post.title,post.body,post.images.length ? JSON.stringify(post.images) : '',post.link,post.created,JSON.stringify(post.links)).lastInsertRowid),
    sessions: new Map(),
    update(id,post) {
      const image = post.images === undefined ? null : post.images.length ? JSON.stringify(post.images) : ''
      db.prepare('UPDATE posts SET title=?,body=?,link=?,reference_urls=?,image=COALESCE(?,image) WHERE id=?')
        .run(post.title,post.body,post.link,JSON.stringify(post.links),image,id)
    }
  }
}
export function studioApi(env, storage = localStorage(env)) {
  const app = express.Router()
  const sessions = storage.sessions
  const failures = new Map()
  const digest = value => createHash('sha256').update(value).digest()
  const session = req => /(?:^|; )studio_session=([a-f0-9]{64})(?:;|$)/.exec(req.headers.cookie || '')?.[1]
  app.use((req,res,next) => {
    res.set('Cache-Control','no-store')
    if (req.method !== 'GET' && (!req.is('application/json') || (req.headers.origin && new URL(req.headers.origin).host !== req.headers.host))) return res.sendStatus(403)
    next()
  })
  app.use(express.json({limit:'4.2mb'}))
  app.get('/session', async (req,res) => res.json({signedIn:await sessions.get(session(req)) > Date.now()}))
  app.post('/login', async (req,res) => {
    const now = Date.now()
    for (const [key,item] of failures) if (item.until <= now) failures.delete(key)
    if (sessions instanceof Map) for (const [key,expiry] of sessions) if (expiry <= now) sessions.delete(key)
    const ip = req.socket.remoteAddress
    const attempt = failures.get(ip) || {count:0,until:now+600000}
    if (attempt.count >= 10) return res.sendStatus(429)
    if (!env.ADMIN_PASSWORD) return res.sendStatus(503)
    if (!timingSafeEqual(digest(String(req.body?.password)),digest(env.ADMIN_PASSWORD))) {
      attempt.count++; failures.set(ip,attempt); return res.sendStatus(401)
    }
    failures.delete(ip)
    const token = randomBytes(32).toString('hex')
    await sessions.set(token,now+28800000)
    res.cookie('studio_session',token,{httpOnly:true,sameSite:'strict',secure:env.NODE_ENV==='production',maxAge:28800000,path:'/api'}).json({ok:true})
  })
  app.post('/logout',async(req,res) => {await sessions.delete(session(req)); res.clearCookie('studio_session',{path:'/api'}).json({ok:true})})
  app.get('/blogs',async(req,res) => res.json(await storage.listPosts()))
  app.get('/blogs/:id',async(req,res)=>{
    const post = await storage.post(req.params.id)
    return post ? res.json(post) : res.sendStatus(404)
  })
  app.get(['/blogs/:id/image','/blogs/:id/image/:index'],async(req,res) => {
    const index = Number(req.params.index ?? 0)
    if (!Number.isInteger(index) || index<0 || index>=12) return res.sendStatus(404)
    const image = await storage.image(req.params.id,index)
    if (!image) return res.sendStatus(404)
    const [prefix,data] = image.split(',')
    res.set('X-Content-Type-Options','nosniff').type(prefix.slice(5,-7)).send(Buffer.from(data,'base64'))
  })
  app.post(['/blogs','/blogs/:id'],async(req,res) => {
    if (!(await sessions.get(session(req)) > Date.now())) return res.sendStatus(401)
    const {title,body,image='',link=''} = req.body || {}
    const links = req.body?.links ?? (link ? [link] : [])
    if (!Array.isArray(links) || links.some(value => {
      if (typeof value !== 'string' || value.length>2048) return true
      try { return !['https:','http:'].includes(new URL(value).protocol) } catch { return true }
    })) return res.sendStatus(400)
    const images = req.body?.images ?? (image ? [image] : [])
    if (!Array.isArray(images) || images.length>12) return res.sendStatus(400)
    let bytes = 0
    for (const item of images) {
      if (typeof item!=='string' || !/^data:image\/(?:png|jpeg|webp|gif);base64,[A-Za-z0-9+/]+=*$/.test(item)) return res.sendStatus(400)
      const size = Buffer.byteLength(item.slice(item.indexOf(',')+1),'base64')
      bytes += size
      if (size>2*1024*1024 || bytes>3*1024*1024) return res.sendStatus(413)
    }
    if (typeof title!=='string'||!title.trim()||title.length>180||typeof body!=='string'||body.length>50000||typeof link!=='string'||(link && !/^https?:\/\//i.test(link))||link.length>2048||typeof image!=='string'||(image && !/^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/]+=*$/.test(image))) return res.sendStatus(400)
    const created = new Date().toISOString()
    const fields = {title:title.trim(),body,links,link:links[0] || ''}
    if (req.params.id) {
      const existing = await storage.post(req.params.id)
      if (!existing) return res.sendStatus(404)
      await storage.update(req.params.id,{...fields,images:req.body.images === undefined ? undefined : images},existing)
      return res.json({id:existing.id})
    }
    const id = await storage.save({...fields,images,created})
    res.status(201).json({id})
  })
  app.use((err,req,res,next) => res.status(err.status || 500).json({error:'Request failed'}))
  return app
}
