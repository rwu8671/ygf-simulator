-- YGF Simulator: database. Already run on the live project; kept here for reference.
-- The page can only call the public.mala_* functions. The tables sit in a private schema.
create extension if not exists pgcrypto with schema extensions;
create schema malatang;
revoke all on schema malatang from public;

create table malatang.food(k text primary key,name text not null,grp int not null,lo int not null,hi int not null,tex text not null,suits text not null,taken bigint not null default 0);
create table malatang.players(id bigint generated always as identity primary key,token_hash bytea not null unique,name text not null,source text not null default 'direct',created_at timestamptz not null default now(),last_seen timestamptz not null default now());
create index on malatang.players(created_at);
create table malatang.games(id uuid primary key default gen_random_uuid(),player_id bigint not null references malatang.players on delete cascade,seed bigint not null,mode text not null check(mode in('live','peek','blind')),daily date,rounds int not null,started_at timestamptz not null default now(),finished_at timestamptz,score int,exact int,miss int,orders jsonb,diffs int[]);
create index on malatang.games(player_id,started_at);
create unique index on malatang.games(player_id,daily) where daily is not null;
create index on malatang.games(daily,score desc) where finished_at is not null;
create index on malatang.games(mode,score desc) where finished_at is not null and daily is null;
alter table malatang.food enable row level security;alter table malatang.players enable row level security;alter table malatang.games enable row level security;

insert into malatang.food(k,name,grp,lo,hi,tex,suits) values
('wide','Wide glass noodles',0,8,13,'w','bgd'),
('vermi','Mung bean vermicelli',0,6,10,'s','gct'),
('ramen','Instant noodles',0,9,9,'s','td'),
('udon','Udon',0,9,14,'w','bct'),
('mixian','Rice noodles',0,7,11,'s','ctg'),
('niujin','Tendon noodles',0,8,12,'w','d'),
('niangao','Rice cake slices',0,2,3,'w','dt'),
('cheese','Cheese rice cakes',0,2,2,'wr','td'),
('youtiao','Fried dough',0,2,3,'s','c'),
('beef','Beef slices',1,5,8,'r','btgd'),
('lamb','Lamb slices',1,5,8,'r','bd'),
('belly','Pork belly slices',1,4,6,'r','gd'),
('spam','Luncheon meat',1,4,4,'r','td'),
('sausage','Mini sausages',1,3,4,'r','td'),
('suan','Crispy pork',1,3,5,'cr','gd'),
('tripe','Beef tripe',1,3,5,'c','d'),
('shrimp','Shrimp',2,4,6,'r','tgc'),
('basa','Basa fillet',2,5,8,'r','gtc'),
('squid','Scored squid',2,3,5,'w','dg'),
('crab','Crab sticks',2,3,3,'r','tc'),
('fishball','Fuzhou fish balls',3,5,6,'w','ct'),
('beefball','Juicy beef balls',3,5,7,'wr','bd'),
('shrimpball','Shrimp balls',3,4,5,'w','ct'),
('lobster','Lobster balls',3,4,6,'w','tg'),
('taro','Purple potato balls',3,3,4,'w','cd'),
('fishtofu','Fish tofu',3,3,4,'s','btgd'),
('fudai','Fish roe lucky bags',3,4,6,'sr','bct'),
('quail','Quail eggs',3,2,3,'r','tcd'),
('frozen','Frozen tofu',4,4,7,'s','btg'),
('puff','Tofu puffs',4,1,2,'s','tgd'),
('doupi','Tofu skin',4,3,5,'ws','dbg'),
('fuzhu','Tofu sticks',4,2,4,'ws','dbt'),
('xiangling','Crispy tofu rolls',4,1,2,'c','bcd'),
('qianzhang','Tofu knots',4,2,3,'w','bd'),
('mianjin','Gluten puffs',4,1,2,'s','ct'),
('blood','Duck blood',4,5,7,'r','bg'),
('bok','Shanghai bok choy',5,4,8,'f','ctg'),
('napa','Baby napa cabbage',5,4,7,'fs','btg'),
('spinach','Spinach',5,2,4,'f','ct'),
('daisy','Crown daisy greens',5,2,4,'f','gc'),
('youmai','Leaf lettuce',5,2,4,'f','ct'),
('broccoli','Broccoli',5,3,5,'cs','td'),
('sprout','Bean sprouts',5,3,5,'cf','gd'),
('lotus','Lotus root',5,2,4,'c','dt'),
('potato','Potato slices',5,3,4,'s','td'),
('melon','Winter melon',5,4,6,'sf','c'),
('corn','Corn rounds',5,9,13,'f','tcb'),
('bamboo','Bamboo shoots',5,3,5,'c','gdc'),
('kelp','Kelp knots',5,3,5,'w','bc'),
('konjac','Konjac knots',5,3,5,'w','dg'),
('enoki','Enoki',6,4,6,'cs','td'),
('shiitake','Shiitake',6,3,5,'sr','cb'),
('kingoyster','King oyster slices',6,3,5,'w','dt'),
('pinggu','Oyster mushrooms',6,3,5,'s','cg'),
('woodear','Wood ear',6,2,4,'c','dg'),
('yiner','White fungus',6,2,4,'cs','ct')
;
-- the same number stream as rules.js
create function malatang.nx(s bigint) returns bigint language sql immutable set search_path='' as $$select s*48271%2147483647$$;
create function malatang.first(n bigint) returns bigint language sql immutable set search_path='' as $$select malatang.nx(malatang.nx(malatang.nx(1+n%2147483646)))$$;
create function malatang.pick(s bigint,a int,b int) returns int language sql immutable set search_path='' as $$select (a+(s/1000)%(b-a+1))::int$$;
create function malatang.today() returns date language sql stable set search_path='' as $$select (now() at time zone 'America/Los_Angeles')::date$$;

