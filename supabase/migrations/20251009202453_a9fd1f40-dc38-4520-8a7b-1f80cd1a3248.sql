-- Add tracking and shipping fields to orders table
ALTER TABLE public.orders
ADD COLUMN tracking_id text,
ADD COLUMN shipped_date date,
ADD COLUMN shipped_through text;