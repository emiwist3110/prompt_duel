-- Prompt Duel — Supabase setup
-- Run this whole file in the Supabase SQL Editor.
--
-- Before running:
--   1. Authentication -> Providers -> enable "Anonymous sign-ins".
--   2. Put your project URL + anon key in .env.local.
--
-- Coin mutations only happen inside SECURITY DEFINER functions, so the anon
-- client cannot edit its own balance directly.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------

create or replace function public.rank_for_coins(p_coins integer)
returns text
language sql
immutable
as $$
  select case
    when p_coins >= 3000 then 'Prompt God'
    when p_coins >= 1000 then 'Prompt Pro'
    else 'Prompt Noob'
  end;
$$;

create or replace function public.new_room_code()
returns text
language plpgsql
as $$
declare
  candidate text;
begin
  loop
    candidate := 'DUEL-' || lpad((floor(random() * 10000))::int::text, 4, '0');
    exit when not exists (
      select 1 from public.duels where room_code = candidate
    );
  end loop;

  return candidate;
end;
$$;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null check (char_length(username) between 2 and 20),
  coins integer not null default 1000 check (coins >= 0),
  rank text not null default 'Prompt Noob',
  plan text not null default 'free' check (plan in ('free', 'pro', 'god')),
  last_bonus_at timestamptz,
  last_relief_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.profiles add column if not exists last_bonus_at timestamptz;
alter table public.profiles add column if not exists last_relief_at timestamptz;

create table if not exists public.duels (
  id uuid primary key default gen_random_uuid(),
  room_code text not null unique,
  player1_id uuid references public.profiles(id) on delete set null,
  player2_id uuid references public.profiles(id) on delete set null,
  player1_name text not null,
  player2_name text,
  player1_plan text not null default 'free',
  player2_plan text,
  challenge text not null,
  player1_prompt text,
  player2_prompt text,
  player1_score integer,
  player2_score integer,
  winner_id uuid references public.profiles(id) on delete set null,
  winner_side text check (winner_side in ('p1', 'p2')),
  stake integer not null check (stake in (50, 100, 250, 500)),
  mode text not null default 'pvp' check (mode in ('pvp', 'boss')),
  status text not null default 'waiting'
    check (status in ('waiting', 'active', 'judging', 'finished', 'cancelled')),
  roast_for_loser text,
  judge_reason text,
  judge_model text,
  created_at timestamptz not null default now(),
  started_at timestamptz,
  finished_at timestamptz
);

alter table public.duels add column if not exists player1_plan text not null default 'free';
alter table public.duels add column if not exists player2_plan text;
alter table public.duels add column if not exists winner_side text;
alter table public.duels add column if not exists roast_for_loser text;
alter table public.duels add column if not exists judge_reason text;
alter table public.duels add column if not exists judge_model text;

create index if not exists duels_room_code_idx on public.duels (room_code);
create index if not exists duels_player1_idx on public.duels (player1_id);
create index if not exists duels_player2_idx on public.duels (player2_id);
create index if not exists duels_finished_idx on public.duels (finished_at desc);

-- ---------------------------------------------------------------------------
-- Public views
-- ---------------------------------------------------------------------------

create or replace view public.leaderboard as
select username, coins, rank, plan, created_at
from public.profiles
order by coins desc, created_at asc;

create or replace view public.recent_duels as
select
  room_code,
  player1_name,
  player2_name,
  player1_score,
  player2_score,
  winner_side,
  stake,
  mode,
  challenge,
  finished_at
from public.duels
where status = 'finished'
order by finished_at desc
limit 20;

grant select on public.leaderboard to anon, authenticated;
grant select on public.recent_duels to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.duels enable row level security;

drop policy if exists "profiles read own" on public.profiles;
create policy "profiles read own"
  on public.profiles for select
  to authenticated
  using (auth.uid() = id);

drop policy if exists "duels read waiting or own" on public.duels;
create policy "duels read waiting or own"
  on public.duels for select
  to authenticated
  using (
    status = 'waiting'
    or player1_id = auth.uid()
    or player2_id = auth.uid()
  );

-- No direct insert/update/delete policies. All writes go through the RPCs
-- below, which are SECURITY DEFINER and validate the caller.

