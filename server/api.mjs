import express from 'express'
import { DatabaseSync } from 'node:sqlite'
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'
import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { socialFeed } from './social.mjs'

export function studioApi(env) {
  const directory = resolve(env.STUDIO_DATA_DIR || '.studio-data')
  mkdirSync(directory, { recursive: true, mode: 0o700 })
  const db = new DatabaseSync(resolve(directory, 'studio.sqlite'))
  db.exec('CREATE TABLE IF NOT EXISTS posts (id INTEGER PRIMARY KEY, title TEXT, body TEXT, image TEXT, link TEXT, created TEXT)')
  const app = express.Router()
  const sessions = new Map()
  const failures = new Map()
  const digest = value => createHash('sha256').update(value).digest()
  const session = req => /(?:^|; )studio_session=([a-f0-9]{64})(?:;|$)/.exec(req.headers.cookie || '')?.[1]
  app.use((req,res,next) => {
    res.set('Cache-Control','no-store')
    if (req.method !== 'GET' && (!req.is('application/json') || (req.headers.origin && new URL(req.headers.origin).host !== req.headers.host))) return res.sendStatus(403)
    next()
  })
  app.use(express.json({limit:'3mb'}))
  app.get('/session', (req,res) => res.json({signedIn:sessions.get(session(req)) > Date.now()}))
  app.post('/login', (req,res) => {
    const now = Date.now()
    for (const [key,item] of failures) if (item.until <= now) failures.delete(key)
    for (const [key,expiry] of sessions) if (expiry <= now) sessions.delete(key)
    const ip = req.socket.remoteAddress
    const attempt = failures.get(ip) || {count:0,until:now+600000}
    if (attempt.count >= 10) return res.sendStatus(429)
    if (!env.ADMIN_PASSWORD) return res.sendStatus(503)
    if (!timingSafeEqual(digest(String(req.body?.password)),digest(env.ADMIN_PASSWORD))) {
      attempt.count++; failures.set(ip,attempt); return res.sendStatus(401)
    }
    failures.delete(ip)
    const token = randomBytes(32).toString('hex')
    sessions.set(token,now+28800000)
    res.cookie('studio_session',token,{httpOnly:true,sameSite:'strict',secure:env.NODE_ENV==='production',maxAge:28800000,path:'/api'}).json({ok:true})
  })
  app.post('/logout',(req,res) => {sessions.delete(session(req)); res.clearCookie('studio_session',{path:'/api'}).json({ok:true})})
  app.get('/blogs',(req,res) => res.json(db.prepare('SELECT id,title,body,link,created,CASE WHEN image != \'\' THEN 1 ELSE 0 END AS hasImage FROM posts ORDER BY id DESC').all()))
  app.get('/blogs/:id/image',(req,res) => {
    const image = db.prepare('SELECT image FROM posts WHERE id=?').get(req.params.id)?.image
    if (!image) return res.sendStatus(404)
    const [prefix,data] = image.split(',')
    res.set('X-Content-Type-Options','nosniff').type(prefix.slice(5,-7)).send(Buffer.from(data,'base64'))
  })
  app.post('/blogs',(req,res) => {
    if (!(sessions.get(session(req)) > Date.now())) return res.sendStatus(401)
    const {title,body,image='',link=''} = req.body || {}
    if (typeof title!=='string'||!title.trim()||title.length>180||typeof body!=='string'||body.length>50000||typeof link!=='string'||(link && !/^https?:\/\//i.test(link))||link.length>2048||typeof image!=='string'||(image && !/^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/]+=*$/.test(image))) return res.sendStatus(400)
    const created = new Date().toISOString()
    const result = db.prepare('INSERT INTO posts(title,body,image,link,created) VALUES(?,?,?,?,?)').run(title.trim(),body,image,link,created)
    res.status(201).json({id:Number(result.lastInsertRowid)})
  })
  app.get('/social',async(req,res) => res.json(await socialFeed(env)))
  app.use((err,req,res,next) => res.status(err.status || 500).json({error:'Request failed'}))
  return app
}
