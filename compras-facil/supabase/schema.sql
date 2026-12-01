-- ============================================================================
-- Arquivo: supabase/schema.sql
-- Papel na arquitetura: Schema PostgreSQL do Compras Fácil com autenticação
-- Supabase Auth e Row Level Security (RLS) isolando os dados de cada usuário
-- via (select auth.uid()) = user_id.
--
-- Boas práticas de segurança e performance aplicadas:
-- - RLS habilitado em todas as tabelas do schema public;
-- - Cláusula explícita TO authenticated (nunca auth.role());
-- - (select auth.uid()) em subconsulta para evitar reavaliação por linha;
-- - Índices em user_id em todas as tabelas com RLS por usuário;
-- - Políticas de UPDATE com USING e WITH CHECK impedindo trocar o user_id;
-- - GRANT explícito para a role authenticated.
-- ============================================================================

-- 1) Tabela de compras por usuário autenticado
create table if not exists public.compras (
  id text primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  nome text not null,
  marca text not null default '',
  mercado text not null,
  preco numeric(10, 2) not null check (preco > 0),
  conteudo numeric(10, 3) not null check (conteudo > 0),
  unidade text not null check (unidade in ('un', 'kg', 'g', 'L', 'ml', 'pct', 'cx', 'dz')),
  codigo_barras text not null default '',
  data date not null,
  criado_em timestamptz not null default now()
);

create index if not exists idx_compras_user_id on public.compras (user_id);
create index if not exists idx_compras_user_data on public.compras (user_id, data desc, criado_em desc);
create index if not exists idx_compras_codigo_barras on public.compras (codigo_barras);

-- 2) Tabela de orçamento mensal (1 registro por usuário autenticado)
create table if not exists public.orcamentos (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  valor numeric(10, 2) not null default 0 check (valor >= 0),
  atualizado_em timestamptz not null default now()
);

-- 3) Tabela de mercados (catálogo compartilhado somente leitura para usuários logados)
create table if not exists public.mercados (
  id text primary key,
  nome text not null,
  rede text not null default '',
  bairro text not null,
  endereco text not null,
  horario text not null default '',
  latitude double precision not null,
  longitude double precision not null,
  criado_em timestamptz not null default now()
);

create index if not exists idx_mercados_bairro on public.mercados (bairro);

-- Carga inicial de mercados de exemplo de Natal/RN (idempotente)
insert into public.mercados (id, nome, rede, bairro, endereco, horario, latitude, longitude)
values
  ('m1', 'Nordestão Tirol', 'Nordestão', 'Tirol', 'Av. Salgado Filho, 1650 - Tirol, Natal/RN', '07h às 22h (exemplo)', -5.7989, -35.2036),
  ('m2', 'Nordestão Petrópolis', 'Nordestão', 'Petrópolis', 'Av. Campos Sales, 600 - Petrópolis, Natal/RN', '07h às 22h (exemplo)', -5.7867, -35.1972),
  ('m3', 'Supermercado Favorito Ponta Negra', 'Favorito', 'Ponta Negra', 'Av. Eng. Roberto Freire, 2920 - Ponta Negra, Natal/RN', '07h às 21h30 (exemplo)', -5.8758, -35.1782),
  ('m4', 'Atacadão Lagoa Nova', 'Atacadão', 'Lagoa Nova', 'Av. Prudente de Morais, 4200 - Lagoa Nova, Natal/RN', '07h às 22h (exemplo)', -5.8226, -35.2111),
  ('m5', 'Assaí Atacadista Capim Macio', 'Assaí', 'Capim Macio', 'Av. Eng. Roberto Freire, 1450 - Capim Macio, Natal/RN', '07h às 22h (exemplo)', -5.8547, -35.2008),
  ('m6', 'Supermercado RedeMais Alecrim', 'RedeMais', 'Alecrim', 'Av. Coronel Estevam, 1180 - Alecrim, Natal/RN', '07h às 20h (exemplo)', -5.7966, -35.2185),
  ('m7', 'Supermercado Queiroz Potengi', 'Queiroz', 'Potengi', 'Av. Dr. João Medeiros Filho, 2100 - Potengi, Natal/RN', '07h às 21h (exemplo)', -5.7443, -35.2498)
on conflict (id) do nothing;

-- ============================================================================
-- 4) Permissões de tabela (Data API) + Row Level Security (RLS)
-- ============================================================================

revoke all on public.compras from anon;
revoke all on public.orcamentos from anon;
revoke all on public.mercados from anon;

grant select, insert, update, delete on public.compras to authenticated;
grant select, insert, update, delete on public.orcamentos to authenticated;
grant select on public.mercados to authenticated;

alter table public.compras enable row level security;
alter table public.orcamentos enable row level security;
alter table public.mercados enable row level security;

-- Políticas de public.compras (usuário só lê, cria, altera e remove suas próprias compras)
drop policy if exists "compras_acesso_demo_anon" on public.compras;
drop policy if exists "compras_select_proprio" on public.compras;
drop policy if exists "compras_insert_proprio" on public.compras;
drop policy if exists "compras_update_proprio" on public.compras;
drop policy if exists "compras_delete_proprio" on public.compras;

create policy "compras_select_proprio"
  on public.compras
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "compras_insert_proprio"
  on public.compras
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "compras_update_proprio"
  on public.compras
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "compras_delete_proprio"
  on public.compras
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- Políticas de public.orcamentos (usuário só acessa seu próprio orçamento mensal)
drop policy if exists "orcamentos_acesso_demo_anon" on public.orcamentos;
drop policy if exists "orcamentos_select_proprio" on public.orcamentos;
drop policy if exists "orcamentos_insert_proprio" on public.orcamentos;
drop policy if exists "orcamentos_update_proprio" on public.orcamentos;
drop policy if exists "orcamentos_delete_proprio" on public.orcamentos;

create policy "orcamentos_select_proprio"
  on public.orcamentos
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "orcamentos_insert_proprio"
  on public.orcamentos
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "orcamentos_update_proprio"
  on public.orcamentos
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "orcamentos_delete_proprio"
  on public.orcamentos
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- Políticas de public.mercados (catálogo compartilhado somente leitura para usuários autenticados)
drop policy if exists "mercados_leitura_publica" on public.mercados;
drop policy if exists "mercados_select_autenticado" on public.mercados;

create policy "mercados_select_autenticado"
  on public.mercados
  for select
  to authenticated
  using (true);
