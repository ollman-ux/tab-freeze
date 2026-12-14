
const $ = id => document.getElementById(id);
let overview;
function host(url){try{return new URL(url).hostname}catch{return ""}}
function fmtTime(ts){return ts?new Date(ts).toLocaleString():"No scan recorded yet"}
async function load(){
  overview=await chrome.runtime.sendMessage({type:"GET_OVERVIEW"});
  const {settings:s,tabs}=overview;
  document.body.dataset.theme=s.theme||"midnight";
  const sleeping=tabs.filter(t=>t.discarded).length;
  $("openCount").textContent=tabs.length;
  $("sleepCount").textContent=sleeping;
  $("totalCount").textContent=s.totalSuspended||0;
  $("status").textContent=s.enabled?"ACTIVE":"PAUSED";
  $("topToggle").checked=!!s.enabled;
  $("lastScan").textContent=overview.lastScan?`Last scan: ${fmtTime(overview.lastScan)} · ${overview.lastScanSuspended} tabs suspended`:"Waiting for first scan…";
  $("delay").value=String(s.delayMinutes||10);$("theme").value=s.theme||"midnight";
  renderTabs(tabs);renderHistory(s.stats||{});renderAllow(s.allowlist||[]);
  await readSystem();
}
function renderTabs(tabs){
  $("tabSummary").textContent=`${tabs.length} open`;
  const list=$("tabList");list.innerHTML="";
  if(!tabs.length){list.textContent="No open tabs.";return}
  tabs.forEach(t=>{
    const el=document.createElement("div");el.className="tabitem";
    const img=document.createElement("img");img.className="favicon";img.src=t.favIconUrl||"icons/icon16.png";img.onerror=()=>img.src="icons/icon16.png";
    const info=document.createElement("div");info.className="tabinfo";
    const title=document.createElement("b");title.textContent=t.title||host(t.url)||"New tab";
    const sub=document.createElement("small");sub.textContent=(t.discarded?"Sleeping · ":"Active · ")+(host(t.url)||"Chrome page");
    info.append(title,sub);el.append(img,info);
    if(t.discarded){const btn=document.createElement("button");btn.textContent="Wake";btn.onclick=()=>chrome.tabs.update(t.id,{active:true}).then(()=>setTimeout(load,500));el.append(btn)}
    list.append(el);
  });
}
function renderHistory(stats){
  const box=$("history");box.innerHTML="";
  const days=[];for(let i=6;i>=0;i--){const d=new Date();d.setDate(d.getDate()-i);const key=d.toISOString().slice(0,10);days.push([key,stats[key]||0])}
  const max=Math.max(1,...days.map(x=>x[1]));
  days.forEach(([day,n])=>{const row=document.createElement("div");row.className="historyrow";
    const label=document.createElement("span");label.textContent=new Date(day+"T12:00:00").toLocaleDateString(undefined,{weekday:"short"});
    const bar=document.createElement("div");bar.className="historybar";const fill=document.createElement("i");fill.style.width=(n/max*100)+"%";bar.append(fill);
    const value=document.createElement("b");value.textContent=n;row.append(label,bar,value);box.append(row)});
}
function renderAllow(items){
  const box=$("allowList");box.innerHTML="";
  items.forEach(domain=>{const tag=document.createElement("span");tag.className="allowtag";tag.textContent=domain;
    const btn=document.createElement("button");btn.textContent="×";btn.title="Remove "+domain;btn.onclick=async()=>{const s=await chrome.storage.local.get("allowlist");await chrome.storage.local.set({allowlist:(s.allowlist||[]).filter(x=>x!==domain)});load()};
    tag.append(btn);box.append(tag)});
}
async function readSystem(){
  let memOk=false,cpuOk=false;
  try{if(chrome.system?.memory?.getInfo){const m=await chrome.system.memory.getInfo();const used=m.capacity-m.availableCapacity;const pct=Math.round(used/m.capacity*100);$("memoryText").textContent=pct+"%";$("memoryBar").style.width=pct+"%";memOk=true}}catch{}
  try{if(chrome.system?.cpu?.getInfo){const a=await chrome.system.cpu.getInfo();await new Promise(r=>setTimeout(r,650));const b=await chrome.system.cpu.getInfo();let total=0,idle=0;
    for(let i=0;i<Math.min(a.processors.length,b.processors.length);i++){const x=a.processors[i].usage,y=b.processors[i].usage;for(const k of ["user","kernel","nice","idle"]){const delta=Math.max(0,(y[k]||0)-(x[k]||0));total+=delta;if(k==="idle")idle+=delta}}
    if(total>0){const pct=Math.round((1-idle/total)*100);$("cpuText").textContent=pct+"%";$("cpuBar").style.width=pct+"%";cpuOk=true}
  }}catch{}
  if(!memOk)$("memoryText").textContent="Unavailable";
  if(!cpuOk)$("cpuText").textContent="Unavailable";
  $("monitorNote").textContent=(!memOk&&!cpuOk)?"System readings are not exposed by this Chrome build.": "Device-wide readings only; not per-tab usage or measured savings.";
}
document.querySelectorAll(".nav").forEach(b=>b.addEventListener("click",()=>{
  document.querySelectorAll(".nav").forEach(x=>x.classList.toggle("active",x===b));
  document.querySelectorAll(".page").forEach(x=>x.classList.toggle("show",x.id===b.dataset.page));
}));
$("scanBtn").onclick=async()=>{ $("scanBtn").textContent="Scanning…";await chrome.runtime.sendMessage({type:"SCAN_NOW"});await load();$("scanBtn").textContent="Scan tabs now"};
$("topToggle").onchange=async()=>{
  await chrome.storage.local.set({enabled:$("topToggle").checked});
  await load();
};
$("saveDelay").onclick=async()=>{
  const field=$("delay");
  const value=Math.floor(Number(field.value));
  if(!Number.isFinite(value) || value<1 || value>1440){
    field.setCustomValidity("Enter a whole number from 1 to 1440 minutes.");
    field.reportValidity();
    return;
  }
  field.setCustomValidity("");
  await chrome.storage.local.set({delayMinutes:value});
  await load();
};
$("theme").onchange=async()=>{await chrome.storage.local.set({theme:$("theme").value});load()};
$("addAllow").onclick=async()=>{let v=$("allow").value.trim().toLowerCase().replace(/^https?:\/\//,"").split("/")[0];if(!v)return;const s=await chrome.storage.local.get("allowlist");const list=[...new Set([...(s.allowlist||[]),v])];await chrome.storage.local.set({allowlist:list});$("allow").value="";load()};
load();
