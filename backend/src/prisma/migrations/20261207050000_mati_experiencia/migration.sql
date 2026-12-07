UPDATE "BudgetProposal"
SET content = jsonb_set(content, '{profileBio}', to_jsonb(replace(content->>'profileBio', '15 años', '12 años'))),
    "updatedAt" = CURRENT_TIMESTAMP
WHERE producer = 'mati' AND "shareAlias" = 'presupuestomati.mixer'
  AND content->>'profileBio' LIKE '%15 años%';
