ALTER TABLE "FocusInstaller" ADD COLUMN "label" TEXT, ADD COLUMN "filename" TEXT;
CREATE TABLE "FocusContent" (
  "id" TEXT PRIMARY KEY,
  "value" TEXT NOT NULL
);
