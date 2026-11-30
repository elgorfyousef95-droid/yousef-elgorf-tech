create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

create or replace function private.is_conversation_member(target_conversation_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select (select auth.uid()) is not null
     and exists (
       select 1 from public.conversation_members cm
       where cm.conversation_id = target_conversation_id
         and cm.user_id = (select auth.uid())
     );
$$;
revoke all on function private.is_conversation_member(uuid) from public, anon;
grant execute on function private.is_conversation_member(uuid) to authenticated;

drop policy if exists "members list own conversations" on public.conversation_members;
create policy "members list own conversations" on public.conversation_members
for select to authenticated
using (user_id = (select auth.uid()) or private.is_conversation_member(conversation_id));

drop policy if exists "conversation members read" on public.conversations;
create policy "conversation members read" on public.conversations
for select to authenticated using (private.is_conversation_member(id));

drop policy if exists "members read messages" on public.messages;
create policy "members read messages" on public.messages
for select to authenticated using (private.is_conversation_member(conversation_id));

drop policy if exists "members send messages as self" on public.messages;
create policy "members send messages as self" on public.messages
for insert to authenticated
with check (sender_id = (select auth.uid()) and private.is_conversation_member(conversation_id));

-- Exam answer keys are delivered and graded only by the authenticated exam-engine Edge Function.
drop policy if exists "published questions visible" on public.exam_questions;
