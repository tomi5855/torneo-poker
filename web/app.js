'use strict';
const $=i=>document.getElementById(i),esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt()+';'),f=n=>String(n).replace(/\B(?=(\d{3})+$)/g,'.'),eur=n=>(n%1?n.toFixed(2).replace('.',','):f(n))+' €';
const key=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase(),sum=a=>a.reduce((x,y)=>x+y,0);
const shuf=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=crypto.getRandomValues(new Uint32Array(1))[0]%(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
const LV=[[100,200],[200,400],[300,600],[400,800],0,[500,1000],[1000,2000],[1500,3000],[2000,4000],[3000,6000],[4000,8000],[5000,10000],[8000,16000],[10000,20000],[15000,30000],[20000,40000]],BRK=4;
// El nivel 1 dura 25 minutos, para que dé tiempo a una vuelta entera; el resto, 15.
const dur=i=>i===0?1500:900;
const lname=i=>LV[i]?'Nivel '+(i<BRK?i+1:i):'Descanso',hour=i=>{const m=19*60+15+i*15+(i?10:0);return Math.floor(m/60)+':'+String(m%60).padStart(2,'0')},bl=i=>LV[i]?f(LV[i][0])+' / '+f(LV[i][1]):'15 minutos';
const CH=[['100',10,'Blanca'],['500',6,'Roja'],['1.000',6,'Azul'],['5.000',2,'Negra']];
// Cuentas: de todo lo recaudado se quitan los gastos y los sobres; lo demás va a premios.
const GASTOS=150,EUR=40,MIN1=400; // MIN1: lo mínimo para el primero
const prizes=(n,bolsa)=>{if(!sc)return[];const p=sc.premios.find(x=>n<=x[0])[1],r=p.map(x=>Math.round(bolsa*x/1000)*10);r[0]=bolsa-sum(r.slice(1));
if(r[0]<MIN1){const q=Math.max(0,bolsa-MIN1),t=sum(p.slice(1));for(let i=2;i<p.length;i++)r[i]=Math.round(q*p[i]/t/10)*10;r[0]=bolsa-q;r[1]=q-sum(r.slice(2))}return r.sort((a,b)=>b-a)};
// Sobres: la mitad de 1 € (menos cuatro, que son partidas de bolos), uno de 80, dos de 25 y el resto de 5. Igual que privado.importes en el servidor.
const envelopes=n=>{if(n<1)return[];const u=Math.floor(n/2),t=[80,25,25].slice(0,n-u);return[...t,...Array(n-u-t.length).fill(5),...Array(u-Math.min(4,u)).fill(1),...Array(Math.min(4,u)).fill(0)]};
// Un sobre de 0 es una partida de bolos gratis: no suma euros.
const imp=v=>v===0?'Bolos':v+' €';
const enSobres=()=>S.closed?sum(S.quedan)+sum(S.P.map(p=>p.am||0)):sum(envelopes(alive().length-1)),bolsa=()=>Math.max(0,total()-GASTOS-enSobres());
// Recompras de 20, 30 o 40 €, a 500 fichas por euro. p.re guarda con cuánto ha vuelto a entrar cada vez.
const FE=500,rec=p=>[...(p.re||[]),...Array(Math.max(0,p.rb-(p.re||[]).length)).fill(EUR)],recTxt=p=>rec(p).map(eur).join(' y ');
const total=()=>(S.P.length+novs())*EUR+sum(S.P.flatMap(rec)),equiv=()=>Math.floor(total()/EUR);
const NM='Álex Marcos Nico Javi Dani Lucía Sergio Carla Hugo Rubén Iván Marta Adri Guille Raúl Toni Paula Jorge Bruno Vicen Edu Pablo'.split(' ');
const np=n=>({name:n,st:20000,t:0,s:0,o:0,pos:0,by:null,am:null,rb:0,paid:false});
const zero=()=>({P:[],pre:[],ent:0,lv:0,sec:900,run:false,end:0,closed:false,env:[],quedan:[],dr:0,cnt:false,first:false,pact:null,log:[]});
let S=zero(),sc=null,sel=null,kills=[],vic=null,shown=99,drawT=0,spin=null,org=false,snd=true,tcur=null,tto=null,twho=null,ac=null,callT=0;
// ───── Datos: el servidor manda. Cada acción llama a mark, cambia S y se guarda sola al terminar. ─────
const sb=CONFIG.url?supabase.createClient(CONFIG.url,CONFIG.clave):null;
let ver=-1,buena=JSON.stringify(S),dif=0,ult=null,enviando=false,sucio=false,que='',visto=0;
const ahora=()=>Date.now()+dif,rest=()=>S.run?Math.max(0,Math.min(dur(S.lv),Math.ceil((S.end-ahora())/1000))):S.P.length?S.sec:dur(0);
const mias=()=>{try{return JSON.parse(localStorage.getItem('poker-llaves'))||{}}catch{return{}}},mio=n=>!!mias()[key(n)];
const rpc=async(fn,a)=>{if(!sb)throw Error('Falta conectar la base de datos.');const t0=Date.now();let x;try{x=await sb.rpc(fn,a)}catch{x={error:{message:'Failed to fetch'}}}
if(x.error)throw Error(/fetch|network|load failed/i.test(x.error.message)?'Sin conexión. Prueba otra vez.':x.error.message);dif=x.data.ahora-(t0+Date.now())/2;return x.data};
const recibir=(d,fuerza)=>{if(!d||d.version<ver||enviando&&!fuerza)return;const antes=S,pri=ver<0,sco=!!sc,cambia=d.version!==ver;S=d.estado;buena=JSON.stringify(S);ver=d.version;ult=d.deshacer;sc=d.secretos;
if(org!==d.org){org=d.org;view(location.hash.slice(1))}if(sco!==!!sc||pri)secrets();if(!cambia&&!fuerza&&!pri)return;$('off').hidden=true;
if(pri)visto=S.dr;else{if(S.lv>antes.lv&&S.P.length){beep(3);toast(S.lv===BRK?'Descanso de 15 minutos':`Suben las ciegas: ${bl(S.lv)}`,1)}else if(!org&&S.log[0]&&JSON.stringify(S.log[0])!==JSON.stringify(antes.log[0]))toast(S.log[0][1]);
if(S.dr!==visto){visto=S.dr;if(S.dr&&ahora()-S.dr<20000)animar()}}render()};
const leer=async()=>{if(enviando)return;try{recibir(await rpc('leer'))}catch(e){$('off').textContent=sb?'Sin conexión: puede que esto no esté al día.':e.message;$('off').hidden=false}};
const push=async()=>{if(enviando){sucio=true;return}enviando=true;try{let d;do{sucio=false;d=await rpc('guardar',{p_version:ver,p_estado:S,p_que:que});if(d.conflicto){toast('Alguien ha cambiado algo a la vez. Revísalo y repite.',1);break}ver=d.version}while(sucio);recibir(d,true)}
catch(e){S=JSON.parse(buena);toast('No se ha guardado. '+e.message,1);render()}enviando=false;sucio=false};
const mark=q=>{if(q)que=q;queueMicrotask(()=>{if(enviando)sucio=true;else push()})};
const pide=async(fn,a)=>{if(enviando)throw Error('Espera un segundo y repite.');enviando=true;try{const d=await rpc(fn,a);recibir(d,true);return d}finally{enviando=false}};
const say=t=>{const d=new Date();S.log.unshift([d.getHours()+':'+String(d.getMinutes()).padStart(2,'0'),t]);S.log.length=Math.min(S.log.length,80)};
let toT=0;const toast=(t,big)=>{$('toast').textContent=t;$('toast').className='on'+(big?' bigt':'');clearTimeout(toT);toT=setTimeout(()=>$('toast').className='',big?7000:4000)};
const beep=n=>{if(!snd||!ac)return;for(let i=0;i<n;i++){const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+i*.32;o.frequency.value=740;g.gain.setValueAtTime(.22,t);g.gain.exponentialRampToValueAtTime(.001,t+.26);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+.28)}};
const alive=()=>S.P.filter(p=>!p.pos),tablesOf=A=>[...new Set(A.map(p=>p.t))].filter(Boolean).sort((a,b)=>a-b),tn=t=>t===9?'Mesa final':'Mesa '+t,tl=t=>tn(t).toLowerCase(),pend=()=>S.P.map((p,i)=>i).filter(i=>S.P[i].by&&S.P[i].am==null);
const names=by=>by.map(i=>S.P[i].name).join(', ').replace(/, ([^,]*)$/,' y $1'),isDone=()=>!!S.pact||S.P.length>1&&alive().length===1,busy=()=>shown<99||!!spin;
const bars=a=>a.map((v,i)=>`<div class="pr"><b>${i+1}.º</b><div class="bar"><i style="width:${v/a[0]*100||0}%"></i></div><b>${eur(v)}</b></div>`).join('');
const groups=a=>{const c={};a.forEach(v=>c[v]=(c[v]||0)+1);return Object.keys(c).sort((x,y)=>y-x).map(v=>`<span class="tag">${+v?`${c[v]} de ${v} €`:bolTxt(c[v])}</span>`).join('')};
// Lo que se lleva cada uno: premio o pacto, más sus sobres.
const envOf=i=>sum(S.P.filter(x=>x.am!=null&&x.by.includes(i)).map(x=>x.am/x.by.length));
const bolosOf=i=>S.P.filter(x=>x.am===0&&x.by.includes(i)).length,bolTxt=n=>n===1?'una partida de bolos':`${n} partidas de bolos`;
const prizeOf=(p,i)=>{if(S.pact&&!p.pos)return S.pact[i]||0;const z=prizes(equiv(),bolsa());return isDone()||p.pos?z[(p.pos||1)-1]||0:0};

