-- Nhà của PA v0.9.0 (bản 3D). Chạy một lần trong Supabase > SQL Editor, sau update_release_v080.sql.
-- 1. Cho phép lưu cây xanh "Thông cổ điển" (noel) làm giao diện chính thức.
-- 2. Mọi lời chúc gửi từ nay đều công khai, kể cả khi khách còn mở trang bản cũ.
-- Không sửa, không xoá lời chúc đã có. Thiệp riêng tư cũ vẫn riêng tư. Chạy lại nhiều lần vẫn an toàn.
begin;

create or replace function public.gs24_set_tree_style(new_style text) returns void language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or not exists(select 1 from gs24_private.admins where id=auth.uid()) then raise exception 'Không có quyền quản trị' using errcode='42501'; end if;
 if new_style is null or new_style not in ('noel','glow_white','ice_blue','snow_silver','deep_blue','pink_dream') then raise exception 'Kiểu cây không hợp lệ'; end if;
 update gs24_private.settings set tree_style=new_style where id=true;
end; $$;

create or replace function public.gs24_set_appearance_v076(new_settings jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare clean jsonb; stamp timestamptz;
begin
 if auth.uid() is null or not exists(select 1 from gs24_private.admins where id=auth.uid()) then raise exception 'Không có quyền quản trị' using errcode='42501'; end if;
 if new_settings is null or jsonb_typeof(new_settings) is distinct from 'object' or pg_column_size(new_settings)>8192 then raise exception 'Cấu hình không hợp lệ'; end if;
 if coalesce(new_settings->>'tree','') not in ('noel','glow_white','ice_blue','snow_silver','deep_blue','pink_dream') or coalesce(new_settings->>'landscape','') not in ('snow','mountain','quiet','forest') then raise exception 'Kiểu cây hoặc khung cảnh không hợp lệ'; end if;
 if jsonb_typeof(new_settings->'profiles') is distinct from 'object' or jsonb_typeof(new_settings->'topper') is distinct from 'object' or jsonb_typeof(new_settings->'decor') is distinct from 'object' or jsonb_typeof(new_settings->'atmosphere') is distinct from 'object' or jsonb_typeof(new_settings->'names') is distinct from 'boolean' or jsonb_typeof(new_settings->'music') is distinct from 'number' then raise exception 'Thiếu cấu hình'; end if;
 if (new_settings->>'music')::numeric not between 0 and 7 then raise exception 'Bài nhạc không hợp lệ'; end if;
 -- The public object contains appearance only, never private gift content or credentials.
 clean:=jsonb_build_object('tree',new_settings->'tree','landscape',new_settings->'landscape','profiles',new_settings->'profiles','topper',new_settings->'topper','decor',new_settings->'decor','atmosphere',new_settings->'atmosphere','names',new_settings->'names','music',new_settings->'music');
 stamp:=clock_timestamp();
 update gs24_private.settings set appearance_v076=clean,appearance_updated_v076=stamp,tree_style=clean->>'tree' where id=true;
 if not found then raise exception 'Thiếu hàng cấu hình website'; end if;
 return jsonb_build_object('settings',clean,'updated_at',stamp);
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
 existing_id:=public.gs24_send_gift_v074(gift||'{"visibility":"public"}'::jsonb,device_key);
 insert into gs24_private.send_requests_v080(device_hash,request_id,gift_id) values(h,$3,existing_id);
 return existing_id;
end;$$;

revoke all on function public.gs24_set_tree_style(text),public.gs24_set_appearance_v076(jsonb),public.gs24_send_gift_v080(jsonb,text,uuid) from public,anon,authenticated;
grant execute on function public.gs24_set_tree_style(text),public.gs24_set_appearance_v076(jsonb) to authenticated;
grant execute on function public.gs24_send_gift_v080(jsonb,text,uuid) to anon,authenticated;
notify pgrst, 'reload schema';
commit;
