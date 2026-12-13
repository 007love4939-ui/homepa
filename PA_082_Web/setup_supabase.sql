begin;
-- Run once in Supabase SQL Editor, after creating the admin Auth user.
-- Replace the zero UUID below with the admin user's UUID.

create schema if not exists gs24_private;
revoke all on schema gs24_private from public, anon, authenticated;
create table if not exists gs24_private.admins (id uuid primary key references auth.users(id) on delete cascade);
insert into gs24_private.admins values ('9672efd7-bff6-41b0-83c1-53535b5ad0cd') on conflict do nothing;
create table if not exists gs24_private.settings (id boolean primary key default true check(id), sending_open boolean not null default true);
insert into gs24_private.settings(id) values(true) on conflict do nothing;
create table if not exists gs24_private.gifts (
 id uuid primary key default gen_random_uuid(), created_at timestamptz not null default now(),
 kind text not null check(kind in ('ball','gold','crystal','bow','bell','candy','star','gift','light','drop','icicle','pinecone','pearl','heart','ribbon')),
 p jsonb not null check(jsonb_typeof(p)='array' and jsonb_array_length(p)=3),
 color text not null check(color ~ '^#[0-9A-Fa-f]{6}$'), scale numeric not null check(scale between .65 and 1.2),
 rot numeric not null check(rot between 0 and 360), finish text not null check(finish in ('satin','glass','metal')),
 sender text not null check(char_length(sender)<=60), wish text not null check(char_length(btrim(wish)) between 1 and 1000)
);
alter table gs24_private.admins enable row level security;
alter table gs24_private.settings enable row level security;
alter table gs24_private.gifts enable row level security;
revoke all on all tables in schema gs24_private from public,anon,authenticated;
create or replace function public.gs24_list_gifts() returns jsonb language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(to_jsonb(g) order by g.created_at,g.id),'[]'::jsonb) from gs24_private.gifts g;
$$;
create or replace function public.gs24_send_gift(gift jsonb) returns uuid language plpgsql security definer set search_path='' as $$
declare v_id uuid; x numeric; y numeric; z numeric;
begin
 if gift is null or jsonb_typeof(gift) is distinct from 'object' or pg_column_size(gift)>10000 then raise exception 'Dữ liệu không hợp lệ'; end if;
 if jsonb_typeof(gift->'p') is distinct from 'array' then raise exception 'Vị trí không hợp lệ'; end if;
 if jsonb_array_length(gift->'p')<>3 or jsonb_typeof(gift->'p'->0) is distinct from 'number' or jsonb_typeof(gift->'p'->1) is distinct from 'number' or jsonb_typeof(gift->'p'->2) is distinct from 'number' then raise exception 'Vị trí không hợp lệ'; end if;
 x:=(gift->'p'->>0)::numeric;y:=(gift->'p'->>1)::numeric;z:=(gift->'p'->>2)::numeric;
 if abs(x)>2.2 or abs(z)>2.2 or y<.2 or y>4.5 then raise exception 'Hãy chọn cành cây'; end if;
 perform pg_advisory_xact_lock(724202612);
 if not (select sending_open from gs24_private.settings where id=true) then raise exception 'Chủ web đang tạm khóa gửi quà'; end if;
 if (select count(*) from gs24_private.gifts)>=1200 then raise exception 'Cây đã đạt giới hạn 1.200 lời chúc'; end if;
 if exists(select 1 from gs24_private.gifts where created_at>now()-interval '2 seconds') then raise exception 'Có người vừa gửi quà. Hãy thử lại sau vài giây'; end if;
 insert into gs24_private.gifts(kind,p,color,scale,rot,finish,sender,wish) values(gift->>'kind',gift->'p',gift->>'color',(gift->>'scale')::numeric,(gift->>'rot')::numeric,gift->>'finish',btrim(coalesce(gift->>'sender','')),btrim(gift->>'wish')) returning id into v_id;
 return v_id;
end;$$;
create or replace function public.gs24_owner_gifts() returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 if auth.uid() is null or not exists(select 1 from gs24_private.admins where id=auth.uid()) then raise exception 'Không có quyền quản trị' using errcode='42501'; end if;
 return jsonb_build_object('gifts',public.gs24_list_gifts(),'sending_open',(select sending_open from gs24_private.settings where id=true));
