import { createHash } from 'node:crypto';
import { BlobError, put } from '@vercel/blob';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).end();
  }
  if (req.headers['sec-fetch-site'] === 'cross-site' ||
    (req.headers.origin && !['https://www.thuk.studio','https://thuk.studio', 'https://' + req.headers.host].includes(req.headers.origin))) {
    return res.status(403).end();
  }
  const type = (req.headers['content-type'] || '').split(';')[0];
  if (!['application/json','application/x-www-form-urlencoded'].includes(type)) return res.status(415).end();
  if (Number(req.headers['content-length']) > 12000) return res.status(413).end();
  let input = req.body;
  if (typeof input === 'string') {
    try { input = type === 'application/json' ? JSON.parse(input) : Object.fromEntries(new URLSearchParams(input)); }
    catch { return res.status(422).end(); }
  }
  const accepted = () => type === 'application/json' ? res.status(200).json({received:true}) : res.redirect(303,'/crt.os?requested=1#apply');
  if (input?.website) return accepted();
  const name = typeof input?.name === 'string' ? input.name.trim() : '';
  const email = typeof input?.email === 'string' ? input.email.trim().toLowerCase() : '';
  const reason = input?.reason ?? '';
  if (!name || name.length > 100 || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || typeof reason !== 'string' || reason.length > 1500) return res.status(422).end();
  const id = createHash('sha256').update(email).digest('hex');
  try {
    await put('applications/' + id + '.json', JSON.stringify({name,email,reason:reason.trim(),appliedAt:new Date().toISOString()}), {access:'private',addRandomSuffix:false,allowOverwrite:false,contentType:'application/json'});
  } catch (err) {
    if (!(err instanceof BlobError && /already exists/i.test(err.message))) return res.status(503).json({received:false});
  }
  return accepted();
}
