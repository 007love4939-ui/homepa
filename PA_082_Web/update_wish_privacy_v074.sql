-- v0.7.4 — chạy sau v0.7.3. Giữ nguyên lời chúc cũ (công khai, đọc ngay).
-- Không chạy lại setup cũ sau migration này. Mọi quyền đọc được kiểm tra tại máy chủ.
begin;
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
commit;
