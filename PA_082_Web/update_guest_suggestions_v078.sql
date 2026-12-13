-- v0.7.8: private guest suggestions; run after v0.7.7.
begin;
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
commit;
