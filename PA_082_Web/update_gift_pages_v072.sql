-- v0.7.2: run once on existing database. No data changes.
begin;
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
revoke all on function public.gs24_send_gift(jsonb) from public,anon,authenticated;
grant execute on function public.gs24_send_gift(jsonb) to anon,authenticated;
commit;
