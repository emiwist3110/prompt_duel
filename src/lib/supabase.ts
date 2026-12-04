import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | null = null;

/** Created on first use, so a build without env vars does not crash. */
export function getSupabase(): SupabaseClient {
  if (client) return client;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY",
    );
  }

  client = createClient(url, anonKey);
  return client;
}

/*
Planned schema. NOT applied yet: run it in the Supabase SQL editor later.

create table users (
  id          uuid primary key default gen_random_uuid(),
  username    text not null check (char_length(username) between 2 and 20),
  created_at  timestamptz not null default now()
);

create table rooms (
  id            uuid primary key default gen_random_uuid(),
  code          text not null unique check (code ~ '^[0-9]{6}$'),
  host_id       uuid references users(id) on delete set null,
  status        text not null default 'lobby'
                check (status in ('lobby', 'dueling', 'voting', 'finished')),
  challenge_id  text,
  created_at    timestamptz not null default now()
);

-- One row per player on a side.
create table teams (
  id        uuid primary key default gen_random_uuid(),
  room_id   uuid not null references rooms(id) on delete cascade,
  side      text not null check (side in ('A', 'B')),
  user_id   uuid not null references users(id) on delete cascade,
  ai_model  text,
  prompt    text,
  answer    text,
  unique (room_id, side),
  unique (room_id, user_id),
  unique (id, room_id)
);

-- One vote per voter per room; the team must belong to that room.
create table votes (
  id          uuid primary key default gen_random_uuid(),
  room_id     uuid not null references rooms(id) on delete cascade,
  team_id     uuid not null,
  voter_id    uuid not null references users(id) on delete cascade,
  created_at  timestamptz not null default now(),
  unique (room_id, voter_id),
  foreign key (team_id, room_id) references teams(id, room_id) on delete cascade
);

-- Enable Row Level Security. With no policies, the anon key can read and write
-- nothing, so add policies before wiring up the app.
alter table users enable row level security;
alter table rooms enable row level security;
alter table teams enable row level security;
alter table votes enable row level security;
*/
