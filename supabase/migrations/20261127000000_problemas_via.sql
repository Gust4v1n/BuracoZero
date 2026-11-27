begin;

create table public.problemas_via (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users not null,
  tipo text not null,
  rua_referencia text,
  foto_base64 text,
  latitude float8,
  longitude float8
);

alter table public.problemas_via enable row level security;

revoke all on public.problemas_via from anon, authenticated;
grant select, insert, update, delete on public.problemas_via to authenticated;

create policy "Comunidade autenticada pode ler relatos"
  on public.problemas_via for select to authenticated using (true);

create policy "Morador pode criar seu relato"
  on public.problemas_via for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Morador pode editar seu relato"
  on public.problemas_via for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Morador pode excluir seu relato"
  on public.problemas_via for delete to authenticated
  using ((select auth.uid()) = user_id);

commit;

