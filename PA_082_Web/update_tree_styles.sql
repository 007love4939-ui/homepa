-- Safe incremental update: preserves all existing gifts and admin accounts.
begin;
alter table gs24_private.settings add column if not exists tree_style text not null default 'glow_white';
update gs24_private.settings set tree_style='glow_white' where tree_style not in ('glow_white','ice_blue','snow_silver','deep_blue','pink_dream');
alter table gs24_private.settings alter column tree_style set default 'glow_white';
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
commit;
