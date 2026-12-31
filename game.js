// The page: name screen, countdown, the bar, the clock, receipts and the leaderboard.
{
const $=i=>document.getElementById(i),{L,G}=FOOD,{BROTH,BONUS,LIMIT}=RULES,K=Object.keys(L),lb=n=>(n/100).toFixed(2),ROUNDS=LIMIT.length;
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),num=n=>Number(n||0).toLocaleString('en-US'),HOME=location.origin+location.pathname;
const quiet=matchMedia('(prefers-reduced-motion:reduce)').matches,wide=matchMedia('(min-width:860px),(orientation:landscape) and (max-height:520px)');
let mem={snd:true,name:'',best:0};try{mem=Object.assign(mem,JSON.parse(localStorage.ygf||'{}'))}catch(e){}const keep=()=>{try{localStorage.ygf=JSON.stringify(mem)}catch(e){}};
let S=null,ac,kit=null,kb=false;kit=new Kitchen($('scene'));
const beep=(f,d=.07,t=0,ty='sine',v=.08)=>{if(!mem.snd)return;try{ac=ac||new (window.AudioContext||webkitAudioContext)();const o=ac.createOscillator(),g=ac.createGain(),n=ac.currentTime+t;o.type=ty;o.frequency.value=f;g.gain.setValueAtTime(v,n);g.gain.exponentialRampToValueAtTime(.001,n+d);o.connect(g).connect(ac.destination);o.start(n);o.stop(n+d)}catch(e){}};
const tot=()=>S.items.reduce((a,p)=>a+p.w,0),say=t=>{$('say').textContent='';setTimeout(()=>$('say').textContent=t,60)};
if(kit)kit.onHit=(k,v)=>beep(95+900/(L[k][3]+L[k][4])+Math.random()*30,.1,0,'triangle',Math.min(.2,v*.014));

// the bar
$('tabs').innerHTML='<button data-g="b" id="bt0">Bonus</button>'+G.map((g,i)=>`<button data-g="${i}">${g}</button>`).join('');
$('groups').innerHTML=G.map((g,i)=>`<h2 id="g${i}">${g}</h2><div class="pans">`+K.filter(k=>L[k][2]===i).map(k=>{const f=L[k],n=K.indexOf(k);return `<button class="pan" id="p-${k}" data-k="${k}"><s style="background-position:${n%8/7*100}% ${(n/8|0)/7*100}%"></s>${f[0]}<span lang="zh-Hans">${f[1]}</span><span>${f[3]===f[4]?'always '+lb(f[3]):lb(f[3])+' to '+lb(f[4])} lb</span><i hidden>Bonus</i><b hidden></b></button>`}).join('')+'</div>').join('');
$('tabs').onclick=e=>{const b=e.target.closest('button');if(!b)return;only(b.dataset.g==='b');if(b.dataset.g==='b')$('groups').scrollTop=0;else $('groups').scrollTo({top:$('g'+b.dataset.g).offsetTop-6,behavior:quiet?'auto':'smooth'})};
// show every tray, or just the ones that count for the bonus
function only(on){const l=S?BONUS[S.o.bonus][1]:K;$('bt0').setAttribute('aria-pressed',on);G.forEach((_,i)=>{const h=on&&!l.some(k=>L[k][2]===i);$('g'+i).hidden=$('g'+i).nextElementSibling.hidden=h});for(const k of K)$('p-'+k).hidden=on&&!l.includes(k)}
function info(k){const f=k&&L[k];$('info').innerHTML=f?`<p><strong>${f[0]} <span lang="zh-Hans">${f[1]}</span></strong> ${f[5]}</p>`:'<p><strong>Tap to take one, hold to keep grabbing.</strong> Every piece weighs a little different.</p>'}