-- replay one order and score it
create function malatang.replay(p_seed bigint,r int,moves jsonb,p_mode text) returns table(pts int,diff int,kept text[]) language plpgsql stable set search_path='' as $$
declare i int;s bigint;target int;want int;b int:=0;q int;m text;f record;ks text[]:='{}';ws int[]:='{}';backs int:=0;tot int;a int;ok boolean;base int;cnt int;n int;suit text;nb int;nt int;
begin
 for i in 0..r loop s:=malatang.first(p_seed+i*104729::bigint);target:=malatang.pick(s,60,135);s:=malatang.nx(s);want:=case when i>0 then malatang.pick(s,1,9) else 0 end;s:=malatang.nx(s);if i>0 then q:=malatang.pick(s,0,3);b:=case when q>=b then q+1 else q end;end if;end loop;
 suit:=substr('btgcd',b+1,1);s:=malatang.first(p_seed*31+r*7919::bigint+17);
 if jsonb_typeof(moves)<>'array' or jsonb_array_length(moves) not between 1 and 63 then raise exception 'bad order';end if;
 for m in select jsonb_array_elements_text(moves) loop
  if m='-' then backs:=backs+1;if backs>3 or cardinality(ks)=0 then raise exception 'bad order';end if;ks:=ks[1:cardinality(ks)-1];ws:=ws[1:cardinality(ws)-1];continue;end if;
  select lo,hi into f from malatang.food where k=m;if not found or cardinality(ks)>=60 then raise exception 'bad order';end if;
  s:=malatang.nx(s);ks:=ks||m;ws:=ws||malatang.pick(s,f.lo,f.hi);
 end loop;
 if cardinality(ks)=0 then raise exception 'bad order';end if;
 select sum(x) into tot from unnest(ws) x;diff:=tot-target;a:=abs(diff);
 with it as(select distinct d.k,d.grp,d.tex,d.suits from malatang.food d where d.k=any(ks)),g as(select count(*) filter(where grp=0) g0,count(*) filter(where grp=1) g1,count(*) filter(where grp=2) g2,count(*) filter(where grp=3) g3,count(*) filter(where grp=4) g4,count(*) filter(where grp=5) g5,count(*) filter(where grp=6) g6,count(*) al,count(*) filter(where suits like '%'||suit||'%') fit,(select count(distinct c) from it t2,regexp_split_to_table(t2.tex,'') c) tx from it)
 select case want when 0 then true when 1 then g0>0 and g1>1 when 2 then al>7 when 3 then g1+g2+g3=0 and not 'blood'=any(ks) when 4 then g5>3 when 5 then g4>2 when 6 then g2>1 when 7 then g6>1 and 'quail'=any(ks) when 8 then g0=0 else g3>2 end,least(100,fit*10),tx*20 into ok,nb,nt from g;
 base:=round((case when a=0 then 1000 else greatest(0,800-40*a) end)*(case p_mode when 'live' then 1 when 'peek' then 1.5 else 2 end)::numeric);if not ok then base:=round(base/2.0);end if;
 pts:=base+case when a<=15 then nb+nt else 0 end;kept:=ks;return next;
end$$;

