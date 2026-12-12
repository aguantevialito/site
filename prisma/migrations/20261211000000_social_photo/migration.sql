-- CreateTable
CREATE TABLE "SocialPhoto" (
    "id" TEXT NOT NULL,
    "platform" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "caption" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SocialPhoto_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "SocialPhoto_url_key" ON "SocialPhoto"("url");

-- CreateIndex
CREATE INDEX "SocialPhoto_createdAt_idx" ON "SocialPhoto"("createdAt");
