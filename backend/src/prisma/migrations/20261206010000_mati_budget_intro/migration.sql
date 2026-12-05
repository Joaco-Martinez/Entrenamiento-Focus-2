UPDATE "BudgetProposal"
SET content = jsonb_set(content, '{profileBio}', to_jsonb('Empecé haciendo música, y eso me enseñó a **entender la visión del artista** antes de aplicar cualquier proceso. Llevo más de 15 años en **mezcla y mastering**, combinando técnica y criterio musical para que tu canción suene con identidad.'::text)),
    "updatedAt" = CURRENT_TIMESTAMP
WHERE producer = 'mati' AND "shareAlias" = 'presupuestomati.mixer';
