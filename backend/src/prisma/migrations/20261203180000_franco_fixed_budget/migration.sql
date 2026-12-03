UPDATE "BudgetProposal"
SET "shareAlias" = 'knno'
WHERE "id" = (
  SELECT "id" FROM "BudgetProposal"
  WHERE "producer" = 'fran' AND "shared" = true
  ORDER BY "updatedAt" DESC, "id" DESC
  LIMIT 1
);
