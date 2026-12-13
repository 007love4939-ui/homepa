-- v0.8.0: run after v0.7.8. Preserves existing data.
begin;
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
