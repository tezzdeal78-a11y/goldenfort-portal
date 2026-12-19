const $=s=>document.querySelector(s),A=$('#app');
const fmt=n=>Number(n||0).toLocaleString('en-US',{maximumFractionDigits:2});
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let tab='home',last={},timer;
async function api(p,o){const r=await fetch('/api/'+p,o);if(r.status===401&&p!=='login'){showLogin();throw 0}const j=await r.json().catch(()=>({}));if(!r.ok)throw Error(j.error||'Error');return j}
function showLogin(){clearInterval(timer);A.innerHTML=`<div class=login><h1>GOLDEN FORT</h1><p class=muted>Customer Portal</p><input id=pw type=password placeholder="Enter your password" autocomplete=current-password><button class=btn id=go>LOGIN</button><div class=err id=er></div><a href="/install.html">📲 Install the app</a></div>`;
 const go=async()=>{$('#er').textContent='';try{await api('login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({password:$('#pw').value})});start()}catch(e){$('#er').textContent=e.message}};
 $('#go').onclick=go;$('#pw').onkeydown=e=>e.key==='Enter'&&go()}
function shell(name){A.innerHTML=`<header><b>GOLDEN FORT</b><button id=lo>Logout</button></header><main><h3 style="margin:4px 0">${esc(name)}</h3><nav><button data-t=home>Account</button><button data-t=bills>Bills</button><button data-t=ledger>Ledger</button></nav><div id=v></div></main>`;
 $('#lo').onclick=async()=>{await api('logout');showLogin()};document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>{tab=b.dataset.t;last={};render()})}
async function render(){document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('on',b.dataset.t===tab));const V=$('#v');if(!V)return;
 try{if(tab==='home'){const m=await api('me');const k=JSON.stringify(m);if(last.home===k)return;last.home=k;
   V.innerHTML=`<div class=card><div class=muted>Current balance</div><div class=bal>${m.balance==null?'No ledger':'Rs. '+fmt(m.balance)}</div></div><div class=card>Total bills: <b>${m.bills}</b><br><span class=muted>Last updated: ${m.updated?new Date(m.updated).toLocaleString('en-GB'):'—'}</span></div>`}
  if(tab==='bills'){const b=await api('bills');const k=JSON.stringify(b);if(last.bills===k)return;last.bills=k;
   V.innerHTML=b.length?`<div class=grid>${b.map(x=>`<div class=bill data-id=${x.id}><img loading=lazy src="/api/bill-file?thumb=1&id=${x.id}" alt=""><div><b>Invoice #${esc(x.invoice_no)}</b><br>${esc(x.bill_date)}</div></div>`).join('')}</div>${b.length===40?'<button class="btn" id=more style="margin-top:10px">LOAD MORE</button>':''}`:'<p class=muted>No bills yet.</p>';
   let pg=0;const more=$('#more');if(more)more.onclick=async()=>{pg++;const n=await api('bills?page='+pg);$('.grid').insertAdjacentHTML('beforeend',n.map(x=>`<div class=bill data-id=${x.id}><img loading=lazy src="/api/bill-file?thumb=1&id=${x.id}" alt=""><div><b>Invoice #${esc(x.invoice_no)}</b><br>${esc(x.bill_date)}</div></div>`).join(''));if(n.length<40)more.remove()};
   V.onclick=e=>{const c=e.target.closest('.bill');if(!c)return;const o=document.createElement('div');o.className='ov';o.innerHTML=`<img src="/api/bill-file?id=${c.dataset.id}"><a class="btn y" style="text-align:center;text-decoration:none" download="Invoice-${c.dataset.id}.jpg" href="/api/bill-file?id=${c.dataset.id}">💾 SAVE</a><button class=btn>✕ CLOSE</button>`;o.querySelector('button').onclick=()=>o.remove();document.body.append(o)}}
  if(tab==='ledger'){const l=await api('ledger');const k=JSON.stringify(l);if(last.ledger===k)return;last.ledger=k;V.onclick=null;
   V.innerHTML=l.rows.length?`<div class=card><div class=muted>Closing balance</div><div class=bal>Rs. ${fmt(l.closing)}</div></div><div class=wrap><table><tr><th>Date</th><th>Details</th><th class=r>Debit</th><th class=r>Credit</th><th class=r>Balance</th></tr>${[...l.rows].reverse().map(r=>`<tr><td>${esc(r.d)}</td><td>${esc(((r.t||'')+' '+(r.n||'')).trim())}<br><small>${esc(r.p||'')}</small></td><td class=r>${r.db?fmt(r.db):''}</td><td class=r>${r.cr?fmt(r.cr):''}</td><td class=r>${r.b!=null?fmt(r.b):''}</td></tr>`).join('')}</table></div>`:'<p class=muted>Ledger not available yet.</p>'}
 }catch(e){}}
async function start() {
  try {
    const m = await api('me');
    shell(m.name);
    render();
    clearInterval(timer);
    timer = setInterval(
      () => !document.hidden && render(),
      30000
    );
  } catch (e) {
    if (!e) return;

    A.innerHTML = `
      <div class="login">
        <h1>GOLDEN FORT</h1>
        <p class="err" id="startup-error"></p>
        <p>Please check your server configuration.</p>
      </div>
    `;

    $('#startup-error').textContent =
      e.message || 'Unable to connect to the server.';
  }
}
document.addEventListener('visibilitychange',()=>!document.hidden&&$('#v')&&render());
if('serviceWorker'in navigator)navigator.serviceWorker.register('/sw.js');
start();
