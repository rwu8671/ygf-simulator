// The page: start screen, the bar, orders, receipts, results and leaderboards.
{
const $=i=>document.getElementById(i),{L,G}=FOOD,{BROTH,TEX,WANT}=RULES,K=Object.keys(L),lb=n=>(n/100).toFixed(2),PRICE=13.99;
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),num=n=>Number(n||0).toLocaleString('en-US');
const MODE={live:'Easy',peek:'Real',blind:'Blind'},HOME='https://rwu8671.github.io/ygf-simulator/';
let mem={mode:'live',snd:true,best:{}};const load=(k,d)=>{try{return JSON.parse(localStorage[k])??d}catch(e){return d}},save=(k,v)=>{try{v==null?localStorage.removeItem(k):localStorage[k]=JSON.stringify(v)}catch(e){}};
mem=Object.assign(mem,load('malaDot3',{}));const keep=()=>save('malaDot3',mem);
let S=null,peekT=0,busy=false,ac,kit=null;try{kit=new Kitchen($('scene'))}catch(e){$('nogl').hidden=false}
const beep=(f,d=.07,t=0,ty='sine',v=.08)=>{if(!mem.snd)return;try{ac=ac||new (window.AudioContext||webkitAudioContext)();const o=ac.createOscillator(),g=ac.createGain(),n=ac.currentTime+t;o.type=ty;o.frequency.value=f;g.gain.setValueAtTime(v,n);g.gain.exponentialRampToValueAtTime(.001,n+d);o.connect(g).connect(ac.destination);o.start(n);o.stop(n+d)}catch(e){}};
const tot=()=>S.items.reduce((a,p)=>a+p.w,0),loves=k=>L[k][7].includes(BROTH[S.o.broth][1]),say=t=>{$('say').textContent='';setTimeout(()=>$('say').textContent=t,60)};

// the bar
$('tabs').innerHTML=G.map((g,i)=>`<button data-g="${i}">${g}</button>`).join('');
$('groups').innerHTML=G.map((g,i)=>`<h2 id="g${i}">${g}</h2><div class="pans">`+K.filter(k=>L[k][2]===i).map(k=>{const f=L[k],n=K.indexOf(k);return `<button class="pan" id="p-${k}" data-k="${k}"><s style="background-position:${n%8/7*100}% ${(n/8|0)/7*100}%"></s>${f[0]}<span lang="zh-Hans">${f[1]}</span><span>${f[3]===f[4]?'always '+lb(f[3]):lb(f[3])+' to '+lb(f[4])} lb</span><i hidden>Match</i><b hidden></b></button>`}).join('')+'</div>').join('');
$('tabs').onclick=e=>{const b=e.target.closest('button');if(b)$('groups').scrollTo({top:$('g'+b.dataset.g).offsetTop-6,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})};
function info(k){if(!k){$('info').innerHTML='<p><strong>Tap to take one, hold to keep grabbing.</strong> Weights vary piece by piece. <em>Trays marked Match go well with this broth.</em></p>';return}
 const f=L[k];$('info').innerHTML=`<p><strong>${f[0]} <span lang="zh-Hans">${f[1]}</span></strong> ${f[5]} <em>Good in ${Object.values(BROTH).filter(b=>f[7].includes(b[1])).map(b=>b[0].toLowerCase()).join(', ').replace(/, ([^,]*)$/,' or $1')}.</em></p>`}
function reading(){if(busy||!kit)return;kit.show(!S?'0.00':S.phase!=='pick'||S.mode==='live'||peekT?lb(tot()):'-.--')}
function ui(){if(!S)return;const pick=S.phase==='pick',see=S.mode==='live'||peekT||!pick;
 $('rnd').textContent=`${S.day?'Today’s bowl':'Order'} ${S.r+1} of ${S.rounds}`;$('tgt').textContent=lb(S.o.target)+' lb';$('want').textContent=BROTH[S.o.broth][0];$('want2').textContent=WANT[S.o.want][0];$('score').textContent=num(S.score);
 $('back').textContent=`Put back (${S.backs})`;$('back').disabled=!pick||!S.backs||!S.items.length||busy;
 $('peek').hidden=S.mode==='live';$('peek').textContent=S.mode==='blind'?'No peeks':`Peek (${S.peeks})`;$('peek').disabled=!pick||!S.peeks||!!peekT||busy;$('weigh').disabled=!pick||!S.items.length||busy;
 $('read').textContent=!kit&&see?`On the scale: ${lb(tot())} lb`:'';
 const n={};S.items.forEach(p=>n[p.k]=(n[p.k]||0)+1);for(const k of K){const p=$('p-'+k),b=p.querySelector('b');b.hidden=!n[k];b.textContent=n[k]||'';p.querySelector('i').hidden=!loves(k)}
 $('bar').hidden=!pick;$('bill').hidden=pick;$('scene').setAttribute('aria-label',`Your bowl on the scale with ${S.items.length} pieces. Drag to turn it.`);reading()}

