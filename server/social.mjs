let cached, expires = 0, pending
async function read(url,headers) {
  const response = await fetch(url,{headers,signal:AbortSignal.timeout(10000)})
  if (!response.ok) throw Error('Feed unavailable')
  return response.json()
}
async function instagram(env) {
  if (!env.INSTAGRAM_TOKEN) return null
  let url = 'https://graph.instagram.com/me/media?fields=id,caption,media_type,media_url,thumbnail_url,permalink,timestamp&limit=100'
  const items = []
  while (url) {
    if (new URL(url).origin !== 'https://graph.instagram.com') throw Error('Invalid feed')
    const page = await read(url,{Authorization:'Bearer '+env.INSTAGRAM_TOKEN})
    items.push(...page.data.map(post=>({text:post.caption,url:post.permalink,image:post.thumbnail_url || post.media_url,video:post.media_type==='VIDEO'?post.media_url:null})))
    url = page.paging?.next
  }
  return items
}
async function linkedin(env) {
  if (!env.LINKEDIN_TOKEN || !env.LINKEDIN_ORG_ID) return null
  const items = []
  for (let start=0;;start+=100) {
    const params = new URLSearchParams({q:'author',author:'urn:li:organization:'+env.LINKEDIN_ORG_ID,count:'100',start:String(start)})
    const page = await read('https://api.linkedin.com/rest/posts?'+params,{Authorization:'Bearer '+env.LINKEDIN_TOKEN,'LinkedIn-Version':env.LINKEDIN_VERSION || '202606','X-Restli-Protocol-Version':'2.0.0'})
    items.push(...page.elements.filter(p=>p.lifecycleState==='PUBLISHED' && p.visibility==='PUBLIC').map(p=>({text:p.commentary,url:'https://www.linkedin.com/feed/update/'+p.id+'/'})))
    if (!page.paging?.links?.some(link=>link.rel==='next')) return items
  }
}
export async function socialFeed(env) {
  if (Date.now()<expires) return cached
  pending ??= Promise.allSettled([instagram(env),linkedin(env)]).then(results=>{
    cached = Object.fromEntries(results.map((result,i)=>[['Instagram','LinkedIn'][i],result.value ?? null]))
    expires=Date.now()+300000
    return cached
  }).finally(()=>{pending=null})
  return pending
}
