-- #180 (US33): the text judgement map and its published state change in one Bet update.
BEGIN;

ALTER TABLE public.bets
  ADD COLUMN text_judgements JSONB,
  ADD COLUMN resolved BOOLEAN GENERATED ALWAYS AS
    (winning_outcome_id IS NOT NULL OR text_judgements IS NOT NULL) STORED,
  ADD CONSTRAINT bets_text_judgements_check CHECK (
    (answer_type = 'choice' AND text_judgements IS NULL)
    OR (
      answer_type = 'text' AND winning_outcome_id IS NULL
      AND (text_judgements IS NULL OR jsonb_typeof(text_judgements) = 'object')
    )
  );

NOTIFY pgrst, 'reload schema';
COMMIT;
