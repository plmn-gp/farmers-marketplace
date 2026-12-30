-- A request the seller leaves unanswered for 72 hours expires. Kept in its own migration because
-- a new enum value cannot be used in the same transaction that adds it.
alter type public.request_status add value if not exists 'expired';
