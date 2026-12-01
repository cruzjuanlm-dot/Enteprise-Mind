-- Pin search_path on the two core trigger functions (Supabase advisor 0011).
-- Both only touch NEW/OLD and now(), so an empty-ish path is safe.

alter function flux.touch_updated_at() set search_path = flux, pg_temp;
alter function flux.knowledge_units_review_columns_only() set search_path = flux, pg_temp;
