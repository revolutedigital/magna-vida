const {photos,open}=require('./album.cjs')
const fs=require('node:fs'),crypto=require('node:crypto'),assert=require('node:assert/strict')
const sharp=require('sharp')
async function check(){
 const names=new Set()
 for(const p of photos){
  const read=ext=>open(fs.readFileSync('site/photos/'+p.id+'.'+ext))
  const data=read('src')
  assert.equal(crypto.createHash('sha256').update(data).digest('hex'),p.hash)
  assert.equal(data.length,p.size)
  if(process.argv[2])assert(data.equals(fs.readFileSync(require('path').join(process.argv[2],p.name))))
  assert.equal((await sharp(read('jpg')).metadata()).format,'jpeg')
  assert.equal((await sharp(read('thumb')).metadata()).format,'webp')
  names.add(p.id)
 }
 assert.equal(names.size,photos.length)
 assert.equal(fs.readdirSync('site/photos').length,photos.length*3)
 console.log(photos.length,'fotos verificadas')
}
check()
