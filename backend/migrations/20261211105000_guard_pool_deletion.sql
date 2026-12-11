-- #442 (US52): keep the Resolution check and cascading Pool delete in one transaction.
-- Apply before deploying the DELETE /pools endpoint, which calls this function.

BEGIN;

CREATE FUNCTION public.delete_pool_if_unresolved(target_pool_id uuid, creator_user_id uuid)
RETURNS boolean
LANGUAGE plpgsql SET search_path = ''
AS $$
BEGIN
  -- The Pool lock prevents new Bets from taking their foreign-key lock.
  PERFORM 1 FROM public.pools
  WHERE id = target_pool_id AND creator_id = creator_user_id
  FOR UPDATE;
  IF NOT FOUND THEN
    RETURN false;
  END IF;

  -- Lock every Bet before checking, including Bets a concurrent request is resolving.
  PERFORM 1 FROM public.bets
  WHERE pool_id = target_pool_id
  ORDER BY id
  FOR UPDATE;

  IF EXISTS (
    SELECT 1 FROM public.bets WHERE pool_id = target_pool_id AND resolved
  ) THEN
    RAISE EXCEPTION 'This pool has a resolved bet.' USING ERRCODE = 'PT409';
  END IF;

  DELETE FROM public.pools WHERE id = target_pool_id;
  RETURN true;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.delete_pool_if_unresolved(uuid, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.delete_pool_if_unresolved(uuid, uuid) TO service_role;

NOTIFY pgrst, 'reload schema';

COMMIT;
