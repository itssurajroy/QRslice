
create policy "public read media objects" on storage.objects for select to anon, authenticated
  using (bucket_id in ('avatars','products'));
create policy "owner upload media" on storage.objects for insert to authenticated
  with check (bucket_id in ('avatars','products','product-files') and (storage.foldername(name))[1] = auth.uid()::text);
create policy "owner update media" on storage.objects for update to authenticated
  using (bucket_id in ('avatars','products','product-files') and (storage.foldername(name))[1] = auth.uid()::text);
create policy "owner delete media" on storage.objects for delete to authenticated
  using (bucket_id in ('avatars','products','product-files') and (storage.foldername(name))[1] = auth.uid()::text);
create policy "owner read product files" on storage.objects for select to authenticated
  using (bucket_id = 'product-files' and (storage.foldername(name))[1] = auth.uid()::text);
