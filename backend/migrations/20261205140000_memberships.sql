-- #353 (US35) and #361 (US37), ADR 0011: Members and Join requests, and listed Pools.
-- Safe to apply before the backend that uses it: nothing reads these yet, and the
-- trigger keeps every new Pool's Creator a Member from now on.

BEGIN;

LOCK TABLE public.pools, public.picks IN SHARE ROW EXCLUSIVE MODE;

-- One row per User and Pool: a pending Join request, or a Member.
-- Rejecting or cancelling a request, leaving and removal delete the row.
CREATE TABLE public.memberships (
  pool_id UUID NOT NULL REFERENCES public.pools(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  status TEXT NOT NULL CHECK (status IN ('requested', 'member')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (pool_id, user_id)
);

-- "My Pools" looks memberships up by User.
CREATE INDEX memberships_user_id_idx ON public.memberships(user_id);

-- Keep ADR 0003: only Flask's secret-key connection can access the app tables.
ALTER TABLE public.memberships ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.memberships TO service_role;

-- New Pools are unlisted; existing ones stay readable by anyone, as they are today.
ALTER TABLE public.pools ADD COLUMN listed BOOLEAN NOT NULL DEFAULT false;
UPDATE public.pools SET listed = true;

-- The Creator is a Member from the start, whoever inserts the Pool.
CREATE FUNCTION public.add_creator_as_member() RETURNS trigger
LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  INSERT INTO public.memberships (pool_id, user_id, status)
  VALUES (NEW.id, NEW.creator_id, 'member');
  RETURN NEW;
END;
$$;

CREATE TRIGGER pools_add_creator_as_member
AFTER INSERT ON public.pools
FOR EACH ROW EXECUTE FUNCTION public.add_creator_as_member();

-- The Creator can't leave, be removed or be demoted to a request. Deleting the
-- Pool still cascades: by then the Pool row is gone, so the check lets it through.
CREATE FUNCTION public.keep_creator_as_member() RETURNS trigger
LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM public.pools
    WHERE id = OLD.pool_id AND creator_id = OLD.user_id
  ) AND (TG_OP = 'DELETE' OR NEW.status <> 'member' OR NEW.user_id <> OLD.user_id
         OR NEW.pool_id <> OLD.pool_id) THEN
    RAISE EXCEPTION 'A Pool''s Creator is always its Member.'
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN CASE WHEN TG_OP = 'DELETE' THEN OLD ELSE NEW END;
END;
$$;

CREATE TRIGGER memberships_keep_creator
BEFORE UPDATE OR DELETE ON public.memberships
FOR EACH ROW EXECUTE FUNCTION public.keep_creator_as_member();

-- Backfill (grilling Q13): every Creator, and every User with a Pick in the Pool.
INSERT INTO public.memberships (pool_id, user_id, status)
SELECT id, creator_id, 'member' FROM public.pools
UNION
SELECT bets.pool_id, picks.user_id, 'member'
FROM public.picks JOIN public.bets ON bets.id = picks.bet_id
ON CONFLICT (pool_id, user_id) DO NOTHING;

NOTIFY pgrst, 'reload schema';

COMMIT;