-- ---------------------------------------------------------------------------
-- Profile + wallet RPCs
-- ---------------------------------------------------------------------------

create or replace function public.ensure_profile(p_username text)
returns public.profiles
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_name text := trim(p_username);
  v_profile public.profiles;
begin
  if v_uid is null then
    raise exception 'Sign in before creating a profile';
  end if;

  if char_length(v_name) < 2 or char_length(v_name) > 20 then
    raise exception 'Duel name must be 2-20 characters';
  end if;

  insert into public.profiles (id, username, coins, rank, plan)
  values (v_uid, v_name, 1000, 'Prompt Noob', 'free')
  on conflict (id) do update
    set username = excluded.username
  returning * into v_profile;

  return v_profile;
end;
$$;

create or replace function public.claim_daily_bonus()
returns public.profiles
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_profile public.profiles;
begin
  select * into v_profile
  from public.profiles
  where id = v_uid
  for update;

  if not found then
    raise exception 'Create a profile first';
  end if;

  if v_profile.last_bonus_at is not null
     and (v_profile.last_bonus_at at time zone 'utc')::date
       = (now() at time zone 'utc')::date then
    raise exception 'Daily bonus already claimed today';
  end if;

  update public.profiles
  set coins = coins + 200,
      rank = public.rank_for_coins(coins + 200),
      last_bonus_at = now()
  where id = v_uid
  returning * into v_profile;

  return v_profile;
end;
$$;

create or replace function public.claim_relief()
returns public.profiles
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_profile public.profiles;
begin
  select * into v_profile
  from public.profiles
  where id = v_uid
  for update;

  if not found then
    raise exception 'Create a profile first';
  end if;

  if v_profile.coins >= 50 then
    raise exception 'Free coins are only available below 50 coins';
  end if;

  if v_profile.last_relief_at is not null
     and (v_profile.last_relief_at at time zone 'utc')::date
       = (now() at time zone 'utc')::date then
    raise exception 'Free coins already claimed today';
  end if;

  update public.profiles
  set coins = coins + 100,
      rank = public.rank_for_coins(coins + 100),
      last_relief_at = now()
  where id = v_uid
  returning * into v_profile;

  return v_profile;
end;
$$;

-- ---------------------------------------------------------------------------
-- Duel RPCs
-- ---------------------------------------------------------------------------

create or replace function public.create_pvp_duel(
  p_challenge text,
  p_stake integer
)
returns public.duels
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_profile public.profiles;
  v_duel public.duels;
begin
  if p_stake not in (50, 100, 250, 500) then
    raise exception 'Invalid stake';
  end if;

  if char_length(trim(p_challenge)) < 5 then
    raise exception 'Challenge is required';
  end if;

  select * into v_profile
  from public.profiles
  where id = v_uid
  for update;

  if not found then
    raise exception 'Create a profile first';
  end if;

  if v_profile.coins < p_stake then
    raise exception 'Not enough coins for this stake';
  end if;

  insert into public.duels (
    room_code, player1_id, player1_name, player1_plan,
    challenge, stake, mode, status
  )
  values (
    public.new_room_code(), v_uid, v_profile.username, v_profile.plan,
    trim(p_challenge), p_stake, 'pvp', 'waiting'
  )
  returning * into v_duel;

  return v_duel;
end;
$$;

create or replace function public.create_boss_duel(
  p_challenge text,
  p_stake integer,
  p_boss_name text,
  p_boss_prompt text
)
returns public.duels
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_profile public.profiles;
  v_duel public.duels;
begin
  if p_stake not in (50, 100, 250, 500) then
    raise exception 'Invalid stake';
  end if;

  if char_length(trim(p_challenge)) < 5 then
    raise exception 'Challenge is required';
  end if;

  select * into v_profile
  from public.profiles
  where id = v_uid
  for update;

  if not found then
    raise exception 'Create a profile first';
  end if;

  if v_profile.coins < p_stake then
    raise exception 'Not enough coins for this stake';
  end if;

  update public.profiles
  set coins = coins - p_stake,
      rank = public.rank_for_coins(coins - p_stake)
  where id = v_uid;

  insert into public.duels (
    room_code, player1_id, player1_name, player1_plan,
    player2_name, player2_plan, player2_prompt,
    challenge, stake, mode, status, started_at
  )
  values (
    public.new_room_code(), v_uid, v_profile.username, v_profile.plan,
    coalesce(nullif(trim(p_boss_name), ''), 'AI Boss'), 'god',
    coalesce(nullif(trim(p_boss_prompt), ''), 'Win the crowd with a sharper prompt.'),
    trim(p_challenge), p_stake, 'boss', 'active', now()
  )
  returning * into v_duel;

  return v_duel;
