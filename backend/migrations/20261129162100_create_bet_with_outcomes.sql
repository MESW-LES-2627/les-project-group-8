BEGIN;

-- Unit of Work for Bet creation. PostgREST runs this RPC in one transaction.
CREATE FUNCTION public.create_bet_with_outcomes(
  p_pool_id UUID,
  p_statement TEXT,
  p_presentation TEXT,
  p_options TEXT[]
) RETURNS JSONB
LANGUAGE plpgsql
VOLATILE
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  new_bet public.bets%ROWTYPE;
  new_outcomes JSONB;
BEGIN
  INSERT INTO public.bets (pool_id, statement, presentation)
  VALUES (p_pool_id, p_statement, p_presentation)
  RETURNING * INTO new_bet;

  WITH inserted_outcomes AS (
    INSERT INTO public.outcomes (bet_id, label, position)
    SELECT new_bet.id, option.label, option.ordinality - 1
    FROM unnest(p_options) WITH ORDINALITY AS option(label, ordinality)
    RETURNING id, label, position
  )
  SELECT jsonb_agg(to_jsonb(outcome) ORDER BY outcome.position)
  INTO new_outcomes
  FROM inserted_outcomes AS outcome;

  RETURN to_jsonb(new_bet) || jsonb_build_object('outcomes', new_outcomes);
END;
$$;

-- Keep Flask as the only entry point for writes (ADR 0003).
REVOKE EXECUTE ON FUNCTION public.create_bet_with_outcomes(UUID, TEXT, TEXT, TEXT[])
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_bet_with_outcomes(UUID, TEXT, TEXT, TEXT[])
  TO service_role;

NOTIFY pgrst, 'reload schema';

COMMIT;
