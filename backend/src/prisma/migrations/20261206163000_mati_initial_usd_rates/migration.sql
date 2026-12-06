-- Valor inicial únicamente. Las siguientes ediciones en USD son independientes.
UPDATE "BudgetProposal" AS budget
SET content = jsonb_set(budget.content, '{serviceRates}', (
  SELECT jsonb_agg(rate || jsonb_build_object(
    'usdPrice', round((rate->>'price')::numeric / 1500, 2),
    'usdBulkPrice', round((rate->>'bulkPrice')::numeric / 1500, 2)
  ) ORDER BY position)
  FROM jsonb_array_elements(budget.content->'serviceRates') WITH ORDINALITY AS rates(rate, position)
)), "updatedAt" = CURRENT_TIMESTAMP
WHERE producer = 'mati' AND "shareAlias" = 'presupuestomati.mixer'
  AND jsonb_typeof(content->'serviceRates') = 'array' AND content->'serviceRates' <> '[]'::jsonb;
