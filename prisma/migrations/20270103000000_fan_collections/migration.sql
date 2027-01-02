-- CreateTable
CREATE TABLE "FanCollection" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "category" TEXT NOT NULL DEFAULT 'objetos',
    "description" TEXT NOT NULL,
    "contributorName" TEXT NOT NULL,
    "contributorContact" TEXT NOT NULL DEFAULT '',
    "receivedAt" TIMESTAMP(3) NOT NULL,
    "published" BOOLEAN NOT NULL DEFAULT false,
    "coverId" TEXT,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FanCollection_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FanMedia" (
    "id" TEXT NOT NULL,
    "collectionId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "caption" TEXT NOT NULL DEFAULT '',
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "width" INTEGER,
    "height" INTEGER,
    "data" BYTEA,
    "thumb" BYTEA,
    "platform" TEXT,
    "externalId" TEXT,
    "url" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FanMedia_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "FanCollection_published_receivedAt_idx" ON "FanCollection"("published", "receivedAt");

-- CreateIndex
CREATE INDEX "FanMedia_collectionId_sortOrder_idx" ON "FanMedia"("collectionId", "sortOrder");

-- AddForeignKey
ALTER TABLE "FanMedia" ADD CONSTRAINT "FanMedia_collectionId_fkey" FOREIGN KEY ("collectionId") REFERENCES "FanCollection"("id") ON DELETE CASCADE ON UPDATE CASCADE;