// a game is {id, seed, mode, rounds, day, r, moves (one list per order), diffs, pts, score}; the rest is worked out from those
const store=()=>save('malaGame',S&&S.phase!=='over'?{id:S.id,seed:S.seed,mode:S.mode,rounds:S.rounds,day:S.day,r:S.r,moves:S.moves,diffs:S.diffs,pts:S.pts,score:S.score,peeks:S.peeks,phase:S.phase}:null);
function lay(old){clearTimeout(peekT);peekT=0;busy=false;S.o=RULES.order(S.seed,S.r);S.s=RULES.stream(S.seed,S.r);S.items=[];S.backs=3;S.phase='pick';if(!old){S.moves[S.r]=[];S.peeks=S.mode==='peek'?2:0}if(kit)kit.clear();
 if(old)for(const m of S.moves[S.r]){if(m==='-'){S.items.pop();S.backs--}else take(m)}if(kit)S.items.forEach(p=>kit.add(p.k,1));info();ui();store();$('groups').scrollTop=0}
function take(k){let w;[S.s,w]=RULES.weigh(S.s,k);S.items.push({k,w});return w}
function begin(g){S={id:g.game||null,seed:g.seed,mode:g.mode,rounds:g.rounds,day:g.day||null,r:0,moves:[],diffs:[],pts:[],score:0};lay();say(`Order 1. ${lb(S.o.target)} pounds. ${WANT[S.o.want][0]}.`);if(kb)$('groups').querySelector('.pan').focus({preventScroll:true})}
let wait=false;
async function play(daily){if(wait)return;const mode=daily?'peek':mem.mode;wait=true;$('note').textContent='Setting the table…';let g=null;
 try{g=await NET.start(mode,daily);if(g.error)g=null}catch(e){}wait=false;$('note').textContent='';
 if(!g){if(daily){$('note').textContent='Today’s bowls need a connection, and the leaderboard isn’t answering. Free play still works.';return}g={seed:1+Math.floor(Math.random()*2e9),mode,rounds:5}}
 mem.name=g.name||mem.name;keep();
 if(g.done){close('menu');await board('daily');return}
 const s=load('malaGame');close('menu');if(s&&s.id&&s.id===g.game)resume(s);else begin(g)}
function resume(s){S={...s,phase:'pick'};const done=s.phase==='done';lay(1);S.peeks=s.peeks;if(done){S.phase='done';S.res=RULES.score(S.items,S.o,S.mode);kit&&kit.pour(S.o.broth);bill()}store();ui()}

function add(k){if(!S||S.phase!=='pick'||busy)return;if(S.items.length>=60){stop();$('info').innerHTML='<p><strong>The bowl is full.</strong> Sixty pieces is the limit.</p>';return}
 take(k);S.moves[S.r].push(k);if(kit)kit.add(k);beep(150+Math.random()*70,.09,.42,'triangle',.16);info(k);ui();store();if(kb||S.mode==='live'&&!rep)say(`${L[k][0]}. ${S.items.length} in the bowl${S.mode==='live'?', '+lb(tot())+' pounds':''}.`)}
