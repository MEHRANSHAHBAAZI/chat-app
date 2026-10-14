/*
  Warnings:

  - A unique constraint covering the columns `[chatId,sequenceNumber]` on the table `Message` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[chatId,senderId,clientMessageId]` on the table `Message` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `clientMessageId` to the `Message` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "Message" ADD COLUMN     "clientMessageId" TEXT NOT NULL;

-- CreateTable
CREATE TABLE "ChatMessageCounter" (
    "chatId" INTEGER NOT NULL,
    "lastSequence" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "ChatMessageCounter_pkey" PRIMARY KEY ("chatId")
);

-- CreateIndex
CREATE UNIQUE INDEX "Message_chatId_sequenceNumber_key" ON "Message"("chatId", "sequenceNumber");

-- CreateIndex
CREATE UNIQUE INDEX "Message_chatId_senderId_clientMessageId_key" ON "Message"("chatId", "senderId", "clientMessageId");

-- AddForeignKey
ALTER TABLE "ChatMessageCounter" ADD CONSTRAINT "ChatMessageCounter_chatId_fkey" FOREIGN KEY ("chatId") REFERENCES "Chat"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
