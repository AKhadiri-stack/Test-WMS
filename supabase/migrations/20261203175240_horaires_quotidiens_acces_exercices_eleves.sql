create or replace function public.gatl_student_hours_at(p_now timestamptz)
returns jsonb language sql stable set search_path = '' as $$
  with paris as (select (p_now at time zone 'Europe/Paris')::date as day),
  bounds as (
    select (day + time '08:30') at time zone 'Europe/Paris' as opens,
           (day + time '18:00') at time zone 'Europe/Paris' as closes,
           ((day + 1) + time '08:30') at time zone 'Europe/Paris' as tomorrow
    from paris
  )
  select jsonb_build_object(
    'open', p_now >= opens and p_now < closes,
    'server_time', p_now,
    'next_change', case when p_now < opens then opens when p_now < closes then closes else tomorrow end
  ) from bounds
$$;
revoke all on function public.gatl_student_hours_at(timestamptz) from public, anon, authenticated;

create or replace function public.gatl_student_hours()
returns jsonb language sql stable security definer set search_path = '' as $$
  select public.gatl_student_hours_at(statement_timestamp())
$$;
revoke all on function public.gatl_student_hours() from public, anon, authenticated;
grant execute on function public.gatl_student_hours() to anon, authenticated;

create or replace function public.gatl_student_hours_open()
returns boolean language sql stable security definer set search_path = '' as $$
  select (public.gatl_student_hours() ->> 'open')::boolean
$$;
revoke all on function public.gatl_student_hours_open() from public, anon, authenticated;
grant execute on function public.gatl_student_hours_open() to anon, authenticated;

create or replace function public.gatl_require_student_hours()
returns boolean language plpgsql stable set search_path = '' as $$
begin
  if not public.gatl_student_hours_open() then
    raise exception 'ACCES_ELEVES_FERME' using errcode = 'P0001';
  end if;
  return true;
end;
$$;
revoke all on function public.gatl_require_student_hours() from public, anon, authenticated;
CREATE OR REPLACE FUNCTION public.cel__student(p_token text)
 RETURNS cel_students
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare s public.cel_students;
begin
  perform public.gatl_require_student_hours();
  select st.* into s
    from public.cel_sessions se join public.cel_students st on st.id = se.student_id
   where se.token_hash = public.cel__sha(coalesce(p_token,'')) and se.expires_at > now() and st.active;
  if not found then
    raise exception 'SESSION_INVALIDE' using errcode = '28000';
  end if;
  if now() >= timestamptz '2026-11-26 18:00:00 Europe/Paris' and not exists (select 1 from public.cel_sessions where token_hash = public.cel__sha(coalesce(p_token,'')) and gatl_portal) and exists (select 1 from public.cel_classes where id = s.class_id and code = '2BACGTL1') then
    raise exception 'SESSION_INVALIDE' using errcode = '28000';
  end if;
  return s;
end $function$
;

