import {readFile} from 'node:fs/promises'
import {blogPage} from '../server/blog-page.mjs'
import {blogBlobs} from '../server/blog-blobs.mjs'
export default blogPage(blogBlobs,()=>readFile('dist/index.html','utf8'))
