create table if not exists public.admin_accounts (
  id uuid primary key,
  username text not null,
  email text,
  password_salt text not null,
  password_hash text not null,
  created_at bigint not null,
  profile_name text,
  avatar_data_url text
);

create unique index if not exists admin_accounts_username_unique
  on public.admin_accounts (lower(username));

create unique index if not exists admin_accounts_email_unique
  on public.admin_accounts (lower(email))
  where email is not null and email <> '';

create table if not exists public.auth_rate_limits (
  subject text primary key,
  attempts integer not null,
  window_started_at bigint not null,
  blocked_until bigint not null
);

create table if not exists public.account_workspace_data (
  account_id uuid not null references public.admin_accounts(id) on delete cascade,
  section text not null,
  data_json jsonb not null,
  updated_at bigint not null,
  primary key (account_id, section)
);

create table if not exists public.password_reset_tokens (
  token_hash text primary key,
  account_id uuid not null references public.admin_accounts(id) on delete cascade,
  created_at bigint not null,
  expires_at bigint not null,
  used_at bigint
);

create index if not exists password_reset_tokens_account_id_idx
  on public.password_reset_tokens (account_id);

alter table public.admin_accounts enable row level security;
alter table public.auth_rate_limits enable row level security;
alter table public.account_workspace_data enable row level security;
alter table public.password_reset_tokens enable row level security;

revoke all on public.admin_accounts, public.auth_rate_limits, public.account_workspace_data,
  public.password_reset_tokens
  from anon, authenticated;
grant all on public.admin_accounts, public.auth_rate_limits, public.account_workspace_data,
  public.password_reset_tokens
  to service_role;

create or replace function public.is_auth_rate_limited(
  p_subjects text[],
  p_now bigint
)
returns boolean
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
begin
  delete from public.auth_rate_limits
  where subject = any(p_subjects)
    and blocked_until <= p_now
    and p_now - window_started_at >= 900000;

  return exists (
    select 1
    from public.auth_rate_limits
    where subject = any(p_subjects)
      and blocked_until > p_now
  );
end;
$$;

create or replace function public.record_auth_failed_attempts(
  p_subjects text[],
  p_now bigint
)
returns void
language sql
security invoker
set search_path = public, pg_temp
as $$
  insert into public.auth_rate_limits (subject, attempts, window_started_at, blocked_until)
  select subject, 1, p_now, 0
  from unnest(p_subjects) as input(subject)
  on conflict (subject) do update set
    attempts = case
      when p_now - auth_rate_limits.window_started_at < 900000
        then auth_rate_limits.attempts + 1
      else 1
    end,
    window_started_at = case
      when p_now - auth_rate_limits.window_started_at < 900000
        then auth_rate_limits.window_started_at
      else p_now
    end,
    blocked_until = case
      when (
        case
          when p_now - auth_rate_limits.window_started_at < 900000
            then auth_rate_limits.attempts + 1
          else 1
        end
      ) >= 5
        then p_now + 900000
      else 0
    end;
$$;

create or replace function public.clear_auth_rate_limits(p_subjects text[])
returns void
language sql
security invoker
set search_path = public, pg_temp
as $$
  delete from public.auth_rate_limits where subject = any(p_subjects);
$$;

create or replace function public.consume_password_reset_token(
  p_token_hash text,
  p_password_salt text,
  p_password_hash text,
  p_now bigint
)
returns boolean
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  target_account_id uuid;
begin
  update public.password_reset_tokens
  set used_at = p_now
  where token_hash = p_token_hash
    and used_at is null
    and expires_at > p_now
  returning account_id into target_account_id;

  if target_account_id is null then
    return false;
  end if;

  update public.admin_accounts
  set password_salt = p_password_salt,
      password_hash = p_password_hash
  where id = target_account_id;

  if not found then
    raise exception 'Password reset account no longer exists.';
  end if;

  return true;
end;
$$;

revoke all on function public.is_auth_rate_limited(text[], bigint) from public, anon, authenticated;
revoke all on function public.record_auth_failed_attempts(text[], bigint) from public, anon, authenticated;
revoke all on function public.clear_auth_rate_limits(text[]) from public, anon, authenticated;
revoke all on function public.consume_password_reset_token(text, text, text, bigint)
  from public, anon, authenticated;
grant execute on function public.is_auth_rate_limited(text[], bigint) to service_role;
grant execute on function public.record_auth_failed_attempts(text[], bigint) to service_role;
grant execute on function public.clear_auth_rate_limits(text[]) to service_role;
grant execute on function public.consume_password_reset_token(text, text, text, bigint)
  to service_role;
