-- موسوعة الروك الصلاحي — المخطط الأساسي. يُنفذ مرة واحدة في Supabase SQL Editor.
create table if not exists public.admins (user_id uuid primary key references auth.users(id) on delete cascade, note text, created_at timestamptz not null default now());
create or replace function public.is_admin() returns boolean language sql stable security definer set search_path = '' as $$ select exists (select 1 from public.admins where user_id = auth.uid()) $$;

create table public.sources (id text primary key, title text not null, author text, kind text not null default 'primary', year text, url text, license text, note text, access text);
create table public.eras (id text primary key, name text not null, ah text not null, ce text not null, sort int not null, kind text not null, note text);
create table public.province_totals (province text primary key, section text, ibra numeric, fraction text, villages int, page int, note text);
create table public.places (
  id text primary key default gen_random_uuid()::text, name text not null check (btrim(name) <> ''), name_current text, governorate text, markaz text,
  status text not null default 'undetermined' check (status in ('continuing','extinct','unlocated','undetermined')),
  lat double precision check (lat between 21 and 32.5), lng double precision check (lng between 24 and 37.5),
  location_confidence text check (location_confidence in ('confirmed','probable')), location_source_id text references public.sources(id),
  latin text, parts text[] not null default '{}', names jsonb not null default '[]', candidates jsonb not null default '[]', notes text,
  review_state text not null default 'pending' check (review_state in ('approved','pending')), external_id text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  check ((lat is null) = (lng is null)), check (lat is null or location_source_id is not null));
create index on public.places (external_id);
create table public.attestations (
  id text primary key default gen_random_uuid()::text, place_id text not null references public.places(id) on delete cascade,
  era_id text not null references public.eras(id), year_ce int, source_id text not null references public.sources(id), page text, province text,
  feddan numeric check (feddan >= 0), rizaq numeric check (rizaq >= 0), ibra numeric check (ibra >= 0), ibra_note text, kharaj numeric check (kharaj >= 0), population int check (population >= 0),
  holder text, tenure text[] not null default '{}', text text, raw_text text, variants jsonb not null default '[]', uncertain text[] not null default '{}', note text, scan_url text, url text,
  verification text not null default 'preliminary' check (verification in ('original','academic','preliminary','conflict','missing')),
  updated_at timestamptz not null default now());
create index on public.attestations (place_id);
create table public.corrections (id text primary key default gen_random_uuid()::text, attestation_id text not null references public.attestations(id) on delete cascade, field text not null, original text not null, corrected text not null, corrected_on date not null default current_date, reference text not null check (btrim(reference) <> ''), by_whom text not null);
create table public.texts (id text primary key default gen_random_uuid()::text, source_id text not null references public.sources(id), page int not null, content text not null, scan_url text, level int not null default 0, unique (source_id, page));

-- طابور المراجعة: لا يصل أي استيراد إلى الجداول العامة إلا بعد approve_staged
create table public.staged (id bigint generated always as identity primary key, batch text not null, label text not null, payload jsonb not null, match_place_id text references public.places(id) on delete set null,
  state text not null default 'pending' check (state in ('pending','approved','rejected')), warnings text[] not null default '{}', created_at timestamptz not null default now(), reviewed_at timestamptz, reviewed_by uuid);
create index on public.staged (state, batch);
create table public.source_updates (id bigint generated always as identity primary key, provider text not null, external_id text not null, title text not null, authors text, url text, published text, summary text,
  state text not null default 'new' check (state in ('new','accepted','dismissed')), found_at timestamptz not null default now(), unique (provider, external_id));
create table public.audit_log (id bigint generated always as identity primary key, at timestamptz not null default now(), actor uuid, table_name text not null, row_id text not null, action text not null, before jsonb, after jsonb);
create index on public.audit_log (table_name, row_id);
create table public.snapshots (id bigint generated always as identity primary key, at timestamptz not null default now(), counts jsonb not null, data jsonb not null);

create or replace function public.touch() returns trigger language plpgsql set search_path = '' as $$ begin new.updated_at = now(); return new; end $$;
create trigger t_touch before update on public.places for each row execute function public.touch();
create trigger t_touch before update on public.attestations for each row execute function public.touch();
create or replace function public.audit() returns trigger language plpgsql security definer set search_path = '' as $$
declare o jsonb := case when tg_op <> 'INSERT' then to_jsonb(old) end; n jsonb := case when tg_op <> 'DELETE' then to_jsonb(new) end;
begin
  insert into public.audit_log(actor, table_name, row_id, action, before, after) values (auth.uid(), tg_table_name, coalesce(n->>'id', o->>'id'), tg_op, o, n);
  return null;
