-- ============================================================
-- Profissionais: telefone + cidades/região de atendimento
-- Rode este arquivo uma vez no SQL Editor do Supabase se a
-- tabela public.profissionais já tiver sido criada antes.
-- ============================================================

alter table public.profissionais
    add column if not exists telefone text,
    add column if not exists regiao text;

-- Aproveita o contato antigo quando ele for um telefone.
update public.profissionais
set telefone = contato
where telefone is null
  and contato ~ '^[0-9()+[:space:]-]{10,}$';

-- Preenche a região dos perfis de exemplo que ainda estão sem informação.
update public.profissionais
set regiao = case nome
    when 'Carlos Henrique' then 'Taubaté e Tremembé'
    when 'Marcio Alves' then 'Taubaté e Caçapava'
    when 'Rafael Souza' then 'Vale do Paraíba'
    when 'Anderson Lima' then 'Taubaté e Pindamonhangaba'
    else 'Taubaté e região'
end
where regiao is null
  and nome in (
    'João Batista', 'Carlos Henrique', 'Marcio Alves',
    'Rafael Souza', 'Anderson Lima', 'Fernando Rocha'
  );
