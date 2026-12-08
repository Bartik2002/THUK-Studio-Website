export function blogPath(post) {
  const slug = post.title.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').slice(0,90).replace(/^-+|-+$/g,'')
  return '/blogs/'+encodeURIComponent(slug || 'post')+'--'+post.id
}

export function blogId(segment) {
  return segment.split('--').pop()
}

export function articleBlocks(post) {
  let paragraphs = post.body.trim().split(/\n+/).filter(Boolean)
  const count = post.imageCount ?? post.hasImage ?? 0
  if (paragraphs.length===1 && count>2) {
    paragraphs = paragraphs[0].split(/(?<=[.!?।])\s+(?=\S)/u)
  }
  const blocks = []
  let image = 0
  for (let i=0;i<=paragraphs.length;i++) {
    while (image<count && (count===1 ? 0 : Math.round(image*paragraphs.length/(count-1)))===i) {
      blocks.push({src:'/api/blogs/'+post.id+'/image'+(image?'/'+image:''),alt:post.title+' — image '+(image+1)})
      image++
    }
    if (i<paragraphs.length) blocks.push({text:paragraphs[i]})
  }
  return blocks
}
