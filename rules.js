// The rules, shared by the page and checked again by the database (setup.sql does the same maths).
// Everything in a game follows from its seed, so the server can replay a game and work out the score itself.
{
const BROTH={bone:['Herbal beef bone broth','b'],tomato:['Sweet and sour tomato broth','t'],golden:['Spicy and sour golden broth','g'],chicken:['Chicken broth with fish maw','c'],dry:['Chili oil dry mix','d']};
const TEX={s:'something that soaks up broth',c:'something crunchy',w:'something chewy',r:'something rich',f:'something fresh and green'};
const P=2147483647,nx=s=>s*48271%P,first=n=>nx(nx(nx(1+n%(P-1)))),pick=(s,a,b)=>a+Math.floor(s/1000)%(b-a+1),MULT={live:1,peek:1.5,blind:2},BK=Object.keys(BROTH);
const L=()=>FOOD.L,kinds=(it,...g)=>new Set(it.filter(p=>!g.length||g.includes(L()[p.k][2])).map(p=>p.k)).size,has=(it,...k)=>it.some(p=>k.includes(p.k));
const WANT=[['Any mix you like',()=>true],
['With noodles and 2 kinds of meat',i=>kinds(i,0)>0&&kinds(i,1)>1],
['At least 8 different things',i=>kinds(i)>7],
['No meat, seafood, balls or duck blood',i=>!kinds(i,1,2,3)&&!has(i,'blood')],
['At least 4 different vegetables',i=>kinds(i,5)>3],
['With 3 kinds of tofu or bean',i=>kinds(i,4)>2],
['Seafood lover: 2 kinds from the seafood trays',i=>kinds(i,2)>1],
['With 2 kinds of mushroom and a quail egg',i=>kinds(i,6)>1&&has(i,'quail')],
['No noodles or starch',i=>!kinds(i,0)],
['With 3 kinds of balls, eggs or lucky bags',i=>kinds(i,3)>2]];
// order r (0, 1, 2...) of a game
function order(seed,r){let b=0,o;for(let i=0;i<=r;i++){let s=first(seed+i*104729);const target=pick(s,60,135);s=nx(s);const want=i?pick(s,1,9):0;s=nx(s);if(i){let q=pick(s,0,3);b=q>=b?q+1:q}o={target,want,broth:BK[b]}}return o}
// weights come off a fixed stream: the nth piece taken in an order always uses the nth number
const stream=(seed,r)=>first(seed*31+r*7919+17);
function weigh(s,k){s=nx(s);return[s,pick(s,L()[k][3],L()[k][4])]}
function score(items,o,mode){const end=items.reduce((a,p)=>a+p.w,0),d=end-o.target,a=Math.abs(d),ok=WANT[o.want][1](items),loves=k=>L()[k][7].includes(BROTH[o.broth][1]);
 let base=Math.round((a?Math.max(0,800-40*a):1000)*MULT[mode]);if(!ok)base=Math.round(base/2);
 const near=a<=15,m=near?new Set(items.filter(p=>loves(p.k)).map(p=>p.k)).size:0,tx=Object.keys(TEX).filter(t=>items.some(p=>L()[p.k][6].includes(t))),mb=Math.min(100,m*10),tb=near?tx.length*20:0;
 return{end,d,ok,base,mb,m,tb,miss:Object.keys(TEX).find(t=>!tx.includes(t))||'',pts:base+mb+tb}}
window.RULES={BROTH,TEX,WANT,order,stream,weigh,score};
}
