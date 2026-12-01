begin;

create table public.buddy_requests (
  id uuid primary key default gen_random_uuid(),
  sender_id text not null references public.profiles(id) on delete cascade,
  receiver_id text not null references public.profiles(id) on delete cascade,
  note text not null default '' check (char_length(note) <= 280),
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined', 'cancelled')),
  created_at timestamptz not null default now(),
  responded_at timestamptz,
  constraint buddy_requests_not_self check (sender_id <> receiver_id)
);

create unique index buddy_requests_pair_pending_unique
  on public.buddy_requests (least(sender_id, receiver_id), greatest(sender_id, receiver_id))
  where status = 'pending';
create index buddy_requests_incoming_pending_idx
  on public.buddy_requests (receiver_id, created_at desc) where status = 'pending';
create index buddy_requests_outgoing_pending_idx
  on public.buddy_requests (sender_id, created_at desc) where status = 'pending';

alter table public.buddy_requests enable row level security;
grant select, insert on public.buddy_requests to authenticated;
grant update (status, responded_at) on public.buddy_requests to authenticated;

create policy buddy_requests_select_participants
  on public.buddy_requests for select to authenticated
  using ((select auth.jwt() ->> 'sub') in (sender_id, receiver_id));
create policy buddy_requests_insert_sender
  on public.buddy_requests for insert to authenticated
  with check (
    sender_id = (select auth.jwt() ->> 'sub') and status = 'pending'
    and exists (select 1 from public.profiles p where p.id = receiver_id and p.onboarding_complete)
  );
create policy buddy_requests_update_participant
  on public.buddy_requests for update to authenticated
  using (
    (sender_id = (select auth.jwt() ->> 'sub') and status = 'pending')
    or (receiver_id = (select auth.jwt() ->> 'sub') and status = 'pending')
  )
  with check (
    (sender_id = (select auth.jwt() ->> 'sub') and status = 'cancelled')
    or (receiver_id = (select auth.jwt() ->> 'sub') and status in ('accepted', 'declined'))
  );

create table public.buddies (
  user_a text not null references public.profiles(id) on delete cascade,
  user_b text not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_a, user_b),
  constraint buddies_sorted_pair check (user_a < user_b)
);
alter table public.buddies enable row level security;
grant select on public.buddies to authenticated;
create policy buddies_select_participant on public.buddies for select to authenticated
  using ((select auth.jwt() ->> 'sub') in (user_a, user_b));

create or replace function public.sync_buddy_request_acceptance()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.status = 'accepted' and old.status = 'pending' then
    insert into public.buddies (user_a, user_b)
    values (least(new.sender_id, new.receiver_id), greatest(new.sender_id, new.receiver_id))
    on conflict do nothing;
  end if;
  return new;
end;
$$;
revoke all on function public.sync_buddy_request_acceptance() from public, anon, authenticated;
create trigger buddy_request_acceptance_sync after update of status on public.buddy_requests
  for each row execute function public.sync_buddy_request_acceptance();

commit;
