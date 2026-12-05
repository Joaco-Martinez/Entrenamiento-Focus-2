UPDATE "BudgetProposal"
SET title = 'Presupuesto Matías Ledesma',
    content = content || '{
      "serviceRates": [
        {"name":"Mix","price":120000,"bulkPrice":105000},
        {"name":"Mastering","price":60000,"bulkPrice":50000},
        {"name":"Mix & Mastering","price":150000,"bulkPrice":130000}
      ],
      "terms":"Todos los servicios se pueden pagar en dos cuotas: la primera para agendar y la segunda al entregar el proyecto."
    }'::jsonb,
    "updatedAt" = CURRENT_TIMESTAMP
WHERE producer = 'mati' AND "shareAlias" = 'presupuestomati.mixer';