const days=(y,m,d)=>{const n=new Date();return Math.round((new Date(y,m,d)-new Date(n.getFullYear(),n.getMonth(),n.getDate()))/864e5)};
{const k=days(2026,11,30);$('cd').textContent=k>1?`faltan ${k} días`:k===1?'es mañana':k===0?'es hoy':'ya jugado'}
$('chips').innerHTML=CH.map(c=>`<div><img src="ficha-${c[0].replace('.','')}.jpg" width="480" height="480" alt="${c[1]} fichas de ${c[0]}"><b>${c[1]} de ${c[0]}</b><div class="mut">${c[2]}</div></div>`).join('');
// Con el torneo en marcha, las horas salen del reloj de verdad y no de las previstas.
const hreal=i=>new Date(ahora()+(rest()+(i-S.lv-1)*900)*1000).toLocaleTimeString('es-ES',{hour:'numeric',minute:'2-digit'});
const horas=()=>{const on=S.P.length&&!isDone();$('blinds').innerHTML=LV.map((l,i)=>`<tr><td>${!on?hour(i):i<S.lv?'Hecho':i===S.lv?'Ahora':hreal(i)}</td><td>${lname(i)}</td><td>${bl(i)}</td></tr>`).join('')};
$('keyr').innerHTML=REGLAS.clave.map(x=>`<li><b>${x[0]}</b><span class="mut">${x[1]}</span></li>`).join('');
$('rules').innerHTML=REGLAS.grupos.map((g,i)=>`<details ${i?'':'open'}><summary>${g[0]}</summary><ul class="rules">${g[1].map(x=>`<li><b>${x[0]}</b><div class="mut">${x[1]}</div></li>`).join('')}</ul></details>`).join('');
$('hands').innerHTML=REGLAS.manos.map((x,i)=>`<tr><td>${i+1}</td><td><b>${x[0]}</b><small class="mut">${x[1]}</small></td><td>${x[2]}</td></tr>`).join('');

const lock=(h,t,s='Se desbloquea el lunes 28 de diciembre')=>`<div class="lock"><div class="blur" aria-hidden="true">${h}</div><div class="lk"><div><svg width="34" height="40" viewBox="0 0 34 40" aria-hidden="true"><path d="M8 17v-6a9 9 0 0 1 18 0v6" fill="none" stroke="currentColor" stroke-width="4"/><rect x="3" y="17" width="28" height="21" rx="6" fill="currentColor"/></svg><b>${t}</b>${s}</div></div></div>`;
const secrets=()=>{
if(!sc){$('lockp').innerHTML=lock([600,250,200,100].map((v,i)=>`<div class="pr"><b>${i+1}.º</b><div class="bar"><i style="width:${v/6}%"></i></div><b>${v} €</b></div>`).join(''),'<span class="max">Hasta 600 €</span>','para el primero, si somos suficientes.<br>Cuantos más seamos, más se reparte.<br><small class="mut">El reparto se desbloquea el lunes 28 de diciembre</small>');$('lockb').innerHTML=lock('<div class="envs">'+'<div class="env o">88 €</div>'.repeat(10)+'</div>','Qué hay en los sobres');return}
$('lockp').innerHTML=`<label for="ent"><b id="en"></b> entradas, contando recompras de 40 €</label><input id="ent" type="range" min="18" max="50" value="${Math.max(18,S.pre.length)}"><div id="prz"></div>`;
const go=()=>{const n=+$('ent').value,k=Math.min(n,Math.max(18,S.pre.length)),b=n*EUR-GASTOS-sum(envelopes(k-1));$('en').textContent=n;$('prz').innerHTML=bars(prizes(n,b))+`<p class="mut" style="margin-top:12px">${eur(b)} en premios, ya quitados ${eur(GASTOS)} de gastos (maletín de fichas y comida) y los sobres. La cifra exacta sale al cerrar las recompras.</p>`;$('lockb').innerHTML=`<div class="left" style="margin:0">${groups(envelopes(k-1))}</div><p class="mut" style="margin-top:12px">Con ${n} entradas y ${k} jugadores al cerrar las recompras.</p>`};$('ent').oninput=go;go()};

