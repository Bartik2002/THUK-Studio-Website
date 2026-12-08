import { createHash, randomUUID } from 'node:crypto'
import { get, put, list, del } from '@vercel/blob'

const options = {access:'private', addRandomSuffix:false}
async function read(path) {
  const blob = await get(path,{access:'private',useCache:false})
  return blob && new Response(blob.stream).text()
}
const sessionPath = token => 'blog-sessions/'+createHash('sha256').update(token).digest('hex')

export const blogBlobs = {
  sessions: {
    get: async token => token && Number(await read(sessionPath(token))),
    set: (token, expiry) => put(sessionPath(token),String(expiry),options),
    delete: token => token && del(sessionPath(token))
  },
  async post(id) {
    if (!/^[a-f0-9-]{36}$/.test(id)) return null
    return JSON.parse(await read('blogs/posts/'+id+'.json'))
  },
  async listPosts() {
    const posts = []
    let cursor
    do {
      const page = await list({prefix:'blogs/posts/',limit:50,cursor})
      posts.push(...await Promise.all(page.blobs.map(async blob => JSON.parse(await read(blob.pathname)))))
      cursor = page.cursor
    } while (cursor)
    return posts.filter(Boolean).sort((a,b)=>b.created.localeCompare(a.created))
  },
  async image(id,index) {
    const post = await this.post(id)
    if (!post || index >= (post.imageCount ?? post.hasImage)) return null
    return read('blogs/images/'+(post.imageKey || id)+(index?'-'+index:''))
  },
  async update(id,{images,...fields},existing) {
    const post = {...existing,...fields}
    if (images !== undefined) {
      post.imageKey = randomUUID()
      post.imageCount = images.length
      post.hasImage = Number(images.length>0)
      for (const [i,image] of images.entries()) {
        await put('blogs/images/'+post.imageKey+(i?'-'+i:''),image,options)
      }
    }
    await put('blogs/posts/'+id+'.json',JSON.stringify(post),{...options,allowOverwrite:true})
  },
  async save({images,...post}) {
    const id = randomUUID()
    const uploaded = []
    try {
      for (const [index,image] of images.entries()) {
        const blob = await put('blogs/images/'+id+(index?'-'+index:''),image,options)
        uploaded.push(blob.url)
      }
      await put('blogs/posts/'+id+'.json',JSON.stringify({...post,id,imageCount:images.length,hasImage:Number(images.length>0)}),options)
    } catch (error) {
      if (uploaded.length) await del(uploaded).catch(()=>{})
      throw error
    }
    return id
  }
}
