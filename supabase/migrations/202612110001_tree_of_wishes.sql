begin;
create schema tree_private;
revoke all on schema tree_private from public, anon, authenticated;

create table tree_private.campaign (
  singleton boolean primary key default true check (singleton),
  accepting boolean not null default false,
  closes_at timestamptz not null default '2027-01-06 22:59:59+00',
  retention_days integer not null default 90 check (retention_days between 7 and 730),
  invite_limit integer not null default 500 check (invite_limit between 1 and 2000),
  privacy_contact text check (length(privacy_contact) <= 254)
);
insert into tree_private.campaign default values;

create table tree_private.beneficiaries (
  id text primary key check (id ~ '^[a-z0-9][a-z0-9-]{0,30}$'),
  name text not null check (length(name) between 1 and 100),
  currency text not null check (currency in ('CHF','EUR')),
  amount integer not null check (amount between 1 and 100000),
  url text check (url ~ '^https://' and length(url) <= 500),
  logo text check (logo ~ '^https://' and length(logo) <= 500),
  description text check (length(description) <= 300),
  enabled boolean not null default false
);
insert into tree_private.beneficiaries (id,name,currency,amount,url,description) values
  ('medacta','Fondazione Medacta for Life','CHF',500,'https://www.myschoolticino.ch/news-fondazione-medacta-for-life/un-dono-per-ogni-bambino-torna-liniziativa-di-natale-di-fondazione-medacta-for-life/','Un dono per ogni bambino'),
  ('abio','Fondazione ABIO Italia','EUR',500,'https://www.abio.org/',null);

create table tree_private.admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);
create table tree_private.invites (
  id uuid primary key default gen_random_uuid(),
  token_hash bytea unique not null check (octet_length(token_hash)=32),
  batch uuid not null,
  created_at timestamptz not null default statement_timestamp(),
  sent_at timestamptz
);
create index invites_batch_idx on tree_private.invites(batch);
create table tree_private.wishes (
  id uuid primary key default gen_random_uuid(),
  invite_id uuid unique not null references tree_private.invites(id),
  charity text not null references tree_private.beneficiaries(id),
  currency text not null check (currency in ('CHF','EUR')),
  amount integer not null check (amount between 1 and 100000),
  name text check (name is null or length(name) between 1 and 50),
  company text check (length(company) <= 80),
  message text check (message is null or length(message) between 1 and 200),
  color text not null check (color in ('gold','cyan','silver','violet','rose')),
  status text not null default 'pending' check (status in ('pending','approved','rejected','removed')),
  created_at timestamptz not null default statement_timestamp(),
  consent_at timestamptz,
  consent_version integer not null default 1,
  pledged_at timestamptz,
  moderated_at timestamptz,
  moderated_by uuid references auth.users(id) on delete set null,
  check (status not in ('pending','approved') or (name is not null and message is not null and consent_at is not null)),
  check (status<>'approved' or pledged_at is not null)
);
create index wishes_visibility_idx on tree_private.wishes(status,created_at desc,id);
create table tree_private.payments (
  id uuid primary key default gen_random_uuid(),
  charity text not null references tree_private.beneficiaries(id),
  currency text not null check (currency in ('CHF','EUR')),
  amount integer not null check (amount between 1 and 200000000),
  paid_at date not null,
  reference text not null check (length(reference) between 1 and 120),
  recorded_at timestamptz not null default statement_timestamp(),
  recorded_by uuid references auth.users(id) on delete set null,
  unique (charity,currency,reference)
);

alter table tree_private.campaign enable row level security;
alter table tree_private.beneficiaries enable row level security;
alter table tree_private.admins enable row level security;
alter table tree_private.invites enable row level security;
alter table tree_private.wishes enable row level security;
alter table tree_private.payments enable row level security;

create function tree_private.require_admin() returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null or not exists(select 1 from tree_private.admins a where a.user_id=auth.uid()) then
    raise exception 'forbidden' using errcode='42501';
  end if;
end $$;

create function tree_private.wish_json(w tree_private.wishes) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_strip_nulls(jsonb_build_object('id',w.id,'name',w.name,'company',w.company,
    'message',w.message,'charity',w.charity,'color',w.color,'status',w.status,
    'currency',w.currency,'amount',w.amount));
$$;

