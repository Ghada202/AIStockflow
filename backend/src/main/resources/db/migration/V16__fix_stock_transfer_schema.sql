-- Align stock_transfers with StockTransfer JPA entity

ALTER TABLE public.stock_transfers
RENAME COLUMN created_by TO user_id;