end;$$;
create or replace function public.gs24_delete_gift(gift_id uuid) returns void language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or not exists(select 1 from gs24_private.admins where id=auth.uid()) then raise exception 'Không có quyền quản trị' using errcode='42501'; end if;
 delete from gs24_private.gifts where id=gift_id;
end;$$;
create or replace function public.gs24_set_sending(enabled boolean) returns void language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or not exists(select 1 from gs24_private.admins where id=auth.uid()) then raise exception 'Không có quyền quản trị' using errcode='42501'; end if;
 perform pg_advisory_xact_lock(724202612);
 update gs24_private.settings set sending_open=enabled where id=true;
end;$$;
revoke all on function public.gs24_list_gifts(),public.gs24_send_gift(jsonb),public.gs24_owner_gifts(),public.gs24_delete_gift(uuid),public.gs24_set_sending(boolean) from public,anon,authenticated;
grant execute on function public.gs24_list_gifts(),public.gs24_send_gift(jsonb) to anon,authenticated;
grant execute on function public.gs24_owner_gifts(),public.gs24_delete_gift(uuid),public.gs24_set_sending(boolean) to authenticated;

-- Safe incremental update: preserves all existing gifts and admin accounts.

alter table gs24_private.settings add column if not exists tree_style text not null default 'glow_white';
create or replace function public.gs24_get_tree_style() returns text language sql stable security definer set search_path='' as $$ select tree_style from gs24_private.settings where id=true; $$;
create or replace function public.gs24_set_tree_style(new_style text) returns void language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or not exists(select 1 from gs24_private.admins where id=auth.uid()) then raise exception 'Không có quyền quản trị' using errcode='42501'; end if;
 if new_style is null or new_style not in ('glow_white','ice_blue','snow_silver','deep_blue','pink_dream') then raise exception 'Kiểu cây không hợp lệ'; end if;
 update gs24_private.settings set tree_style=new_style where id=true;
end; $$;
revoke all on function public.gs24_get_tree_style(),public.gs24_set_tree_style(text) from public,anon,authenticated;
grant execute on function public.gs24_get_tree_style() to anon,authenticated;
grant execute on function public.gs24_set_tree_style(text) to authenticated;

-- v0.7.3: chạy sau v0.7.2. Không xóa hay đổi lời chúc cũ.

create table if not exists gs24_private.gift_reactions (
 gift_id uuid not null references gs24_private.gifts(id) on delete cascade,
 device_hash text not null,
 reaction text not null check(reaction in ('heart','snow','star')),
 primary key(gift_id,device_hash)
);
create table if not exists gs24_private.gift_replies (
 gift_id uuid primary key references gs24_private.gifts(id) on delete cascade,
 reply text not null check(char_length(btrim(reply)) between 1 and 500),
 replied_at timestamptz not null default now()
);
alter table gs24_private.gift_reactions enable row level security;
alter table gs24_private.gift_replies enable row level security;
revoke all on gs24_private.gift_reactions,gs24_private.gift_replies from public,anon,authenticated;
create or replace function public.gs24_card_details(gift_id uuid,device_key text) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare h text; result jsonb;
begin
 if device_key is null or device_key !~ '^[a-f0-9]{64}$' then raise exception 'Mã thiết bị không hợp lệ'; end if;
 if not exists(select 1 from gs24_private.gifts g where g.id=$1) then raise exception 'Lời chúc không tồn tại'; end if;
 h:=encode(sha256(convert_to(device_key,'UTF8')),'hex');
 select jsonb_build_object('counts',jsonb_build_object('heart',count(*) filter(where r.reaction='heart'),'snow',count(*) filter(where r.reaction='snow'),'star',count(*) filter(where r.reaction='star')),'mine',max(r.reaction) filter(where r.device_hash=h),'reply',coalesce((select p.reply from gs24_private.gift_replies p where p.gift_id=$1),''),'replied_at',(select p.replied_at from gs24_private.gift_replies p where p.gift_id=$1)) into result from gs24_private.gift_reactions r where r.gift_id=$1;
 return result;
