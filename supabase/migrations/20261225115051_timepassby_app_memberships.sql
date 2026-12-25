begin;

create table public.timepassby_memberships (
  profile_id uuid primary key references public.app_account_profiles(id) on delete cascade,
  status text not null default 'active'
    check (status in ('active', 'suspended')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.timepassby_memberships is
  'Time By Pass application membership. References the shared app identity; does not share Zelda or Voltes game data.';

alter table public.timepassby_memberships enable row level security;

revoke all on table public.timepassby_memberships from public, anon, authenticated;
grant select, insert, update, delete on table public.timepassby_memberships to service_role;

commit;