// S is one game: {run (null when offline), r, seeds, total, diffs, pts} plus the bowl being filled
function ui(){if(!S)return;const p=S.phase,pick=p==='pick',b=BONUS[S.o.bonus],ok=!S.items.length||RULES.pure(S.items,S.o.bonus),n=RULES.kinds(S.items);
 $('rnd').textContent=`Bowl ${S.r+1} of ${ROUNDS}`;$('tgt').textContent=lb(S.o.target)+' lb';$('score').textContent=num(S.total);
 $('bonus').className=!ok?'lost':n>2?'won':'';$('bonus').innerHTML=`<b>×1.5</b> ${ok?`Only ${b[0]}<small>${Math.min(3,n)} of 3 kinds</small>`:`<s>Only ${b[0]}</s><small>Bonus gone</small>`}`;
 $('back').textContent=`Put back (${S.backs})`;$('back').disabled=!pick||!S.backs||!S.items.length;$('weigh').disabled=!pick||!S.items.length;
 const c={};S.items.forEach(x=>c[x.k]=(c[x.k]||0)+1);for(const k of K){const e=$('p-'+k),q=e.querySelector('b');q.hidden=!c[k];q.textContent=c[k]||'';e.querySelector('i').hidden=!b[1].includes(k)}
 $('app').dataset.phase=p;$('groups').inert=!pick;$('bar').hidden=p==='done'||p==='over';$('bill').hidden=!$('bar').hidden;$('scene').setAttribute('aria-label',`Your bowl on the scale with ${S.items.length} ${S.items.length===1?'piece':'pieces'}. Drag to turn it.`);
 if(!S.weighing)kit&&kit.show(p==='done'||p==='over'?lb(tot()):'-.--')}
function clock(){const l=LIMIT[S.r]*1000,ms=S.phase==='pick'?Math.min(l,performance.now()-S.t0):S.phase==='ready'?0:S.ms,left=l-ms,s=Math.ceil(left/1000);
 $('secs').textContent=s;$('mult').textContent='×'+(1+RULES.left(S.r,ms)/100).toFixed(2);$('app').dataset.live=1;$('fill').style.transform=`scaleX(${left/l})`;$('clock').classList.toggle('hot',s<=10&&S.phase==='pick');
 if(S.phase==='pick'){if(s<=10&&s!==S.tick&&s>0){S.tick=s;beep(s<=3?1050:800,.06,0,'square',.05);if(s===10)say('Ten seconds left.')}if(left<=0)return weigh(true);S.raf=requestAnimationFrame(clock)}}
const show=(i,on)=>$(i).hidden=!on;

let wait=false;
async function play(){if(wait)return;wait=true;$('note').textContent='';const name=$('name').value.trim().replace(/\s+/g,' ');
 const bad=t=>{$('note').textContent=t;$('name').focus();wait=false};if(!/^[\p{L}\p{N}](?:[\p{L}\p{N} _.-]{0,14}[\p{L}\p{N}])$/u.test(name))return bad('Use 2 to 16 letters or numbers.');
 $('playB').disabled=true;$('playB').textContent='Setting the table…';let g=null,off=false;
 try{const j=await NET.join(name);if(j.error){bad({taken:'Someone already has that name. Try another.',name:'Pick a different name.',busy:'It’s very busy right now. Try again in a minute.'}[j.error]||'Pick a different name.');return}mem.name=j.name;keep();g=await NET.run();if(g.error){bad('That’s a lot of games. Take a short break.');return}}
 catch(e){off=true}finally{$('playB').disabled=false;$('playB').textContent='Play'}
 await physics;
 wait=false;if(off){mem.name=name;keep()}close('menu');S={run:off?null:g.run,r:0,total:0,diffs:[],pts:[],used:[]};bowl(off?local():g.seed)}
const local=()=>{let s;do s=1+Math.floor(Math.random()*2e9);while(S&&S.used.includes(RULES.order(s).bonus));return s};
function bowl(seed){cancelAnimationFrame(S.raf);Object.assign(S,{seed,o:RULES.order(seed),s:RULES.stream(seed),items:[],moves:[],backs:3,phase:'ready',ms:0,tick:0,weighing:false,res:null,sent:null});S.used.push(S.o.bonus);
 if(kit)kit.clear();info();only(false);ui();clock();$('groups').scrollTop=$('tabs').scrollLeft=0;say(`Bowl ${S.r+1}. ${lb(S.o.target)} pounds. Bonus for using only ${BONUS[S.o.bonus][0]}, at least 3 kinds. ${LIMIT[S.r]} seconds.`);
 const g=S;let n=3;const cd=$('cd');cd.hidden=false;const tick=()=>{if(S!==g||g.phase!=='ready')return;if(n){cd.textContent=n;cd.style.animation='none';cd.offsetWidth;cd.style.animation='';beep(520,.08);n--;g.cd=setTimeout(tick,1000);return}cd.hidden=true;beep(880,.2);g.phase='pick';g.t0=performance.now();ui();clock();if(kb)$('groups').querySelector('.pan').focus({preventScroll:true})};tick()}

