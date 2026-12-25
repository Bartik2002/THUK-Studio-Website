import express from 'express'
import {resolve} from 'node:path'
import {studioApi,localStorage} from './api.mjs'
import {readFile} from 'node:fs/promises'
import {blogPage} from './blog-page.mjs'
const app = express()
const storage=localStorage(process.env)
app.use('/api',studioApi({...process.env,NODE_ENV:'production'},storage))
app.get('/blogs/:segment',blogPage(storage,()=>readFile('dist/index.html','utf8')))
app.get('/bartiksaha',(req,res)=>res.sendFile(resolve('dist/bartiksaha.html')))
app.get('/products/rflx365-ai',(req,res)=>res.sendFile(resolve('dist/rflx365.html')))
app.use(express.static('dist'))
app.get('/{*path}',(req,res)=>res.sendFile(resolve('dist/index.html')))
app.listen(Number(process.env.PORT || 4173))