-- food nicknames instead of typed names: nothing personal, nothing to moderate
create function malatang.new_name() returns text language sql volatile set search_path='' as $$select (array['Spicy','Numbing','Slurpy','Golden','Bouncy','Crispy','Silky','Steamy','Sizzling','Chewy','Hungry','Speedy','Lucky','Tangy','Cozy','Bold','Mellow','Extra','Late Night','Double'])[1+floor(random()*20)::int]||' '||(array['Lotus Root','Wood Ear','Tofu Puff','Fish Ball','Lucky Bag','Quail Egg','Enoki','Shiitake','Rice Cake','Kelp Knot','Bok Choy','Corn Round','Crab Stick','Udon','Fish Tofu','Bean Sprout','Bamboo Shoot','Noodle','Napa','Shrimp'])[1+floor(random()*20)::int]||' '||(10+floor(random()*990)::int)$$;
create function malatang.who(p_token uuid) returns bigint language sql stable set search_path='' as $$select id from malatang.players where token_hash=extensions.digest(p_token::text,'sha256')$$;

create function public.mala_start(p_token uuid,p_mode text,p_daily boolean,p_source text default 'direct') returns jsonb language plpgsql security definer set search_path='' as $$
declare pid bigint;nm text;g malatang.games;d date:=malatang.today();
begin
 if p_token is null or p_mode not in('live','peek','blind') then raise exception 'bad request';end if;
 pid:=malatang.who(p_token);
 if pid is null then
  if (select count(*) from malatang.players where created_at>now()-interval '1 hour')>=5000 then return jsonb_build_object('error','busy');end if;
  insert into malatang.players(token_hash,name,source) values(extensions.digest(p_token::text,'sha256'),malatang.new_name(),case when p_source in('linkedin','share','direct') then p_source else 'other' end) on conflict(token_hash) do update set last_seen=now() returning id into pid;
 else update malatang.players set last_seen=now() where id=pid;end if;
 select name into nm from malatang.players where id=pid;
 if p_daily then
  insert into malatang.games(player_id,seed,mode,daily,rounds) values(pid,1+('x'||substr(encode(extensions.digest('malatang '||d::text,'sha256'),'hex'),1,8))::bit(32)::bigint%2000000000,'peek',d,3) on conflict(player_id,daily) where daily is not null do nothing;
  select * into g from malatang.games where player_id=pid and daily=d;
 else
  if (select count(*) from malatang.games where player_id=pid and started_at>now()-interval '1 hour')>=120 then return jsonb_build_object('error','busy');end if;
  insert into malatang.games(player_id,seed,mode,rounds) values(pid,1+floor(random()*2000000000)::bigint,p_mode,5) returning * into g;
 end if;
 return jsonb_build_object('game',g.id,'seed',g.seed,'mode',g.mode,'rounds',g.rounds,'day',g.daily,'name',nm,'done',g.finished_at is not null,'score',g.score,'diffs',g.diffs);
end$$;

create function malatang.standing(g malatang.games) returns jsonb language sql stable set search_path='' as $$
 with b as(select player_id,max(score) s from malatang.games where finished_at is not null and case when g.daily is null then daily is null and mode=g.mode else daily=g.daily end group by player_id)
 select jsonb_build_object('players',count(*),'rank',1+count(*) filter(where s>g.score),'beat',case when count(*)>1 then round(100.0*count(*) filter(where s<g.score and player_id<>g.player_id)/(count(*)-1)) end) from b$$;

