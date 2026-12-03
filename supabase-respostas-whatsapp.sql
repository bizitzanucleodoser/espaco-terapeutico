-- BIZITZA | Biblioteca partilhada de respostas preparadas para WhatsApp
-- Executar uma única vez no SQL Editor do projeto Supabase.
-- Acesso exclusivo à conta autenticada do administrador Bizitza.

create table if not exists public.respostas_whatsapp_bizitza (
  id uuid primary key default gen_random_uuid(),
  nome text not null check (char_length(trim(nome)) between 1 and 80),
  atalho text,
  mensagem text not null check (char_length(trim(mensagem)) between 1 and 4000),
  ordem integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.respostas_whatsapp_bizitza enable row level security;

revoke all on table public.respostas_whatsapp_bizitza from anon;
grant select, insert, update, delete on table public.respostas_whatsapp_bizitza to authenticated;

-- Impede atalhos repetidos, sem distinguir maiúsculas/minúsculas.
create unique index if not exists respostas_whatsapp_bizitza_atalho_unique
  on public.respostas_whatsapp_bizitza (lower(trim(atalho)))
  where atalho is not null and trim(atalho) <> '';

-- Só a conta autenticada do administrador pode consultar e gerir as respostas.
drop policy if exists "Admin pode consultar respostas WhatsApp Bizitza" on public.respostas_whatsapp_bizitza;
create policy "Admin pode consultar respostas WhatsApp Bizitza"
  on public.respostas_whatsapp_bizitza
  for select to authenticated
  using ((auth.jwt() ->> 'email') = 'bizitzajarcastro@gmail.com');

drop policy if exists "Admin pode inserir respostas WhatsApp Bizitza" on public.respostas_whatsapp_bizitza;
create policy "Admin pode inserir respostas WhatsApp Bizitza"
  on public.respostas_whatsapp_bizitza
  for insert to authenticated
  with check ((auth.jwt() ->> 'email') = 'bizitzajarcastro@gmail.com');

drop policy if exists "Admin pode atualizar respostas WhatsApp Bizitza" on public.respostas_whatsapp_bizitza;
create policy "Admin pode atualizar respostas WhatsApp Bizitza"
  on public.respostas_whatsapp_bizitza
  for update to authenticated
  using ((auth.jwt() ->> 'email') = 'bizitzajarcastro@gmail.com')
  with check ((auth.jwt() ->> 'email') = 'bizitzajarcastro@gmail.com');

drop policy if exists "Admin pode eliminar respostas WhatsApp Bizitza" on public.respostas_whatsapp_bizitza;
create policy "Admin pode eliminar respostas WhatsApp Bizitza"
  on public.respostas_whatsapp_bizitza
  for delete to authenticated
  using ((auth.jwt() ->> 'email') = 'bizitzajarcastro@gmail.com');

-- Insere as duas respostas que já existiam na página, sem criar duplicados.
insert into public.respostas_whatsapp_bizitza (nome, atalho, mensagem, ordem)
select 'Confirmação de inscrição', '/inscricao',
       E'Olá! 🌿\nObrigado pela sua confiança no Bizitza Núcleo do Ser.\nRecebemos o seu pedido de inscrição e entraremos em contacto em breve para confirmar a sua vaga no evento.\nAté breve!', 10
where not exists (
  select 1 from public.respostas_whatsapp_bizitza where lower(trim(atalho)) = lower('/inscricao')
);

insert into public.respostas_whatsapp_bizitza (nome, atalho, mensagem, ordem)
select 'Pedido de vaga', '/vagas',
       E'Olá! 🌿\nObrigado pela sua confiança no Bizitza Núcleo do Ser.\nRegistámos o seu interesse no próximo evento. Entraremos em contacto assim que surgir uma vaga, para que possa garantir a sua participação.\nAté breve!', 20
where not exists (
  select 1 from public.respostas_whatsapp_bizitza where lower(trim(atalho)) = lower('/vagas')
);
