-- CreateEnum
CREATE TYPE "SantaStatus" AS ENUM ('OPEN', 'DRAWN');

-- CreateTable
CREATE TABLE "SantaGame" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "budget" DECIMAL(12,2),
    "currency" TEXT NOT NULL DEFAULT 'UAH',
    "exchangeDate" DATE,
    "inviteCode" TEXT NOT NULL,
    "status" "SantaStatus" NOT NULL DEFAULT 'OPEN',
    "organizerId" TEXT NOT NULL,
    "drawnAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SantaGame_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SantaParticipant" (
    "id" TEXT NOT NULL,
    "gameId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "wishlistId" TEXT,
    "recipientId" TEXT,
    "joinedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SantaParticipant_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SantaExclusion" (
    "id" TEXT NOT NULL,
    "gameId" TEXT NOT NULL,
    "participantAId" TEXT NOT NULL,
    "participantBId" TEXT NOT NULL,

    CONSTRAINT "SantaExclusion_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "SantaGame_inviteCode_key" ON "SantaGame"("inviteCode");

-- CreateIndex
CREATE INDEX "SantaGame_organizerId_idx" ON "SantaGame"("organizerId");

-- CreateIndex
CREATE UNIQUE INDEX "SantaParticipant_recipientId_key" ON "SantaParticipant"("recipientId");

-- CreateIndex
CREATE INDEX "SantaParticipant_userId_idx" ON "SantaParticipant"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "SantaParticipant_gameId_userId_key" ON "SantaParticipant"("gameId", "userId");

-- CreateIndex
CREATE INDEX "SantaExclusion_gameId_idx" ON "SantaExclusion"("gameId");

-- CreateIndex
CREATE UNIQUE INDEX "SantaExclusion_participantAId_participantBId_key" ON "SantaExclusion"("participantAId", "participantBId");

-- AddForeignKey
ALTER TABLE "SantaGame" ADD CONSTRAINT "SantaGame_organizerId_fkey" FOREIGN KEY ("organizerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SantaParticipant" ADD CONSTRAINT "SantaParticipant_gameId_fkey" FOREIGN KEY ("gameId") REFERENCES "SantaGame"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SantaParticipant" ADD CONSTRAINT "SantaParticipant_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SantaParticipant" ADD CONSTRAINT "SantaParticipant_wishlistId_fkey" FOREIGN KEY ("wishlistId") REFERENCES "Wishlist"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SantaParticipant" ADD CONSTRAINT "SantaParticipant_recipientId_fkey" FOREIGN KEY ("recipientId") REFERENCES "SantaParticipant"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SantaExclusion" ADD CONSTRAINT "SantaExclusion_gameId_fkey" FOREIGN KEY ("gameId") REFERENCES "SantaGame"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SantaExclusion" ADD CONSTRAINT "SantaExclusion_participantAId_fkey" FOREIGN KEY ("participantAId") REFERENCES "SantaParticipant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SantaExclusion" ADD CONSTRAINT "SantaExclusion_participantBId_fkey" FOREIGN KEY ("participantBId") REFERENCES "SantaParticipant"("id") ON DELETE CASCADE ON UPDATE CASCADE;
