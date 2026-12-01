"use strict";
const $ = id => document.getElementById(id);
const formats = [
  {name:"Kapak", w:1600, h:900, ratio:"16∶9"},
  {name:"Kare", w:1080, h:1080, ratio:"1∶1"},
  {name:"Hikâye", w:1080, h:1920, ratio:"9∶16"},
  {name:"Portre", w:1080, h:1350, ratio:"4∶5"}
];
const defaults = {x:50, y:50, zoom:100, light:100, contrast:100, saturation:100};
const samples = [
  {name:"Ay yürüyüşü", src:"assets/as11-40-5903.jpg"},
  {name:"Dünya doğuşu", src:"assets/as08-14-2383.jpg"},
  {name:"Toros", src:"toros.jpg"}
];
let photos = [], index = 0, format = 0, database, saveTimer, drag, editStart;
const active = () => photos[index];
const settings = () => active().edits[format];
const clone = value => structuredClone(value);
const clamp = (n,min,max) => Math.min(max, Math.max(min,n));
const back = [], forward = [];
const previews = [], controls = {};
function notice(message) { $("notice").textContent = message; }
async function prepare(record) {
  const img = new Image();
  img.src = record.blob ? URL.createObjectURL(record.blob) : record.src;
  try { await img.decode(); } catch(error) {
    if(record.blob) URL.revokeObjectURL(img.src);
    throw error;
  }
  return {...record, img, edits:record.edits || formats.map(()=>({...defaults}))};
}
function saveSession() {
  if(!database) return;
  const records = photos.map(({img,...record})=>record);
  const tx = database.transaction("desk","readwrite");
  tx.objectStore("desk").put({records,index,format},"current");
  tx.oncomplete = () => $("session").textContent = "Bu cihazda kayıtlı";
  tx.onabort = () => $("session").textContent = "Oturum kaydedilemedi";
}
function changed() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(saveSession,160);
}
document.addEventListener("visibilitychange",()=>{if(document.hidden && active()) saveSession()});
async function restore() {
  const request = indexedDB.open("kadraj-studio",1);
  request.onupgradeneeded = () => request.result.createObjectStore("desk");
  database = await new Promise((res,rej)=>{request.onsuccess=()=>res(request.result);request.onerror=()=>rej(request.error)});
  const read = database.transaction("desk").objectStore("desk").get("current");
  return new Promise((res,rej)=>{read.onsuccess=()=>res(read.result);read.onerror=()=>rej(read.error)});
}
function rect(photo, f, edit) {
  const w = photo.img.naturalWidth, h = photo.img.naturalHeight;
  const scale = Math.max(f.w/w,f.h/h) * edit.zoom/100;
  const width = Math.min(w,f.w/scale), height = Math.min(h,f.h/scale);
  return {x:(w-width)*edit.x/100,y:(h-height)*edit.y/100,width,height};
}
function filter(e) { return 'brightness('+e.light+'%) contrast('+e.contrast+'%) saturate('+e.saturation+'%)'; }
function draw(canvas, photo, n, jpeg=false) {
  const e=photo.edits[n], r=rect(photo,formats[n],e);
  const ctx=canvas.getContext("2d");
  ctx.clearRect(0,0,canvas.width,canvas.height);
  if(jpeg){ctx.fillStyle="white";ctx.fillRect(0,0,canvas.width,canvas.height)}
  ctx.filter=filter(e);
  ctx.drawImage(photo.img,r.x,r.y,r.width,r.height,0,0,canvas.width,canvas.height);
}
function render() {
  const photo = active();
  if(!photo) return;
  const img = photo.img, e = settings(), f = formats[format], r = rect(photo,f,e);
  $("heroName").textContent = photo.name;
  $("heroMeta").textContent = f.name + " kadrajı · " + f.ratio;
  $("zoomValue").textContent = "%" + e.zoom;
  $("arc").setAttribute("stroke-dasharray", e.zoom + " 300");
  $("totalPhotos").textContent = photos.length;
  $("selectedSize").textContent = f.w + " × " + f.h + " px çıktı";
  $("name").textContent = photo.name;
  $("size").textContent = img.naturalWidth+" × "+img.naturalHeight;
  if($("photo").src!==img.src) $("photo").src=img.src;
  $("photo").alt = photo.name;
  $("photo").style.filter = filter(e);
  const stage = $("stage");
  const scale=Math.min((stage.clientWidth-32)/img.naturalWidth,(stage.clientHeight-32)/img.naturalHeight);
  Object.assign($("frame").style,{width:img.naturalWidth*scale+"px",height:img.naturalHeight*scale+"px"});
  Object.assign($("crop").style,{left:r.x*scale+"px",top:r.y*scale+"px",width:r.width*scale+"px",height:r.height*scale+"px"});
  $("crop").classList.toggle("grid",$("grid").checked);
  $("badge").textContent=f.ratio;
  previews.forEach(({canvas,button},i)=>{draw(canvas,photo,i);button.setAttribute("aria-pressed",i===format)});
  for(const [key,control] of Object.entries(controls)){
    control.input.value=e[key];control.output.textContent=e[key]+"%";
  }
  $("undo").disabled=!back.length;
  $("redo").disabled=!forward.length;
  $("remove").disabled=photos.length<2;
}
function filmstrip() {
  $("strip").replaceChildren();
  photos.forEach((p,i)=>{
    const button=document.createElement("button"), img=new Image(), span=document.createElement("span");
    button.className="roll"+(i===index?" active":"");
    button.setAttribute("aria-pressed",i===index);
    img.src=p.img.src;img.alt="";span.textContent=p.name;
    button.append(img,span);button.onclick=()=>{index=i;filmstrip();render();changed()};
    $("strip").append(button);
  });
  $("count").textContent=String(photos.length).padStart(2,"0");
}
function linkFocus() {
  if(!$("linked").checked) return;
  const {x,y}=settings();
  active().edits.forEach(edit=>Object.assign(edit,{x,y}));
}
function entry() { return {photo:active(),format,values:{...settings()},all:clone(active().edits)}; }
function record(before) {
  if(!before || JSON.stringify(before.all)===JSON.stringify(active().edits)) return;
  back.push(before); if(back.length>100) back.shift();
  forward.length=0;render();changed();
}
function travel(from,to) {
  const previous=from.pop();
  if(!previous) return;
  index=photos.indexOf(previous.photo);format=previous.format;
  to.push(entry());active().edits=previous.all;
  filmstrip();render();changed();
}
$("undo").onclick=()=>travel(back,forward);
$("redo").onclick=()=>travel(forward,back);
document.addEventListener("keydown",e=>{
  if($("dialog").open || !(e.ctrlKey||e.metaKey) || e.key.toLowerCase()!=="z") return;
  e.preventDefault();e.shiftKey?travel(forward,back):travel(back,forward);
});
formats.forEach((f,n)=>{
  const button=document.createElement("button"), canvas=document.createElement("canvas");
  canvas.width=156;canvas.height=Math.round(156*f.h/f.w);
  const label=document.createElement("b"), ratio=document.createElement("small");
  label.textContent=f.name;ratio.textContent=f.w+"×"+f.h;
  button.className="format";button.append(canvas,label,ratio);
  button.onclick=()=>{format=n;render();changed()};
  $("formats").append(button);previews.push({button,canvas});
  const check=document.createElement("label"), input=document.createElement("input");
  input.type="checkbox";input.checked=true;input.value=n;
  check.append(input,document.createTextNode(f.name));$("checks").append(check);
});
const sliders=[
 ["position","zoom","Yakınlaştırma",100,300],["position","x","Yatay konum",0,100],["position","y","Dikey konum",0,100],
 ["color","light","Parlaklık",30,180],["color","contrast","Kontrast",30,180],["color","saturation","Doygunluk",0,200]
];
for(const [panel,key,name,min,max] of sliders){
  const label=document.createElement("label"),input=document.createElement("input"),output=document.createElement("output");
  label.className="slider";input.type="range";input.min=min;input.max=max;input.id=key;
  label.htmlFor=key;label.append(document.createTextNode(name),output,input);$(panel).append(label);
  controls[key]={input,output};
  input.oninput=()=>{editStart??=entry();settings()[key]=input.valueAsNumber;if(key==="x" || key==="y") linkFocus();render();changed()};
  input.onchange=()=>{record(editStart);editStart=null};
}
document.querySelectorAll("[data-panel]").forEach(button=>button.onclick=()=>{
  for(const other of document.querySelectorAll("[data-panel]")){
    const selected=other===button;other.setAttribute("aria-pressed",selected);$(other.dataset.panel).hidden=!selected;
  }
});
$("frame").onpointerdown=e=>{
  if(!active() || !e.isPrimary) return;
  drag={start:entry(),x:e.clientX,y:e.clientY,moved:false};
  $("frame").setPointerCapture(e.pointerId);
};
$("frame").onpointermove=e=>{
  if(!drag || !e.isPrimary) return;
  const box=$("frame").getBoundingClientRect(),crop=$("crop").getBoundingClientRect();
  if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>3) drag.moved=true;
  const state=settings(),deltaX=box.width-crop.width,deltaY=box.height-crop.height;
  if(deltaX>0.5) state.x=Math.round(clamp(drag.start.values.x+100*(e.clientX-drag.x)/deltaX,0,100));
  if(deltaY>0.5) state.y=Math.round(clamp(drag.start.values.y+100*(e.clientY-drag.y)/deltaY,0,100));
  linkFocus();render();
};
$("frame").onpointerup=e=>{
  if(!drag || drag.moved) return;
  const box=$("frame").getBoundingClientRect();
  settings().x=Math.round(clamp(100*(e.clientX-box.left)/box.width,0,100));
  settings().y=Math.round(clamp(100*(e.clientY-box.top)/box.height,0,100));
  linkFocus();render();
};
$("frame").onlostpointercapture=()=>{if(drag){record(drag.start);drag=null}};
$("grid").onchange=render;
$("reset").onclick=()=>{const before=entry();Object.assign(settings(),defaults);linkFocus();record(before);render()};
$("copy").onclick=async()=>{
  const p=active(),s=settings(),f=formats[format],r=rect(p,f,s);
  const pct=n=>Number((n*100).toFixed(4))+"%";
  const css = s.zoom===100
    ? "img { width: 100%; height: 100%; object-fit: cover; object-position: "+s.x+"% "+s.y+"%; filter: "+filter(s)+"; }"
    : ".kadraj { position: relative; overflow: hidden; aspect-ratio: "+f.w+" / "+f.h+"; }\n.kadraj > img { position: absolute; max-width: none; width: "+pct(p.img.naturalWidth/r.width)+"; height: auto; left: "+pct(-r.x/r.width)+"; top: "+pct(-r.y/r.height)+"; filter: "+filter(s)+"; }";
  try{await navigator.clipboard.writeText(css);notice(s.zoom===100?"CSS kopyalandı.":"CSS kopyalandı. Görseli .kadraj kapsayıcısına yerleştir.")}catch{notice(css)}
};
$("import").onclick=()=>$("files").click();
async function addFiles(files) {
  const added=[];let failed=0;
  for(const file of files){
    try{added.push(await prepare({name:file.name,blob:file}))}catch{failed++}
  }
  if(added.length){index=photos.length;photos.push(...added);filmstrip();render();changed()}
  notice(added.length+" görsel eklendi."+(failed?" "+failed+" dosya açılamadı.":""));
}
$("files").onchange=e=>{addFiles([...e.target.files]);e.target.value=""};
$("stage").ondragover=e=>e.preventDefault();
$("stage").ondrop=e=>{e.preventDefault();addFiles([...e.dataTransfer.files])};
$("remove").onclick=()=>{
  if(photos.length<2) return;
  const [removed]=photos.splice(index,1);
  if(removed.blob) URL.revokeObjectURL(removed.img.src);
  for(const stack of [back,forward]){
    for(let i=stack.length-1;i>=0;i--) if(stack[i].photo===removed) stack.splice(i,1);
  }
  index=Math.min(index,photos.length-1);filmstrip();render();changed();
};
function exportOptions(){
  const indices=[...$("checks").querySelectorAll(":checked")].map(el=>Number(el.value));
  const sources=$("scope").value==="all"?photos:[active()];
  return {sources,indices};
}
function summarize(){
  const {sources,indices}=exportOptions(), count=sources.length*indices.length;
  $("summary").textContent=count+" dosya"+(count>1?" · ZIP arşivi":"");
  $("download").disabled=!count;$("qualityLabel").hidden=$("type").value==="PNG";
}
$("dialog").onchange=summarize;
$("quality").oninput=()=>{$("qualityOut").textContent=$("quality").value+"%"};
$("export").onclick=()=>{summarize();$("progress").textContent="";$("dialog").showModal()};
async function encode(p,n,type,quality){
  const canvas=document.createElement("canvas");
  canvas.width=formats[n].w;canvas.height=formats[n].h;draw(canvas,p,n,type==="JPEG");
  return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error("Kodlama başarısız")),"image/"+type.toLowerCase(),quality));
}
function download(blob,name){
  const url=URL.createObjectURL(blob),link=document.createElement("a");
  link.href=url;link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
async function exportFiles(sources,indices,type,quality,progress){
  const files={},total=sources.length*indices.length;
  let done=0;
  for(const [i,p] of sources.entries()) for(const n of indices){
    progress.textContent=(done+1)+" / "+total+" hazırlanıyor…";
    const blob=await encode(p,n,type,quality);
    const stem=p.name.replace(/\.[^.]+$/,"").replace(/[^\p{L}\p{N} _-]/gu,"_")||"gorsel";
    const name=(i+1)+"-"+stem+"-"+formats[n].w+"x"+formats[n].h+"."+blob.type.split("/")[1];
    if(total===1) download(blob,name);
    else files[name]=new Uint8Array(await blob.arrayBuffer());
    done++;
  }
  if(total>1) download(new Blob([fflate.zipSync(files,{level:0})],{type:"application/zip"}),"kadraj-studio.zip");
  progress.textContent=total+" dosya hazır.";
}
$("download").onclick=async()=>{
  const {sources,indices}=exportOptions();
  $("download").disabled=true;
  try{await exportFiles(sources,indices,$("type").value,$("quality").value/100,$("progress"))}
  catch{ $("progress").textContent="Dışa aktarılamadı. Daha az görselle tekrar dene." }
  finally{summarize()}
};
$("single").onclick=async()=>{
  try{await exportFiles([active()],[format],"PNG",1,$("notice"))}catch{notice("PNG oluşturulamadı.")}
};
async function init(){
  let saved;
  try{saved=await restore()}catch{$("session").textContent="Geçici oturum"}
  const records=saved?.records?.length?saved.records:samples;
  for(const record of records) { try{photos.push(await prepare(record))}catch{notice("Bir görsel yüklenemedi.")} }
  if(!photos.length) photos=[await prepare(samples[2])];
  if(!saved && photos[0].src===samples[0].src) photos[0].edits[0].y=6;
  index=clamp(saved?.index||0,0,photos.length-1);format=clamp(saved?.format||0,0,formats.length-1);
  filmstrip();render();new ResizeObserver(render).observe($("stage"));
  if(saved) $("session").textContent="Bu cihazda kayıtlı";
}
init().catch(()=>notice("Çalışma alanı açılamadı. Sayfayı yenile."));
const iconPaths = {
  dashboard:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  crop:'<path d="M6 3v15h15M3 6h15v15"/>',
  library:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 4v16m10-16v16M3 9h4m-4 6h4m10-6h4m-4 6h4"/>',
  sliders:'<path d="M4 6h5m4 0h7M4 12h10m4 0h2M4 18h2m4 0h10"/><circle cx="11" cy="6" r="2"/><circle cx="16" cy="12" r="2"/><circle cx="8" cy="18" r="2"/>',
  download:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/>',
  disk:'<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8m-4-4v4"/>',
  menu:'<path d="M3 6h18M3 12h18M3 18h18"/>',
  image:'<rect x="3" y="3" width="18" height="18" rx="2"/><path d="m4 17 5-6 4 4 3-3 5 5"/>'
};
for (const icon of document.querySelectorAll("[data-icon]")) {
  icon.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">'+iconPaths[icon.dataset.icon]+'</svg>';
}
$("today").textContent=new Intl.DateTimeFormat("tr-TR",{dateStyle:"long"}).format(new Date());
function setMenu(open) {
  document.body.classList.toggle("openMenu",open);
  $("menu").setAttribute("aria-expanded",String(open));
  $("scrim").hidden=!open;
  $("rail").inert=matchMedia("(max-width:860px)").matches && !open;
}
function syncNavigation() {
  const target=location.hash || "#overview";
  for(const link of document.querySelectorAll("a.navitem")) {
    const selected=link.hash===target;
    link.classList.toggle("current",selected);
    if(selected) link.setAttribute("aria-current","location");
    else link.removeAttribute("aria-current");
  }
}
$("menu").onclick=()=>setMenu($("scrim").hidden);
$("scrim").onclick=()=>{setMenu(false);$("menu").focus()};
$("rail").addEventListener("click",e=>{if(e.target.closest("a")) setMenu(false)});
$("navExport").onclick=()=>{setMenu(false);$("export").click()};
document.addEventListener("keydown",e=>{if(e.key==="Escape" && !$("scrim").hidden){setMenu(false);$("menu").focus()}});
matchMedia("(max-width:860px)").addEventListener("change",()=>setMenu(false));
window.addEventListener("hashchange",syncNavigation);
setMenu(false);syncNavigation();