end;
$$;

create or replace function public.join_duel(p_room_code text)
returns public.duels
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_duel public.duels;
  v_me public.profiles;
  v_host public.profiles;
begin
  select * into v_duel
  from public.duels
  where room_code = upper(trim(p_room_code))
  for update;

  if not found then
    raise exception 'Room not found';
  end if;

  if v_duel.player1_id = v_uid or v_duel.player2_id = v_uid then
    return v_duel;
  end if;

  if v_duel.mode <> 'pvp' or v_duel.status <> 'waiting' or v_duel.player2_id is not null then
    raise exception 'That room is no longer open';
  end if;

  select * into v_me from public.profiles where id = v_uid for update;
  if not found then
    raise exception 'Create a profile first';
  end if;

  select * into v_host from public.profiles where id = v_duel.player1_id for update;
  if not found then
    raise exception 'The host profile is missing';
  end if;

  if v_me.coins < v_duel.stake then
    raise exception 'You need % coins to join this room', v_duel.stake;
  end if;

  if v_host.coins < v_duel.stake then
    raise exception 'The host no longer has enough coins';
  end if;

  update public.profiles
  set coins = coins - v_duel.stake,
      rank = public.rank_for_coins(coins - v_duel.stake)
  where id = v_uid;

  update public.profiles
  set coins = coins - v_duel.stake,
      rank = public.rank_for_coins(coins - v_duel.stake)
  where id = v_duel.player1_id;

  update public.duels
  set player2_id = v_uid,
      player2_name = v_me.username,
      player2_plan = v_me.plan,
      status = 'active',
      started_at = now()
  where id = v_duel.id
  returning * into v_duel;

  return v_duel;
end;
$$;

create or replace function public.submit_duel_prompt(
  p_room_code text,
  p_prompt text
)
returns public.duels
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_duel public.duels;
  v_prompt text := trim(p_prompt);
begin
  select * into v_duel
  from public.duels
  where room_code = upper(trim(p_room_code))
  for update;

  if not found then
    raise exception 'Room not found';
  end if;

  if v_duel.status <> 'active' then
    raise exception 'This duel is not accepting prompts';
  end if;

  if v_uid is distinct from v_duel.player1_id
     and v_uid is distinct from v_duel.player2_id then
    raise exception 'You are not in this duel';
  end if;

  if char_length(v_prompt) < 1 or char_length(v_prompt) > 600 then
    raise exception 'Prompt must be 1-600 characters';
  end if;

  if v_uid = v_duel.player1_id then
    update public.duels set player1_prompt = v_prompt
    where id = v_duel.id returning * into v_duel;
  else
    update public.duels set player2_prompt = v_prompt
    where id = v_duel.id returning * into v_duel;
  end if;

  return v_duel;
end;
$$;