const clock=()=>{const q=rest(),m=Math.floor(q/60),s=String(q%60).padStart(2,'0');$('tm').textContent=m+':'+s;$('lvb').style.width=(1-q/dur(S.lv))*100+'%';$('ms').textContent=S.P.length?`Reloj: ${m}:${s} · ${lname(S.lv)} · ${bl(S.lv)}`:'El reloj se activa al sortear las mesas.'};
const small=(not)=>{const A=alive();return tablesOf(A).filter(t=>t!==not).sort((a,b)=>A.filter(p=>p.t===a).length-A.filter(p=>p.t===b).length)[0]};
const seatIn=t=>{const u=alive().filter(p=>p.t===t).map(p=>p.s),fr=[1,2,3,4,5,6,7,8,9].filter(x=>!u.includes(x));return fr.length?shuf(fr)[0]:Math.max(...u)+1};
// Qué toca hacer ahora. Devuelve texto y botones.
// Pagados que aún no han llegado (falta) y pagados que no vienen (nov: su dinero se queda en el bote, sin fichas).
const falta=()=>S.pre.filter(p=>p.paid&&p.falta&&!p.nov).length,novs=()=>S.pre.filter(p=>p.nov).length,aqui=()=>S.pre.filter(p=>p.paid&&!p.falta&&!p.nov);
const cuantas=n=>Math.ceil((n+(S.closed?0:falta()))/9),rc=()=>!S.closed||S.lv===BRK&&!S.env.some(e=>e.o);
const need=()=>{const A=alive(),T=tablesOf(A),pd=aqui().length,sp=S.pre.filter(p=>!p.paid).length,btn=(t,a,x='')=>`<button class="main" data-act="${a}" ${x}>${t}</button>`;
if(isDone())return['El torneo ha terminado. Quedan los pagos.',btn('Ver qué se lleva cada uno','cash')];
if(!S.P.length)return pd<2?['Acepta los pagos de los inscritos. Con todos dentro, se sortean las mesas.',btn('Ir a los pagos','pays')]:[`Se sientan ${pd}.${falta()?` Sin llegar: ${falta()}, que entrarán al llegar.`:''}${sp?` Sin pagar: ${sp}, fuera del sorteo.`:''} Marca abajo a quien no esté y sortea.`,btn(`Sortear ${cuantas(pd)===1?'la mesa':cuantas(pd)+' mesas'}`,'draw')+btn('Ver la lista','pays').replace('class="main" ','')];
if(busy())return['Sorteando…',''];
if(S.closed&&falta()&&!S.env.some(e=>e.o))return[`Se han cerrado las entradas y ${falta()===1?'hay 1 pagado que no ha llegado':`hay ${falta()} pagados que no han llegado`}. Márcalo como «No viene», o «Devuelto» si le das su dinero.`,btn('Ir a la lista','pays')];
const c=T.map(t=>A.filter(p=>p.t===t).length),k=cuantas(A.length),mx=Math.max(...c),mn=Math.min(...c),big=T[c.indexOf(mx)],lit=T[c.indexOf(mn)];
if(k>T.length)return[`Sois ${A.length}: hace falta abrir otra mesa.`,(T[0]===9?'':btn('Abrir otra mesa','open'))+`<button data-act="draw">Sortear todo</button>`];
if(k===1&&T[0]!==9&&(T.length>1||S.closed))return[`Quedan ${A.length}: toca la mesa final.`,btn('Sortear la mesa final','draw')];
if(k<T.length)return[`Quedan ${A.length}: cabéis en ${k} mesas.`,btn(`Cerrar la ${tl(lit)} y repartirla`,'shut',`data-t="${lit}"`)+`<button data-act="draw">Sortear todo</button>`];
if(mx-mn>1)return[`La ${tl(big)} tiene ${mx} y la ${tl(lit)}, ${mn}.`,btn(`Sacar a uno de la ${tl(big)}`,'pull',`data-t="${big}" data-to="${lit}"`)];
if(!S.run)return[S.lv===0&&S.sec===dur(0)?'Mesas listas. Pon el reloj en marcha al repartir.':'El reloj está en pausa.',btn('Poner en marcha','run')];
if(!S.closed)return['Recompras abiertas hasta que acabe el nivel 4. Si alguien se queda a cero, toca su nombre en la mesa.',btn('Ver las mesas','mesas')];
if(S.lv===BRK)return['Descanso. Si la última mano acaba en recompra, todavía se puede apuntar.',btn('Ver los sobres','sobres')];
return['Cuando alguien caiga, apunta quién cae y quién lo elimina.',btn('Apuntar eliminación','elim')+(pend().length?btn(`Abrir sobre (${pend().length})`,'abre'):'')]};
const mesas=()=>{const A=alive(),T=tablesOf(A),dr=shown<A.length,L=S.cnt&&A.length?A.reduce((a,b)=>b.st>a.st?b:a):null,last=dr&&shown?A.find(p=>p.o===shown-1):null;
$('mh').textContent=dr?(last?`${last.name}: ${tl(last.t)}, sitio ${last.s}`:'Sorteando…'):spin?`Sale uno de la ${tl(spin.t)}…`:!T.length?'Aún no hay mesas':T[0]===9?'Mesa final':T.length===1?'1 mesa':T.length+' mesas';
$('mp').textContent=T.length?'La mano va en el sentido del reloj, de cada sitio al siguiente número.'+(S.first?' Reparte primero el sitio más bajo.':''):'El sorteo se hará aquí, a la vista de todos.';
$('mo').textContent=T.length&&!isDone()?'Toca una mesa para sacar a uno por sorteo, mover a alguien o cerrarla. Toca un nombre para apuntar recompra o eliminación.':'';$('mb').hidden=!T.length||isDone();$('redraw').disabled=busy();
$('tables').innerHTML=T.map(t=>{const q=A.filter(p=>p.t===t).sort((a,b)=>a.s-b.s);return`<div class="tbl"><button class="felt" data-t="${t}" ${org&&!busy()&&!isDone()?'':'disabled'}><span><svg width="64" height="40" viewBox="0 0 64 40" aria-hidden="true"><path d="M8 33A25 25 0 0 1 54 26" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round"/><path d="M45 25l10 3 3-11" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></svg><b>${tn(t)}</b><small>${q.length} ${q.length===1?'jugador':'jugadores'}</small></span></button>${q.map((p,i)=>{const a=i/q.length*2*Math.PI-Math.PI/2,v=!dr||p.o<shown;return`<button class="seat ${v&&p===L?'lead':''} ${v?'':'wait'} ${spin&&spin.p===S.P.indexOf(p)?'hot':''}" data-p="${S.P.indexOf(p)}" ${org&&!busy()&&!isDone()?'':'disabled'} style="left:${50+40*Math.cos(a)}%;top:${50+42*Math.sin(a)}%"><i>${p.s}</i>${v?esc(p.name):'…'}${v&&S.cnt?`<span>${f(p.st)}</span>`:''}</button>`}).join('')}</div>`}).join('')};
const STG=['Sorteo','Recompras','Descanso','Eliminaciones','Mesa final','Fin'];
const render=()=>{
const A=alive(),paid=S.pre.filter(p=>p.paid).length,done=isDone(),pz=prizes(equiv(),bolsa()),T=tablesOf(A),cE=S.quedan,pd=pend(),on=S.P.length>0,z=done?5:!on?0:!S.closed?1:S.lv===BRK?2:T[0]===9?4:3;
document.body.classList.toggle('player',!org);$('acc').textContent=org?'Salir del modo organizador':'Acceso de organizadores';
$('cnt').textContent=S.pre.length?`${S.pre.length} ${S.pre.length===1?'apuntado':'apuntados'}, ${paid} ${paid===1?'pagado':'pagados'}`:'Aún no hay nadie';$('cb').style.width=S.pre.length/30*100+'%';
$('list').innerHTML=S.pre.map(p=>`<li class="row"><span>${esc(p.n)}${mio(p.n)?' (tú)':''}</span><span class="tag ${p.paid?'ok':''}">${p.paid?'Pagado':'Pendiente'}</span></li>`).join('')||'<li class="mut">Sé el primero en apuntarte. Hay 30 plazas.</li>';
const inP=n=>S.P.some(p=>key(p.name)===key(n));$('ph').textContent=S.closed?'Las inscripciones están cerradas.':on?'Quien pague ahora entra directo a la mesa con menos gente.':'Cuando te llegue el Bizum, acéptalo aquí. Antes de sortear, marca a los pagados que no hayan llegado.';$('caja').textContent=(on||paid)?`Bizums que deberían haberte llegado: ${eur(on?total()+falta()*EUR:paid*EUR)} en total.`:'';
$('pays').innerHTML=S.pre.map((p,i)=>[p,i]).sort((a,b)=>a[0].paid-b[0].paid).map(([p,i])=>`<li class="row"><span>${esc(p.n)}</span>${inP(p.n)?'<span class="tag ok">Jugando</span>':p.nov?`<span class="tag">No viene</span>${rc()?`<button data-dev="${i}">Devuelto</button><button data-nov="${i}">Al final viene</button>`:''}`:p.falta?`<span class="tag">Sin llegar</span><button data-dev="${i}">Devuelto</button><button data-nov="${i}" ${rc()?'':'disabled'}>No viene</button><button class="main" data-falta="${i}" ${S.closed?'disabled':''}>Ha llegado</button>`:p.paid?`<span class="tag ok">Pagado</span>${on?'':`<button data-falta="${i}">No ha llegado</button>`}<button data-pay="${i}">Quitar</button>`:`<button data-del="${i}">Borrar</button><button class="main" data-pay="${i}" ${S.closed?'disabled':''}>Aceptar pago</button>`}</li>`).join('')||'<li class="mut" style="padding:12px 0">Todavía no se ha apuntado nadie.</li>';$('add').hidden=S.closed||done;
$('stage').innerHTML=STG.map((x,i)=>`<li class="${i<z?'past':i===z?'cur':''}">${x}</li>`).join('');
const n=need();$('now1').innerHTML=$('now2').innerHTML=`<p>${esc(n[0])}</p><div>${n[1]}</div>`;
$('lv').textContent=done?'Torneo terminado':!on?'Aún no ha empezado':lname(S.lv)+(S.run?'':' · en pausa');$('tm').disabled=!org||!on||done;$('tm').classList.toggle('off',on&&!S.run&&!done);$('bl').textContent=bl(S.lv);$('nx').textContent=S.lv<LV.length-1?`Después: ${bl(S.lv+1)}`:'Último nivel';$('nx2').textContent=on&&!done&&!S.closed?`Recompras hasta las ${hreal(BRK)}, si el reloj no se para.`:'';horas();
$('pause').textContent=S.run?'❚❚ Pausar':'► Reanudar';if(on&&S.lv===0&&S.sec===dur(0)&&!S.run)$('pause').textContent='► Empezar';document.querySelectorAll('[data-c]').forEach(b=>b.disabled=!on||done||b.dataset.c==='next'&&S.lv===LV.length-1||b.dataset.c==='prev'&&(!S.lv||S.closed&&S.lv<=BRK));clock();
$('rail').innerHTML=LV.map((l,i)=>`<li class="${on&&i<S.lv?'past':on&&i===S.lv?'cur':''}"><small>${lname(i)}</small><b>${l?f(l[0]):'Cena'}</b><span>${l?f(l[1]):'15 min'}</span></li>`).join('');
{const c=$('rail').querySelector('.cur');if(c)$('rail').scrollLeft=Math.max(0,c.offsetLeft-$('rail').offsetLeft-110)}
$('st').innerHTML=(on?[[A.length+' de '+S.P.length,'siguen vivos'],[f(Math.round((total()-novs()*EUR)*FE/A.length)),'fichas de media'],[eur(bolsa()),'en premios'],[eur(S.closed?sum(cE):enSobres()),S.closed?'en sobres cerrados':'para sobres']]:[[S.pre.length,'apuntados'],[paid,'pagados']]).map(x=>`<div><b>${x[0]}</b>${x[1]}</div>`).join('');
const cash=S.P.map((p,i)=>({p,i,z:prizeOf(p,i),e:envOf(i),b:bolosOf(i)})).filter(x=>x.z+x.e>0||x.b).sort((a,b)=>b.z+b.e-a.z-a.e);
const li=x=>`<span>${esc(x.p.name)}<br><small class="mut" style="font-weight:400">${[x.z?`${eur(x.z)} de ${S.pact&&!x.p.pos?'pacto':'premio'}`:'',x.e?`${eur(x.e)} en sobres`:'',x.b?bolTxt(x.b):''].filter(Boolean).join(' y ')}</small></span><b>${eur(x.z+x.e)}</b>`;
$('podb').hidden=!done;const cob=cash.filter(x=>done||x.p.pos);$('payb').hidden=!cob.length||!S.closed;$('plb').hidden=!on||done;if(done){$('pod').innerHTML=S.pact?`<h1>Pacto</h1><p style="margin:12px 0 20px">${esc(names(A.map(p=>S.P.indexOf(p))))} se reparten el final.</p>`:`<h1>Gana ${esc(A[0].name)}</h1><p style="margin:12px 0 20px">Esto se lleva cada uno, entre premios y sobres.</p>`;
$('cash').innerHTML=cash.map(x=>`<li class="row">${li(x)}</li>`).join('');}
// A los eliminados se les puede pagar ya: su premio y sus sobres no cambian.
$('payout').innerHTML=(done&&pd.length?`<li class="msg">Faltan ${pd.length} sobres por abrir. Los totales aún pueden subir.</li>`:'')+cob.map(x=>`<li class="row">${li(x)}<button data-out="${x.i}" class="${x.p.paid?'':'main'}">${x.p.paid?'✓ Pagado':'Pagar'}</button></li>`).join('');
const B=A.slice().sort((a,b)=>S.cnt?b.st-a.st:0);$('th').textContent=!on?'Clasificación':done?'Clasificación final':S.cnt?`Va líder ${B[0].name}`:`${A.length} en juego`;$('fh').textContent=S.cnt&&!done?'Fichas o premio':'Premio';
$('rank').innerHTML=on?B.map(p=>`<tr><td>${S.pact?'Pacto':done?'1.º':'Vivo'}</td><td><b>${esc(p.name)}</b>${p.rb?`<small>${p.rb===1?'Recompra':'Recompras'} de ${recTxt(p)}</small>`:''}</td><td>${p.t===9?'Final':p.t}</td><td>${done?eur(prizeOf(p,S.P.indexOf(p))):S.cnt?f(p.st):'–'}</td></tr>`).join('')+S.P.filter(p=>p.pos).sort((a,b)=>a.pos-b.pos).map(p=>`<tr class="out"><td>${p.pos}.º</td><td><b>${esc(p.name)}</b><small>${p.by?'Lo elimina '+esc(names(p.by)):'Cayó en las recompras'}</small></td><td>Fuera</td><td>${pz[p.pos-1]?eur(pz[p.pos-1]):'–'}</td></tr>`).join(''):'<tr><td colspan="4" class="mut" style="text-align:left">Aquí saldrán los vivos y los eliminados.</td></tr>';
$('lprz').innerHTML=S.ent?bars(pz):'';
const si=pz.slice(0,A.length),ver=S.closed&&!done&&A.length<=9&&si.length>0;$('sib').hidden=!ver;if(ver)$('sit').innerHTML=`<thead><tr><th style="text-align:left">Jugador</th>${si.map((_,i)=>`<th>${i+1}.º</th>`).join('')}</tr></thead><tbody>`+A.map(p=>{const i=S.P.indexOf(p),e=envOf(i),b=bolosOf(i);return`<tr><td style="text-align:left"><b>${esc(p.name)}</b><small>${[e?`${eur(e)} en sobres`:'',b?bolTxt(b):''].filter(Boolean).join(' y ')||'Sin sobres'}</small></td>${si.map(z=>`<td>${eur(z+e)}</td>`).join('')}</tr>`}).join('')+'</tbody>';
$('pzn').textContent=!on?'Se calculan con las entradas y las recompras.':!sc?'Los premios se desbloquean el 28 de diciembre.':S.lv===BRK?`Con ${S.ent} entradas. Quedan fijos al acabar el descanso.`:S.closed?`Premios definitivos, con ${S.ent} entradas.`:`Con ${S.ent} entradas por ahora. Suben con cada recompra y quedan fijos al cerrarlas.`;
$('log').innerHTML=S.log.slice(0,8).map(x=>`<li class="row"><span style="font-weight:400">${esc(x[1])}</span><small class="mut">${x[0]}</small></li>`).join('')||'<li class="mut">Cada recompra, eliminación y sobre saldrá aquí.</li>';
$('snd').textContent=snd?'Aviso sonoro: sí':'Aviso sonoro: no';$('tcall').hidden=!S.closed;$('undo').disabled=!ult||busy();$('undo').textContent=ult?`Deshacer: ${ult}`:'Nada que deshacer';$('ens').hidden=!org||!/[?&]ensayo/.test(location.search);$('pactb').hidden=!S.closed||done||A.length>9||A.length<2;
mesas();
$('pn').textContent=pd.length||'';$('pn').hidden=!pd.length;$('pendb').hidden=!pd.length;$('pend').innerHTML=pd.map(i=>`<li class="row"><span>${esc(names(S.P[i].by))}<br><small class="mut" style="font-weight:400">Por eliminar a ${esc(S.P[i].name)}</small></span>${org||S.P[i].by.some(k=>mio(S.P[k].name))?`<button class="main" data-open="${i}">Abrir sobre</button>`:'<span class="tag">Sin abrir</span>'}</li>`).join('');
$('eh').textContent=!S.closed?`${eur(enSobres())} para los sobres, por ahora`:cE.length>1?`Quedan ${cE.length} sobres cerrados`:cE.length?'Queda 1 sobre cerrado':'Todos los sobres abiertos';
$('envs').innerHTML=S.env.map(e=>`<div class="env ${e.o?'o':''}">${e.o?imp(e.a):''}</div>`).join('');$('left').innerHTML=!S.closed?'<span class="mut">Los sobres se crean al cerrar las recompras. Habrá uno por cada eliminación que quede.</span>':cE.length?'<span>Dentro queda:</span>'+groups(cE):'';
$('hunt').innerHTML=S.P.map((p,i)=>({n:p.name,c:S.P.filter(x=>x.am!=null&&x.by.includes(i)).length,e:envOf(i),b:bolosOf(i)})).filter(x=>x.c).sort((a,b)=>b.e-a.e).map(x=>`<li class="row"><span>${esc(x.n)}</span><span class="mut" style="font-weight:400">${x.c} ${x.c===1?'sobre':'sobres'}${x.b?`, con ${bolTxt(x.b)}`:''}</span><b>${eur(x.e)}</b></li>`).join('')||'<li class="mut">Todavía nadie ha abierto ninguno.</li>';
$('elb').hidden=!S.closed||done&&!pd.length;$('elgo').disabled=rc()||busy()||done;$('abgo').disabled=!pd.length;$('abgo').textContent=pd.length?`Abrir sobre (${pd.length})`:'Abrir sobre';
$('elt').textContent=rc()?'Las eliminaciones se apuntan al acabar el descanso.':pd.length?`Por abrir: ${pd.map(i=>names(S.P[i].by)).join(', ')}.`:'No hay sobres por abrir. Cada eliminación da uno.';
$('qp').textContent=S.closed?'Toca a quien caiga y di quién lo elimina.':'Toca a quien se quede a cero.';
$('pl').innerHTML=A.map(p=>`<button data-p="${S.P.indexOf(p)}" ${busy()?'disabled':''}>${esc(p.name)}<small>${tn(p.t)}, sitio ${p.s}${p.rb?`<br>Recompró ${recTxt(p)}`:''}</small></button>`).join('');
};
const V=['inicio','directo','mesas','sobres','reglas','mando'],LIVE=['directo','mesas','sobres'];
const view=v=>{if(!V.includes(v)||v==='mando'&&!org)v='inicio';const l=LIVE.includes(v);$('v-inicio').hidden=v!=='inicio';$('v-mando').hidden=v!=='mando';$('v-reglas').hidden=v!=='reglas';$('live').hidden=!l;LIVE.forEach(x=>$('v-'+x).hidden=x!==v);document.querySelectorAll('nav [data-v],.subs button').forEach(b=>b.dataset.v===v||l&&b.dataset.v==='directo'&&b.closest('nav')?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'))};
const goTo=v=>{location.hash=v;view(v);scrollTo(0,0)};addEventListener('hashchange',()=>{view(location.hash.slice(1));scrollTo(0,0)});
const draw=()=>{if(busy())return;mark('sorteo');if(!S.P.length){S.P=aqui().map(p=>np(p.n));S.ent=S.P.length+novs();S.sec=dur(0)}
const a=shuf(alive()),k=cuantas(a.length),fin=k===1&&(S.closed||S.P.length<=9);a.forEach((p,i)=>Object.assign(p,{t:fin?9:i%k+1,s:Math.floor(i/k)+1,o:i}));S.first=true;say(fin?'Sorteo de la mesa final':`Sorteo de ${a.length} jugadores en ${k===1?'1 mesa':k+' mesas'}`);S.dr=visto=Math.round(ahora());animar()};
const animar=()=>{const n=alive().length;shown=0;if(!document.querySelector('dialog[open]'))goTo('mesas');render();clearInterval(drawT);drawT=setInterval(()=>{shown++;if(shown>=n){clearInterval(drawT);shown=99;beep(2);render()}else mesas()},650)};
const place=(p,t)=>{const u=alive().filter(x=>x.t===t).length;p.s=u?seatIn(t):1;p.t=t};
const move=(p,t)=>{const o=p.t;p.t=0;place(p,t);say(`${p.name} pasa de la ${tl(o)} a la ${tl(t)}, sitio ${p.s}`);toast(`${p.name} pasa a la ${tl(t)}, sitio ${p.s}`,1)};
// Saca a uno al azar: el resultado se decide antes y la luz recorre los nombres hasta él.
const pull=(t,to)=>{if(busy())return;const q=alive().filter(p=>p.t===t).sort((a,b)=>a.s-b.s).map(p=>S.P.indexOf(p)),w=shuf(q)[0],n=q.length*2+q.indexOf(w);let i=0;goTo('mesas');const step=()=>{spin={t,p:q[i%q.length]};mesas();if(i++<n)setTimeout(step,70+(i/n)**3*330);else setTimeout(()=>{spin=null;const p=S.P[w];if(p&&!p.pos&&p.t===t&&tablesOf(alive()).includes(to)){mark('cambio de mesa');move(p,to);beep(2)}render()},1300)};spin={t,p:q[0]};render();step()};
const shut=t=>{if(busy())return;mark('cierre de mesa');const q=shuf(alive().filter(p=>p.t===t));q.forEach(p=>p.t=0);const r=q.map(p=>{const to=small(0);place(p,to);return`${p.name} a la ${to===9?'final':to}`});say(`Se cierra la ${tl(t)}: ${r.join(', ')}`);toast(`Se cierra la ${tl(t)}`,1);render();goTo('mesas')};
// Abre una mesa más sacando por sorteo solo a los que hacen falta; el resto no se mueve.
const abrir=()=>{if(busy())return;mark('mesa nueva');const T=tablesOf(alive()),nt=Math.max(...T)+1,m=Math.floor(alive().length/(T.length+1)),r=[];for(let i=0;i<m;i++){const A=alive(),big=T.slice().sort((x,y)=>A.filter(p=>p.t===y).length-A.filter(p=>p.t===x).length)[0],p=shuf(A.filter(p=>p.t===big))[0];p.t=0;p.t=nt;p.s=i+1;r.push(p.name)}
say(`Se abre la ${tl(nt)}: ${r.join(', ')}`);toast(`Se abre la ${tl(nt)}`,1);render();goTo('mesas')};
const enter=n=>{const p=np(n),t=small(0);S.P.push(p);p.pos=1;place(p,t);p.pos=0;S.ent++;say(`${n} entra a la ${tl(t)}, sitio ${p.s}`);toast(`${n}: ${tl(t)}, sitio ${p.s}`,1)};
const parar=()=>{S.sec=rest();S.run=false};
const run=()=>{if(!org||!S.P.length||isDone()||busy())return;mark('reloj');if(S.run)parar();else{S.end=Math.round(ahora()+S.sec*1000);S.run=true}toast(S.run?'Reloj en marcha':'Reloj en pausa');render()};
const pon=s=>{S.sec=s;S.end=Math.round(ahora()+s*1000)};
const lev=d=>{mark('reloj');S.lv+=d;pon(dur(S.lv));render()};
const nameOk=n=>!n?'Escribe un nombre.':S.pre.some(p=>key(p.n)===key(n))?'Ya hay alguien con ese nombre. Añade la inicial del apellido.':S.pre.length>=30?'Ya no quedan plazas.':'';
const clean=i=>$(i).value.trim().replace(/\s+/g,' ');
$('join').onsubmit=async e=>{e.preventDefault();const n=clean('name'),fm=e.target,m=t=>$('jm').textContent=t,x=nameOk(n);if(x)return m(x);if(S.closed)return m('Las inscripciones ya están cerradas.');if(!$('ok').checked)return m('Falta aceptar las reglas.');
const b=fm.querySelector('button');b.disabled=true;try{const d=await pide('apuntarse',{p_nombre:n});localStorage.setItem('poker-llaves',JSON.stringify({...mias(),[key(d.nombre)]:d.llave}));fm.reset();render();m(`Apuntado, ${n}. Estás pendiente: envía el Bizum de 40 € al 661\u00a0183\u00a0344 con «${n}» en el concepto y, cuando se acepte, saldrás como pagado. Usa este mismo móvil el día del torneo: es el que abre tus sobres.`)}catch(z){m(z.message)}b.disabled=false};
$('bzc').onclick=async()=>{try{await navigator.clipboard.writeText($('bz').textContent.replace(/\s/g,''));toast('Número copiado')}catch{getSelection().selectAllChildren($('bz'));toast('Mantén pulsado el número para copiarlo')}};
$('add').onsubmit=e=>{e.preventDefault();const n=clean('an'),x=nameOk(n);if(x)return toast(x);mark(`apuntar a ${n}`);S.pre.push({n,paid:false});e.target.reset();render();toast(`${n} apuntado. Falta aceptar su pago.`)};
const tdlg=()=>{const A=alive(),T=tablesOf(A),q=A.filter(p=>p.t===tcur).sort((a,b)=>a.s-b.s),oth=T.filter(t=>t!==tcur),cn=t=>A.filter(p=>p.t===t).length;$('tt').textContent=`${tn(tcur)}: ${q.length} ${q.length===1?'jugador':'jugadores'}`;
$('tin').innerHTML=!oth.length?'<p>Es la única mesa. Si queréis, se pueden sortear otra vez los sitios.</p><div class="acts"><button class="main" data-act="draw">Sortear los sitios</button></div>':`<h3>¿A qué mesa pasa?</h3><div class="pick">${oth.map(t=>`<button data-to="${t}" aria-pressed="${t===tto}">${tn(t)} (${cn(t)})</button>`).join('')}</div><div class="acts" style="margin-top:0"><button class="main" data-act="pull" data-t="${tcur}" data-to="${tto}">Sacar a uno por sorteo</button></div><h3>O elige tú a quién</h3><div class="pick">${q.map(p=>`<button data-w="${S.P.indexOf(p)}" aria-pressed="${S.P.indexOf(p)===twho}">${esc(p.name)}</button>`).join('')}</div>${twho!=null?`<div class="acts" style="margin-top:0"><button class="main" data-act="mv">✓ Mover a ${esc(S.P[twho].name)}</button></div>`:''}<h3>Cerrar la mesa</h3><p class="mut">${A.length<=9*oth.length?`Sus ${q.length} jugadores se reparten por sorteo entre las demás.`:'Todavía no caben todos en las demás.'}</p><div class="acts" style="margin-bottom:0"><button data-act="shut" data-t="${tcur}" ${A.length<=9*oth.length?'':'disabled'}>Cerrar y repartir</button></div>`};
const pot=()=>sum(prizes(equiv(),bolsa()).slice(0,alive().length))+sum(S.quedan);
const psum=()=>{const d=pot()-sum([...$('pf').querySelectorAll('input')].map(i=>Math.max(0,+i.value||0))),ok=Math.abs(d)<.005;$('pr').textContent=ok?'Cuadra.':d>0?`Faltan ${eur(d)} por repartir.`:`Sobran ${eur(-d)}.`;$('pok').disabled=!ok};
$('pf').oninput=psum;
$('pactb').onclick=()=>{if(pend().length){toast('Antes hay que abrir los sobres pendientes.');return goTo('sobres')}const A=alive(),t=pot(),b=Math.floor(t/A.length);$('pi').textContent=`Hay ${eur(t)} por repartir, contando los sobres cerrados. Pon lo que se lleva cada uno.${S.quedan.includes(0)?` En los sobres cerrados queda ${bolTxt(S.quedan.filter(v=>!v).length)}: decidid aparte para quién.`:''}`;$('pf').innerHTML=A.map((p,i)=>`<label class="two" style="margin-top:8px"><span style="align-self:center">${esc(p.name)}</span><input type="number" min="0" inputmode="decimal" id="pa${S.P.indexOf(p)}" value="${b+(i<t-b*A.length?1:0)}"></label>`).join('');psum();$('pdl').showModal()};
$('pok').onclick=()=>{mark('pacto');S.pact={};alive().forEach(p=>{const i=S.P.indexOf(p);S.pact[i]=+$('pa'+i).value||0});parar();say('Pacto en la mesa final');$('pdl').close();render();goTo('directo')};
// Desde Mando: quién cae y quién lo elimina, en una sola ventana; y abrir el sobre de quien toque.
const elegir=i=>{vic=i;$('abd').close();const p=S.P[vic];$('et').textContent=`${names(p.by)}, ${p.by.length>1?'elegid':'elige'} un sobre`;$('es').textContent=`Por eliminar a ${p.name}.`;$('choose').innerHTML=S.env.map((x,i)=>x.o?'':`<button class="env" data-e="${i}" aria-label="Sobre ${i+1}"></button>`).join('');$('choose').hidden=false;$('bigenv').hidden=true;$('bigenv').classList.remove('open');$('ew').textContent='';$('ec').textContent='Ahora no';$('env').showModal()};
const eldlg=()=>{const A=alive(),c=sel!=null&&S.P[sel]&&!S.P[sel].pos?S.P[sel]:null,bt=(q,a,on)=>`<div class="pick">${q.slice().sort((x,y)=>x.s-y.s).map(p=>{const i=S.P.indexOf(p);return`<button data-${a}="${i}" aria-pressed="${on(i)}">${esc(p.name)}</button>`}).join('')}</div>`;
$('eli').innerHTML=c?`<h3>Cae ${esc(c.name)}</h3><div class="acts" style="margin-top:0"><button id="elv">Cambiar</button></div><h3>¿Quién lo elimina?</h3><p class="mut"><small>Quien ha ganado el último bote en el que tenía fichas. Si lo empatan, marca a todos.</small></p>`+bt(A.filter(p=>p!==c&&p.t===c.t),'mata',i=>kills.includes(i)):'<h3>¿Quién cae?</h3>'+tablesOf(A).map(t=>`<p class="mut">${tn(t)}</p>`+bt(A.filter(p=>p.t===t),'cae',()=>false)).join('');
$('elo').hidden=$('els').hidden=!c;$('elo').disabled=$('els').disabled=!kills.length};
const abdlg=()=>{const q=pend();$('abi').innerHTML=q.length?`<ul>${q.map(i=>`<li class="row"><span>${esc(names(S.P[i].by))}<br><small class="mut" style="font-weight:400">Por eliminar a ${esc(S.P[i].name)}</small></span><button class="main" data-open="${i}">Abrir sobre</button></li>`).join('')}</ul>`:'<p>No hay sobres por abrir. Apunta antes la eliminación.</p>'};
// Espera a que termine de guardarse lo anterior antes de pedir otra cosa.
const libre=async()=>{await new Promise(r=>setTimeout(r,0));for(let i=0;enviando&&i<80;i++)await new Promise(r=>setTimeout(r,100))};
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;if(!ac&&window.AudioContext)try{ac=new AudioContext()}catch{}
if(d.v)goTo(d.v);if(d.x)$(d.x).close();
if(d.pay){const p=S.pre[d.pay];mark(`pago de ${p.n}`);p.paid=!p.paid;if(p.paid&&S.P.length&&!S.closed)enter(p.n);render()}
if(d.falta){const p=S.pre[d.falta];mark(p.falta?`llegada de ${p.n}`:`${p.n} sin llegar`);p.falta=!p.falta;if(!p.falta&&S.P.length&&!S.closed)enter(p.n);render()}
if(d.nov){const p=S.pre[d.nov];if(p.nov||confirm(`¿${p.n} no viene? Sus 40 € cuentan para premios y sobres. Si se los devuelves, pulsa «Devuelto».`)){mark(`${p.n} no viene`);p.nov=!p.nov;if(S.P.length)S.ent+=p.nov?1:-1;say(p.nov?`${p.n} no viene`:`${p.n} al final viene`);render()}}
if(d.dev){const p=S.pre[d.dev];if(confirm(`¿Le has devuelto los 40 € a ${p.n}? Su entrada deja de contar.`)){mark(`devolución a ${p.n}`);if(p.nov&&S.P.length)S.ent--;p.paid=p.falta=p.nov=false;render()}}
if(d.del){const p=S.pre.splice(d.del,1)[0];mark(`borrar a ${p.n}`);toast(`${p.n}, borrado de la lista.`);render()}
if(d.out){mark(`cobro de ${S.P[d.out].name}`);S.P[d.out].paid=!S.P[d.out].paid;render()}
if(d.demo&&org&&!busy()){if(d.demo==='fill'){mark('jugadores de prueba');NM.filter(n=>!nameOk(n)).slice(0,22).forEach(n=>S.pre.push({n,paid:true,x:1}));render()}else if(confirm('Se borra la partida y los jugadores de prueba. Los inscritos de verdad se quedan. ¿Seguro?'))pide('reiniciar').then(()=>toast('A cero.'),z=>toast(z.message))}
if(d.c){if(d.c==='run')run();else if(d.c==='prev')lev(-1);else if(d.c==='next')lev(1);else{mark('reloj');pon(Math.max(0,Math.min(dur(S.lv),rest()+60*d.c)));clock()}}
if(d.act){$('tdl').close();const a=d.act;if(a==='draw')draw();if(a==='run')run();if(a==='pull')pull(+d.t,+d.to);if(a==='shut')shut(+d.t);if(a==='open')abrir();if(a==='mv'&&S.P[twho]&&!S.P[twho].pos){mark('cambio de mesa');move(S.P[twho],tto);render()}if(a==='mesas'||a==='sobres')goTo(a);if(a==='pays'){goTo('mando');$('ph').scrollIntoView({block:'center'})}if(a==='cash')goTo('mando');if(a==='elim'&&!rc()&&!busy()&&!isDone()){sel=null;kills=[];eldlg();$('eld').showModal()}if(a==='abre'){abdlg();$('abd').showModal()}}
if(b.classList.contains('felt')){tcur=+d.t;tto=small(tcur);twho=null;tdlg();$('tdl').showModal()}
else if(b.closest('#tin')&&!d.act){if(d.to)tto=+d.to;if(d.w)twho=twho===+d.w?null:+d.w;tdlg()}
if(d.p){sel=+d.p;kills=[];foto=huella();const p=S.P[sel];$('sn').textContent=p.name;$('stack').value=S.cnt?p.st:'';$('shr').hidden=!rc();$('shk').hidden=rc();$('rbt').textContent=p.rb<2?`Con el Bizum recibido, ¿con cuánto vuelve? Lleva ${p.rb} de 2 recompras${p.rb?` (${recTxt(p)})`:''}.`:`Ya ha recomprado 2 veces (${recTxt(p)}).`;$('rbs').hidden=p.rb>1;$('kill').disabled=true;$('by').innerHTML=alive().filter(x=>x!==p&&x.t===p.t).map(x=>`<button data-k="${S.P.indexOf(x)}" aria-pressed="false">${esc(x.name)}</button>`).join('');$('sheet').showModal()}
if(d.k){const k=+d.k;kills=kills.includes(k)?kills.filter(x=>x!==k):[...kills,k].slice(-3);$('by').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',kills.includes(+x.dataset.k)));$('kill').disabled=!kills.length}
if(d.open)elegir(+d.open);
if(d.cae){sel=+d.cae;kills=[];foto=huella();eldlg()}if(d.mata){const k=+d.mata;kills=kills.includes(k)?kills.filter(x=>x!==k):[...kills,k].slice(-3);eldlg()}
if(d.e){const v=vic,by=S.P[v].by,z=[...$('choose').children];z.forEach(x=>x.disabled=true);libre().then(()=>{if(!S.P[v]?.by)throw Error('La eliminación no se ha guardado. Apúntala otra vez.');return pide('abrir_sobre',{p_victima:v,p_sobre:+d.e,p_llaves:Object.values(mias())})}).then(r=>{$('choose').hidden=true;$('amt').textContent=imp(r.importe);$('bigenv').hidden=false;$('bigenv').offsetWidth;$('bigenv').classList.add('open');$('ew').textContent=r.importe===0?`Una partida de bolos gratis para ${names(by)}.`:by.length>1?`${eur(r.importe/by.length)} para cada uno.`:`${r.importe} € para ${names(by)}.`;$('ec').textContent='Seguir';beep(r.importe>=50||r.importe===0?4:1)},x=>{$('env').close();toast(x.message);leer()})}});
$('snd').onclick=()=>{snd=!snd;render();beep(1)};$('tm').onclick=run;
document.addEventListener('keydown',e=>{if(e.code==='Space'&&org&&!$('v-directo').hidden&&!$('live').hidden&&!e.target.closest('button,input,dialog')){e.preventDefault();run()}});
$('savest').onclick=()=>{mark('recuento');S.P[sel].st=Math.max(0,Math.round(+$('stack').value||0));S.cnt=true;$('sheet').close();render()};$('cx').onclick=()=>$('sheet').close();
// Si el otro organizador lo apunta mientras tengo la ventana abierta, no se apunta dos veces.
let foto='';const huella=()=>{const p=S.P[sel];return p?[p.name,p.pos,p.rb,rc()].join():''},vale=()=>{if(huella()===foto&&kills.every(k=>!S.P[k].pos))return true;$('sheet').close();$('eld').close();toast('Ha cambiado algo de este jugador mientras lo tenías abierto. Míralo antes de repetir.',1);return false};
const out=by=>{if(!vale())return false;const p=S.P[sel];mark(`salida de ${p.name}`);p.pos=alive().length;p.by=by;say(by?`${names(by)} ${by.length>1?'eliminan':'elimina'} a ${p.name}`:`${p.name} se va sin recompra`);if(alive().length===1){parar();say(`Gana ${alive()[0].name}`)}$('sheet').close();toast(by?`${p.name}, puesto ${p.pos}. ${names(by)} ya ${by.length>1?'pueden':'puede'} abrir sobre.`:`${p.name}, puesto ${p.pos}.`,1);render();return true};
$('home').onclick=()=>out(null);$('kill').onclick=()=>out(kills.slice());
$('els').onclick=()=>{if(out(kills.slice()))$('eld').close()};$('elo').onclick=()=>{const v=sel;if(out(kills.slice())){$('eld').close();elegir(v)}};$('eli').addEventListener('click',e=>{if(e.target.id==='elv'){sel=null;kills=[];eldlg()}});
$('rbs').onclick=e=>{const b=e.target.closest('[data-rb]');if(!b||!vale())return;const p=S.P[sel],q=+b.dataset.rb;if(p.rb>1)return;mark(`recompra de ${p.name}`);p.re=[...rec(p),q];p.rb++;S.ent++;p.st=q*FE;say(`${p.name} recompra con ${eur(q)}: ${f(q*FE)} fichas`);$('sheet').close();toast(`${p.name}: ${f(q*FE)} fichas por ${eur(q)}. Hay ${eur(bolsa())} en premios.`,1);render()};
$('ec').onclick=()=>$('env').close();
$('tcall').onclick=()=>{let k=30;clearInterval(callT);const show=()=>{$('cn').textContent=k;$('cp').textContent=k?'Si se acaba, pasa o tira las cartas.':'Se acabó: pasa si no hay apuesta; si la hay, tira las cartas.'};show();$('clk').showModal();callT=setInterval(()=>{k--;show();if(k===10)beep(1);if(k<=0){clearInterval(callT);beep(3)}},1000)};$('clk').onclose=()=>clearInterval(callT);
$('undo').onclick=()=>{if(!busy())pide('deshacer').then(d=>toast(`Deshecho: ${d.hecho}.`+(S.P.length&&!S.run&&!isDone()?' El reloj está en pausa.':'')),z=>toast(z.message))};
// Toda la web a pantalla completa, para el monitor: se puede cambiar de pestaña y ver el sorteo sin salir.
$('fs').hidden=!document.fullscreenEnabled;$('fs').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen().catch(()=>toast('Este navegador no deja. Prueba con Ctrl + Cmd + F.'));
document.addEventListener('fullscreenchange',()=>$('fs').textContent=document.fullscreenElement?'Salir':'Pantalla completa');
$('full').onclick=async()=>{try{await $('tv').requestFullscreen()}catch{scrollTo({top:0,behavior:'smooth'})}};
// Acceso de los organizadores: cuentas creadas a mano en Supabase.
$('acc').onclick=async()=>{if(!org)return $('log-in').showModal();await sb.auth.signOut();ver=-1;leer()};
$('lf').onsubmit=async e=>{e.preventDefault();if(!sb)return $('lm').textContent='Falta conectar la base de datos.';$('lm').textContent='Entrando…';const{error}=await sb.auth.signInWithPassword({email:$('le').value.trim(),password:$('lp').value});$('lp').value='';
if(error)return $('lm').textContent=/fetch/i.test(error.message)?'Sin conexión.':'Correo o contraseña incorrectos.';ver=-1;await leer();if(!org){$('lm').textContent='Esa cuenta no es de organizador.';return sb.auth.signOut()}$('lm').textContent='';$('log-in').close();goTo('mando')};
// Reloj: cada móvil cuenta hasta S.end con la hora del servidor. Al llegar a cero, avisa para pasar de nivel.
let uq=-1,av=0;setInterval(()=>{if(!S.run)return;const q=rest();if(q===uq)return;const a=uq;uq=q;clock();if(a>60&&q<=60&&S.lv<LV.length-1){beep(1);toast(`Queda 1 minuto. Después: ${bl(S.lv+1)}`)}},200);
setInterval(()=>{if(S.run&&!rest()&&S.lv<LV.length-1&&!enviando&&Date.now()>av){av=Date.now()+2000+Math.random()*2000;rpc('al_dia').then(d=>recibir(d),()=>{})}},500);
// Cambios al instante por Supabase Realtime; por si se corta, también cada 15 s y al volver a la página.
secrets();render();view(location.hash.slice(1));leer();
if(sb)sb.channel('torneo').on('postgres_changes',{event:'UPDATE',schema:'public',table:'torneo'},()=>leer()).subscribe();
setInterval(()=>{if(!document.hidden)leer()},CONFIG.cada||15000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)leer()});addEventListener('online',leer);
// La pantalla del organizador, o la que enseñe el reloj a pantalla completa, no se apaga durante la partida.
let luz=null;setInterval(async()=>{if(luz||!navigator.wakeLock||document.hidden||!(document.fullscreenElement||org&&S.run))return;try{luz=await navigator.wakeLock.request('screen');luz.addEventListener('release',()=>luz=null)}catch{}},5000);
