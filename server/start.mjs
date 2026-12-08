import express from 'express'
import {resolve} from 'node:path'
import {studioApi} from './api.mjs'
const app = express()
app.use('/api',studioApi({...process.env,NODE_ENV:'production'}))
app.use(express.static('dist'))
app.get('/{*path}',(req,res)=>res.sendFile(resolve('dist/index.html')))
app.listen(Number(process.env.PORT || 4173))
