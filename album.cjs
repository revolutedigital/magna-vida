const fs = require('node:fs'), crypto = require('node:crypto')
const sharp = require('sharp'), decode = require('heic-decode')
const dir = 'site/photos/'
fs.mkdirSync(dir,{recursive:true})
const password = fs.readFileSync('../Senha da galeria.txt','utf8').trim()
if(password.length<14) throw Error('Use uma senha longa e aleatória')
const key = crypto.pbkdf2Sync(password,'magna-vida-v1',600000,32,'sha256')
function seal(data){
 const iv=crypto.randomBytes(12), c=crypto.createCipheriv('aes-256-gcm',key,iv)
 return Buffer.concat([iv,c.update(data),c.final(),c.getAuthTag()])
}
function open(data){
 const c=crypto.createDecipheriv('aes-256-gcm',key,data.subarray(0,12))
 c.setAuthTag(data.subarray(-16))
 return Buffer.concat([c.update(data.subarray(12,-16)),c.final()])
}
const index='site/album.bin'
const photos=fs.existsSync(index)?JSON.parse(open(fs.readFileSync(index))):[]
function save(){
 photos.sort((a,b)=>a.name.localeCompare(b.name,'pt-BR',{numeric:true}))
 fs.writeFileSync(index+'.tmp',seal(Buffer.from(JSON.stringify(photos))))
 fs.renameSync(index+'.tmp',index)
}
async function add(name,data,persist=true){
 if(!/^[^/\\]+\.(heic|heif|jpe?g|png|webp)$/i.test(name))throw Error('Formato inválido')
 const hash=crypto.createHash('sha256').update(data).digest('hex')
 if(photos.some(p=>p.hash===hash))return false
 let pic
 if(/\.hei[cf]$/i.test(name)){
  const {width,height,data:pixels}=await decode({buffer:data})
  pic=sharp(Buffer.from(pixels),{raw:{width,height,channels:4}})
 }else pic=sharp(data).autoOrient()
 const id=crypto.randomUUID()
 const jpg=await pic.resize(2200,2200,{fit:"inside",withoutEnlargement:true}).flatten({background:'#fff'}).jpeg({quality:87}).toBuffer()
 const thumb=await sharp(jpg).resize(520,620,{fit:'inside',withoutEnlargement:true}).webp({quality:82}).toBuffer()
 for(const [suffix,bytes] of Object.entries({src:data,jpg,thumb}))fs.writeFileSync(dir+id+'.'+suffix,seal(bytes))
 photos.push({name,id,hash,size:data.length})
 if(persist)save()
 return true
}
module.exports={add,photos,open,save,seal}
if(require.main===module){
 const jobs=fs.readdirSync(process.argv[2]).filter(n=>/\.(heic|heif|jpe?g|png|webp)$/i.test(n))
 async function worker(){
  while(jobs.length){
   const n=jobs.shift()
   try{await add(n,fs.readFileSync(require('path').join(process.argv[2],n)))}
   catch(e){console.error(n,e.message);process.exitCode=1}
  }
 }
 Promise.all(Array.from({length:4},worker)).then(()=>console.log(photos.length))
}


