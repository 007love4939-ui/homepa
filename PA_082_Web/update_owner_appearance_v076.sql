-- v0.7.6: run once after v0.7.4 and tree styles v0.6. No gift or admin data is removed.
begin;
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
commit;
