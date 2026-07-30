-- CreateTable
CREATE TABLE "GoogleReview" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "authorName" TEXT NOT NULL,
    "profilePhotoUrl" TEXT NOT NULL,
    "rating" INTEGER NOT NULL,
    "relativeTimeDescription" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "reviewTime" INTEGER,
    "syncedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "ReviewSyncMeta" (
    "id" TEXT NOT NULL PRIMARY KEY DEFAULT 'singleton',
    "rating" REAL NOT NULL DEFAULT 0,
    "userRatingsTotal" INTEGER NOT NULL DEFAULT 0,
    "googleReviewUrl" TEXT NOT NULL DEFAULT '',
    "lastSyncedAt" DATETIME,
    "status" TEXT NOT NULL DEFAULT 'never',
    "lastError" TEXT
);
