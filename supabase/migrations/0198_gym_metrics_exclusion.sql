-- ============================================================================
-- 0198: leaving test gyms out of platform figures (Epic 39, Story 39.1).
--
--   gyms.excluded_from_metrics  boolean NOT NULL DEFAULT false. A gym with it
--                               on is in no platform_metrics() figure. It
--                               changes nothing about how the gym works.
--   set_gym_excluded_from_metrics()  Super Admin only, the only write path,
--                               audit logged (gym_metrics_exclusion_changed).
--   pin_gym_metrics_exclusion   its own pin trigger (AD-32), not a branch of
--                               protect_super_admin_only_gym_columns(). No
--                               super-admin or service_role exemption: only
--                               the GUC set inside the setter opens it. Unlike
--                               0123 it also covers INSERT: the column has no
--                               creation-time value, so a new gym is always
--                               counted until the setter says otherwise.
--   platform_metrics()          skips left-out gyms everywhere; total_members
--                               is non-deactivated 'member' rows only;
--                               total_staff (private.staff_roles(), so never
--                               support) and excluded_gyms are new. The return
--                               type changes, so it is dropped and re-created.
-- ============================================================================

set local lock_timeout = '5s';

alter table gyms
  add column excluded_from_metrics boolean not null default false;

comment on column gyms.excluded_from_metrics is
  'True leaves the gym out of every platform figure (test gyms). Written only by set_gym_excluded_from_metrics().';

create function private.pin_gym_metrics_exclusion()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if coalesce(current_setting('app.gym_metrics_exclusion_update_bypass', true), 'false') <> 'true' then
    if tg_op = 'INSERT' then
      new.excluded_from_metrics := false;
    else
      new.excluded_from_metrics := old.excluded_from_metrics;
    end if;
  end if;
  return new;
end;
$$;

revoke execute on function private.pin_gym_metrics_exclusion() from public, anon, authenticated;

create trigger pin_gym_metrics_exclusion
  before insert or update of excluded_from_metrics on gyms
  for each row execute function private.pin_gym_metrics_exclusion();

create function set_gym_excluded_from_metrics(p_gym_id uuid, p_excluded boolean)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_old boolean;
begin
  if not coalesce(private.is_super_admin(), false) then
    raise exception 'permission denied';
  end if;

  if p_excluded is null then
    raise exception 'set_gym_excluded_from_metrics: invalid_value';
  end if;

  select g.excluded_from_metrics into v_old
  from gyms g where g.id = p_gym_id for update;

  if not found then
    raise exception 'set_gym_excluded_from_metrics: gym not found';
  end if;

  if v_old = p_excluded then
    return;
  end if;

  perform set_config('app.gym_metrics_exclusion_update_bypass', 'true', true);

  update gyms set excluded_from_metrics = p_excluded where id = p_gym_id;

  perform set_config('app.gym_metrics_exclusion_update_bypass', 'false', true);

  perform log_audit_event(
    p_action_type => 'gym_metrics_exclusion_changed',
    p_gym_id => p_gym_id,
    p_target_entity_id => p_gym_id::text,
    p_target_entity_type => 'gym',
    p_metadata => jsonb_build_object('old_excluded', v_old, 'new_excluded', p_excluded)
  );
end;
$$;

revoke execute on function set_gym_excluded_from_metrics(uuid, boolean) from public, anon;
grant execute on function set_gym_excluded_from_metrics(uuid, boolean) to authenticated;

drop function public.platform_metrics();

create function public.platform_metrics()
returns table (
  total_gyms bigint,
  total_members bigint,
  total_payments_processed bigint,
  active_gyms bigint,
  suspended_gyms bigint,
  deactivated_gyms bigint,
  total_staff bigint,
  excluded_gyms bigint
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not private.is_super_admin() then
    raise exception 'permission denied';
  end if;

  return query
  with counted as (
    select g.id, g.status from gyms g where not g.excluded_from_metrics
  ),
  people as (
    -- Deactivated rows are in neither figure; support is in neither role set.
    select m.role from members m join counted c on c.id = m.gym_id
    where m.deactivated_at is null
  )
  select
    (select count(*) from counted)::bigint,
    (select count(*) from people p where p.role = 'member')::bigint,
    -- 'verified' is the only payment_status meaning confirmed/reconciled
    -- money; voided_at marks a record kept for audit that never counted.
    (select coalesce(sum(pay.amount), 0) from payments pay join counted c on c.id = pay.gym_id
      where pay.status = 'verified' and pay.voided_at is null)::bigint,
    (select count(*) from counted c where c.status = 'active')::bigint,
    (select count(*) from counted c where c.status = 'suspended')::bigint,
    (select count(*) from counted c where c.status = 'deactivated')::bigint,
    (select count(*) from people p where p.role = any (private.staff_roles()))::bigint,
    (select count(*) from gyms g where g.excluded_from_metrics)::bigint;
end;
$$;

revoke all on function public.platform_metrics() from public, anon;
grant execute on function public.platform_metrics() to authenticated, service_role;