CREATE OR REPLACE FUNCTION public.cel_student_login(p_class text, p_identifier text, p_code text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare c public.cel_classes; s public.cel_students; tok text; fails int;
begin
  perform public.gatl_require_student_hours();
  select count(*) into fails from public.cel_login_failures
   where class_code = upper(btrim(p_class)) and identifier = upper(btrim(p_identifier)) and at > now() - interval '10 minutes';
  -- Les échecs sont renvoyés (et non levés) pour que leur enregistrement ne soit pas annulé.
  if fails >= 8 then return jsonb_build_object('error', 'TROP_DE_TENTATIVES'); end if;

  select * into c from public.cel_classes where upper(code) = upper(btrim(p_class)) and not archived;
  if found then
    select * into s from public.cel_students
     where class_id = c.id and upper(identifier) = upper(btrim(p_identifier)) and active;
  end if;
  if c.id is null or s.id is null or s.access_hash <> extensions.crypt(upper(btrim(coalesce(p_code,''))), s.access_hash) then
    insert into public.cel_login_failures(class_code, identifier) values (upper(btrim(coalesce(p_class,''))), upper(btrim(coalesce(p_identifier,''))));
    return jsonb_build_object('error', 'IDENTIFIANTS_INCORRECTS');
  end if;

  if c.code = '2BACGTL1' and now() >= timestamptz '2026-11-26 18:00:00 Europe/Paris' then
    return jsonb_build_object('error', 'ACCES_ELEVES_FERME');
  end if;
  delete from public.cel_login_failures where class_code = upper(btrim(p_class)) and identifier = upper(btrim(p_identifier));
  delete from public.cel_sessions where student_id = s.id and expires_at < now();
  tok := encode(extensions.gen_random_bytes(24), 'hex');
  insert into public.cel_sessions(token_hash, student_id, expires_at)
       values (public.cel__sha(tok), s.id, now() + interval '120 days');
  return jsonb_build_object('token', tok) || public.cel_student_me(tok);
end $function$
;

CREATE OR REPLACE FUNCTION public.gatl_portal_login(p_code text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare
  entry public.gatl_portal_codes;
  token text;
  normalized text := replace(replace(upper(btrim(coalesce(p_code, ''))), '-', ''), ' ', '');
begin
  perform public.gatl_require_student_hours();
  if normalized !~ '^[A-HJ-NP-Z2-9]{12}$' then
    return jsonb_build_object('error', 'CODE_INCORRECT');
  end if;

  select * into entry from public.gatl_portal_codes
  where code_hash = public.cel__sha('gatl-portal:' || normalized) and expires_at > now();

  if not found then return jsonb_build_object('error', 'CODE_INCORRECT'); end if;
  if entry.student_id is null then return jsonb_build_object('demo', true); end if;

  if not exists (
    select 1 from public.cel_students s join public.cel_classes c on c.id = s.class_id
    where s.id = entry.student_id and s.active and not c.archived
  ) then return jsonb_build_object('error', 'CODE_INCORRECT'); end if;

  delete from public.cel_sessions where student_id = entry.student_id and expires_at < now();
  token := encode(extensions.gen_random_bytes(24), 'hex');
  insert into public.cel_sessions(token_hash, student_id, expires_at, gatl_portal)
  values (public.cel__sha(token), entry.student_id, least(entry.expires_at, now() + interval '12 hours'), true);
  return jsonb_build_object('token', token) || public.cel_student_me(token);
end;
$function$
;

CREATE OR REPLACE FUNCTION public.gatl_tp_pair(p_code uuid, p_action text, p_invite uuid DEFAULT NULL::uuid, p_role text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  me gatl_tp.access%rowtype;
  settings gatl_tp.pairing%rowtype;
  counterpart gatl_tp.pairing%rowtype;
  invitation jsonb;
  new_room uuid;
  my_role text;
begin
  perform public.gatl_require_student_hours();
  perform pg_advisory_xact_lock(64182024);
  select * into me from gatl_tp.access where code=p_code and role in ('acheteur','vendeur');
  if not found then raise exception 'Code individuel inconnu.'; end if;
  insert into gatl_tp.pairing(code) values(p_code) on conflict do nothing;
  select * into settings from gatl_tp.pairing where code=p_code;
  if exists(select 1 from gatl_tp.solo where code=p_code and session_id=me.session_id) then
    return jsonb_build_object('role','acheteur','solo',true);
  end if;
  if settings.paired or exists(select 1 from gatl_tp.docs where session_id=me.session_id) then
    return jsonb_build_object('role',me.role);
  end if;
  if p_action='solo' then
    perform 1 from gatl_tp.sessions where id=me.session_id for update;
    if exists(select 1 from gatl_tp.docs where session_id=me.session_id) then raise exception 'Ton dossier a déjà commencé.'; end if;
    new_room:=gen_random_uuid();
    insert into gatl_tp.sessions(id,label) values(new_room,'Solo · '||left(new_room::text,8));
    update gatl_tp.access set session_id=new_room,role='acheteur' where code=p_code;
    insert into gatl_tp.solo values(p_code,new_room);
    update gatl_tp.pairing set paired=true,target=null,requested_role=null where code=p_code;
    return jsonb_build_object('role','acheteur','solo',true);
  elsif p_action='invite' then
    if p_role is null or p_role not in ('acheteur','vendeur') then raise exception 'Choisis un rôle.'; end if;
    select * into counterpart from gatl_tp.pairing where invite=p_invite and code<>p_code and not paired;
    if not found then raise exception 'Invitation inconnue. Demande à ton camarade d’ouvrir le TP.'; end if;
    if exists(select 1 from gatl_tp.access a join gatl_tp.docs d on d.session_id=a.session_id where a.code=counterpart.code) then raise exception 'Ce camarade a déjà commencé un dossier.'; end if;
    update gatl_tp.pairing set target=counterpart.code,requested_role=p_role where code=p_code returning * into settings;
  elsif p_action='accept' then
    select * into counterpart from gatl_tp.pairing where invite=p_invite and target=p_code and not paired;
    if not found then raise exception 'Cette invitation a expiré.'; end if;
    perform 1 from gatl_tp.sessions where id in (me.session_id,(select session_id from gatl_tp.access where code=counterpart.code)) order by id for update;
    if exists(select 1 from gatl_tp.access a join gatl_tp.docs d on d.session_id=a.session_id where a.code in (p_code,counterpart.code)) then raise exception 'Un dossier a déjà été commencé.'; end if;
    my_role := case counterpart.requested_role when 'acheteur' then 'vendeur' else 'acheteur' end;
    new_room:=gen_random_uuid();
    insert into gatl_tp.sessions(id,label) values(new_room,'Binôme libre · '||left(new_room::text,8));
    update gatl_tp.access set session_id=new_room,role=case when code=p_code then my_role else counterpart.requested_role end where code in (p_code,counterpart.code);
    update gatl_tp.pairing set paired=true,target=null,requested_role=null where code in (p_code,counterpart.code);
    return jsonb_build_object('role',my_role);
  elsif p_action is distinct from 'read' then raise exception 'Action inconnue.'; end if;
  select coalesce(jsonb_agg(jsonb_build_object('id',s.invite,'alias',a.alias,'role',case s.requested_role when 'acheteur' then 'vendeur' else 'acheteur' end) order by a.alias),'[]'::jsonb)
  into invitation from gatl_tp.pairing s join gatl_tp.access a using(code) where s.target=p_code and not s.paired;
  return jsonb_build_object('invite',settings.invite,'pending',settings.target is not null,'incoming',invitation);
end $function$
;
CREATE OR REPLACE FUNCTION public.gatl_tp_exchange(p_code uuid, p_role text, p_action text, p_stage integer DEFAULT NULL::integer, p_data jsonb DEFAULT NULL::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  is_solo boolean;
  journal jsonb;
  phase int;
  decision text;
  amount numeric;
  member gatl_tp.access%rowtype;
  room gatl_tp.sessions%rowtype;
  group_name text;
  member_role text;
  document_keys text[];
  field_name text;
begin
  if p_role in ('acheteur', 'vendeur') then
    perform public.gatl_require_student_hours();
  end if;
  select * into member from gatl_tp.access a where a.code=p_code and (a.role=p_role or (p_role in ('acheteur','vendeur') and exists(select 1 from gatl_tp.solo s where s.code=a.code and s.session_id=a.session_id)));
  is_solo:=exists(select 1 from gatl_tp.solo where code=p_code and session_id=member.session_id);
  if is_solo then member.role:=p_role; end if;
  if not found then raise exception 'Code incorrect pour cet espace.'; end if;
  if member.role='prof' then
    if p_action='create' then
      group_name := btrim(p_data->>'label');
      if group_name is null or char_length(group_name) not between 1 and 45 then raise exception 'Indique un nom de binôme de 1 à 45 caractères.'; end if;
      insert into gatl_tp.sessions(label) values(group_name) returning * into room;
    elsif p_action='add' then
      select * into room from gatl_tp.sessions where id=(p_data->>'id')::uuid;
      if not found then raise exception 'Binôme introuvable.'; end if;
      member_role := p_data->>'role';
      field_name := btrim(p_data->>'alias');
      if member_role is null or member_role not in ('acheteur','vendeur') or field_name is null or char_length(field_name) not between 1 and 30 then raise exception 'Vérifie le rôle et le pseudonyme.'; end if;
      insert into gatl_tp.access values(gen_random_uuid(),room.id,member_role,field_name);
    elsif p_action is distinct from 'read' then raise exception 'Action inconnue.'; end if;
    return jsonb_build_object('rooms',coalesce((select jsonb_agg(to_jsonb(s) || jsonb_build_object(
      'drafts',coalesce((select jsonb_agg(jsonb_build_object('role',b.role,'slot',b.slot,'alias',a.alias,'payload',b.payload,'updated_at',b.updated_at) order by b.updated_at desc) from gatl_tp.drafts b join gatl_tp.access a on a.code=b.member_code where b.session_id=s.id),'[]'::jsonb),
      'docs',coalesce((select jsonb_agg(to_jsonb(d)-'session_id' order by d.stage) from gatl_tp.docs d where d.session_id=s.id),'[]'::jsonb),
      'members',coalesce((select jsonb_agg(to_jsonb(a)-'session_id' order by a.role,a.alias) from gatl_tp.access a where a.session_id=s.id),'[]'::jsonb)
    ) order by s.label) from gatl_tp.sessions s),'[]'::jsonb));
  end if;
  select * into room from gatl_tp.sessions where id=member.session_id for update;
  select t.journal into journal from gatl_tp.transport t where t.session_id=room.id;
  journal:=coalesce(journal,'[]');
  phase:=jsonb_array_length(journal);
  if p_action='draft' then
    if p_stage is null or not (
      (p_stage=room.stage and room.stage<6 and member.role=(case when room.stage%2=0 then 'acheteur' else 'vendeur' end) and (room.stage<>3 or coalesce(journal->-1->>'decision','')='accepter')) or
      (room.stage=3 and p_stage=100+phase and coalesce(journal->-1->>'decision','')<>'accepter' and member.role=(case when phase=0 or journal->-1->>'role'='acheteur' then 'vendeur' else 'acheteur' end))
    ) then raise exception 'Cette étape a changé.'; end if;
    if jsonb_typeof(p_data) is distinct from 'object' or octet_length(p_data::text)>24000 then raise exception 'Brouillon invalide.'; end if;
    insert into gatl_tp.drafts values(room.id,p_code,member.role,p_stage,p_data,clock_timestamp())
    on conflict (session_id,member_code,role,slot) do update set payload=excluded.payload,updated_at=excluded.updated_at;
  elsif p_action='transport' then
    if room.stage<>3 or p_stage is distinct from phase or phase>=40 or journal->-1->>'decision'='accepter' then raise exception 'La négociation a changé. Réessaie après actualisation.'; end if;
    decision:=p_data->>'decision';
    if decision is null or (phase=0 and decision<>'offre') or (phase>0 and decision not in ('accepter','refuser','contre')) then raise exception 'Décision non valide.'; end if;
    if phase=0 or journal->-1->>'decision'='refuser' then
      if decision<>'offre' and phase=0 then raise exception 'Une cotation est nécessaire.'; end if;
    end if;
    if member.role<>(case when phase=0 or journal->-1->>'role'='acheteur' then 'vendeur' else 'acheteur' end) then raise exception 'C’est au tour de l’autre équipe.'; end if;
    if (journal->-1->>'decision'='refuser') and decision<>'contre' then raise exception 'Saisis une nouvelle proposition après le refus.'; end if;
    if char_length(btrim(coalesce(p_data->>'message',''))) not between 1 and 800 then raise exception 'Justifie ta décision.'; end if;
    if decision in ('offre','contre') then
      if coalesce(p_data->>'prix','') !~ '^[0-9]{1,5}([.][0-9]{1,2})?$' or p_data->>'transporteur' is null or p_data->>'transporteur' not in ('GEODIS','DHL','UPS') or p_data->>'horaire' is null or p_data->>'horaire' not in ('09:30','10:30','13:00') then raise exception 'Complète le transporteur, le tarif HT et l’horaire.'; end if;
      amount:=(p_data->>'prix')::numeric;
      if amount<=0 then raise exception 'Le tarif doit être positif.'; end if;
    end if;
    journal:=journal||jsonb_build_array(jsonb_build_object('role',member.role,'decision',decision,'message',btrim(p_data->>'message'),'prix',amount,'transporteur',case when amount is not null then p_data->>'transporteur' end,'horaire',case when amount is not null then p_data->>'horaire' end));
    insert into gatl_tp.transport values(room.id,journal) on conflict(session_id) do update set journal=excluded.journal;
  elsif p_action='send' then
    if room.stage=3 and (journal->-1->>'decision') is distinct from 'accepter' then raise exception 'Les deux équipes doivent d’abord s’accorder sur le transport.'; end if;
    if p_stage is distinct from room.stage or room.stage >= 6 or member.role <> (case when room.stage % 2 = 0 then 'acheteur' else 'vendeur' end) then
      raise exception 'Étape indisponible. Actualise le dossier.'; end if;
    document_keys := case room.stage
      when 0 then array['Référence','Quantité souhaitée','Délai souhaité','Message professionnel']
      when 1 then array['Cartons disponibles vendredi','Solde à livrer','Prix unitaire HT (€)','Transport HT (€)','Total HT (€)','Conditions et délais']
      when 2 then array['Référence du devis','Quantité commandée','Total HT accepté (€)','Consignes de livraison']
      when 3 then array['Référence de la commande','Quantité annoncée sur le bon','Solde restant','Consignes au quai']
      when 4 then array['Référence du bon de livraison','Cartons reçus','Cartons manquants','Réserves et demande']
      else array['Référence de la réclamation','Solution et délai','Message au client'] end;
    if p_data is null or jsonb_typeof(p_data) <> 'object' or octet_length(p_data::text)>10000 then raise exception 'Document invalide.'; end if;
    foreach field_name in array document_keys loop
      if jsonb_typeof(p_data->field_name) is distinct from 'string' or char_length(btrim(p_data->>field_name)) not between 1 and 1200 then raise exception 'Renseigne tous les champs du document.'; end if;
    end loop;
    select jsonb_object_agg(key,value) into p_data from jsonb_each(p_data) where key=any(document_keys);
    insert into gatl_tp.docs(session_id,stage,alias,payload) values(room.id,room.stage,member.alias,p_data);
    update gatl_tp.sessions set stage=stage+1 where id=room.id returning * into room;
  elsif p_action is distinct from 'read' then raise exception 'Action inconnue.'; end if;
  if p_action='send' then
    delete from gatl_tp.drafts where session_id=room.id and slot=p_stage;
  elsif p_action='transport' then
    delete from gatl_tp.drafts where session_id=room.id and slot=100+p_stage;
  end if;
  return jsonb_build_object('draft_key',md5(room.id::text||p_code::text),'drafts',coalesce((select jsonb_object_agg(slot,payload) from gatl_tp.drafts b where b.session_id=room.id and b.member_code=p_code and b.role=member.role),'{}'::jsonb),'stage',room.stage,'label',room.label,'alias',member.alias,'transport',journal,'solo',is_solo,
    'docs',coalesce((select jsonb_agg(to_jsonb(d)-'session_id' order by d.stage) from gatl_tp.docs d where d.session_id=room.id),'[]'::jsonb));
end $function$
;
CREATE OR REPLACE FUNCTION public.cel_get_mission(p_id text, p_version integer DEFAULT NULL::integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if not public.cel_is_teacher() then
    perform public.gatl_require_student_hours();
  end if;
  return (
  select m.content || jsonb_build_object('id', m.id, 'version', m.version, 'status', m.status)
    from public.cel_missions m
   where m.id = p_id and m.status in ('published','archived')
     and (p_version is null and m.status = 'published' or m.version = p_version)
   order by m.version desc limit 1
  );
end;
$function$;

create policy gatl_horaires_remise on public.tp_stock_copies as restrictive for insert to anon
  with check ((select public.gatl_student_hours_open()));
create policy gatl_horaires_remise on public.tp_reception_copies as restrictive for insert to anon
  with check ((select public.gatl_student_hours_open()));
create policy gatl_horaires_eleve on public.tp_expedition_g1 as restrictive for all to anon
  using ((select public.gatl_student_hours_open()))
  with check ((select public.gatl_student_hours_open()));
