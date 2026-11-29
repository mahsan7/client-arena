create table if not exists sessions (
  id              text primary key,
  scenario_id     text not null,
  mode            text not null,              -- play | watch-rookie | watch-pro
  status          text not null,              -- live | completed (abandoned = live and idle > 30 min)
  visitor_id      text,                       -- anonymous browser id, powers the "Mine" filter
  model           text,                       -- LLM that ran the session ("mock" for mock responses); null on old rows
  schema_version  int  not null default 1,
  turns           int  not null default 0,
  outcome         text,                       -- saved | at_risk | lost
  retained_usd    int,
  leaked_usd      int,
  overall_score   numeric,
  hidden          boolean not null default false,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
-- For databases created before `model` existed:
alter table sessions add column if not exists model text;
create index if not exists sessions_scenario_created on sessions (scenario_id, created_at desc);

create table if not exists session_events (
  session_id  text not null references sessions(id) on delete cascade,
  seq         int  not null,
  t_ms        int  not null,
  turn        int  not null,
  type        text not null,
  data        jsonb not null,
  primary key (session_id, seq)
);