end $$;
do $$ declare t text; begin foreach t in array array['sources','places','attestations','corrections','texts'] loop execute format('create trigger t_audit after insert or update or delete on public.%I for each row execute function public.audit()', t); end loop; end $$;

-- «أخضر» حكم بشري: يُرفض بلا صفحة وصورة
create or replace function public.guard_original() returns trigger language plpgsql set search_path = '' as $$ begin
  if new.verification = 'original' and (new.page is null or new.scan_url is null) then raise exception 'لا يُعتمد السجل «مقابَلًا بالأصل» دون رقم صفحة ورابط صورة'; end if; return new; end $$;
create trigger t_guard before insert or update on public.attestations for each row execute function public.guard_original();

-- اعتماد صف مرحلي: يضيف فقط ولا يستبدل قيمة قائمة أبدًا
create or replace function public.approve_staged(p_id bigint, p_place_id text default null) returns text language plpgsql security definer set search_path = '' as $$
declare s public.staged; pl jsonb; a jsonb; c jsonb; pid text; aid text; amap jsonb := '{}';
begin
  if not public.is_admin() then raise exception 'غير مصرح'; end if;
  select * into s from public.staged where id = p_id for update;
  if s.id is null or s.state <> 'pending' then raise exception 'الصف غير موجود أو رُوجع من قبل'; end if;
  pl := s.payload->'place'; pid := p_place_id;
  if pid is null then
    pid := coalesce(pl->>'id', gen_random_uuid()::text);
    insert into public.places (id, name, name_current, governorate, markaz, status, lat, lng, location_confidence, location_source_id, names, candidates, notes, external_id, review_state)
    values (pid, pl->>'name', pl->>'name_current', pl->>'governorate', pl->>'markaz', coalesce(pl->>'status','undetermined'), (pl->>'lat')::float8, (pl->>'lng')::float8, pl->>'location_confidence', pl->>'location_source_id', coalesce(pl->'names','[]'), coalesce(pl->'candidates','[]'), pl->>'notes', pl->>'external_id', 'approved')
    on conflict (id) do nothing;
  else
    if not exists (select 1 from public.places where id = pid) then raise exception 'السجل الهدف غير موجود'; end if;
    update public.places p set names = (select coalesce(jsonb_agg(distinct x), '[]') from jsonb_array_elements(p.names || coalesce(pl->'names','[]')) x),
      name_current = coalesce(p.name_current, pl->>'name_current'), governorate = coalesce(p.governorate, pl->>'governorate'), markaz = coalesce(p.markaz, pl->>'markaz'),
      lat = case when p.lat is null then (pl->>'lat')::float8 else p.lat end, lng = case when p.lat is null then (pl->>'lng')::float8 else p.lng end,
      location_source_id = case when p.lat is null then pl->>'location_source_id' else p.location_source_id end, location_confidence = case when p.lat is null then pl->>'location_confidence' else p.location_confidence end,
      external_id = coalesce(p.external_id, pl->>'external_id'), notes = nullif(concat_ws(E'\n', p.notes, pl->>'notes'), '') where p.id = pid;
  end if;
  for a in select * from jsonb_array_elements(coalesce(s.payload->'attestations','[]')) loop
    aid := coalesce(a->>'id', gen_random_uuid()::text);
    insert into public.attestations (id, place_id, era_id, year_ce, source_id, page, province, feddan, rizaq, ibra, ibra_note, kharaj, population, holder, tenure, text, raw_text, variants, uncertain, note, scan_url, verification)
    values (aid, pid, a->>'era_id', (a->>'year_ce')::int, a->>'source_id', a->>'page', a->>'province', (a->>'feddan')::numeric, (a->>'rizaq')::numeric, (a->>'ibra')::numeric, a->>'ibra_note', (a->>'kharaj')::numeric, (a->>'population')::int, a->>'holder',
      array(select jsonb_array_elements_text(coalesce(a->'tenure','[]'))), a->>'text', a->>'raw_text', coalesce(a->'variants','[]'), array(select jsonb_array_elements_text(coalesce(a->'uncertain','[]'))), a->>'note', a->>'scan_url',
      case when a->>'verification' in ('academic','conflict','missing') then a->>'verification' else 'preliminary' end)
    on conflict (id) do nothing;
  end loop;
  update public.staged set state = 'approved', match_place_id = pid, reviewed_at = now(), reviewed_by = auth.uid() where id = p_id;
  return pid;
end $$;
create or replace function public.approve_batch(p_batch text) returns int language plpgsql security definer set search_path = '' as $$
declare r record; n int := 0; begin
  if not public.is_admin() then raise exception 'غير مصرح'; end if;
  -- ما له سجل مشابه أو عليه تحذير يبقى للمراجعة الفردية
  for r in select id from public.staged where batch = p_batch and state = 'pending' and match_place_id is null and warnings = '{}' order by id loop perform public.approve_staged(r.id); n := n + 1; end loop; return n; end $$;
