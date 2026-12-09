ALTER TABLE "ChatMember"
ADD COLUMN "lastReadSequence" INTEGER NOT NULL DEFAULT 0;

UPDATE "ChatMember" AS member
SET "lastReadSequence" = COALESCE(
  (
    SELECT MAX(message."sequenceNumber")
    FROM "Message" AS message
    WHERE message."chatId" = member."chatId"
  ),
  0
);
