import {defineConfig,loadEnv} from 'vite'
import {resolve} from 'node:path'
import express from 'express'
import {studioApi} from './server/api.mjs'
export default defineConfig(({mode})=>{
  const attach = server => {
    const app = express()
    app.use('/api',studioApi({...loadEnv(mode,process.cwd(),''),...process.env}))
    server.middlewares.use((req, res, next) => {
      req.url = req.url?.replace(/^\/bartiksaha\/?(?=\?|$)/, '/bartiksaha.html')
      next()
    })
    server.middlewares.use(app)
  }
  return {
    build: { rolldownOptions: { input: ['index.html', 'bartiksaha.html'].map(file => resolve(import.meta.dirname, file)) } },
    server:{fs:{deny:['.env','.env.*','**/.studio-data/**','**/.git/**','*.{crt,pem}']}},
    plugins:[{name:'studio-api',configureServer:attach,configurePreviewServer:attach}],
  }
})
