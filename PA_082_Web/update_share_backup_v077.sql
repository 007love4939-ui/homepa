-- v0.7.7: owner-only keepsake archive. Does not bypass scheduled opening.
-- Run after v0.7.6. No existing rows are changed.
begin;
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
commit;