-- تصويب حقل مع حفظ الأصل ومرجعه في معاملة واحدة
create or replace function public.correct_field(p_att text, p_field text, p_value text, p_reference text, p_by text) returns void language plpgsql security definer set search_path = '' as $$
declare old text; begin
  if not public.is_admin() then raise exception 'غير مصرح'; end if;
  if p_field not in ('feddan','rizaq','ibra','kharaj','population','holder','ibra_note','page','province','text') then raise exception 'حقل غير مسموح'; end if;
  select to_jsonb(a)->>p_field into old from public.attestations a where id = p_att for update;
  if not found then raise exception 'الشهادة غير موجودة'; end if;
  if p_field in ('feddan','rizaq','ibra','kharaj') then execute format('update public.attestations set %I = $1::numeric, uncertain = array_remove(uncertain, %L) where id = $2', p_field, p_field) using nullif(p_value,''), p_att;
  elsif p_field = 'population' then update public.attestations set population = nullif(p_value,'')::int where id = p_att;
  else execute format('update public.attestations set %I = $1 where id = $2', p_field) using nullif(p_value,''), p_att; end if;
  insert into public.corrections(attestation_id, field, original, corrected, reference, by_whom) values (p_att, p_field, coalesce(old,'—'), coalesce(nullif(p_value,''),'—'), p_reference, p_by);
end $$;
create or replace function public.make_snapshot() returns bigint language plpgsql security definer set search_path = '' as $$
declare d jsonb; i bigint; begin
  select jsonb_build_object('sources',(select coalesce(jsonb_agg(t),'[]') from public.sources t),'eras',(select coalesce(jsonb_agg(t),'[]') from public.eras t),'provinceTotals',(select coalesce(jsonb_agg(t),'[]') from public.province_totals t),'places',(select coalesce(jsonb_agg(t),'[]') from public.places t),'attestations',(select coalesce(jsonb_agg(t),'[]') from public.attestations t),'corrections',(select coalesce(jsonb_agg(t),'[]') from public.corrections t),'texts',(select coalesce(jsonb_agg(t),'[]') from public.texts t)) into d;
  insert into public.snapshots(counts, data) values (jsonb_build_object('places', jsonb_array_length(d->'places'), 'attestations', jsonb_array_length(d->'attestations')), d) returning id into i;
  delete from public.snapshots where id not in (select id from public.snapshots order by id desc limit 8); return i; end $$;

do $$ declare t text; begin
  foreach t in array array['admins','sources','eras','province_totals','places','attestations','corrections','texts','staged','source_updates','audit_log','snapshots'] loop execute format('alter table public.%I enable row level security', t); end loop;
  foreach t in array array['sources','eras','province_totals','texts'] loop execute format('create policy pub_read on public.%I for select using (true)', t); end loop;
  foreach t in array array['sources','eras','province_totals','places','attestations','corrections','texts','staged','source_updates'] loop execute format('create policy admin_all on public.%I for all to authenticated using (public.is_admin()) with check (public.is_admin())', t); end loop;
  foreach t in array array['audit_log','snapshots'] loop execute format('create policy admin_read on public.%I for select to authenticated using (public.is_admin())', t); end loop;
end $$;
create policy self_read on public.admins for select to authenticated using (user_id = auth.uid());
create policy pub_read on public.places for select using (review_state = 'approved');
create policy pub_read on public.attestations for select using (exists (select 1 from public.places p where p.id = place_id and p.review_state = 'approved'));
create policy pub_read on public.corrections for select using (exists (select 1 from public.attestations a join public.places p on p.id = a.place_id where a.id = attestation_id and p.review_state = 'approved'));
grant usage on schema public to anon, authenticated, service_role;
grant select on public.sources, public.eras, public.province_totals, public.places, public.attestations, public.corrections, public.texts to anon;
grant select, insert, update, delete on public.sources, public.eras, public.province_totals, public.places, public.attestations, public.corrections, public.texts, public.staged, public.source_updates to authenticated;
grant select on public.audit_log, public.snapshots, public.admins to authenticated;
grant all on all tables in schema public to service_role; grant usage on all sequences in schema public to authenticated, service_role;
revoke execute on function public.approve_staged(bigint, text), public.approve_batch(text), public.correct_field(text,text,text,text,text), public.make_snapshot() from public, anon;
grant execute on function public.approve_staged(bigint, text), public.approve_batch(text), public.correct_field(text,text,text,text,text) to authenticated;
grant execute on function public.make_snapshot() to service_role;
