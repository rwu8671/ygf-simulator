// The rules, shared by the page and checked again by the database (setup.sql does the same maths).
// A bowl follows from its seed, so the server can replay it and work out the score itself.
{
const BROTH={bone:'Herbal beef bone broth',tomato:'Sweet and sour tomato broth',golden:'Spicy and sour golden broth',chicken:'Chicken broth with fish maw',dry:'Chili oil dry mix'};
const P=2147483647,nx=s=>s*48271%P,first=n=>nx(nx(nx(1+n%(P-1)))),pick=(s,a,b)=>a+Math.floor(s/1000)%(b-a+1),BK=Object.keys(BROTH);
const L=FOOD.L,all=Object.keys(L),grp=(...g)=>all.filter(k=>g.includes(L[k][2])),tex=t=>all.filter(k=>L[k][6].includes(t));
const LIMIT=[45,40,35]; // seconds for each bowl
// use nothing but these trays (and at least 3 kinds) and the bowl is worth half as much again
const BONUS=[['noodles and meat',grp(0,1)],['vegetables and mushrooms',grp(5,6)],['seafood and balls',grp(2,3)],['tofu and vegetables',grp(4,5)],['meat and mushrooms',grp(1,6)],['noodles and seafood',grp(0,2)],
['green food',['bok','napa','spinach','daisy','youmai','broccoli','kelp']],['balls and eggs',grp(3)],['white food',['udon','mixian','vermi','niangao','cheese','fishball','quail','basa','squid','yiner','enoki']],['fried food',['ramen','youtiao','suan','puff','xiangling','mianjin','fishtofu']],['chewy food',tex('w')],['crunchy food',tex('c')]];
function order(seed){let s=first(seed);const target=pick(s,60,135);s=nx(s);const bonus=pick(s,0,BONUS.length-1);s=nx(s);return{target,bonus,broth:BK[pick(s,0,4)]}}
// weights come off a fixed stream: the nth piece taken always uses the nth number
const stream=seed=>first(seed*31+17);
function weigh(s,k){s=nx(s);return[s,pick(s,L[k][3],L[k][4])]}
const pure=(items,b)=>items.length>0&&items.every(p=>BONUS[b][1].includes(p.k)),kinds=items=>new Set(items.map(p=>p.k)).size;
// closeness first (1000 for a perfect hit, nothing past 0.24 lb off), then up to double for time left, then the bonus
const left=(r,ms)=>Math.max(0,Math.floor((LIMIT[r]*1000-ms)*100/(LIMIT[r]*1000)));
function score(items,o,r,ms){const end=items.reduce((a,p)=>a+p.w,0),d=end-o.target,a=Math.abs(d),base=a?Math.max(0,900-36*a):1000,pct=left(r,ms),clean=pure(items,o.bonus)&&kinds(items)>2;let pts=Math.floor(base*(100+pct)/100);if(clean)pts=Math.floor(pts*3/2);return{end,d,base,pct,clean,pts}}
window.RULES={BROTH,BONUS,LIMIT,order,stream,weigh,score,pure,kinds,left};
}
