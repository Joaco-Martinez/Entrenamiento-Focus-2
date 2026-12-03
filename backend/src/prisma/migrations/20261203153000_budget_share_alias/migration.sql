ALTER TABLE "BudgetProposal" ADD COLUMN "shareAlias" TEXT;
CREATE UNIQUE INDEX "BudgetProposal_shareAlias_key" ON "BudgetProposal" ("shareAlias");

UPDATE "BudgetProposal" SET "shareAlias" = 'presupuestomati.mixer'
WHERE "producer" = 'mati'
  AND encode(sha256(convert_to("shareToken", 'UTF8')), 'hex') = '19af909af5193a5048797561d0acfa0c07901523a76aa0a6194502f3aa16d2a7';