function weigh(){if(busy||!S||S.phase!=='pick'||!S.items.length)return;stop();busy=true;clearTimeout(peekT);peekT=0;ui();
 const end=tot(),t0=performance.now(),g=S,r=S.r,quiet=matchMedia('(prefers-reduced-motion:reduce)').matches;let last=0;
 const step=t=>{if(S!==g||S.r!==r||S.phase!=='pick')return;const q=quiet?1:Math.min(1,(t-t0)/1300);if(q<1){kit&&kit.show(lb(Math.max(0,Math.round(end*(1-(1-q)**3)+(1-q)*(Math.random()*18-9)))));if(t-last>90){last=t;beep(520+q*300,.03,0,'square',.025)}requestAnimationFrame(step);return}busy=false;finish()};requestAnimationFrame(step)}
function finish(){const x=S.res=RULES.score(S.items,S.o,S.mode),a=Math.abs(x.d);S.score+=x.pts;S.diffs.push(x.d);S.pts.push(x.pts);S.phase='done';if(kit)kit.pour(S.o.broth);
 if(!a)[523,659,784,1047].forEach((f,i)=>beep(f,.22,i*.1,'triangle',.13));else beep(a<4?440:220,.25,0,'triangle',.12);store();ui();bill();$('bill').scrollTop=0;$('next').focus({preventScroll:true})}
const off=d=>d?`${lb(Math.abs(d))} lb ${d>0?'over':'under'}`:'on the dot';
function bill(){const {end,d,ok,base,mb,m,tb,miss,pts}=S.res,a=Math.abs(d);$('share').hidden=$('toBoard').hidden=$('toMenu').hidden=true;
 $('bt').textContent=!a?'On the dot!':a===1?'One hundredth off':a<=4?'So close':a<=12?'Not bad':d>0?'That bowl got away from you':'Still hungry';
 $('bs').textContent=(ok?'Filled the way they asked. ':`Half points, they asked for this: ${WANT[S.o.want][0].toLowerCase()}. `)+(a>15?'Get within 0.15 lb to earn the taste bonuses.':miss?`Next time add ${TEX[miss]}.`:'Every texture is in there.');
 const g={};S.items.forEach(p=>{(g[p.k]=g[p.k]||[0,0])[0]++;g[p.k][1]+=p.w});
 $('bl').innerHTML=`<dt class="t">Your bowl</dt><dd class="t">${lb(end)} lb</dd><dt>Target</dt><dd>${lb(S.o.target)} lb</dd><dt>Difference</dt><dd>${off(d)}</dd><dt>Weight points</dt><dd>${num(base)}</dd><dt>Broth match, ${m} ${m===1?'item':'items'}</dt><dd>${mb}</dd><dt>Mix of textures</dt><dd>${tb}</dd>`;
 $('bx').innerHTML=`<strong>+${num(pts)} points</strong>`;$('next').textContent=S.r+1<S.rounds?'Next order':'See final score';
 $('bi').hidden=false;$('bi').innerHTML=`<summary>What was in it, $${(end*PRICE/100).toFixed(2)}</summary><dl>${Object.entries(g).map(([k,v])=>`<dt>${v[0]} × ${L[k][0]}</dt><dd>${lb(v[1])}</dd>`).join('')}<dt>At $${PRICE} a pound</dt><dd>$${(end*PRICE/100).toFixed(2)}</dd></dl>`}

async function over(){S.phase='over';const g=S,key=g.day?'':g.mode,nb=key&&g.score>(mem.best[key]||0);if(nb){mem.best[key]=g.score;keep()}
 $('bt').textContent=num(g.score)+' points';$('bs').textContent=g.day?'Today’s bowls are done. New ones at midnight Pacific.':nb?`New personal best on ${MODE[g.mode]}.`:`Your best on ${MODE[g.mode]}: ${num(mem.best[key])}`;$('bi').hidden=true;
 $('bl').innerHTML=g.diffs.map((x,i)=>`<dt>${lb(RULES.order(g.seed,i).target)} lb</dt><dd>${off(x)}</dd>`).join('');$('next').textContent=g.day?'Free play':'Play again';$('share').hidden=$('toBoard').hidden=$('toMenu').hidden=false;$('bill').scrollTop=0;$('next').focus({preventScroll:true});
 $('bx').textContent=g.id?'Saving your score…':'Played offline, so this one isn’t on the leaderboard.';if(!g.id){store();return}
 save('malaSend',{id:g.id,moves:g.moves});store();const r=await send();if(S!==g||g.phase!=='over')return;g.rank=r;
 $('bx').textContent=!r?'Couldn’t reach the leaderboard. Your score will be sent next time you open the game.':r.bad?'The leaderboard turned this one down, so it isn’t counted.':r.players<2?`Saved as ${mem.name}. You’re the first on this board.`:`Saved as ${mem.name}. Ranked ${num(r.rank)} of ${num(r.players)}${r.beat>0?`, better than ${r.beat}% of players`:''}.`;say($('bt').textContent+'. '+$('bx').textContent)}
