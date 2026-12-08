import {defineConfig,loadEnv} from 'vite'
import express from 'express'
import {studioApi} from './server/api.mjs'
export default defineConfig(({mode})=>{
  const attach = server => {
    const app = express()
    app.use('/api',studioApi({...loadEnv(mode,process.cwd(),''),...process.env}))
    server.middlewares.use(app)
  }
  return {server:{fs:{deny:['.env','.env.*','**/.studio-data/**','**/.git/**','*.{crt,pem}']}},plugins:[{name:'studio-api',configureServer:attach,configurePreviewServer:attach}]}
})