let lastAdd=0;function add(k){if(!S||S.phase!=='pick')return;const t=performance.now();if(t-lastAdd<70)return;lastAdd=t;if(S.items.length>=60){stop();$('info').innerHTML='<p><strong>The bowl is full.</strong> Sixty pieces is the limit.</p>';return}
 let w;[S.s,w]=RULES.weigh(S.s,k);S.items.push({k,w});S.moves.push(k);if(kit)kit.add(k);beep(420,.03,0,'sine',.035);info(k);ui();if(kb)say(`${L[k][0]}. ${S.items.length} in the bowl.`)}
function weigh(up){if(!S||S.phase!=='pick'||!up&&!S.items.length)return;stop();cancelAnimationFrame(S.raf);S.ms=up?LIMIT[S.r]*1000:Math.min(LIMIT[S.r]*1000,Math.round(performance.now()-S.t0));S.phase='weigh';S.weighing=true;ui();clock();if(up){beep(200,.5,0,'sawtooth',.06);say('Time’s up.');$('cd').textContent='Time!';$('cd').hidden=false}
 const g=S,end=tot(),t0=performance.now();send(g);let last=0;const step=t=>{if(S!==g||g.phase!=='weigh')return;const q=quiet?1:Math.min(1,(t-t0)/1400);if(q<1){kit&&kit.show(lb(Math.max(0,Math.round(end*(1-(1-q)**3)+(1-q)*(Math.random()*18-9)))));if(t-last>90){last=t;beep(520+q*300,.03,0,'square',.025)}requestAnimationFrame(step);return}$('cd').hidden=true;g.weighing=false;done()};requestAnimationFrame(step)}
// the database works out the real score from the moves; its number wins
function send(g){if(!g.run)return;const r=g.r;g.sent=NET.bowl(g.run,r,g.moves,g.ms).then(x=>{g.reply=x;if(S===g&&g.r===r&&g.phase==='done'&&x.pts!==g.res.pts){g.total+=x.pts-g.res.pts;g.pts[r]=x.pts;g.res.pts=x.pts;ui();bill()}return true},()=>false)}
const off=d=>d?`${lb(Math.abs(d))} lb ${d>0?'over':'under'}`:'on the dot';
function done(){const x=S.res=RULES.score(S.items,S.o,S.r,S.ms),a=Math.abs(x.d);if(!S.items.length){x.pts=0;x.base=0}S.total+=x.pts;S.diffs.push(x.d);S.pts.push(x.pts);S.phase='done';if(kit)kit.pour(S.o.broth);
 if(!a)[523,659,784,1047].forEach((f,i)=>beep(f,.22,i*.1,'triangle',.13));else beep(a<4?440:220,.25,0,'triangle',.12);ui();bill();$('bill').scrollTop=0;$('next').focus({preventScroll:true});say(`${lb(x.end)} pounds, ${off(x.d)}. ${num(x.pts)} points.`)}
function bill(){const x=S.res,a=Math.abs(x.d);show('end',false);show('bl',true);show('share',false);
 $('bt').textContent=!a?'On the dot!':a===1?'One hundredth off':a<=4?'So close':a<=12?'Not bad':x.d>0?'Too heavy':'Still hungry';$('bs').textContent=`${S.items.length?BROTH[S.o.broth]+'.':'Nothing in the bowl.'}`;
 $('bl').innerHTML=`<dt class="t">Your bowl</dt><dd class="t">${lb(x.end)} lb</dd><dt>Target</dt><dd>${lb(S.o.target)} lb</dd><dt>Difference</dt><dd>${off(x.d)}</dd><dt>Closeness</dt><dd>${num(x.base)}</dd><dt>Time left, ${Math.max(0,LIMIT[S.r]-S.ms/1000).toFixed(1)} s</dt><dd>×${(1+x.pct/100).toFixed(2)}</dd><dt>Bonus, only ${BONUS[S.o.bonus][0]}</dt><dd>${x.clean?'×1.50':'missed'}</dd>`;
 $('bx').innerHTML=`<strong>+${num(x.pts)} points</strong>`;$('next').disabled=false;$('next').textContent=S.r+1<ROUNDS?'Next bowl':'Final score'}