end; $$;
create or replace function public.gs24_set_reaction(gift_id uuid,device_key text,new_reaction text) returns jsonb language plpgsql security definer set search_path='' as $$
declare h text;
begin
 if device_key is null or device_key !~ '^[a-f0-9]{64}$' then raise exception 'Mã thiết bị không hợp lệ'; end if;
 if new_reaction is not null and new_reaction not in ('heart','snow','star') then raise exception 'Cảm xúc không hợp lệ'; end if;
 h:=encode(sha256(convert_to(device_key,'UTF8')),'hex');
 if not exists(select 1 from gs24_private.gifts g where g.id=$1) then raise exception 'Lời chúc không tồn tại'; end if;
 if new_reaction is null then delete from gs24_private.gift_reactions r where r.gift_id=$1 and r.device_hash=h;
 else insert into gs24_private.gift_reactions(gift_id,device_hash,reaction) values($1,h,new_reaction) on conflict on constraint gift_reactions_pkey do update set reaction=excluded.reaction;
 end if;
 return public.gs24_card_details($1,device_key);
end; $$;
create or replace function public.gs24_set_reply(gift_id uuid,new_reply text) returns void language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or not exists(select 1 from gs24_private.admins a where a.id=auth.uid()) then raise exception 'Không có quyền quản trị' using errcode='42501'; end if;
 if new_reply is null or char_length(new_reply)>500 then raise exception 'Phản hồi không hợp lệ'; end if;
 if not exists(select 1 from gs24_private.gifts g where g.id=$1) then raise exception 'Lời chúc không tồn tại'; end if;
 if btrim(new_reply)='' then delete from gs24_private.gift_replies r where r.gift_id=$1;
 else insert into gs24_private.gift_replies(gift_id,reply,replied_at) values($1,btrim(new_reply),now()) on conflict on constraint gift_replies_pkey do update set reply=excluded.reply,replied_at=excluded.replied_at;
 end if;
end; $$;
revoke all on function public.gs24_card_details(uuid,text),public.gs24_set_reaction(uuid,text,text),public.gs24_set_reply(uuid,text) from public,anon,authenticated;
grant execute on function public.gs24_card_details(uuid,text),public.gs24_set_reaction(uuid,text,text) to anon,authenticated;
grant execute on function public.gs24_set_reply(uuid,text) to authenticated;

-- v0.7.4 — chạy sau v0.7.3. Giữ nguyên lời chúc cũ (công khai, đọc ngay).
-- Không chạy lại setup cũ sau migration này. Mọi quyền đọc được kiểm tra tại máy chủ.

alter table gs24_private.gifts add column if not exists visibility text not null default 'public' check (visibility in ('public','private'));
alter table gs24_private.gifts add column if not exists unlock_at timestamptz;
alter table gs24_private.gifts add column if not exists sender_device_hash text;
-- Chỉ các hàm nội bộ được quyền sử dụng hash. Không đưa hash vào bất kỳ JSON trả về nào.
create or replace function gs24_private.can_read_gift(gid uuid, device_key text) returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select 1 from gs24_private.gifts g where g.id=gid
 and (g.unlock_at is null or g.unlock_at<=now())
 and (g.visibility='public' or exists(select 1 from gs24_private.admins a where a.id=auth.uid())
 or (device_key ~ '^[a-f0-9]{64}$' and g.sender_device_hash=encode(sha256(convert_to(device_key,'UTF8')),'hex'))));
$$;
revoke all on function gs24_private.can_read_gift(uuid,text) from public,anon,authenticated;
create or replace function public.gs24_list_gifts() returns jsonb language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg((to_jsonb(g)-'sender_device_hash'-'sender'-'wish') || jsonb_build_object(
 'locked',g.unlock_at is not null and g.unlock_at>now(),
 'sender',case when g.visibility='public' and (g.unlock_at is null or g.unlock_at<=now()) then g.sender else '' end,
 'wish',case when g.visibility='public' and (g.unlock_at is null or g.unlock_at<=now()) then g.wish else '' end) order by g.created_at,g.id),'[]'::jsonb) from gs24_private.gifts g;
$$;
create or replace function public.gs24_owner_gifts() returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 if auth.uid() is null or not exists(select 1 from gs24_private.admins a where a.id=auth.uid()) then raise exception 'Không có quyền quản trị' using errcode='42501'; end if;
 return jsonb_build_object('gifts',(select coalesce(jsonb_agg((to_jsonb(g)-'sender_device_hash'-'sender'-'wish') || jsonb_build_object(
 'locked',g.unlock_at is not null and g.unlock_at>now(),
 'sender',case when g.unlock_at is null or g.unlock_at<=now() then g.sender else '' end,
 'wish',case when g.unlock_at is null or g.unlock_at<=now() then g.wish else '' end) order by g.created_at,g.id),'[]'::jsonb) from gs24_private.gifts g), 'sending_open',(select sending_open from gs24_private.settings where id=true));
