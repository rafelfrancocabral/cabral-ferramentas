-- ============================================================
-- Profissionais: avaliações em estrelas
-- Rode este arquivo uma vez no SQL Editor do Supabase se a
-- tabela public.profissionais já tiver sido criada antes.
-- ============================================================

alter table public.profissionais
    add column if not exists avaliacao numeric(2,1) not null default 0,
    add column if not exists avaliacoes integer not null default 0;

alter table public.profissionais
    drop constraint if exists profissionais_avaliacao_check;

alter table public.profissionais
    add constraint profissionais_avaliacao_check
    check (avaliacao >= 0 and avaliacao <= 5);

-- Preenche a nota dos perfis de exemplo que ainda estão sem avaliação.
update public.profissionais p
set avaliacao = v.avaliacao,
    avaliacoes = v.avaliacoes
from (values
    ('João Batista', 4.9::numeric, 38),
    ('Carlos Henrique', 4.8::numeric, 27),
    ('Marcio Alves', 4.7::numeric, 31),
    ('Rafael Souza', 4.9::numeric, 19),
    ('Anderson Lima', 4.8::numeric, 42),
    ('Fernando Rocha', 5.0::numeric, 16)
) as v(nome, avaliacao, avaliacoes)
where p.nome = v.nome
  and p.avaliacao = 0
  and p.avaliacoes = 0;
