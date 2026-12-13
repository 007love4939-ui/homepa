-- v0.7.3: chạy sau v0.7.2. Không xóa hay đổi lời chúc cũ.
begin;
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
commit;