end;$$;
create or replace function public.gs24_send_gift_v074(gift jsonb,device_key text) returns uuid language plpgsql security definer set search_path='' as $$
declare v_id uuid; x numeric; y numeric; z numeric; v_visibility text; v_date date; v_unlock timestamptz;
begin
 if gift is null or jsonb_typeof(gift) is distinct from 'object' or pg_column_size(gift)>10000 then raise exception 'Dữ liệu không hợp lệ'; end if;
 if jsonb_typeof(gift->'p') is distinct from 'array' then raise exception 'Vị trí không hợp lệ'; end if;
 if jsonb_array_length(gift->'p')<>3 or jsonb_typeof(gift->'p'->0) is distinct from 'number' or jsonb_typeof(gift->'p'->1) is distinct from 'number' or jsonb_typeof(gift->'p'->2) is distinct from 'number' then raise exception 'Vị trí không hợp lệ'; end if;
 x:=(gift->'p'->>0)::numeric;y:=(gift->'p'->>1)::numeric;z:=(gift->'p'->>2)::numeric;
 if abs(x)>2.2 or abs(z)>2.2 or y<.2 or y>4.5 then raise exception 'Hãy chọn cành cây'; end if;
 if device_key is null or device_key !~ '^[a-f0-9]{64}$' then raise exception 'Mã thiết bị không hợp lệ'; end if;
 v_visibility:=coalesce(gift->>'visibility','public');
 if v_visibility not in ('public','private') then raise exception 'Quyền đọc không hợp lệ'; end if;
 if gift->>'open_date' is not null then
   if gift->>'open_date' !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' then raise exception 'Ngày mở không hợp lệ'; end if;
   v_date:=(gift->>'open_date')::date;
   if v_date <= (now() at time zone 'Asia/Ho_Chi_Minh')::date or v_date > (now() at time zone 'Asia/Ho_Chi_Minh')::date + 366 then raise exception 'Chọn ngày mở từ ngày mai đến 366 ngày tới'; end if;
   v_unlock:=v_date::timestamp at time zone 'Asia/Ho_Chi_Minh';
 end if;
 perform pg_advisory_xact_lock(724202612);
 if not (select sending_open from gs24_private.settings where id=true) then raise exception 'Chủ web đang tạm khóa gửi quà'; end if;
 if (select count(*) from gs24_private.gifts)>=1200 then raise exception 'Cây đã đạt giới hạn 1.200 lời chúc'; end if;
 if exists(select 1 from gs24_private.gifts where created_at>now()-interval '2 seconds') then raise exception 'Có người vừa gửi quà. Hãy thử lại sau vài giây'; end if;
 insert into gs24_private.gifts(kind,p,color,scale,rot,finish,sender,wish,visibility,unlock_at,sender_device_hash) values(gift->>'kind',gift->'p',gift->>'color',(gift->>'scale')::numeric,(gift->>'rot')::numeric,gift->>'finish',btrim(coalesce(gift->>'sender','')),btrim(gift->>'wish'),v_visibility,v_unlock,encode(sha256(convert_to(device_key,'UTF8')),'hex')) returning id into v_id;
 return v_id;
end;$$;
create or replace function public.gs24_card_details(gift_id uuid,device_key text) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare h text; result jsonb; g gs24_private.gifts%rowtype;
begin
 if device_key is null or device_key !~ '^[a-f0-9]{64}$' then raise exception 'Mã thiết bị không hợp lệ'; end if;
 select * into g from gs24_private.gifts x where x.id=$1;
 if not found then raise exception 'Lời chúc không tồn tại'; end if;
 if not gs24_private.can_read_gift($1,device_key) then return jsonb_build_object('allowed',false,'locked',g.unlock_at is not null and g.unlock_at>now(),'visibility',g.visibility,'unlock_at',g.unlock_at); end if;
 h:=encode(sha256(convert_to(device_key,'UTF8')),'hex');
 select jsonb_build_object('counts',jsonb_build_object('heart',count(*) filter(where r.reaction='heart'),'snow',count(*) filter(where r.reaction='snow'),'star',count(*) filter(where r.reaction='star')),'mine',max(r.reaction) filter(where r.device_hash=h),'reply',coalesce((select p.reply from gs24_private.gift_replies p where p.gift_id=$1),''),'replied_at',(select p.replied_at from gs24_private.gift_replies p where p.gift_id=$1)) into result from gs24_private.gift_reactions r where r.gift_id=$1;
 return result || jsonb_build_object('allowed',true,'sender',g.sender,'wish',g.wish,'visibility',g.visibility,'unlock_at',g.unlock_at,'locked',false);