create function tree_private.totals() returns jsonb
language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('charity',groups.charity,'currency',groups.currency,
    'pledged',coalesce(pledged.amount,0),'paid',coalesce(paid.amount,0))
    order by groups.charity,groups.currency),'[]'::jsonb)
  from (
    select id charity,currency from tree_private.beneficiaries where enabled
    union select charity,currency from tree_private.wishes where pledged_at is not null
    union select charity,currency from tree_private.payments
  ) groups
  left join (select charity,currency,sum(amount) amount from tree_private.wishes
             where pledged_at is not null group by charity,currency) pledged using(charity,currency)
  left join (select charity,currency,sum(amount) amount from tree_private.payments
             group by charity,currency) paid using(charity,currency);
$$;

create function public.public_tree() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'charities',coalesce((select jsonb_agg(to_jsonb(b) order by b.currency,b.id)
      from tree_private.beneficiaries b
      where b.enabled or exists(select 1 from tree_private.wishes w where w.charity=b.id and w.pledged_at is not null)
        or exists(select 1 from tree_private.payments p where p.charity=b.id)), '[]'::jsonb),
    'totals',tree_private.totals(),
    'count',(select count(*) from tree_private.wishes where status='approved'),
    'wishes',coalesce((select jsonb_agg(tree_private.wish_json(w)-'amount'-'currency' order by w.created_at,w.id)
      from tree_private.wishes w where w.status='approved'),'[]'::jsonb),
    'open',c.accepting and statement_timestamp()<c.closes_at and exists(select 1 from tree_private.beneficiaries where enabled),
    'privacyContact',c.privacy_contact,'retentionDays',c.retention_days)
  from tree_private.campaign c where c.singleton;
$$;

