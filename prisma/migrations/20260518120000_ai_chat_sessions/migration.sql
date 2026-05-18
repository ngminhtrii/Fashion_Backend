-- AI chat sessions and messages

CREATE TYPE "ChatMessageRole" AS ENUM ('user', 'assistant', 'system');

CREATE TABLE "chat_session" (
    "chat_session_id" TEXT NOT NULL,
    "user_id" TEXT,
    "guest_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "chat_session_pkey" PRIMARY KEY ("chat_session_id")
);

CREATE TABLE "chat_message" (
    "chat_message_id" TEXT NOT NULL,
    "chat_session_id" TEXT NOT NULL,
    "role" "ChatMessageRole" NOT NULL,
    "content" TEXT NOT NULL,
    "metadata" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "chat_message_pkey" PRIMARY KEY ("chat_message_id")
);

CREATE INDEX "chat_session_user_id_idx" ON "chat_session"("user_id");
CREATE INDEX "chat_session_guest_id_idx" ON "chat_session"("guest_id");
CREATE INDEX "chat_message_chat_session_id_created_at_idx" ON "chat_message"("chat_session_id", "created_at");

ALTER TABLE "chat_session" ADD CONSTRAINT "chat_session_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("user_id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "chat_message" ADD CONSTRAINT "chat_message_chat_session_id_fkey" FOREIGN KEY ("chat_session_id") REFERENCES "chat_session"("chat_session_id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE SEQUENCE IF NOT EXISTS chat_session_id_seq;
ALTER TABLE "chat_session" ALTER COLUMN "chat_session_id" SET DEFAULT nextval('chat_session_id_seq'::regclass)::text;

CREATE SEQUENCE IF NOT EXISTS chat_message_id_seq;
ALTER TABLE "chat_message" ALTER COLUMN "chat_message_id" SET DEFAULT nextval('chat_message_id_seq'::regclass)::text;
