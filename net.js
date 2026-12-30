// Talks to the database. The key below is the public one, made to sit in a web page; it can only call the mala_* functions.
{
const URL_='https://jghxwhubrcvrhgqlpgzn.supabase.co',KEY='sb_publishable_8B9MvdJqVBOzy9yDPt51Dw_nHFhHhlL';
let token=null;try{token=localStorage.malaToken}catch(e){}
const fresh=()=>{token=crypto.randomUUID?crypto.randomUUID():'10000000-1000-4000-8000-100000000000'.replace(/[018]/g,c=>(+c^crypto.getRandomValues(new Uint8Array(1))[0]&15>>+c/4).toString(16));try{localStorage.malaToken=token}catch(e){}};
const src=/[?&]from=share/.test(location.search)?'share':/linkedin|lnkd/i.test(document.referrer+navigator.userAgent+location.search)?'linkedin':document.referrer?'other':'direct';
async function once(name,args){const c=new AbortController(),t=setTimeout(()=>c.abort(),8000);try{const r=await fetch(`${URL_}/rest/v1/rpc/mala_${name}`,{method:'POST',signal:c.signal,headers:{apikey:KEY,'content-type':'application/json'},body:JSON.stringify(args)});if(!r.ok){const e=new Error('http '+r.status);e.status=r.status;throw e}return await r.json()}finally{clearTimeout(t)}}
// a dropped connection gets two more tries; every call is safe to repeat
async function call(name,args={}){for(let i=0;;i++)try{return await once(name,args)}catch(e){if(e.status&&e.status<500||i>1)throw e;await new Promise(r=>setTimeout(r,400+i*900))}}
window.NET={
 join:name=>{if(!token)fresh();return call('join',{p_token:token,p_name:name,p_source:src})},
 run:()=>call('run',{p_token:token}),next:run=>call('next',{p_token:token,p_run:run}),
 bowl:(run,r,moves,ms)=>call('bowl',{p_token:token,p_run:run,p_r:r,p_moves:moves,p_ms:ms}),
 top:()=>call('top',{p_token:token}),
 forget:async()=>{if(token)await call('forget',{p_token:token});token=null;try{for(const k of['malaToken','malaGame','malaSend','malaDot3','ygf'])localStorage.removeItem(k)}catch(e){}}};
}
