const http=require('node:http'),fs=require('node:fs'),path=require('node:path')
// No Railway (PORT definida) serve só a galeria; envio e /admin ficam restritos ao uso local
const production=Boolean(process.env.PORT)
const port=Number(process.env.PORT)||4317
const host='127.0.0.1:'+port
const types={html:'text/html; charset=utf-8',css:'text/css',js:'text/javascript',png:'image/png',woff2:'font/woff2'}
let busy=false
http.createServer(async(req,res)=>{
 res.setHeader('X-Frame-Options','DENY')
 res.setHeader('X-Content-Type-Options','nosniff')
 function reply(code,text){res.writeHead(code);res.end(text)}
 if(!production&&req.headers.host!==host)return reply(403)
 if(req.method==='POST'&&req.url==='/upload'){
  if(production)return reply(404)
  const {add}=require('./album.cjs')
  if(req.headers.origin!=='http://'+host||!req.headers['x-photo'])return reply(403)
  if(busy)return reply(409,'Outro envio está em curso')
  busy=true
  try{
   let length=0
   const buffers=[]
   for await(const part of req){
    length+=part.length
    if(length>35000000)return reply(413,'Máximo de 35 MB')
    buffers.push(part)
   }
   const name=decodeURIComponent(req.headers['x-photo'])
   const added=await add(name,Buffer.concat(buffers))
   reply(200,added?'Adicionada':'Já existe')
  }catch{reply(400,'Falha no envio. Verifique o arquivo.')}
  finally{busy=false}
  return
 }
 if(req.method!=='GET')return reply(405)
 let file=req.url.split('?')[0]
 if(file==='/')file='/index.html'
 if(!/^\/(index\.html|gallery\.js|style\.css|album\.bin|assets\/[\w.-]+|photos\/[a-f0-9-]+\.(src|thumb|jpg))$/.test(file)&&(production||file!=='/admin'))return reply(404)
 const local=file==='/admin'?'admin.html':'site'+file
 if(!fs.existsSync(local)||!fs.statSync(local).isFile())return reply(404)
 res.setHeader('Content-Type',types[path.extname(local).slice(1)]||'application/octet-stream')
 fs.createReadStream(local).pipe(res)
}).listen(port,production?'0.0.0.0':'127.0.0.1',()=>console.log(production?'Galeria na porta '+port:'Galeria http://'+host+' | Envio http://'+host+'/admin'))
