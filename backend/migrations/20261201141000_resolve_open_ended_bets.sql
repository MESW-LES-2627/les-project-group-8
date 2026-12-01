-- #180 (US33): apply with the backend that can resolve free-text Bets.
BEGIN;

ALTER TABLE public.bets
  ADD COLUMN resolved BOOLEAN NOT NULL DEFAULT FALSE;

UPDATE public.bets
  SET resolved = TRUE
  WHERE winning_outcome_id IS NOT NULL;

ALTER TABLE public.bets
  ADD CONSTRAINT bets_resolution_check CHECK (
    (answer_type = 'choice' AND resolved = (winning_outcome_id IS NOT NULL))
    OR (answer_type = 'text' AND winning_outcome_id IS NULL)
  );

ALTER TABLE public.picks
  ADD COLUMN is_correct BOOLEAN,
  ADD CONSTRAINT picks_text_judgement_check CHECK (is_correct IS NULL OR answer_text IS NOT NULL);

-- Serialize a text Pick's upsert with Resolution. This catches requests that
-- passed Flask's deadline check but reached the database after the deadline.
CREATE FUNCTION public.check_text_pick_deadline()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
  pool_deadline TIMESTAMPTZ;
  already_resolved BOOLEAN;
BEGIN
  SELECT p.deadline, b.resolved INTO pool_deadline, already_resolved
    FROM public.bets b JOIN public.pools p ON p.id = b.pool_id
    WHERE b.id = NEW.bet_id AND b.answer_type = 'text'
    FOR UPDATE OF b;
  IF FOUND AND (already_resolved OR clock_timestamp() >= pool_deadline) THEN
    RAISE SQLSTATE 'PT400' USING MESSAGE = 'Picks are closed for this pool.';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER check_text_pick_deadline
  BEFORE INSERT ON public.picks
  FOR EACH ROW WHEN (NEW.answer_text IS NOT NULL)
  EXECUTE FUNCTION public.check_text_pick_deadline();

CREATE FUNCTION public.resolve_text_bet(target_pool UUID, target_bet UUID, judgements JSONB)
RETURNS SETOF public.bets
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
  pool_deadline TIMESTAMPTZ;
  already_resolved BOOLEAN;
BEGIN
  SELECT p.deadline, b.resolved INTO pool_deadline, already_resolved
    FROM public.bets b JOIN public.pools p ON p.id = b.pool_id
    WHERE p.id = target_pool AND b.id = target_bet AND b.answer_type = 'text'
    FOR UPDATE OF b;
  IF NOT FOUND THEN
    RETURN;
  END IF;
  IF already_resolved THEN
    RAISE SQLSTATE 'PT409' USING MESSAGE = 'This bet is already resolved.';
  END IF;
  IF clock_timestamp() < pool_deadline THEN
    RAISE SQLSTATE 'PT400' USING MESSAGE = 'This bet cannot be resolved before the pool deadline.';
  END IF;

  IF judgements IS NULL OR jsonb_typeof(judgements) <> 'object' THEN
    RAISE SQLSTATE 'PT400' USING MESSAGE = 'Classify every answer to this bet.';
  END IF;
  IF (SELECT count(*) FROM jsonb_object_keys(judgements)) <>
     (SELECT count(*) FROM public.picks WHERE bet_id = target_bet)
     OR EXISTS (
       SELECT 1 FROM public.picks
       WHERE bet_id = target_bet AND
         (answer_text IS NULL OR jsonb_typeof(judgements -> id::text) IS DISTINCT FROM 'boolean')
     ) THEN
    RAISE SQLSTATE 'PT400' USING MESSAGE = 'Classify every answer to this bet.';
  END IF;

  UPDATE public.picks SET is_correct = (judgements ->> id::text)::BOOLEAN WHERE bet_id = target_bet;
  RETURN QUERY UPDATE public.bets SET resolved = TRUE WHERE id = target_bet AND resolved = FALSE RETURNING *;
END;
$$;

-- Flask alone writes to the app tables, including through RPCs (ADR 0003).
REVOKE EXECUTE ON FUNCTION public.check_text_pick_deadline() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.resolve_text_bet(UUID, UUID, JSONB) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.resolve_text_bet(UUID, UUID, JSONB) TO service_role;

NOTIFY pgrst, 'reload schema';
COMMIT;
