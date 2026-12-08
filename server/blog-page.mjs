import {blogId,blogPath,articleBlocks} from '../src/blog-format.mjs'
const escape = value => String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))

export function blogPage(storage,loadTemplate) {
  return async function render(req,res) {
    const segment=req.params?.segment ?? req.query.segment
    const post=typeof segment==='string' && await storage.post(blogId(segment))
    if (!post) return res.status(404).send('Post not found.')
    const path=blogPath(post)
    if (segment!==decodeURIComponent(path.split('/').pop())) return res.redirect(308,path)
    const origin='https://www.thuk.studio'
    const url=origin+path
    const title=escape(post.title)
    const description=escape(post.body.trim().replace(/\s+/g,' ').slice(0,180) || post.title)
    const image=origin+((post.imageCount ?? post.hasImage)?'/api/blogs/'+post.id+'/image':'/blog-share.png')
    const head=`<title>${title} | THUK Studio</title>
      <link rel="canonical" href="${url}"><meta name="description" content="${description}">
      <meta property="og:type" content="article"><meta property="og:url" content="${url}">
      <meta property="og:title" content="${title}"><meta property="og:description" content="${description}">
      <meta property="og:image" content="${image}"><meta property="og:image:alt" content="${title}">
      <meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${title}">
      <meta name="twitter:description" content="${description}"><meta name="twitter:image" content="${image}">`
    const body=articleBlocks(post).map(block=>block.src?`<img src="${block.src}" alt="${escape(block.alt)}">`:`<p>${escape(block.text)}</p>`).join('')
    const template=await loadTemplate(req)
    const html=template.replace(/<title>[^<]*<\/title>|<meta (?:name="description"|property="og:(?:title|description)")[^>]*>/g,'')
      .replace('</head>',()=>head+'</head>')
      .replace('<div id="root"></div>',()=>`<div id="root"><main class="journal journal-page section-light"><article><h1>${title}</h1>${body}</article></main></div>`)
    res.setHeader('Content-Type','text/html; charset=utf-8')
    res.status(200).send(html)
  }
}
