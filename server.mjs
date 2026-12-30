import {createServer} from 'node:http'
import {readFile,stat} from 'node:fs/promises'
import {resolve,dirname,extname,sep} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {createStore} from './store.mjs'
import {InputError,MissingError,ConflictError,toCsv} from './domain.mjs'
const root=dirname(fileURLToPath(import.meta.url))
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png'}
const json=(res,status,data)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(data))}
async function body(req){
  if(!/^application\/json(?:\s*;|$)/i.test(req.headers['content-type']||''))throw new InputError('Content-Type must be application/json.')
  let n=0;const parts=[]
  for await(const b of req){n+=b.length;if(n>20000)throw new InputError('Request too large.');parts.push(b)}
  try{return JSON.parse(Buffer.concat(parts).toString('utf8'))}catch{throw new InputError('Invalid JSON.')}
}
export function createApp(store,dist=resolve(root,'dist')){
  return createServer(async(req,res)=>{
    res.setHeader('X-Content-Type-Options','nosniff')
    res.setHeader('Referrer-Policy','no-referrer')
    try {
      const url=new URL(req.url,'http://localhost'),path=url.pathname,method=req.method
      const params=Object.fromEntries(url.searchParams)
      if(path==='/api/applications'&&method==='GET')return json(res,200,store.list(params))
      if(path==='/api/applications'&&method==='POST')return json(res,201,store.add(await body(req)))
      if(path==='/api/summary'&&method==='GET')return json(res,200,store.summary(params.asOf))
      if(path==='/api/export.csv'&&method==='GET'){
        const csv=toCsv(store.list(params))
        res.writeHead(200,{'Content-Type':'text/csv; charset=utf-8','Content-Disposition':'attachment; filename="career-pipeline.csv"','Cache-Control':'no-store'})
        return res.end(csv)
      }
      const m=path.match(/^\/api\/applications\/(\d+)(?:\/(stage|history))?$/)
      if(m){
        const id=Number(m[1])
        if(m[2]==='history'&&method==='GET')return json(res,200,store.history(id))
        if(m[2]==='stage'&&method==='PATCH'){const v=await body(req);return json(res,200,store.changeStage(id,v?.stage,v?.asOf))}
        if(!m[2]&&method==='GET')return json(res,200,store.get(id))
        if(!m[2]&&method==='PUT')return json(res,200,store.update(id,await body(req)))
        if(!m[2]&&method==='DELETE'){store.remove(id);res.writeHead(204);return res.end()}
        return json(res,405,{error:'Method not allowed.'})
      }
      if(path.startsWith('/api/'))return json(res,404,{error:'Endpoint not found.'})
      if(!['GET','HEAD'].includes(method))return json(res,405,{error:'Method not allowed.'})
      const f=resolve(dist,'.'+decodeURIComponent(path==='/'?'/index.html':path))
      if(!f.startsWith(dist+sep))return json(res,403,{error:'Forbidden.'})
      try{if(!(await stat(f)).isFile())throw Error();const data=await readFile(f);res.writeHead(200,{'Content-Type':types[extname(f)]||'application/octet-stream'});res.end(method==='HEAD'?undefined:data)}
      catch{return json(res,404,{error:'Build the frontend with npm run build.'})}
    }catch(err){
      if(err instanceof InputError||err instanceof URIError)return json(res,400,{error:err.message})
      if(err instanceof MissingError)return json(res,404,{error:err.message})
      if(err instanceof ConflictError)return json(res,409,{error:err.message})
      console.error(err);return json(res,500,{error:'Unexpected server error.'})
    }
  })
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
  const store=createStore(process.env.DB_PATH||resolve(root,'careerpipeline.sqlite'),{seed:process.env.DEMO_DATA!=='false'})
  const server=createApp(store)
  const port=Number(process.env.PORT||8080)
  server.listen(port,'127.0.0.1',()=>console.log('CareerPipeline: http://127.0.0.1:'+port))
  const stop=()=>server.close(()=>{store.close();process.exit(0)})
  process.on('SIGINT',stop);process.on('SIGTERM',stop)
}
