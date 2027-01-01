create table if not exists bot_tokens (
  id bigserial primary key,
  token text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists activity (
  id bigserial primary key,
  role text not null check (role in ('admin', 'member')),
  ip text not null,
  action text not null,
  detail text not null,
  created_at timestamptz not null default now()
);

create unique index if not exists activity_one_token_per_ip
  on activity (ip)
  where role = 'member' and action = 'add_token';

create index if not exists activity_created_idx on activity (created_at desc);

create table if not exists app_settings (
  id int primary key,
  member_add_locked boolean not null default false,
  admin_salt text,
  admin_hash text
);

insert into app_settings (id, member_add_locked)
values (1, false)
on conflict (id) do nothing;

create table if not exists rate_limits (
  bucket text primary key,
  count int not null,
  reset_at timestamptz not null
);
