-- Optional restaurant cover image (menu_items.image_url already exists). Non-destructive.
alter table public.restaurants add column if not exists image_url text;
