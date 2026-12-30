-- CreateTable
CREATE TABLE "ColumnLike" (
    "id" TEXT NOT NULL,
    "columnSlug" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ColumnLike_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ColumnComment" (
    "id" TEXT NOT NULL,
    "columnSlug" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "authorSignature" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'visible',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ColumnComment_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ColumnLike_columnSlug_idx" ON "ColumnLike"("columnSlug");

-- CreateIndex
CREATE UNIQUE INDEX "ColumnLike_columnSlug_userId_key" ON "ColumnLike"("columnSlug", "userId");

-- CreateIndex
CREATE INDEX "ColumnComment_columnSlug_status_createdAt_idx" ON "ColumnComment"("columnSlug", "status", "createdAt");

-- AddForeignKey
ALTER TABLE "ColumnLike" ADD CONSTRAINT "ColumnLike_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ColumnComment" ADD CONSTRAINT "ColumnComment_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