async function send(){const p=load('malaSend');if(!p)return null;try{const r=await NET.finish(p.id,p.moves);save('malaSend',null);return r}catch(e){if(e.status===400||e.status===404){save('malaSend',null);return{bad:1}}return null}}

$('next').onclick=()=>{if(S.phase==='over'){if(S.day){open('menu')}else play(false);return}if(S.r+1<S.rounds){S.r++;lay();say(`Order ${S.r+1}. ${lb(S.o.target)} pounds. ${BROTH[S.o.broth][0]}. ${WANT[S.o.want][0]}.`);if(kb)$('groups').querySelector('.pan').focus({preventScroll:true})}else over()};
$('share').onclick=async()=>{const day=S.day?new Date(S.day+'T12:00').toLocaleDateString('en-US',{month:'short',day:'numeric'}):MODE[S.mode],text=`YGF Simulator, ${day}\n${S.diffs.map((d,i)=>`${lb(RULES.order(S.seed,i).target)} lb: ${off(d)}`).join('\n')}\n${num(S.score)} points${S.rank&&S.rank.beat>0?`, better than ${S.rank.beat}% of players`:''}`,url=HOME+'?from=share';
 if(navigator.share&&matchMedia('(pointer:coarse)').matches){try{await navigator.share({text,url});return}catch(e){if(e.name==='AbortError')return}}
 try{await navigator.clipboard.writeText(text+'\n'+url);$('share').textContent='Copied'}catch(e){$('bx').textContent=text+' '+url}setTimeout(()=>$('share').textContent='Share result',2000)};
$('toBoard').onclick=()=>board(S.day?'daily':S.mode);$('toMenu').onclick=()=>open('menu');
$('weigh').onclick=weigh;
$('back').onclick=()=>{if(S.phase!=='pick'||busy||!S.backs||!S.items.length)return;const p=S.items.pop();S.moves[S.r].push('-');S.backs--;kit&&kit.pop();beep(150,.1,0,'triangle',.12);ui();store();say(`Put back ${L[p.k][0]}. ${S.items.length} left.`)};
$('peek').onclick=()=>{if(!S.peeks||peekT||busy)return;S.peeks--;peekT=setTimeout(()=>{peekT=0;ui()},2500);beep(700,.08);ui();store();say(`The scale says ${lb(tot())} pounds.`)};
let hold=0,rep=0,held=false,kb=false;function stop(){clearTimeout(hold);clearInterval(rep);hold=rep=0}
$('groups').addEventListener('pointerdown',e=>{kb=false;const b=e.target.closest('.pan');if(!b||e.button)return;held=false;stop();hold=setTimeout(()=>{held=true;add(b.dataset.k);rep=setInterval(()=>add(b.dataset.k),190)},380)});
for(const t of['pointerup','pointercancel','blur'])addEventListener(t,stop);$('groups').addEventListener('pointerleave',stop);$('groups').addEventListener('contextmenu',e=>e.preventDefault());addEventListener('keydown',()=>kb=true);
$('groups').addEventListener('click',e=>{const b=e.target.closest('.pan');if(!b)return;if(held){held=false;return}add(b.dataset.k)});
$('groups').addEventListener('pointerover',e=>{const b=e.target.closest('.pan');if(b&&e.pointerType==='mouse'&&!rep)info(b.dataset.k)});