async function next(){const g=S;if(g.phase==='over'){$('next').disabled=true;await again();return}
 const b=$('next'),t=b.textContent;b.disabled=true;b.textContent='One second…';let ok=true;if(g.run){ok=await g.sent;if(!ok){send(g);ok=await g.sent}}
 if(S!==g)return;const fail=()=>{b.disabled=false;b.textContent='Try again';$('bs').textContent='The leaderboard isn’t answering, so this bowl isn’t saved yet.';show('alone',true)};if(!ok)return fail();
 if(g.r+1<ROUNDS){let s;if(g.run)try{s=(await NET.next(g.run)).seed}catch(e){if(S===g)fail();return}if(S!==g)return;show('alone',false);b.disabled=false;g.r++;bowl(s||local())}else{show('alone',false);b.disabled=false;b.textContent=t;over()}}
$('alone').onclick=()=>{S.run=null;show('alone',false);next()};
async function again(){const b=$('next');b.textContent='Setting the table…';let g=null;try{g=await NET.run()}catch(e){}b.disabled=false;if(g&&g.error){b.textContent='Play again';$('bs').textContent='That’s a lot of games. Take a short break.';return}S={run:g?g.run:null,r:0,total:0,diffs:[],pts:[],used:[]};bowl(g?g.seed:local())}
async function over(){const g=S,r=g.reply;g.phase='over';if(g.run&&r&&r.total!=null)g.total=r.total;const nb=g.total>mem.best;if(nb){mem.best=g.total;keep()}ui();
 $('bt').textContent=num(g.total)+' points';show('bl',false);show('end',true);show('share',true);$('next').textContent='Play again';$('bill').scrollTop=0;$('next').focus({preventScroll:true});
 $('bs').textContent=!g.run?'You played offline, so this one isn’t on the leaderboard.':r&&r.rank?(r.best===g.total?(r.players<2?'You’re first on the leaderboard.':`Your best yet. Number ${num(r.rank)} of ${num(r.players)}.`):`Saved. Your best is still ${num(r.best)}, number ${num(r.rank)} of ${num(r.players)}.`):'Saved.';
 $('bx').innerHTML=g.diffs.map((d,i)=>`Bowl ${i+1}: ${off(d)}, ${num(g.pts[i])}`).join('<br>');say($('bt').textContent+'. '+$('bs').textContent);$('endrows').innerHTML='<li class="m">Loading…</li>';rows($('endrows'),await top(),10,g.total)}

// leaderboard: everyone's best game, kept for good
let cache=null;async function top(){try{return cache=await NET.top()}catch(e){return null}}
const row=r=>`<li${r.me?' class="me"':''}><b>${r.rank}</b><span>${esc(r.name)}${r.me?' (you)':''}</span><strong>${num(r.score)}</strong></li>`;
function rows(el,d,n){el.innerHTML=!d?'<li class="m">The leaderboard isn’t answering right now.</li>':!d.rows.length?'<li class="m">No scores yet. Yours could be the first.</li>':d.rows.filter((r,i)=>i<n||r.me).map(row).join('')}
async function board(){open('stats');$('rows').innerHTML='<li class="m">Loading…</li>';const d=await top();rows($('rows'),d,100);$('count').textContent=d&&d.players?`${num(d.players)} ${d.players===1?'player':'players'}, ${num(d.games)} ${d.games===1?'game':'games'}`:'';
 const m=d&&d.me;show('mineB',m&&m.recent.length);$('mine').innerHTML=m?m.recent.map(x=>`<li><span>${new Date(x.at).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'})}</span><strong>${num(x.score)}</strong></li>`).join(''):''}

$('next').onclick=next;$('weigh').onclick=()=>weigh();$('all').onclick=$('allM').onclick=board;
$('back').onclick=()=>{if(S.phase!=='pick'||!S.backs||!S.items.length)return;const p=S.items.pop();S.moves.push('-');S.backs--;kit&&kit.pop();beep(150,.1,0,'triangle',.12);ui();say(`Put back ${L[p.k][0]}. ${S.items.length} left.`)};
$('share').onclick=async()=>{const text=`YGF Simulator: ${num(S.total)} points\n${S.diffs.map((d,i)=>`Bowl ${i+1}: ${off(d)}`).join('\n')}`,url=HOME+'?from=share';
 if(navigator.share&&matchMedia('(pointer:coarse)').matches){try{await navigator.share({text,url});return}catch(e){if(e.name==='AbortError')return}}
 try{await navigator.clipboard.writeText(text+'\n'+url);$('share').textContent='Copied'}catch(e){$('bs').textContent=text+' '+url}setTimeout(()=>$('share').textContent='Share',2000)};
