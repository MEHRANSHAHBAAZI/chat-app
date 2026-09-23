/*
  Warnings:

  - Added the required column `creatorId` to the `Chat` table without a default value. This is not possible if the table is not empty.
  - Added the required column `name` to the `Chat` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "Chat" ADD COLUMN     "creatorId" INTEGER NOT NULL,
ADD COLUMN     "name" TEXT NOT NULL;
