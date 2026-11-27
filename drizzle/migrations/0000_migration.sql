
create extension if not exists pgcrypto;

-- PROFILES
create table public.profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  username text not null unique,
  display_name text not null default '',
  bio text not null default '',
  avatar_url text,
  theme text not null default 'violet',
  background text,
  upi_id text,
  instagram text, youtube text, x_url text, linkedin text,
  plan text not null default 'free' check (plan in ('free','pro','business')),
  custom_domain text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint username_format check (username ~ '^[a-z0-9_]{3,30}$'),
  constraint display_name_len check (char_length(display_name) <= 50),
  constraint bio_len check (char_length(bio) <= 160)
);
create index profiles_user_idx on public.profiles(user_id);
grant select on public.profiles to anon;
grant select, insert, update, delete on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;
create policy "public read profiles" on public.profiles for select to anon, authenticated using (true);
create policy "owner insert profile" on public.profiles for insert to authenticated with check (auth.uid() = user_id);
create policy "owner update profile" on public.profiles for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "owner delete profile" on public.profiles for delete to authenticated using (auth.uid() = user_id);

create or replace function public.is_reserved_username(u text) returns boolean
language sql immutable set search_path = public as $$
  select lower(u) = any(array['admin','support','help','api','dashboard','sign-in','sign-up','signin','signup','qrslice','linktree','pricing','blog','settings','static','public','www','forgot-password','reset-password']);
$$;

create or replace function public.profiles_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare n int; is_biz boolean;
begin
  new.username := lower(new.username);
  if public.is_reserved_username(new.username) then
    raise exception 'This username is reserved';
  end if;
  if tg_op = 'INSERT' then
    if coalesce(auth.role(),'') <> 'service_role' then
      new.plan := 'free';
      new.custom_domain := null;
    end if;
    select count(*), bool_or(plan = 'business') into n, is_biz from public.profiles where user_id = new.user_id;
    if n >= (case when coalesce(is_biz,false) then 3 else 1 end) then
      raise exception 'Profile limit reached for your plan';
    end if;
  else
    if coalesce(auth.role(),'') <> 'service_role' then
      new.plan := old.plan;
      new.user_id := old.user_id;
      if new.plan <> 'business' then new.custom_domain := old.custom_domain; end if;
    end if;
    new.updated_at := now();
  end if;
  return new;
end $$;
create trigger profiles_guard_trg before insert or update on public.profiles
for each row execute function public.profiles_guard();

-- helper
create or replace function public.owns_profile(_profile uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.profiles where id = _profile and user_id = auth.uid());
$$;

-- PRODUCTS
create table public.products (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 60),
  price_inr integer not null check (price_inr >= 10),
  description text not null default '',
  image_url text,
  file_url text,
  payment_url text,
  created_at timestamptz not null default now()
);
grant select on public.products to anon;
grant select, insert, update, delete on public.products to authenticated;
grant all on public.products to service_role;
alter table public.products enable row level security;
create policy "public read products" on public.products for select to anon, authenticated using (true);
create policy "owner write products" on public.products for all to authenticated using (public.owns_profile(profile_id)) with check (public.owns_profile(profile_id));
-- hide file_url from anon
revoke select on public.products from anon;
grant select (id, profile_id, title, price_inr, description, image_url, payment_url, created_at) on public.products to anon;

-- BLOCKS
create table public.blocks (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  type text not null check (type in ('link','header','image','video','social','product','upi','email','qr')),
  title text check (title is null or char_length(title) <= 80),
  url text,
  image_url text,
  price_inr integer,
  product_id uuid references public.products(id) on delete set null,
  data jsonb not null default '{}'::jsonb,
  position integer not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create index blocks_profile_pos_idx on public.blocks(profile_id, position);
grant select on public.blocks to anon;
grant select, insert, update, delete on public.blocks to authenticated;
grant all on public.blocks to service_role;
alter table public.blocks enable row level security;
create policy "public read active blocks" on public.blocks for select to anon, authenticated using (active = true or public.owns_profile(profile_id));
create policy "owner insert blocks" on public.blocks for insert to authenticated with check (public.owns_profile(profile_id));
create policy "owner update blocks" on public.blocks for update to authenticated using (public.owns_profile(profile_id)) with check (public.owns_profile(profile_id));
create policy "owner delete blocks" on public.blocks for delete to authenticated using (public.owns_profile(profile_id));

-- EVENTS
create table public.block_events (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  block_id uuid references public.blocks(id) on delete set null,
  type text not null check (type in ('view','click')),
  created_at timestamptz not null default now()
);
create index block_events_profile_idx on public.block_events(profile_id, created_at);
grant select on public.block_events to authenticated;
grant all on public.block_events to service_role;
alter table public.block_events enable row level security;
create policy "owner read events" on public.block_events for select to authenticated using (public.owns_profile(profile_id));

-- LEADS
create table public.leads (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  email text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  created_at timestamptz not null default now()
);
grant select, delete on public.leads to authenticated;
grant all on public.leads to service_role;
alter table public.leads enable row level security;
create policy "owner read leads" on public.leads for select to authenticated using (public.owns_profile(profile_id));
create policy "owner delete leads" on public.leads for delete to authenticated using (public.owns_profile(profile_id));

-- ORDERS
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  buyer_email text,
  amount_inr integer not null default 0,
  status text not null default 'paid',
  created_at timestamptz not null default now()
);
grant select on public.orders to authenticated;
grant all on public.orders to service_role;
alter table public.orders enable row level security;
create policy "owner read orders" on public.orders for select to authenticated using (public.owns_profile(profile_id));

-- MEDIA KIT
create table public.media_kits (
  profile_id uuid primary key references public.profiles(id) on delete cascade,
  niche text, location text, languages text,
  instagram_followers integer, youtube_subscribers integer, x_followers integer, linkedin_followers integer,
  avg_views integer, engagement_rate numeric(5,2),
  rate_post integer, rate_reel integer, rate_video integer, rate_story integer,
  contact_email text, past_brands text,
  updated_at timestamptz not null default now()
);
grant select on public.media_kits to anon;
grant select, insert, update, delete on public.media_kits to authenticated;
grant all on public.media_kits to service_role;
alter table public.media_kits enable row level security;
create policy "public read media kits" on public.media_kits for select to anon, authenticated using (true);
create policy "owner write media kits" on public.media_kits for all to authenticated using (public.owns_profile(profile_id)) with check (public.owns_profile(profile_id));

-- RATE LIMITS (hashed IP buckets, no raw IP)
create table public.rate_hits (
  key text not null,
  window_start timestamptz not null,
  hits integer not null default 1,
  primary key (key, window_start)
);
grant all on public.rate_hits to service_role;
alter table public.rate_hits enable row level security;

create or replace function public.hit_rate(_key text, _limit int) returns boolean
language plpgsql security definer set search_path = public as $$
declare w timestamptz := date_trunc('minute', now()); c int;
begin
  insert into public.rate_hits(key, window_start) values (_key, w)
  on conflict (key, window_start) do update set hits = rate_hits.hits + 1
  returning hits into c;
  delete from public.rate_hits where window_start < now() - interval '10 minutes';
  return c <= _limit;
end $$;
revoke all on function public.hit_rate(text,int) from public, anon, authenticated;
grant execute on function public.hit_rate(text,int) to service_role;
