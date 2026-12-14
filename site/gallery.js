const $ = id => document.getElementById(id)
const encoder = new TextEncoder()
let access, key, photos, visible, current, onlyFavorites=false, version=0
const favorites = new Set(JSON.parse(localStorage.getItem('magna-favs') || '[]'))
const urls = new Map()
for(let i=0;i<115;i++){
 const star=document.createElement('i'), x=Math.random()*100, y=Math.random()*92
 if(x>18&&x<82&&y>12&&y<80)continue
 star.textContent=i%5?'·':'✦'
 star.style.cssText='left:'+x+'%;top:'+y+'%;font-size:'+(8+Math.random()*22)+'px;opacity:'+(0.25+Math.random()*.75)
 document.querySelector('.stars').append(star)
}
async function read(path){
 const res=await fetch(path,{cache:path==='album.bin'?'no-store':'default'})
 if(!res.ok)throw Error('Arquivo indisponível')
 const bytes=new Uint8Array(await res.arrayBuffer())
 return crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.slice(0,12)},key,bytes.slice(12))
}
async function source(p,kind){
 const data=await read('photos/'+p.id+'.'+kind)
 return URL.createObjectURL(new Blob([data],{type:kind==='jpg'?'image/jpeg':kind==='thumb'?'image/webp':'application/octet-stream'}))
}
$('login').onsubmit=async e=>{
 e.preventDefault()
 const submit=e.target.querySelector('.primary')
 submit.disabled=true
 $('error').textContent=''
 try{
  const material=await crypto.subtle.importKey('raw',encoder.encode($('password').value.trim()),'PBKDF2',false,['deriveKey'])
  key=await crypto.subtle.deriveKey({name:'PBKDF2',salt:encoder.encode('magna-vida-v1'),iterations:600000,hash:'SHA-256'},material,{name:'AES-GCM',length:256},false,['decrypt'])
  access=$("password").value.trim()
  photos=JSON.parse(new TextDecoder().decode(await read('album.bin')))
  $('password').value=''
  $('gate').hidden=true
  $('gallery').hidden=$('menu').hidden=false
  render()
 }catch(err){$('error').textContent=err.name==='OperationError'?'Senha incorreta. Tente novamente.':'Não foi possível abrir a galeria. Use HTTPS ou localhost.'}
 finally{submit.disabled=false}
}
$('eye').onclick=()=>{
 const show=$('password').type==='password'
 $('password').type=show?'text':'password'
 $('eye').setAttribute('aria-label',show?'Ocultar senha':'Mostrar senha')
}
$('exit').onclick=()=>location.replace(location.pathname+"?sair")
const lazy=new IntersectionObserver(entries=>{
 for(const {target,isIntersecting} of entries){
  if(!isIntersecting)continue
  lazy.unobserve(target)
  const id=target.dataset.id
  if(!urls.has(id))urls.set(id,source({id},'thumb'))
  urls.get(id).then(url=>target.src=url).catch(()=>{urls.delete(id);target.alt='Prévia indisponível'})
 }
},{rootMargin:'450px'})
function mark(btn,p){
 const active=favorites.has(p.id)
 btn.classList.toggle('active',active)
 btn.setAttribute('aria-pressed',active)
 btn.textContent=active?'♥':'♡'
}
function toggle(p){
 if(favorites.has(p.id))favorites.delete(p.id)
 else favorites.add(p.id)
 localStorage.setItem('magna-favs',JSON.stringify([...favorites]))
 mark($('heart'),p)
 if(!$('viewer').open)render()
}
function render(){
 lazy.disconnect()
 const q=$('search').value.trim().toLowerCase()
 visible=photos.filter(p=>(!onlyFavorites||favorites.has(p.id))&&p.name.toLowerCase().includes(q))
 $('count').textContent=visible.length+(visible.length===1?' foto':' fotos')
 $('filter').textContent=(onlyFavorites?'♥':'♡')+' Favoritas'+(favorites.size?' ('+favorites.size+')':'')
 $('filter').setAttribute('aria-pressed',onlyFavorites)
 $('empty').hidden=!!visible.length
 $('grid').replaceChildren(...visible.map((p,i)=>{
  const el=document.createElement('article')
  el.innerHTML='<button class="tile"><img alt=""><span></span></button><button class="fav" aria-label="Favoritar"></button>'
  const [tile,fav]=el.children
  tile.lastChild.textContent=p.name
  tile.firstChild.dataset.id=p.id
  lazy.observe(tile.firstChild)
  tile.onclick=()=>show(i)
  fav.onclick=()=>toggle(p)
  mark(fav,p)
  return el
 }))
}
$('filter').onclick=()=>{onlyFavorites=!onlyFavorites;render();scrollTo(0,0)}
$('search').oninput=()=>{render();scrollTo(0,0)}
function clearFull(){
 version++
 URL.revokeObjectURL($('full').src)
 $('full').removeAttribute('src')
}
async function show(i){
 current=(i+visible.length)%visible.length
 const p=visible[current]
 clearFull()
 const token=version
 $('filename').textContent=p.name+' · '+(current+1)+' / '+visible.length
 $('full').alt='Carregando…'
 mark($('heart'),p)
 if(!$('viewer').open)$('viewer').showModal()
 try{
  const url=await source(p,'jpg')
  if(token!==version)return URL.revokeObjectURL(url)
  $('full').alt=p.name
  $('full').src=url
 }catch{if(token===version)$('full').alt='Falha ao abrir a foto.'}
}
$('viewer').onclose=()=>{clearFull();render()}
$('close').onclick=()=>$('viewer').close()
$('prev').onclick=()=>show(current-1)
$('next').onclick=()=>show(current+1)
$('heart').onclick=()=>toggle(visible[current])
$('viewer').onkeydown=e=>{
 if(e.key==='ArrowLeft')show(current-1)
 if(e.key==='ArrowRight')show(current+1)
}
let start
$('full').ontouchstart=e=>start=e.touches[0].clientX
$('full').ontouchend=e=>{
 const dx=e.changedTouches[0].clientX-start
 if(Math.abs(dx)>65)show(current+(dx<0?1:-1))
}
async function download(kind,button){
 const p=visible[current]
 button.disabled=true
 try{
  const a=document.createElement('a')
  a.href=await source(p,kind)
  a.download=kind==='src'?p.name:p.name.replace(/\.[^.]+$/,'.jpg')
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),60000)
 }catch{alert('Falha ao baixar. Tente novamente.')}
 finally{button.disabled=false}
}
$('original').onclick=()=>download('src',$('original'))
$('jpg').onclick=()=>download('jpg',$('jpg'))
if(location.hash.startsWith('#acesso=')){
 $('password').value=location.hash.slice(8)
 $('login').requestSubmit()
}

$('share').onclick=async()=>{
 const url=location.origin+location.pathname+'#acesso='+access
 try{
  await navigator.clipboard.writeText(url)
  $('notice').textContent=location.hostname==='127.0.0.1'?'Link local copiado. Funciona apenas neste computador.':'Link copiado. Quem receber poderá acessar todas as fotos.'
  setTimeout(()=>$('notice').textContent='',4500)
 }catch{prompt('Copie o link de acesso',url)}
}
