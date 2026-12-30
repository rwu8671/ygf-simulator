-- Version 2: one timed blind mode, usernames, a permanent leaderboard. Adds to the first version without removing anything.
create table malatang.bonus(id int primary key,name text not null,keys text[] not null);
alter table malatang.bonus enable row level security;
insert into malatang.bonus(id,name,keys) values
(0,'noodles and meat','{wide,vermi,ramen,udon,mixian,niujin,niangao,cheese,youtiao,beef,lamb,belly,spam,sausage,suan,tripe}'),
(1,'vegetables and mushrooms','{bok,napa,spinach,daisy,youmai,broccoli,sprout,lotus,potato,melon,corn,bamboo,kelp,konjac,enoki,shiitake,kingoyster,pinggu,woodear,yiner}'),
(2,'seafood and balls','{shrimp,basa,squid,crab,fishball,beefball,shrimpball,lobster,taro,fishtofu,fudai,quail}'),
(3,'tofu and vegetables','{frozen,puff,doupi,fuzhu,xiangling,qianzhang,mianjin,blood,bok,napa,spinach,daisy,youmai,broccoli,sprout,lotus,potato,melon,corn,bamboo,kelp,konjac}'),
(4,'meat and mushrooms','{beef,lamb,belly,spam,sausage,suan,tripe,enoki,shiitake,kingoyster,pinggu,woodear,yiner}'),
(5,'noodles and seafood','{wide,vermi,ramen,udon,mixian,niujin,niangao,cheese,youtiao,shrimp,basa,squid,crab}'),
(6,'green food','{bok,napa,spinach,daisy,youmai,broccoli,kelp}'),
(7,'balls and eggs','{fishball,beefball,shrimpball,lobster,taro,fishtofu,fudai,quail}'),
(8,'white food','{udon,mixian,vermi,niangao,cheese,fishball,quail,basa,squid,yiner,enoki}'),
(9,'fried food','{ramen,youtiao,suan,puff,xiangling,mianjin,fishtofu}'),
(10,'chewy food','{wide,udon,niujin,niangao,cheese,squid,fishball,beefball,shrimpball,lobster,taro,doupi,fuzhu,qianzhang,kelp,konjac,kingoyster}'),
(11,'crunchy food','{suan,tripe,xiangling,broccoli,sprout,lotus,bamboo,enoki,woodear,yiner}');
-- words that can't appear in a username. The owner keeps the list; add rows any time.
create table malatang.blocked(word text primary key);
alter table malatang.blocked enable row level security;
alter table malatang.players add column username text,add column hidden boolean not null default false;
create unique index players_username on malatang.players(lower(username));
create table malatang.runs(id uuid primary key default gen_random_uuid(),player_id bigint not null references malatang.players on delete cascade,started_at timestamptz not null default now(),finished_at timestamptz,score int,exact int);
create index on malatang.runs(player_id,score desc) where finished_at is not null;
create index on malatang.runs(player_id,started_at);
create table malatang.bowls(run_id uuid not null references malatang.runs on delete cascade,r int not null check(r between 0 and 2),seed bigint not null,bonus int not null,opened_at timestamptz not null default now(),moves jsonb,ms int,target int,diff int,clean boolean,pts int,primary key(run_id,r));
alter table malatang.runs enable row level security;alter table malatang.bowls enable row level security;

create function malatang.limit_ms(r int) returns int language sql immutable set search_path='' as $$select (array[45000,40000,35000])[r+1]$$;
create function malatang.bonus_of(p_seed bigint) returns int language sql immutable set search_path='' as $$select malatang.pick(malatang.nx(malatang.first(p_seed)),0,11)$$;

