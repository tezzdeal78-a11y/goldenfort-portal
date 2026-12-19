const $=s=>document.querySelector(s),A=$('#app');let L=[];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
async function api(p,b){const r=await fetch('/api/admin/'+p,b===undefined?{}:{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(b)});if(r.status===401&&p!=='login'){login();throw 0}const j=await r.json().catch(()=>({}));if(!r.ok)throw Error(j.error||'Error');return j}
const fail=e=>e&&alert(e.message);
function login(){A.innerHTML=`<div class=login><h1>ADMIN</h1><p class=muted>Golden Fort Portal</p><input id=pw type=password placeholder="Admin password"><button class=btn id=go>LOGIN</button><div class=err id=er></div></div>`;
 const go=async()=>{try{await api('login',{password:$('#pw').value});load()}catch(e){$('#er').textContent=e.message}};$('#go').onclick=go;$('#pw').onkeydown=e=>e.key==='Enter'&&go()}
async function load(){try{L=await api('customers')}catch(e){return}
 A.innerHTML=`<header><b>PORTAL ADMIN · ${L.length} customers</b><button id=lo>Logout</button></header><main class=w><div class=card><input id=s placeholder="Search customer…"><div style="display:flex;gap:6px"><input id=nn placeholder="New customer name"><select id=nc style="padding:10px"><option>JANI</option><option>WAQAS</option></select><button class=btn id=na style="width:120px">ADD</button></div><p class=muted>Default password = name in lowercase letters/digits + <code>1234</code> (e.g. <code>atharhardware1234</code>). New customers get it automatically.</p></div><div class=wrap><table><thead><tr><th>Customer</th><th>Password</th><th>Actions</th></tr></thead><tbody id=tb></tbody></table></div></main>`;
 $('#lo').onclick=async()=>{await api('logout',{});login()};$('#s').oninput=draw;
 $('#na').onclick=async()=>{try{await api('add',{name:$('#nn').value,category:$('#nc').value});load()}catch(e){fail(e)}};
 $('#tb').onclick=act;draw()}
function draw(){const k=($('#s').value||'').toLowerCase();$('#tb').innerHTML=L.filter(c=>c.name.toLowerCase().includes(k)).map(c=>`<tr data-id=${c.id}><td><b>${esc(c.name)}</b><br><span class=muted>${c.category}</span></td><td>${c.disabled?'<span class="tag x">LOGIN DISABLED</span>':c.custom?'<span class="tag c">custom password</span>':`<code>${esc(c.defaultPw)}</code>`}</td><td><button data-a=pw>Set password</button><button data-a=reset>Reset to default</button><button data-a=dis>${c.disabled?'Enable':'Disable'}</button><button data-a=ren>Rename</button><button class=d data-a=del>Delete</button></td></tr>`).join('')}
async function act(e){const a=e.target.dataset.a,tr=e.target.closest('tr');if(!a||!tr)return;const id=+tr.dataset.id,c=L.find(x=>x.id===id);
 try{if(a==='pw'){const p=prompt('New password for '+c.name+' (min 6 characters):');if(!p)return;await api('set-password',{id,password:p})}
  if(a==='reset'){if(!confirm('Reset '+c.name+' to default password?'))return;await api('reset',{id})}
  if(a==='dis')await api('disable',{id,disabled:!c.disabled});
  if(a==='ren'){const n=prompt('New name (this also renames the customer in Golden Fort Bills and resets the password to the new default):',c.name);if(!n||n===c.name)return;await api('rename',{id,name:n})}
  if(a==='del'){if(!confirm('Delete "'+c.name+'"?\nThey move to the Golden Fort Bills Recycle Bin (bills & ledgers kept) and can no longer log in.'))return;await api('delete',{id})}
  const sv=$('#s').value;await load();$('#s').value=sv;draw()}catch(x){fail(x)}}
load().catch(()=>{});