end; $$;
create or replace function public.gs24_set_reaction(gift_id uuid,device_key text,new_reaction text) returns jsonb language plpgsql security definer set search_path='' as $$
declare h text;
begin
 if device_key is null or device_key !~ '^[a-f0-9]{64}$' then raise exception 'Mã thiết bị không hợp lệ'; end if;
 if new_reaction is not null and new_reaction not in ('heart','snow','star') then raise exception 'Cảm xúc không hợp lệ'; end if;
 h:=encode(sha256(convert_to(device_key,'UTF8')),'hex');
 if not gs24_private.can_read_gift($1,device_key) then raise exception 'Thiệp chưa mở hoặc bạn không có quyền đọc' using errcode='42501'; end if;
 if new_reaction is null then delete from gs24_private.gift_reactions r where r.gift_id=$1 and r.device_hash=h;
 else insert into gs24_private.gift_reactions(gift_id,device_hash,reaction) values($1,h,new_reaction) on conflict on constraint gift_reactions_pkey do update set reaction=excluded.reaction;
 end if;
 return public.gs24_card_details($1,device_key);
end; $$;
create or replace function public.gs24_set_reply(gift_id uuid,new_reply text) returns void language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or not exists(select 1 from gs24_private.admins a where a.id=auth.uid()) then raise exception 'Không có quyền quản trị' using errcode='42501'; end if;
 if new_reply is null or char_length(new_reply)>500 then raise exception 'Phản hồi không hợp lệ'; end if;
 if not gs24_private.can_read_gift($1,null) then raise exception 'Thiệp chưa mở hoặc không tồn tại' using errcode='42501'; end if;
 if btrim(new_reply)='' then delete from gs24_private.gift_replies r where r.gift_id=$1;
 else insert into gs24_private.gift_replies(gift_id,reply,replied_at) values($1,btrim(new_reply),now()) on conflict on constraint gift_replies_pkey do update set reply=excluded.reply,replied_at=excluded.replied_at;
 end if;
end; $$;
-- Vô hiệu hóa gửi bằng API cũ để tránh client cũ vô tình bỏ qua thiết lập riêng tư.
revoke all on function public.gs24_send_gift(jsonb) from public,anon,authenticated;
revoke all on function public.gs24_send_gift_v074(jsonb,text),public.gs24_list_gifts(),public.gs24_owner_gifts(),public.gs24_card_details(uuid,text),public.gs24_set_reaction(uuid,text,text),public.gs24_set_reply(uuid,text) from public,anon,authenticated;
grant execute on function public.gs24_send_gift_v074(jsonb,text),public.gs24_list_gifts(),public.gs24_card_details(uuid,text),public.gs24_set_reaction(uuid,text,text) to anon,authenticated;
grant execute on function public.gs24_owner_gifts(),public.gs24_set_reply(uuid,text) to authenticated;
notify pgrst, 'reload schema';

-- v0.7.6: run once after v0.7.4 and tree styles v0.6. No gift or admin data is removed.

alter table gs24_private.settings add column if not exists appearance_v076 jsonb;
alter table gs24_private.settings add column if not exists appearance_updated_v076 timestamptz;
create or replace function public.gs24_get_appearance_v076() returns jsonb
language sql stable security definer set search_path='' as $$
 select jsonb_build_object('settings',appearance_v076,'updated_at',appearance_updated_v076) from gs24_private.settings where id=true;
