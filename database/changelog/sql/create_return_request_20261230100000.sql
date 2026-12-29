CREATE SEQUENCE IF NOT EXISTS return_request_id_seq;

ALTER TABLE "order"
    ADD COLUMN IF NOT EXISTS has_return_request BOOLEAN NOT NULL DEFAULT false;

CREATE TABLE IF NOT EXISTS return_request (
    return_request_id TEXT NOT NULL DEFAULT nextval('return_request_id_seq'::regclass)::text,
    order_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    reason_category TEXT NOT NULL,
    description TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending',
    admin_response TEXT,
    customer_return_tracking TEXT,
    resolved_at TIMESTAMP(3),
    created_at TIMESTAMP(3) NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP(3) NOT NULL DEFAULT NOW(),
    CONSTRAINT return_request_pkey PRIMARY KEY (return_request_id)
);

CREATE UNIQUE INDEX IF NOT EXISTS return_request_order_id_key ON return_request (order_id);
CREATE INDEX IF NOT EXISTS return_request_user_id_idx ON return_request (user_id);
CREATE INDEX IF NOT EXISTS return_request_status_idx ON return_request (status);

ALTER TABLE return_request
    ADD CONSTRAINT return_request_order_id_fkey
    FOREIGN KEY (order_id) REFERENCES "order"(order_id) ON UPDATE CASCADE ON DELETE RESTRICT;

ALTER TABLE return_request
    ADD CONSTRAINT return_request_user_id_fkey
    FOREIGN KEY (user_id) REFERENCES "user"(user_id) ON UPDATE CASCADE ON DELETE RESTRICT;