let hold=0,rep=0,held=false;function stop(){clearTimeout(hold);clearInterval(rep);hold=rep=0}
$('groups').addEventListener('pointerdown',e=>{kb=false;const b=e.target.closest('.pan');if(!b||e.button)return;held=false;stop();hold=setTimeout(()=>{held=true;add(b.dataset.k);rep=setInterval(()=>add(b.dataset.k),190)},380)});
for(const t of['pointerup','pointercancel','blur'])addEventListener(t,stop);$('groups').addEventListener('pointerleave',stop);$('groups').addEventListener('scroll',()=>{if(!held)stop()});$('groups').addEventListener('contextmenu',e=>e.preventDefault());addEventListener('keydown',()=>kb=true);
$('groups').addEventListener('click',e=>{const b=e.target.closest('.pan');if(!b)return;if(held){held=false;return}add(b.dataset.k)});
$('groups').addEventListener('pointerover',e=>{const b=e.target.closest('.pan');if(b&&e.pointerType==='mouse'&&!rep)info(b.dataset.k)});

// dialogs
const open=i=>{if(!$(i).open)$(i).showModal();$(i).scrollTop=0},close=i=>$(i).open&&$(i).close();
async function menu(){$('note').textContent='';$('name').value=mem.name;open('menu');rows($('menurows'),cache||{rows:[]},5);if(!cache)$('menurows').innerHTML='<li class="m">Loading…</li>';const d=await top();rows($('menurows'),d,5);if(d&&d.me&&!mem.name&&!$('name').value)$('name').value=d.me.name||''}
$('form').onsubmit=e=>{e.preventDefault();play()};$('menu').addEventListener('cancel',e=>e.preventDefault());$('statsX').onclick=()=>close('stats');
let q=0;$('menuB').onclick=()=>{const live=S&&S.phase!=='over',b=$('menuB');if(live&&!q){q=setTimeout(()=>{q=0;b.textContent='Quit'},3000);b.textContent='Quit game?';return}clearTimeout(q);q=0;b.textContent='Quit';if(S){cancelAnimationFrame(S.raf);clearTimeout(S.cd)}S=null;$('weigh').disabled=$('back').disabled=true;$('cd').hidden=true;$('app').dataset.phase='menu';delete $('app').dataset.live;only(false);for(const k of K)$('p-'+k).querySelector('b').hidden=$('p-'+k).querySelector('i').hidden=true;if(kit){kit.clear();demo()}$('bar').hidden=false;$('bill').hidden=true;menu()};
let sure=0;$('forget').onclick=async()=>{const b=$('forget');if(!sure){sure=1;b.textContent='Tap again to delete';setTimeout(()=>{sure=0;b.textContent='Delete my scores'},4000);return}try{await NET.forget();location.reload()}catch(e){b.textContent='The leaderboard isn’t answering'}};
const sl=()=>{$('snd').textContent=mem.snd?'Sound on':'Sound off';$('snd').setAttribute('aria-pressed',mem.snd)};$('snd').onclick=()=>{mem.snd=!mem.snd;keep();sl()};sl();
function demo(){if(!kit)return;physics.then(()=>{if(S)return;const hush=kit.onHit;kit.onHit=null;['wide','beef','fudai','bok','lotus','shrimp','corn','fishball','woodear','enoki','blood','crab','quail','xiangling','broccoli'].forEach((k,i)=>setTimeout(()=>{if(!S)kit.add(k)},i*110));setTimeout(()=>kit.onHit=hush,3500);kit.show('-.--')},()=>{})}
info();$('weigh').disabled=$('back').disabled=true;// cover first; the username screen opens when it lifts
$('app').inert=true;top();$('coverB').focus({preventScroll:true});$('coverB').onclick=()=>{const c=$('cover');$('coverB').onclick=null;beep(520,.08);beep(780,.14,.09);$('app').inert=false;c.classList.add('out');setTimeout(()=>c.hidden=true,quiet?0:380);demo();menu()};
window.game={add,get S(){return S},kit};
}