create function public.mala_finish(p_token uuid,p_game uuid,p_orders jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare g malatang.games;r int;x record;tot int:=0;ds int[]:='{}';ps int[]:='{}';al text[]:='{}';
begin
 select * into g from malatang.games where id=p_game and player_id=malatang.who(p_token) for update;
 if not found then raise exception 'no such game';end if;
 if g.finished_at is null then
  if jsonb_typeof(p_orders)<>'array' or jsonb_array_length(p_orders)<>g.rounds then raise exception 'bad order';end if;
  if now()-g.started_at<g.rounds*interval '3 seconds' then raise exception 'too fast';end if;
  for r in 0..g.rounds-1 loop select * into x from malatang.replay(g.seed,r,p_orders->r,g.mode);tot:=tot+x.pts;ds:=ds||x.diff;ps:=ps||x.pts;al:=al||x.kept;end loop;
  update malatang.games set finished_at=now(),score=tot,diffs=ds,orders=p_orders,exact=(select count(*) from unnest(ds) v where v=0),miss=(select sum(abs(v)) from unnest(ds) v) where id=g.id returning * into g;
  update malatang.players set last_seen=now() where id=g.player_id;
  perform 1 from malatang.food where k=any(al) order by k for update;
  update malatang.food f set taken=taken+c.n from(select v,count(*) n from unnest(al) v group by v) c where f.k=c.v;
 end if;
 return malatang.standing(g)||jsonb_build_object('score',g.score,'diffs',g.diffs,'pts',ps);
end$$;

-- p_board: 'daily', 'live', 'peek' or 'blind'
create function public.mala_board(p_board text,p_token uuid default null) returns jsonb language sql stable security definer set search_path='' as $$
 with me as(select malatang.who(p_token) id),b as(select distinct on(g.player_id) g.player_id,p.name,g.score,g.exact,g.finished_at from malatang.games g join malatang.players p on p.id=g.player_id where g.finished_at is not null and case when p_board='daily' then g.daily=malatang.today() else g.daily is null and g.mode=p_board end order by g.player_id,g.score desc,g.finished_at),
 r as(select *,rank() over(order by score desc) rk,row_number() over(order by score desc,finished_at) n from b)
 select jsonb_build_object('day',malatang.today(),'players',(select count(*) from r),'rows',coalesce((select jsonb_agg(jsonb_build_object('rank',rk,'name',name,'score',score,'exact',exact,'me',player_id is not distinct from (select id from me)) order by n) from r where n<=20 or player_id=(select id from me)),'[]'))$$;

create function public.mala_me(p_token uuid) returns jsonb language sql stable security definer set search_path='' as $$
 with p as(select * from malatang.players where id=malatang.who(p_token)),g as(select * from malatang.games where player_id=(select id from p) and finished_at is not null)
 select case when exists(select 1 from p) then jsonb_build_object('name',(select name from p),'since',(select created_at from p),'games',count(*),'bowls',coalesce(sum(rounds),0),'exact',coalesce(sum(exact),0),'avg',round(sum(miss)::numeric/nullif(sum(rounds),0)/100,3),'best',(select coalesce(jsonb_object_agg(mode,s),'{}') from(select mode,max(score) s from g where daily is null group by mode) z),'days',count(distinct daily),
 'fav',(select f.name from g g2,jsonb_array_elements(g2.orders) o,jsonb_array_elements_text(o) k join malatang.food f on f.k=k.value group by f.name order by count(*) desc,f.name limit 1)) end from g$$;

create function public.mala_crowd() returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('players',count(distinct player_id),'bowls',coalesce(sum(rounds),0),'exact',coalesce(sum(exact),0),'avg',round(sum(miss)::numeric/nullif(sum(rounds),0)/100,3),'top',(select coalesce(jsonb_agg(jsonb_build_object('name',name,'n',taken) order by taken desc,name),'[]') from(select name,taken from malatang.food where taken>0 order by taken desc,name limit 8) t)) from malatang.games where finished_at is not null$$;

create function public.mala_rename(p_token uuid) returns text language plpgsql security definer set search_path='' as $$declare n text;begin update malatang.players set name=malatang.new_name() where id=malatang.who(p_token) returning name into n;return n;end$$;
create function public.mala_forget(p_token uuid) returns boolean language plpgsql security definer set search_path='' as $$begin delete from malatang.players where id=malatang.who(p_token);return found;end$$;

revoke all on all functions in schema malatang from public;
revoke all on function public.mala_start(uuid,text,boolean,text),public.mala_finish(uuid,uuid,jsonb),public.mala_board(text,uuid),public.mala_me(uuid),public.mala_crowd(),public.mala_rename(uuid),public.mala_forget(uuid) from public;
grant execute on function public.mala_start(uuid,text,boolean,text),public.mala_finish(uuid,uuid,jsonb),public.mala_board(text,uuid),public.mala_me(uuid),public.mala_crowd(),public.mala_rename(uuid),public.mala_forget(uuid) to anon,authenticated;

-- for the owner, in the SQL Editor: select * from malatang.report;
create view malatang.report with(security_invoker=true) as
 select d::date as day,(select count(*) from malatang.players where (created_at at time zone 'America/Los_Angeles')::date=d) new_players,(select count(*) from malatang.players where source='linkedin' and (created_at at time zone 'America/Los_Angeles')::date=d) from_linkedin,
 count(distinct g.player_id) players,count(distinct g.player_id) filter(where (p.created_at at time zone 'America/Los_Angeles')::date<d) returning_players,count(g.id) started,count(g.finished_at) finished,coalesce(sum(g.exact),0) exact_bowls,round(avg(extract(epoch from g.finished_at-g.started_at)/60)::numeric,1) avg_minutes
 from (select distinct (started_at at time zone 'America/Los_Angeles')::date d from malatang.games) x join malatang.games g on (g.started_at at time zone 'America/Los_Angeles')::date=d join malatang.players p on p.id=g.player_id group by d order by d desc;