// dialogs
const open=i=>{if(i==='menu')menu();if(!$(i).open)$(i).showModal();$(i).scrollTop=0},close=i=>$(i).open&&$(i).close();
function menu(){const s=S&&S.phase!=='over'&&S.items;$('go').hidden=!s;$('note').textContent='';$('who').textContent=mem.name?`Playing as ${mem.name}.`:'';document.querySelectorAll('input[name=mode]').forEach(r=>r.checked=r.value===mem.mode)}
document.querySelectorAll('input[name=mode]').forEach(r=>r.onchange=()=>{mem.mode=r.value;keep()});
$('daily').onclick=()=>play(true);$('free').onclick=()=>play(false);$('go').onclick=()=>close('menu');$('menuB').onclick=()=>open('menu');$('boardB').onclick=()=>board('daily');$('boards').onclick=e=>{const b=e.target.closest('[data-b]');if(b)board(b.dataset.b)};
$('menu').addEventListener('cancel',e=>{if(!S)e.preventDefault()});document.querySelectorAll('[data-x]').forEach(b=>b.onclick=()=>{close(b.dataset.x);if(!S)open('menu')});$('stats').addEventListener('close',()=>{if(!S)open('menu')});
let ask=0;async function board(b){open('stats');const id=++ask;document.querySelectorAll('[data-b]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.b===b));$('rows').innerHTML='<li>Loading…</li>';
 try{const [d,me,c]=await Promise.all([NET.board(b),NET.me(),NET.crowd()]);if(id!==ask)return;
  $('rows').innerHTML=d.rows.length?d.rows.map(r=>`<li${r.me?' class="me"':''}><b>${r.rank}</b><span>${esc(r.name)}${r.me?' (you)':''}</span><small>${r.exact?r.exact+' on the dot':''}</small><strong>${num(r.score)}</strong></li>`).join(''):'<li>No scores here yet. Yours could be the first.</li>';$('count').textContent=d.players?`${num(d.players)} ${d.players===1?'player':'players'}`:'';
  $('mine').innerHTML=me?[['Bowls weighed',num(me.bowls)],['On the dot',num(me.exact)],['Average miss',me.avg==null?'none yet':(+me.avg).toFixed(2)+' lb'],['Days played',num(me.days)],['Go-to item',me.fav?esc(me.fav):'none yet']].map(x=>`<dt>${x[0]}</dt><dd>${x[1]}</dd>`).join(''):'<dt>Play a game to start your record.</dt><dd></dd>';if(me){mem.name=me.name;keep()}$('nick').hidden=$('forget').hidden=!me;$('nickn').textContent=me?me.name:'';
  $('crowd').innerHTML=c.bowls?`<p>${num(c.players)} ${c.players===1?'player has':'players have'} weighed ${num(c.bowls)} bowls and hit ${num(c.exact)} on the dot. The average miss is ${(+c.avg).toFixed(2)} lb.</p><h3>Most taken</h3><ol class="top">${c.top.map(t=>`<li><span>${esc(t.name)}</span><i style="width:${t.n/c.top[0].n*100}%"></i><b>${num(t.n)}</b></li>`).join('')}</ol>`:'<p>Nobody has finished a game yet.</p>'}
 catch(e){if(id===ask){$('rows').innerHTML='<li>The leaderboard isn’t answering right now. You can still play.</li>';$('mine').innerHTML=$('crowd').innerHTML=$('count').textContent=''}}}
$('nick').onclick=async()=>{try{mem.name=await NET.rename();$('nickn').textContent=mem.name;keep();say('New name: '+mem.name)}catch(e){}};
let sure=0;$('forget').onclick=async()=>{const b=$('forget');if(!sure){sure=1;b.textContent='Tap again to delete everything';setTimeout(()=>{sure=0;b.textContent='Delete my record'},4000);return}try{await NET.forget();location.reload()}catch(e){b.textContent='Couldn’t reach the database'}};
const sl=()=>{$('snd').textContent=mem.snd?'Sound on':'Sound off';$('snd').setAttribute('aria-pressed',mem.snd)};$('snd').onclick=()=>{mem.snd=!mem.snd;keep();sl()};sl();

send();const old=load('malaGame');
if(old&&old.moves&&old.moves.flat().every(m=>m==='-'||L[m])&&(!old.day||old.day===new Date().toLocaleDateString('en-CA',{timeZone:'America/Los_Angeles'}))){resume(old);open('menu')}else{save('malaGame',null);if(kit)for(const k of ['wide','beef','fudai','bok','lotus','shrimp','corn','fishball','woodear','enoki','blood','crab','quail','xiangling'])kit.add(k);reading();open('menu')}
window.game={add,get S(){return S},kit};
}
