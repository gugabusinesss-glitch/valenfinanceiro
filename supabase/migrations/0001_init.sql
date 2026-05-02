-- Tabela 1: APORTES (capital que entra para investir no negócio)
create table aportes (
  id uuid primary key default gen_random_uuid(),
  data date not null,
  valor numeric(12,2) not null check (valor > 0),
  origem text not null,
  descricao text,
  projeto text not null default 'valen' check (projeto in ('valen','gcs','trancas','pessoal','outro')),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Tabela 2: DESPESAS (custos únicos do negócio — não recorrentes)
create table despesas (
  id uuid primary key default gen_random_uuid(),
  data date not null,
  valor numeric(12,2) not null check (valor > 0),
  categoria text not null check (categoria in (
    'treinamento','ferramentas','material_escritorio',
    'transporte','alimentacao','servicos','outros'
  )),
  descricao text not null,
  projeto text not null default 'valen' check (projeto in ('valen','gcs','trancas','pessoal','outro')),
  reembolsavel boolean default false,
  reembolsado boolean default false,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Tabela 3: CUSTOS RECORRENTES (manutenção mensal: cloud, internet, ferramentas SaaS)
create table custos_recorrentes (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  valor_mensal numeric(12,2) not null check (valor_mensal > 0),
  categoria text not null check (categoria in (
    'cloud','internet','ferramentas','assinaturas','outros'
  )),
  data_inicio date not null,
  data_fim date,
  ativo boolean default true,
  projeto text not null default 'valen' check (projeto in ('valen','gcs','trancas','pessoal','outro')),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Tabela 4: RECEITAS (pagamentos de clientes — retorno do negócio)
create table receitas (
  id uuid primary key default gen_random_uuid(),
  data date not null,
  valor numeric(12,2) not null check (valor > 0),
  cliente text not null,
  descricao text,
  projeto text not null default 'valen' check (projeto in ('valen','gcs','trancas','pessoal','outro')),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Tabela 5: DÍVIDAS (compromissos a pagar — ex: R$1.500 ao Ospina)
create table dividas (
  id uuid primary key default gen_random_uuid(),
  credor text not null,
  valor_total numeric(12,2) not null check (valor_total > 0),
  valor_pago numeric(12,2) not null default 0 check (valor_pago >= 0),
  data_vencimento date,
  descricao text,
  quitada boolean generated always as (valor_pago >= valor_total) stored,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Tabela 6: PAGAMENTOS DE DÍVIDAS (histórico de pagamentos)
create table pagamentos_dividas (
  id uuid primary key default gen_random_uuid(),
  divida_id uuid references dividas(id) on delete cascade,
  data date not null,
  valor numeric(12,2) not null check (valor > 0),
  observacao text,
  created_at timestamptz default now()
);

-- Tabela 7: SAQUES (quando você efetivamente tira do disponível pra você)
create table saques (
  id uuid primary key default gen_random_uuid(),
  data date not null,
  valor numeric(12,2) not null check (valor > 0),
  destino text not null check (destino in ('reserva','pessoal','reinvestimento')),
  descricao text,
  created_at timestamptz default now()
);

-- RLS
alter table aportes enable row level security;
alter table despesas enable row level security;
alter table custos_recorrentes enable row level security;
alter table receitas enable row level security;
alter table dividas enable row level security;
alter table pagamentos_dividas enable row level security;
alter table saques enable row level security;

create policy "auth_all" on aportes for all using (auth.role() = 'authenticated');
create policy "auth_all" on despesas for all using (auth.role() = 'authenticated');
create policy "auth_all" on custos_recorrentes for all using (auth.role() = 'authenticated');
create policy "auth_all" on receitas for all using (auth.role() = 'authenticated');
create policy "auth_all" on dividas for all using (auth.role() = 'authenticated');
create policy "auth_all" on pagamentos_dividas for all using (auth.role() = 'authenticated');
create policy "auth_all" on saques for all using (auth.role() = 'authenticated');

-- Trigger para updated_at
create or replace function update_updated_at() returns trigger as $$
begin new.updated_at = now(); return new; end;
$$ language plpgsql;

create trigger set_updated_at_aportes before update on aportes for each row execute function update_updated_at();
create trigger set_updated_at_despesas before update on despesas for each row execute function update_updated_at();
create trigger set_updated_at_custos before update on custos_recorrentes for each row execute function update_updated_at();
create trigger set_updated_at_receitas before update on receitas for each row execute function update_updated_at();
create trigger set_updated_at_dividas before update on dividas for each row execute function update_updated_at();

-- Atualizar valor_pago na dívida quando inserir pagamento
create or replace function atualizar_divida_apos_pagamento() returns trigger as $$
begin
  update dividas set valor_pago = valor_pago + new.valor where id = new.divida_id;
  return new;
end;
$$ language plpgsql;

create trigger trg_pagamento_divida after insert on pagamentos_dividas
  for each row execute function atualizar_divida_apos_pagamento();
