// Talks to the database. The key below is the public one, made to sit in a web page; it can only call the mala_* functions.
{
const URL_='https://jghxwhubrcvrhgqlpgzn.supabase.co',KEY='sb_publishable_8B9MvdJqVBOzy9yDPt51Dw_nHFhHhlL';
let token=null;try{token=localStorage.malaToken}catch(e){}
const fresh=()=>{token=crypto.randomUUID?crypto.randomUUID():'10000000-1000-4000-8000-100000000000'.replace(/[018]/g,c=>(+c^crypto.getRandomValues(new Uint8Array(1))[0]&15>>+c/4).toString(16));try{localStorage.malaToken=token}catch(e){}};
const src=/[?&]from=share/.test(location.search)?'share':/linkedin|lnkd/i.test(document.referrer+navigator.userAgent+location.search)?'linkedin':document.referrer?'other':'direct';
async function call(name,args={}){const c=new AbortController(),t=setTimeout(()=>c.abort(),9000);try{const r=await fetch(`${URL_}/rest/v1/rpc/mala_${name}`,{method:'POST',signal:c.signal,headers:{apikey:KEY,'content-type':'application/json'},body:JSON.stringify(args)});if(!r.ok){const e=new Error('http '+r.status);e.status=r.status;throw e}return await r.json()}finally{clearTimeout(t)}}
window.NET={known:()=>!!token,
 start:(mode,daily)=>{if(!token)fresh();return call('start',{p_token:token,p_mode:mode,p_daily:daily,p_source:src})},
 finish:(game,orders)=>call('finish',{p_token:token,p_game:game,p_orders:orders}),
 board:b=>call('board',{p_board:b,p_token:token}),me:()=>token?call('me',{p_token:token}):Promise.resolve(null),crowd:()=>call('crowd'),rename:()=>call('rename',{p_token:token}),
 forget:async()=>{if(token)await call('forget',{p_token:token});token=null;try{for(const k of['malaToken','malaGame','malaSend','malaDot3'])localStorage.removeItem(k)}catch(e){}}};
}
