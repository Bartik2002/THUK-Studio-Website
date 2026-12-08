import express from 'express'
import { studioApi } from '../server/api.mjs'
import { blogBlobs } from '../server/blog-blobs.mjs'

const app = express()
app.use(studioApi({...process.env,NODE_ENV:'production'},blogBlobs))
export default function handler(req,res) {
  const url = new URL(req.url,'http://localhost')
  req.url = '/'+(url.searchParams.get('route') || url.pathname.replace(/^\/api\//,''))
  return app(req,res)
}
