-- CreateTable
CREATE TABLE "StadiumZone" (
    "id" SERIAL NOT NULL,
    "number" INTEGER NOT NULL,
    "label" TEXT NOT NULL DEFAULT '',
    "points" JSONB NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StadiumZone_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ZoneVote" (
    "id" TEXT NOT NULL,
    "voterKey" TEXT NOT NULL,
    "zoneId" INTEGER NOT NULL,
    "alias" TEXT,
    "userId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ZoneVote_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "StadiumZone_number_key" ON "StadiumZone"("number");

-- CreateIndex
CREATE UNIQUE INDEX "ZoneVote_voterKey_key" ON "ZoneVote"("voterKey");

-- CreateIndex
CREATE INDEX "ZoneVote_zoneId_idx" ON "ZoneVote"("zoneId");

-- AddForeignKey
ALTER TABLE "ZoneVote" ADD CONSTRAINT "ZoneVote_zoneId_fkey" FOREIGN KEY ("zoneId") REFERENCES "StadiumZone"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