create or replace function public.claim_judging(p_room_code text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_updated integer;
begin
  update public.duels
  set status = 'judging'
  where room_code = upper(trim(p_room_code))
    and status = 'active'
    and player1_prompt is not null
    and player2_prompt is not null
    and (player1_id = v_uid or player2_id = v_uid);

  get diagnostics v_updated = row_count;
  return v_updated > 0;
end;
$$;

create or replace function public.finish_duel(
  p_room_code text,
  p1_score integer,
  p2_score integer,
  p_winner_side text,
  p_roast text,
  p_reason text,
  p_model text
)
returns public.duels
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_duel public.duels;
  v_winner_side text := p_winner_side;
  v_winner_id uuid;
  v_payout integer;
  v_p1_score integer;
  v_p2_score integer;
begin
  select * into v_duel
  from public.duels
  where room_code = upper(trim(p_room_code))
  for update;

  if not found then
    raise exception 'Room not found';
  end if;

  if v_duel.status = 'finished' then
    return v_duel;
  end if;

  if v_uid is distinct from v_duel.player1_id
     and v_uid is distinct from v_duel.player2_id then
    raise exception 'You are not in this duel';
  end if;

  if v_duel.status not in ('active', 'judging') then
    raise exception 'This duel cannot be finished yet';
  end if;

  if v_duel.player1_prompt is null or v_duel.player2_prompt is null then
    raise exception 'Both prompts must be submitted first';
  end if;

  v_p1_score := greatest(0, least(100, coalesce(p1_score, 0)));
  v_p2_score := greatest(0, least(100, coalesce(p2_score, 0)));

  if v_winner_side not in ('p1', 'p2') then
    if v_p1_score = v_p2_score then
      v_winner_side := case when random() < 0.5 then 'p1' else 'p2' end;
    else
      v_winner_side := case when v_p1_score > v_p2_score then 'p1' else 'p2' end;
    end if;
  end if;

  v_winner_id := case
    when v_winner_side = 'p1' then v_duel.player1_id
    else v_duel.player2_id
  end;

  v_payout := floor(v_duel.stake * 2 * 0.9)::int;

  if v_winner_id is not null then
    update public.profiles
    set coins = coins + v_payout,
        rank = public.rank_for_coins(coins + v_payout)
    where id = v_winner_id;
  end if;

  update public.duels
  set player1_score = v_p1_score,
      player2_score = v_p2_score,
      winner_id = v_winner_id,
      winner_side = v_winner_side,
      roast_for_loser = coalesce(nullif(trim(p_roast), ''), 'Somebody has to lose. Today na your turn.'),
      judge_reason = coalesce(nullif(trim(p_reason), ''), 'The sharper prompt took it.'),
      judge_model = coalesce(nullif(trim(p_model), ''), 'gemini-2.0-flash'),
      status = 'finished',
      finished_at = now()
  where id = v_duel.id
  returning * into v_duel;

  return v_duel;
end;
$$;

create or replace function public.cancel_waiting_duel(p_room_code text)
returns public.duels
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_duel public.duels;
begin
  update public.duels
  set status = 'cancelled'
  where room_code = upper(trim(p_room_code))
    and player1_id = v_uid
    and status = 'waiting'
  returning * into v_duel;

  if not found then
    raise exception 'That room cannot be cancelled';
  end if;

  return v_duel;
end;
$$;

-- ---------------------------------------------------------------------------
-- Function permissions
-- ---------------------------------------------------------------------------

revoke all on function public.ensure_profile(text) from public, anon;
revoke all on function public.claim_daily_bonus() from public, anon;
revoke all on function public.claim_relief() from public, anon;
revoke all on function public.create_pvp_duel(text, integer) from public, anon;
revoke all on function public.create_boss_duel(text, integer, text, text) from public, anon;
revoke all on function public.join_duel(text) from public, anon;
revoke all on function public.submit_duel_prompt(text, text) from public, anon;
revoke all on function public.claim_judging(text) from public, anon;
revoke all on function public.finish_duel(text, integer, integer, text, text, text, text) from public, anon;
revoke all on function public.cancel_waiting_duel(text) from public, anon;

grant execute on function public.ensure_profile(text) to authenticated;
grant execute on function public.claim_daily_bonus() to authenticated;
grant execute on function public.claim_relief() to authenticated;
grant execute on function public.create_pvp_duel(text, integer) to authenticated;
grant execute on function public.create_boss_duel(text, integer, text, text) to authenticated;
grant execute on function public.join_duel(text) to authenticated;
grant execute on function public.submit_duel_prompt(text, text) to authenticated;
grant execute on function public.claim_judging(text) to authenticated;
grant execute on function public.finish_duel(text, integer, integer, text, text, text, text) to authenticated;
grant execute on function public.cancel_waiting_duel(text) to authenticated;

-- ---------------------------------------------------------------------------
-- Realtime
-- ---------------------------------------------------------------------------

do $$
begin
  alter publication supabase_realtime add table public.duels;
exception
  when duplicate_object then null;
  when others then null;
end $$;
