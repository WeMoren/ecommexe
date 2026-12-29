ALTER TABLE public.admin_users
ADD COLUMN avatar_url TEXT,
ADD COLUMN avatar_public_id TEXT;

ALTER TABLE public.customers
ADD COLUMN avatar_url TEXT,
ADD COLUMN avatar_public_id TEXT;