$$;
create or replace function public.gs24_set_appearance_v076(new_settings jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare clean jsonb; stamp timestamptz;
begin
 if auth.uid() is null or not exists(select 1 from gs24_private.admins where id=auth.uid()) then raise exception 'Không có quyền quản trị' using errcode='42501'; end if;
 if new_settings is null or jsonb_typeof(new_settings) is distinct from 'object' or pg_column_size(new_settings)>8192 then raise exception 'Cấu hình không hợp lệ'; end if;
 if coalesce(new_settings->>'tree','') not in ('glow_white','ice_blue','snow_silver','deep_blue','pink_dream') or coalesce(new_settings->>'landscape','') not in ('snow','mountain','quiet','forest') then raise exception 'Kiểu cây hoặc khung cảnh không hợp lệ'; end if;
 if jsonb_typeof(new_settings->'profiles') is distinct from 'object' or jsonb_typeof(new_settings->'topper') is distinct from 'object' or jsonb_typeof(new_settings->'decor') is distinct from 'object' or jsonb_typeof(new_settings->'atmosphere') is distinct from 'object' or jsonb_typeof(new_settings->'names') is distinct from 'boolean' or jsonb_typeof(new_settings->'music') is distinct from 'number' then raise exception 'Thiếu cấu hình'; end if;
 if (new_settings->>'music')::numeric not between 0 and 7 then raise exception 'Bài nhạc không hợp lệ'; end if;
 -- The public object contains appearance only, never private gift content or credentials.
 clean:=jsonb_build_object('tree',new_settings->'tree','landscape',new_settings->'landscape','profiles',new_settings->'profiles','topper',new_settings->'topper','decor',new_settings->'decor','atmosphere',new_settings->'atmosphere','names',new_settings->'names','music',new_settings->'music');
 stamp:=clock_timestamp();
 update gs24_private.settings set appearance_v076=clean,appearance_updated_v076=stamp,tree_style=clean->>'tree' where id=true;
 if not found then raise exception 'Thiếu hàng cấu hình website'; end if;
 return jsonb_build_object('settings',clean,'updated_at',stamp);
end;$$;
revoke all on function public.gs24_get_appearance_v076(),public.gs24_set_appearance_v076(jsonb) from public,anon,authenticated;
grant execute on function public.gs24_get_appearance_v076() to anon,authenticated;
grant execute on function public.gs24_set_appearance_v076(jsonb) to authenticated;

-- v0.7.7: owner-only keepsake archive. Does not bypass scheduled opening.
-- Run after v0.7.6. No existing rows are changed.

create or replace function public.gs24_archive_v077() returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
 if auth.uid() is null or not exists(select 1 from gs24_private.admins a where a.id=auth.uid()) then
   raise exception 'Không có quyền quản trị' using errcode='42501';
 end if;
 return jsonb_build_object(
 'format','pa-wishes-archive-v077','source','supabase','exported_at',now(),
 'appearance',(select appearance_v076 from gs24_private.settings where id=true),
 'appearance_updated_at',(select appearance_updated_v076 from gs24_private.settings where id=true),
 'sending_open',(select sending_open from gs24_private.settings where id=true),
 'gifts',(select coalesce(jsonb_agg(jsonb_build_object(
 'id',g.id,'kind',g.kind,'p',g.p,'color',g.color,'scale',g.scale,'rot',g.rot,'finish',g.finish,
 'created_at',g.created_at,'visibility',g.visibility,'unlock_at',g.unlock_at,
 'locked',g.unlock_at is not null and g.unlock_at>now(),
 'sender',case when g.unlock_at is null or g.unlock_at<=now() then g.sender else null end,
 'wish',case when g.unlock_at is null or g.unlock_at<=now() then g.wish else null end,
 'reply',case when g.unlock_at is null or g.unlock_at<=now() then r.reply else null end,
 'replied_at',case when g.unlock_at is null or g.unlock_at<=now() then r.replied_at else null end,
 'counts',case when g.unlock_at is null or g.unlock_at<=now() then (select jsonb_build_object('heart',count(*) filter(where x.reaction='heart'),'snow',count(*) filter(where x.reaction='snow'),'star',count(*) filter(where x.reaction='star')) from gs24_private.gift_reactions x where x.gift_id=g.id) else null end
 ) order by g.created_at,g.id),'[]'::jsonb) from gs24_private.gifts g left join gs24_private.gift_replies r on r.gift_id=g.id));
end;$$;
revoke all on function public.gs24_archive_v077() from public,anon,authenticated;
grant execute on function public.gs24_archive_v077() to authenticated;
notify pgrst, 'reload schema';

-- v0.7.8: private guest suggestions; run after v0.7.7.

create table if not exists gs24_private.suggestions_v078 (
 id uuid primary key default gen_random_uuid(),
 created_at timestamptz not null default now(),
 sender text not null check(char_length(sender)<=60),
 category text not null check(category in ('feature','bug','visual','other')),
 message text not null check(char_length(message) between 5 and 1000),
 device_hash text not null,
 status text not null default 'new' check(status in ('new','review','done','closed'))
);
alter table gs24_private.suggestions_v078 enable row level security;
revoke all on gs24_private.suggestions_v078 from public,anon,authenticated;
create index if not exists suggestions_v078_device_date on gs24_private.suggestions_v078(device_hash,created_at);
create index if not exists suggestions_v078_date on gs24_private.suggestions_v078(created_at);
create or replace function public.gs24_submit_suggestion_v078(p_sender text,p_category text,p_message text,p_device text) returns uuid
language plpgsql security definer set search_path='' as $$
declare d text; new_id uuid;
begin
 if p_device is null or p_device !~ '^[a-f0-9]{64}$' then raise exception 'Thiết bị không hợp lệ'; end if;
 if p_sender is null or char_length(btrim(p_sender))>60 or p_category is null or p_category not in ('feature','bug','visual','other') or p_message is null or char_length(btrim(p_message)) not between 5 and 1000 then raise exception 'Nội dung đề xuất không hợp lệ'; end if;
 d:=md5(p_device);
 perform pg_advisory_xact_lock(780777::bigint);
 if (select count(*) from gs24_private.suggestions_v078 where device_hash=d and created_at>now()-interval '1 hour')>=3 then raise exception 'Bạn đã gửi 3 đề xuất trong một giờ. Hãy thử lại sau.'; end if;
 if (select count(*) from gs24_private.suggestions_v078 where created_at>now()-interval '1 day')>=100 then raise exception 'Hộp thư đã đạt giới hạn hôm nay. Hãy thử lại sau.'; end if;
 if (select count(*) from gs24_private.suggestions_v078)>=2000 then raise exception 'Hộp thư đã đầy. Hãy thử lại sau.'; end if;
 insert into gs24_private.suggestions_v078(sender,category,message,device_hash) values(btrim(p_sender),p_category,btrim(p_message),d) returning id into new_id;
 return new_id;
end;$$;
create or replace function public.gs24_list_suggestions_v078() returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
 if auth.uid() is null or not exists(select 1 from gs24_private.admins a where a.id=auth.uid()) then raise exception 'Không có quyền quản trị' using errcode='42501'; end if;
 return (select coalesce(jsonb_agg(jsonb_build_object('id',s.id,'created_at',s.created_at,'sender',s.sender,'category',s.category,'message',s.message,'status',s.status) order by s.created_at desc),'[]'::jsonb) from gs24_private.suggestions_v078 s);
end;$$;
create or replace function public.gs24_manage_suggestion_v078(p_id uuid,p_status text) returns boolean
language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or not exists(select 1 from gs24_private.admins a where a.id=auth.uid()) then raise exception 'Không có quyền quản trị' using errcode='42501'; end if;
 if p_status='delete' then delete from gs24_private.suggestions_v078 where id=p_id;
 elsif p_status in ('new','review','done','closed') then update gs24_private.suggestions_v078 set status=p_status where id=p_id;
 else raise exception 'Trạng thái không hợp lệ'; end if;
 return found;
end;$$;
revoke all on function public.gs24_submit_suggestion_v078(text,text,text,text),public.gs24_list_suggestions_v078(),public.gs24_manage_suggestion_v078(uuid,text) from public,anon,authenticated;
grant execute on function public.gs24_submit_suggestion_v078(text,text,text,text) to anon,authenticated;
grant execute on function public.gs24_list_suggestions_v078(),public.gs24_manage_suggestion_v078(uuid,text) to authenticated;
notify pgrst, 'reload schema';

-- v0.8.0: run after v0.7.8. Preserves existing data.

create index if not exists gs24_gifts_device_time_v080 on gs24_private.gifts(sender_device_hash,created_at);
create table if not exists gs24_private.send_requests_v080 (
 device_hash text not null, request_id uuid not null,
 gift_id uuid not null references gs24_private.gifts(id) on delete cascade,
 primary key(device_hash,request_id)
);
alter table gs24_private.send_requests_v080 enable row level security;
revoke all on gs24_private.send_requests_v080 from public,anon,authenticated;
create or replace function public.gs24_send_gift_v074(gift jsonb,device_key text) returns uuid language plpgsql security definer set search_path='' as $$
declare v_id uuid; x numeric; y numeric; z numeric; v_visibility text; v_date date; v_unlock timestamptz;
begin
 if gift is null or jsonb_typeof(gift) is distinct from 'object' or pg_column_size(gift)>10000 then raise exception 'Dữ liệu không hợp lệ'; end if;
 if jsonb_typeof(gift->'p') is distinct from 'array' then raise exception 'Vị trí không hợp lệ'; end if;
 if jsonb_array_length(gift->'p')<>3 or jsonb_typeof(gift->'p'->0) is distinct from 'number' or jsonb_typeof(gift->'p'->1) is distinct from 'number' or jsonb_typeof(gift->'p'->2) is distinct from 'number' then raise exception 'Vị trí không hợp lệ'; end if;
 x:=(gift->'p'->>0)::numeric;y:=(gift->'p'->>1)::numeric;z:=(gift->'p'->>2)::numeric;
 if abs(x)>2.2 or abs(z)>2.2 or y<.2 or y>4.5 then raise exception 'Hãy chọn cành cây'; end if;
 if device_key is null or device_key !~ '^[a-f0-9]{64}$' then raise exception 'Mã thiết bị không hợp lệ'; end if;
 v_visibility:=coalesce(gift->>'visibility','public');
 if v_visibility not in ('public','private') then raise exception 'Quyền đọc không hợp lệ'; end if;
 if gift->>'open_date' is not null then
   if gift->>'open_date' !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' then raise exception 'Ngày mở không hợp lệ'; end if;
   v_date:=(gift->>'open_date')::date;
   if v_date <= (now() at time zone 'Asia/Ho_Chi_Minh')::date or v_date > (now() at time zone 'Asia/Ho_Chi_Minh')::date + 366 then raise exception 'Chọn ngày mở từ ngày mai đến 366 ngày tới'; end if;
   v_unlock:=v_date::timestamp at time zone 'Asia/Ho_Chi_Minh';
 end if;
 perform pg_advisory_xact_lock(724202612);
 if not (select sending_open from gs24_private.settings where id=true) then raise exception 'Chủ web đang tạm khóa gửi quà'; end if;
 if (select count(*) from gs24_private.gifts where sender_device_hash=encode(sha256(convert_to(device_key,'UTF8')),'hex') and created_at>now()-interval '1 hour')>=5 then raise exception 'Bạn đã gửi 5 lời chúc trong một giờ. Hãy thử lại sau.'; end if;
 if (select count(*) from gs24_private.gifts)>=1200 then raise exception 'Cây đã đạt giới hạn 1.200 lời chúc'; end if;
 if exists(select 1 from gs24_private.gifts where created_at>now()-interval '2 seconds') then raise exception 'Có người vừa gửi quà. Hãy thử lại sau vài giây'; end if;
 insert into gs24_private.gifts(kind,p,color,scale,rot,finish,sender,wish,visibility,unlock_at,sender_device_hash) values(gift->>'kind',gift->'p',gift->>'color',(gift->>'scale')::numeric,(gift->>'rot')::numeric,gift->>'finish',btrim(coalesce(gift->>'sender','')),btrim(gift->>'wish'),v_visibility,v_unlock,encode(sha256(convert_to(device_key,'UTF8')),'hex')) returning id into v_id;
 return v_id;
end;$$;

create or replace function public.gs24_send_gift_v080(gift jsonb,device_key text,request_id uuid) returns uuid
language plpgsql security definer set search_path='' as $$
declare h text; existing_id uuid;
begin
 if device_key is null or device_key !~ '^[a-f0-9]{64}$' or request_id is null then raise exception 'Yêu cầu không hợp lệ'; end if;
 h:=encode(sha256(convert_to(device_key,'UTF8')),'hex');
 perform pg_advisory_xact_lock(724202612);
 select r.gift_id into existing_id from gs24_private.send_requests_v080 r where r.device_hash=h and r.request_id=$3;
 if found then return existing_id; end if;
 existing_id:=public.gs24_send_gift_v074(gift,device_key);
 insert into gs24_private.send_requests_v080(device_hash,request_id,gift_id) values(h,$3,existing_id);
 return existing_id;
end;$$;
create or replace function public.gs24_status_v080() returns jsonb
language sql stable security definer set search_path='' as $$
 select jsonb_build_object('version','0.8.0','sending_open',s.sending_open,'capacity',1200,'gift_count',(select count(*) from gs24_private.gifts),'server_time',now()) from gs24_private.settings s where s.id=true;
$$;
revoke all on function public.gs24_send_gift(jsonb),public.gs24_send_gift_v074(jsonb,text),public.gs24_send_gift_v080(jsonb,text,uuid),public.gs24_status_v080() from public,anon,authenticated;
grant execute on function public.gs24_send_gift_v080(jsonb,text,uuid),public.gs24_status_v080() to anon,authenticated;
notify pgrst, 'reload schema';

commit;
