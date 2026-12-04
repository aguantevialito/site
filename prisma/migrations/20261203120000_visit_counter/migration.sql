-- CreateTable
CREATE TABLE "SiteCounter" (
    "id" INTEGER NOT NULL,
    "visits" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "SiteCounter_pkey" PRIMARY KEY ("id")
);