-- work out one bowl from its seed and the pieces taken
create function malatang.tally(p_seed bigint,r int,p_moves jsonb,p_ms int) returns table(pts int,target int,diff int,clean boolean,kept text[]) language plpgsql stable set search_path='' as $$
declare s bigint:=malatang.first(p_seed);m text;f record;ks text[]:='{}';ws int[]:='{}';backs int:=0;tot int;a int;base int;pct int;lim int:=malatang.limit_ms(r);bk text[];
begin
 target:=malatang.pick(s,60,135);select keys into bk from malatang.bonus where id=malatang.bonus_of(p_seed);
 if jsonb_typeof(p_moves)<>'array' or jsonb_array_length(p_moves)>66 then raise exception 'bad bowl';end if;
 s:=malatang.first(p_seed*31+17);
 for m in select v from jsonb_array_elements_text(p_moves) with ordinality t(v,n) order by n loop
  if m='-' then backs:=backs+1;if backs>3 or cardinality(ks)=0 then raise exception 'bad bowl';end if;ks:=ks[1:cardinality(ks)-1];ws:=ws[1:cardinality(ws)-1];continue;end if;
  select lo,hi into f from malatang.food where k=m;if not found or cardinality(ks)>=60 then raise exception 'bad bowl';end if;
  s:=malatang.nx(s);ks:=ks||m;ws:=ws||malatang.pick(s,f.lo,f.hi);
 end loop;
 select coalesce(sum(x),0) into tot from unnest(ws) x;diff:=tot-target;a:=abs(diff);kept:=ks;
 clean:=cardinality(ks)>0 and ks<@bk and (select count(distinct x) from unnest(ks) x)>2;
 base:=case when cardinality(ks)=0 then 0 when a=0 then 1000 else greatest(0,900-36*a) end;
 pct:=greatest(0,(lim-p_ms)*100/lim);pts:=base*(100+pct)/100;if clean then pts:=pts*3/2;end if;return next;
end$$;

create function malatang.deal(p_run uuid,p_r int) returns jsonb language plpgsql volatile set search_path='' as $$
declare sd bigint;b int;
begin
 loop sd:=1+floor(random()*2000000000)::bigint;b:=malatang.bonus_of(sd);exit when not exists(select 1 from malatang.bowls where run_id=p_run and bonus=b);end loop;
 insert into malatang.bowls(run_id,r,seed,bonus) values(p_run,p_r,sd,b);return jsonb_build_object('run',p_run,'r',p_r,'seed',sd);
end$$;

-- claim a username for this browser, or change it
create function public.mala_join(p_token uuid,p_name text,p_source text default 'direct') returns jsonb language plpgsql security definer set search_path='' as $$
declare pid bigint;nm text:=regexp_replace(btrim(coalesce(p_name,'')),'\s+',' ','g');flat text;
begin
 if p_token is null then raise exception 'bad request';end if;
 if nm !~ '^[[:alnum:]][[:alnum:] _.-]{0,14}[[:alnum:]]$' then return jsonb_build_object('error','name');end if;
 flat:=regexp_replace(translate(lower(nm),'013457@$','oieastas'),'[^[:alpha:]]','','g');
 if exists(select 1 from malatang.blocked where position(word in flat)>0) then return jsonb_build_object('error','name');end if;
 pid:=malatang.who(p_token);
 -- a name nobody finished a game with goes back in the pot after a day
 update malatang.players p set username=null where lower(username)=lower(nm) and id is distinct from pid and last_seen<now()-interval '1 day' and not exists(select 1 from malatang.runs where player_id=p.id and finished_at is not null);
 begin
  if pid is null then
   if (select count(*) from malatang.players where created_at>now()-interval '1 hour')>=5000 then return jsonb_build_object('error','busy');end if;
   insert into malatang.players(token_hash,name,username,source) values(extensions.digest(p_token::text,'sha256'),nm,nm,case when p_source in('linkedin','share','direct') then p_source else 'other' end);
  else update malatang.players set username=nm,name=nm,last_seen=now() where id=pid;end if;
 exception when unique_violation then return jsonb_build_object('error','taken');end;
 return jsonb_build_object('name',nm);
end$$;