create function public.lookup_invite(token text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare invitation uuid; own tree_private.wishes;
begin
  if token is null or token !~ '^[a-f0-9]{64}$' then
    return jsonb_build_object('valid',false,'wish',null);
  end if;
  select i.id into invitation from tree_private.invites i where i.token_hash=sha256(convert_to(token,'UTF8'));
  if invitation is null then return jsonb_build_object('valid',false,'wish',null); end if;
  select * into own from tree_private.wishes w where w.invite_id=invitation;
  return jsonb_build_object('valid',true,'wish',case when own.id is null then null
    when own.status='removed' then jsonb_build_object('id',own.id,'status','removed')
    else tree_private.wish_json(own) end);
end $$;

create function public.submit_wish(token text, submission jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  invitation uuid;
  cfg tree_private.campaign;
  beneficiary tree_private.beneficiaries;
  own tree_private.wishes;
  wish_name text:=btrim(submission->>'name');
  wish_company text:=nullif(btrim(submission->>'company'),'');
  wish_message text:=btrim(submission->>'message');
  chosen_color text:=submission->>'color';
  chosen_charity text:=submission->>'charity';
begin
  if token is null or token !~ '^[a-f0-9]{64}$' then raise exception 'invalid_invite'; end if;
  if submission is null or jsonb_typeof(submission)<>'object' or octet_length(submission::text)>3300
      or submission->'consent' is distinct from 'true'::jsonb
      or coalesce(submission->>'website','')<>''
      or coalesce(length(wish_name),0) not between 1 and 50
      or coalesce(length(wish_company),0)>80 or coalesce(length(wish_message),0) not between 1 and 200
      or wish_name ~ '^[[:space:]]*$' or wish_message ~ '^[[:space:]]*$'
      or chosen_color is null or chosen_color not in ('gold','cyan','silver','violet','rose')
      or coalesce(length(chosen_charity),0) not between 1 and 31
      or jsonb_typeof(submission->'name') is distinct from 'string'
      or jsonb_typeof(submission->'message') is distinct from 'string'
      or coalesce(jsonb_typeof(submission->'company'),'null') not in ('string','null')
  then raise exception 'invalid'; end if;
  select * into cfg from tree_private.campaign where singleton for share;
  if not cfg.accepting or clock_timestamp()>=cfg.closes_at then raise exception 'closed'; end if;
  select i.id into invitation from tree_private.invites i
    where i.token_hash=sha256(convert_to(token,'UTF8')) for update;
  if invitation is null then raise exception 'invalid_invite'; end if;
  if exists(select 1 from tree_private.wishes w where w.invite_id=invitation) then raise exception 'already_used'; end if;
  select * into beneficiary from tree_private.beneficiaries b where b.id=chosen_charity and b.enabled for share;
  if beneficiary.id is null then raise exception 'invalid'; end if;
  if clock_timestamp()>=cfg.closes_at then raise exception 'closed'; end if;
  insert into tree_private.wishes(invite_id,charity,currency,amount,name,company,message,color,consent_at)
    values(invitation,beneficiary.id,beneficiary.currency,beneficiary.amount,wish_name,wish_company,wish_message,chosen_color,clock_timestamp())
    returning * into own;
  return tree_private.wish_json(own);
end $$;

create function public.admin_overview() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform tree_private.require_admin();
  return jsonb_build_object(
    'campaign',(select to_jsonb(c)-'singleton' from tree_private.campaign c where c.singleton),
    'charities',(select coalesce(jsonb_agg(to_jsonb(b) order by b.id),'[]'::jsonb) from tree_private.beneficiaries b),
    'totals',tree_private.totals(),
    'wishes',(select coalesce(jsonb_agg(tree_private.wish_json(w)||jsonb_build_object(
      'created_at',w.created_at,'moderated_at',w.moderated_at) order by w.created_at desc,w.id),'[]'::jsonb)
      from tree_private.wishes w),
    'batches',(select coalesce(jsonb_agg(to_jsonb(batch_rows) order by batch_rows.created_at desc),'[]'::jsonb) from
      (select batch,count(*) as generated,count(sent_at) as sent,min(created_at) as created_at
      from tree_private.invites group by batch) batch_rows),
    'payments',(select coalesce(jsonb_agg(to_jsonb(p)-'recorded_by' order by paid_at desc,p.id),'[]'::jsonb)
      from tree_private.payments p),
    'counts',(select jsonb_build_object('generated',count(*),'sent',count(i.sent_at),
      'received',count(w.id),'approved',count(w.pledged_at),'participated_sent',count(w.id) filter(where i.sent_at is not null))
      from tree_private.invites i left join tree_private.wishes w on w.invite_id=i.id)
  );
end $$;

create function public.admin_register_invites(hashes jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare batch_id uuid:=gen_random_uuid(); maximum integer; qty integer;
begin
  perform tree_private.require_admin();
  if hashes is null or jsonb_typeof(hashes)<>'array' then raise exception 'invalid'; end if;
  qty:=jsonb_array_length(hashes);
  if qty not between 1 and 500 or exists(select 1 from jsonb_array_elements_text(hashes) h where h is null or h !~ '^[a-f0-9]{64}$')
  then raise exception 'invalid'; end if;
  select invite_limit into maximum from tree_private.campaign where singleton for update;
  if (select count(*) from tree_private.invites)+qty>maximum then raise exception 'invite_limit'; end if;
  insert into tree_private.invites(token_hash,batch) select decode(h,'hex'),batch_id from jsonb_array_elements_text(hashes) h;
  return batch_id;
end $$;

create function public.admin_mark_sent(batch_id uuid) returns integer
language plpgsql security definer set search_path = '' as $$
declare changed integer;
begin
  perform tree_private.require_admin();
  update tree_private.invites i set sent_at=statement_timestamp() where i.batch=batch_id and i.sent_at is null;
  get diagnostics changed=row_count;
  return changed;
end $$;

create function public.admin_moderate(wish_id uuid, decision text) returns void
language plpgsql security definer set search_path = '' as $$
declare prior tree_private.wishes;
begin
  perform tree_private.require_admin();
  select * into prior from tree_private.wishes w where w.id=wish_id for update;
  if prior.id is null then raise exception 'invalid'; end if;
  if prior.status=decision then return; end if;
  if decision is null or not (
    (prior.status='pending' and decision in ('approved','rejected','removed')) or
    (prior.status in ('approved','rejected') and decision='removed')
  ) then raise exception 'invalid_transition'; end if;
  update tree_private.wishes w set status=decision, moderated_at=statement_timestamp(),moderated_by=auth.uid(),
    pledged_at=case when decision='approved' then statement_timestamp() else prior.pledged_at end,
    name=case when decision='removed' then null else prior.name end,
    company=case when decision='removed' then null else prior.company end,
    message=case when decision='removed' then null else prior.message end,
    consent_at=case when decision='removed' then null else prior.consent_at end where w.id=wish_id;
end $$;

create function public.admin_configure(closes timestamptz, retention integer, accepting_wishes boolean, limit_invites integer, contact text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform tree_private.require_admin();
  if closes is null or retention is null or limit_invites is null or accepting_wishes is null
    or (nullif(btrim(contact),'') is not null and btrim(contact) !~ '^[^[:space:]@]+@[^[:space:]@]+$')
    or (accepting_wishes and (closes<=statement_timestamp() or coalesce(btrim(contact),'')=''
      or not exists(select 1 from tree_private.beneficiaries where enabled)))
  then raise exception 'invalid'; end if;
  perform 1 from tree_private.campaign where singleton for update;
  if limit_invites<(select count(*) from tree_private.invites) then raise exception 'invite_limit'; end if;
  update tree_private.campaign set closes_at=closes, retention_days=retention, accepting=accepting_wishes,
    invite_limit=limit_invites, privacy_contact=nullif(btrim(contact),'') where singleton;
end $$;

create function public.admin_beneficiary(item jsonb) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform tree_private.require_admin();
  insert into tree_private.beneficiaries(id,name,currency,amount,url,logo,description,enabled)
    values (item->>'id',btrim(item->>'name'),item->>'currency',(item->>'amount')::integer,
      nullif(btrim(item->>'url'),''),nullif(btrim(item->>'logo'),''),nullif(btrim(item->>'description'),''),coalesce((item->>'enabled')::boolean,false))
  on conflict (id) do update set name=excluded.name,currency=excluded.currency,amount=excluded.amount,
    url=excluded.url,logo=excluded.logo,description=excluded.description,enabled=excluded.enabled;
end $$;

create function public.admin_record_payment(beneficiary_id text, payment_currency text, minor_units integer, payment_date date, reference_code text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare result uuid;
begin
  perform tree_private.require_admin();
  if payment_date is null or payment_date>(statement_timestamp() at time zone 'Europe/Rome')::date
    or not exists(select 1 from tree_private.beneficiaries b where b.id=beneficiary_id and b.currency=payment_currency
      union select 1 from tree_private.wishes w where w.charity=beneficiary_id and w.currency=payment_currency and w.pledged_at is not null)
  then raise exception 'invalid'; end if;
  insert into tree_private.payments(charity,currency,amount,paid_at,reference,recorded_by)
    values(beneficiary_id,payment_currency,minor_units,payment_date,btrim(reference_code),auth.uid())
    on conflict (charity,currency,reference) do nothing returning id into result;
  if result is null then raise exception 'duplicate_payment'; end if;
  return result;
end $$;

create function tree_private.purge_expired() returns integer
language plpgsql security definer set search_path = '' as $$
declare changed integer;
begin
  update tree_private.wishes w set status='removed',name=null,company=null,message=null,consent_at=null
  from tree_private.campaign c where c.singleton
    and (w.name is not null or w.message is not null or w.consent_at is not null)
    and clock_timestamp()>=greatest(c.closes_at,w.created_at)+make_interval(days=>c.retention_days);
  get diagnostics changed=row_count;
  return changed;
end $$;
create function public.admin_purge_expired() returns integer
language plpgsql security definer set search_path = '' as $$
begin
  perform tree_private.require_admin();
  return tree_private.purge_expired();
end $$;

revoke all on all functions in schema tree_private from public, anon, authenticated;
revoke all on function public.public_tree(),public.lookup_invite(text),public.submit_wish(text,jsonb) from public, anon, authenticated;
grant execute on function public.public_tree(),public.lookup_invite(text),public.submit_wish(text,jsonb) to anon,authenticated;
revoke all on function public.admin_overview(),public.admin_register_invites(jsonb),public.admin_mark_sent(uuid),
  public.admin_moderate(uuid,text), public.admin_configure(timestamptz,integer,boolean,integer,text),
  public.admin_beneficiary(jsonb),public.admin_record_payment(text,text,integer,date,text),public.admin_purge_expired()
  from public,anon,authenticated;
grant execute on function public.admin_overview(),public.admin_register_invites(jsonb),public.admin_mark_sent(uuid),
  public.admin_moderate(uuid,text), public.admin_configure(timestamptz,integer,boolean,integer,text),
  public.admin_beneficiary(jsonb),public.admin_record_payment(text,text,integer,date,text),public.admin_purge_expired()
  to authenticated;
commit;
