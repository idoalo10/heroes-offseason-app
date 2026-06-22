-- Run this in Supabase SQL Editor to create all tables

create table players (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  position text not null
);

create table workout_days (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  type text not null check (type in ('gym', 'home')),
  "order" int not null default 0
);

create table exercises (
  id uuid primary key default gen_random_uuid(),
  workout_day_id uuid references workout_days(id) on delete cascade,
  name text not null,
  sets int not null,
  reps text not null,
  video_url text,
  tips text,
  "order" int not null default 0
);

create table position_videos (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  url text not null,
  position_tag text not null default 'all',
  equipment_tag text not null default 'bodyweight',
  source text not null check (source in ('YouTube', 'Instagram'))
);

create table checkins (
  id uuid primary key default gen_random_uuid(),
  player_id uuid references players(id) on delete cascade,
  exercise_id uuid references exercises(id) on delete cascade,
  date date not null,
  done boolean not null default false,
  photo_url text,
  unique (player_id, exercise_id, date)
);

-- Enable Row Level Security (RLS) but allow anon access for this app
alter table players enable row level security;
alter table workout_days enable row level security;
alter table exercises enable row level security;
alter table position_videos enable row level security;
alter table checkins enable row level security;

-- Public read for roster/workout content
create policy "Public read players" on players for select using (true);
create policy "Public read workout_days" on workout_days for select using (true);
create policy "Public read exercises" on exercises for select using (true);
create policy "Public read position_videos" on position_videos for select using (true);

-- Players can read/write their own checkins
create policy "Public read checkins" on checkins for select using (true);
create policy "Public insert checkins" on checkins for insert with check (true);
create policy "Public update checkins" on checkins for update using (true);

-- Coach writes (use service role key or disable RLS in dashboard for these tables)
-- For v1 simplicity: allow anon inserts/updates/deletes on content tables
-- (tighten this once you add proper auth)
create policy "Anon write workout_days" on workout_days for all using (true) with check (true);
create policy "Anon write exercises" on exercises for all using (true) with check (true);
create policy "Anon write position_videos" on position_videos for all using (true) with check (true);
create policy "Anon write players" on players for all using (true) with check (true);

-- Storage bucket for proof photos
-- Run in Supabase Dashboard > Storage > New Bucket: "checkin-photos" (public)
