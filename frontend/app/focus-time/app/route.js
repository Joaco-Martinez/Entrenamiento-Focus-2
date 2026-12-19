import {createHash,createDecipheriv} from 'node:crypto'
import {gunzipSync} from 'node:zlib'
import payload from './bundle.js'
export const runtime='nodejs'
export const dynamic='force-dynamic'
const path='/focus-time/app'
const headers={'Cache-Control':'private, no-store, max-age=0','X-Robots-Tag':'noindex, nofollow, noarchive','X-Content-Type-Options':'nosniff','Referrer-Policy':'same-origin','Content-Security-Policy':"default-src 'self'; frame-ancestors 'none'; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; img-src 'self' data:; media-src 'self' blob:; form-action 'self'; base-uri 'none'"}
const type={'index.html':'text/html; charset=utf-8','app.js':'text/javascript; charset=utf-8','manifest.json':'application/manifest+json','icon.png':'image/png'}
function open(name,code){
 if(!/^[a-zA-Z0-9_-]{24}$/.test(code||'')||!Object.hasOwn(payload,name))return null
 try{
 const b=Buffer.from(payload[name],'base64')
 const a=createDecipheriv('aes-256-gcm',createHash('sha256').update(code).digest(),b.subarray(0,12))
 a.setAuthTag(b.subarray(-16))
 return gunzipSync(Buffer.concat([a.update(b.subarray(12,-16)),a.final()]))
 }catch{return null}
}
function gate(error=false){
 return new Response(`<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#101215"><title>Acceso privado</title><style>*{box-sizing:border-box}body{background:#101215;color:#faf9f6;font:16px system-ui;margin:0;padding:20px;display:grid;place-items:center;min-height:95svh}form{max-width:375px;width:100%;padding:26px;background:#1d1f23;border-radius:20px}small{color:#eac680;font-weight:700;letter-spacing:.12em}h1{font-size:26px}input,button{font:inherit;padding:14px;border-radius:10px;width:100%;margin-top:12px}input{color:white;background:#101215;border:1px solid #737376}button{background:#edc784;color:#171719;font-weight:bold;border:0}p{color:#ffbbae}</style></head><body><form action="/focus-time/app" method="post"><small>ENTRENAMIENTO FOCUS</small><h1>Acceso privado</h1><label>Clave de prueba<input type="password" name="code" required autocomplete="current-password" autocapitalize="none" spellcheck="false"></label>${error?'<p role="alert">La clave es incorrecta. Volvé a intentarlo.</p>':''}<button>Ingresar</button></form></body></html>`,{status:error?403:200,headers:{...headers,'Content-Type':type['index.html']}})
}
export async function POST(req){
 const origin=req.headers.get('origin')
 if(req.headers.get('sec-fetch-site')==='cross-site'||(origin && !['https://www.entrenamientofocus.com.ar','https://entrenamientofocus.com.ar'].includes(origin)))return gate(true)
 if(!req.headers.get('content-type')?.startsWith('application/x-www-form-urlencoded')||Number(req.headers.get('content-length'))>512)return gate(true)
 const code=new URLSearchParams(await req.text()).get('code')?.trim()
 if(!open('index.html',code))return gate(true)
 return new Response(null,{status:303,headers:{...headers,Location:path,'Set-Cookie':'__Secure-fttest='+code+'; Max-Age=2592000; Path='+path+'; HttpOnly; Secure; SameSite=Lax'}})
}
export async function GET(req){
 const name=new URL(req.url).searchParams.get('asset')||'index.html'
 const code=req.headers.get('cookie')?.match(/(?:^|;\s*)__Secure-fttest=([^;]+)/)?.[1]
 const data=open(name,code)
 if(!data)return name==='index.html'?gate():new Response(null,{status:404,headers})
 return new Response(data,{headers:{...headers,'Content-Type':type[name]||'audio/wav'}})
}