create function public.mala_run(p_token uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare pid bigint:=malatang.who(p_token);rid uuid;
begin
 if pid is null or not exists(select 1 from malatang.players where id=pid and username is not null) then raise exception 'no name';end if;
 if (select count(*) from malatang.runs where player_id=pid and started_at>now()-interval '1 hour')>=90 then return jsonb_build_object('error','busy');end if;
 update malatang.players set last_seen=now() where id=pid;
 insert into malatang.runs(player_id) values(pid) returning id into rid;return malatang.deal(rid,0);
end$$;

create function public.mala_next(p_token uuid,p_run uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare b malatang.bowls;
begin
 perform 1 from malatang.runs where id=p_run and player_id=malatang.who(p_token) and finished_at is null for update;if not found then raise exception 'no such game';end if;
 select * into b from malatang.bowls where run_id=p_run order by r desc limit 1;
 if b.pts is null then return jsonb_build_object('run',p_run,'r',b.r,'seed',b.seed);end if;
 return malatang.deal(p_run,b.r+1);
end$$;

create function malatang.standing2(pid bigint) returns jsonb language sql stable set search_path='' as $$
 with b as(select g.player_id,max(g.score) s from malatang.runs g join malatang.players p on p.id=g.player_id where g.finished_at is not null and not p.hidden group by g.player_id),me as(select max(score) s from malatang.runs where player_id=pid and finished_at is not null)
 select jsonb_build_object('best',(select s from me),'players',count(*),'rank',1+count(*) filter(where s>(select s from me))) from b$$;

-- hand in a bowl. The clock is checked against the time the bowl was dealt (3 s countdown, 4 s for a slow connection)
create function public.mala_bowl(p_token uuid,p_run uuid,p_r int,p_moves jsonb,p_ms int) returns jsonb language plpgsql security definer set search_path='' as $$
declare g malatang.runs;b malatang.bowls;x record;t int;lim int;
begin
 select * into g from malatang.runs where id=p_run and player_id=malatang.who(p_token) for update;if not found then raise exception 'no such game';end if;
 select * into b from malatang.bowls where run_id=p_run and r=p_r;if not found then raise exception 'no such bowl';end if;
 if b.pts is null then
  lim:=malatang.limit_ms(p_r);t:=least(lim,greatest(0,coalesce(p_ms,lim),least(3600000,extract(epoch from now()-b.opened_at)*1000)::int-7000));
  if extract(epoch from now()-b.opened_at)*1000<coalesce(p_ms,lim) then raise exception 'too fast';end if;
  select * into x from malatang.tally(b.seed,p_r,p_moves,t);
  if jsonb_array_length(p_moves)*45>t+500 then raise exception 'too fast';end if;
  update malatang.bowls set moves=p_moves,ms=t,target=x.target,diff=x.diff,clean=x.clean,pts=x.pts where run_id=p_run and r=p_r returning * into b;
  if cardinality(x.kept)>0 then
   perform 1 from malatang.food where k=any(x.kept) order by k for update;
   update malatang.food f set taken=taken+c.n from(select v,count(*) n from unnest(x.kept) v group by v) c where f.k=c.v;
  end if;
  if p_r=2 then update malatang.runs set finished_at=now(),score=(select sum(pts) from malatang.bowls where run_id=p_run),exact=(select count(*) from malatang.bowls where run_id=p_run and diff=0) where id=p_run returning * into g;end if;
 end if;
 return jsonb_build_object('pts',b.pts,'diff',b.diff,'clean',b.clean,'total',(select sum(pts) from malatang.bowls where run_id=p_run))||case when g.finished_at is not null then malatang.standing2(g.player_id) else '{}' end;
end$$;

-- everyone's best game, for good
create function public.mala_top(p_token uuid default null) returns jsonb language sql stable security definer set search_path='' as $$
 with me as(select malatang.who(p_token) id),b as(select distinct on(g.player_id) g.player_id,p.username,g.score,g.finished_at from malatang.runs g join malatang.players p on p.id=g.player_id where g.finished_at is not null and p.username is not null and not p.hidden order by g.player_id,g.score desc,g.finished_at),
 r as(select *,rank() over(order by score desc) rk,row_number() over(order by score desc,finished_at) n from b)
 select jsonb_build_object('players',(select count(*) from r),'games',(select count(*) from malatang.runs where finished_at is not null),
 'rows',coalesce((select jsonb_agg(jsonb_build_object('rank',rk,'name',username,'score',score,'me',player_id is not distinct from (select id from me)) order by n) from r where n<=100 or player_id=(select id from me)),'[]'),
 'me',(select jsonb_build_object('name',p.username,'recent',coalesce((select jsonb_agg(jsonb_build_object('score',score,'at',finished_at) order by finished_at desc) from(select score,finished_at from malatang.runs where player_id=p.id and finished_at is not null order by finished_at desc limit 10) z),'[]')) from malatang.players p where p.id=(select id from me)))$$;

revoke all on all functions in schema malatang from public;
revoke all on function public.mala_join(uuid,text,text),public.mala_run(uuid),public.mala_next(uuid,uuid),public.mala_bowl(uuid,uuid,int,jsonb,int),public.mala_top(uuid) from public;
grant execute on function public.mala_join(uuid,text,text),public.mala_run(uuid),public.mala_next(uuid,uuid),public.mala_bowl(uuid,uuid,int,jsonb,int),public.mala_top(uuid) to anon,authenticated;

-- owner's numbers: select * from malatang.daily_report;
create view malatang.daily_report with(security_invoker=true) as
 select (g.started_at at time zone 'America/Los_Angeles')::date as day,count(distinct g.player_id) players,count(distinct g.player_id) filter(where p.source='linkedin') from_linkedin,count(*) started,count(g.finished_at) finished,max(g.score) top_score,round(avg(g.score)) average_score,coalesce(sum(g.exact),0) exact_bowls
 from malatang.runs g join malatang.players p on p.id=g.player_id group by 1 order by 1 desc;
