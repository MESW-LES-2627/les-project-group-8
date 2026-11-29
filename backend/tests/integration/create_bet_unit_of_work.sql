-- Run against a throwaway Supabase after applying the application migrations.
BEGIN;

DO $$
DECLARE
  account_id UUID := gen_random_uuid();
  test_pool_id UUID;
  created_bet JSONB;
  failed_column TEXT;
  rpc_signature TEXT := 'public.create_bet_with_outcomes(uuid,text,text,text[])';
BEGIN
  IF has_function_privilege('anon', rpc_signature, 'EXECUTE')
     OR has_function_privilege('authenticated', rpc_signature, 'EXECUTE') THEN
    RAISE EXCEPTION 'Bet creation RPC is available outside Flask';
  END IF;

  INSERT INTO auth.users (id, email) VALUES (account_id, account_id || '@example.test');
  INSERT INTO public.pools (name, deadline, creator_id, decider_id)
  VALUES ('Unit of Work test', now() + interval '1 hour', account_id, account_id)
  RETURNING id INTO test_pool_id;

  SET LOCAL ROLE service_role;

  BEGIN
    PERFORM public.create_bet_with_outcomes(test_pool_id, 'Failed Bet', 'radio', ARRAY['Valid', NULL]);
    RAISE EXCEPTION 'An invalid Outcome should fail the transaction';
  EXCEPTION WHEN not_null_violation THEN
    GET STACKED DIAGNOSTICS failed_column = COLUMN_NAME;
    IF failed_column IS DISTINCT FROM 'label' THEN
      RAISE;
    END IF;
  END;

  IF EXISTS (SELECT FROM public.bets WHERE pool_id = test_pool_id) THEN
    RAISE EXCEPTION 'An Outcome failure left a Bet behind';
  END IF;

  created_bet := public.create_bet_with_outcomes(test_pool_id, 'Valid Bet', 'dropdown', ARRAY['Zulu', 'Alpha']);
  IF created_bet #>> '{outcomes,0,label}' IS DISTINCT FROM 'Zulu'
     OR created_bet #>> '{outcomes,1,label}' IS DISTINCT FROM 'Alpha'
     OR (SELECT array_agg(label ORDER BY position)
         FROM public.outcomes WHERE bet_id = (created_bet ->> 'id')::UUID)
        IS DISTINCT FROM ARRAY['Zulu', 'Alpha'] THEN
    RAISE EXCEPTION 'A successful Bet should save and return its Outcomes in input order';
  END IF;
END;
$$;

ROLLBACK;
