-- ============================================================
--  Proposable — database schema
--  Run this in the Supabase SQL Editor (or `supabase db push`).
-- ============================================================

create extension if not exists "pgcrypto";

-- ---------- proposals ----------
create table if not exists public.proposals (
  id                       uuid primary key default gen_random_uuid(),
  user_id                  uuid not null references auth.users (id) on delete cascade,

  -- Unguessable public token used in shareable links: /p/<public_id>
  public_id                text not null unique,

  title                    text not null default 'Untitled proposal',
  client_name              text,
  client_email             text,
  sender_name              text,
  sender_company           text,

  -- Structured proposal content (see ProposalContent in src/types/proposal.ts)
  content                  jsonb not null default '{}'::jsonb,

  status                   text not null default 'draft'
                             check (status in ('draft','sent','viewed','signed','paid','completed')),

  currency                 text not null default 'usd',
  amount_total             integer not null default 0,   -- cents
  require_payment          boolean not null default true,
  payment_amount           integer not null default 0,   -- cents actually charged

  -- signing
  signer_name              text,
  signer_email             text,
  signed_at                timestamptz,
  signature_image          text,   -- data URL of drawn signature
  signature_typed          text,   -- typed-name fallback
  viewed_at                timestamptz,

  -- payment
  stripe_session_id        text,
  stripe_payment_intent_id text,
  paid_at                  timestamptz,
  amount_paid              integer,

  created_at               timestamptz not null default now(),
  updated_at               timestamptz not null default now()
);

create index if not exists proposals_user_id_idx on public.proposals (user_id);
create index if not exists proposals_public_id_idx on public.proposals (public_id);

-- keep updated_at fresh
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists proposals_set_updated_at on public.proposals;
create trigger proposals_set_updated_at
  before update on public.proposals
  for each row execute function public.set_updated_at();

-- ---------- Row Level Security ----------
-- Owners can fully manage their own proposals. The PUBLIC proposal page and
-- webhooks use the service-role key (server-side), which bypasses RLS — so we
-- intentionally grant NO anon access here.
alter table public.proposals enable row level security;

drop policy if exists "owners can read own proposals" on public.proposals;
create policy "owners can read own proposals"
  on public.proposals for select
  using (auth.uid() = user_id);

drop policy if exists "owners can insert own proposals" on public.proposals;
create policy "owners can insert own proposals"
  on public.proposals for insert
  with check (auth.uid() = user_id);

drop policy if exists "owners can update own proposals" on public.proposals;
create policy "owners can update own proposals"
  on public.proposals for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "owners can delete own proposals" on public.proposals;
create policy "owners can delete own proposals"
  on public.proposals for delete
  using (auth.uid() = user_id);
