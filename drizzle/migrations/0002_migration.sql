
alter table public.products drop constraint if exists products_title_check;
alter table public.products add constraint products_title_len check (char_length(title) between 1 and 80);
alter table public.products add constraint products_desc_len check (char_length(description) <= 500);
alter table public.blocks drop constraint if exists blocks_product_id_fkey;
alter table public.blocks add constraint blocks_product_id_fkey foreign key (product_id) references public.products(id) on delete cascade;
