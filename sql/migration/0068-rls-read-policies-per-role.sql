-- 0068: RLS read policies per role
--
-- Problem (found 2026-12-22): the read policies read
--   CURRENT_USER IN ('apflora_manager', ...) OR (CURRENT_USER = 'apflora_ap_reader' AND <grant>)
-- The planner cannot evaluate CURRENT_USER and scores it at ~0.5 % per
-- element of the array: inside the OR every table looks like ~2 % of its
-- rows. It then joins with nested loops and join filters, which is how four
-- security_invoker views came to take 25 s to over 150 s for EVERY role
-- (v_tpop_erste_und_letzte_kontrolle_und_letzter_tpopber, the "Wollmilchsau"
-- export, included). As the table owner the same views take 0.1-2.5 s.
--
-- Fix: one policy per kind of reader instead of one expression for all.
--   reader           TO <the roles that read everything>  USING (TRUE)
--   reader_ap_reader TO apflora_ap_reader                 USING (<grant subquery>)
-- A constant TRUE never enters the plan, so unrestricted roles plan exactly
-- like the owner. The grant subquery stays as it was. The write checks
-- (WITH CHECK of the reader policies, the writer_* policies) are unchanged,
-- byte for byte. apflora_ap_reader gets WITH CHECK (FALSE): it holds no
-- INSERT/UPDATE/DELETE grant on any of these tables (only on "user" and
-- usermessage), so it never could write here.
--
-- Same rows for every role. One thing to know: a policy "TO role" also
-- applies to the members of that role, while CURRENT_USER IN (...) is
-- exact. apflora_manager, apflora_ap_writer and apflora_freiwillig are
-- members of apflora_reader and are listed anyway - except where they must
-- not read: apflora_freiwillig on beob and apberuebersicht. Those tables
-- get a restrictive policy that keeps the volunteers out. A role that
-- inherits from apflora_reader in the future will read everything; that is
-- intended (it inherits apflora_reader's SELECT grants as well).
--
-- Measured on the dev machine (production backup of 2026-12-22), as manager:
--   v_tpop_erste_und_letzte_kontrolle_und_letzter_tpopber  >150 s -> 2.3 s
--   v_tpop_last_count_with_massn                            ~78 s -> 0.4 s
--   v_tpop_ekfrequenz_to_set_nie                        39-150 s -> 0.09 s
--   v_tpop_statuswidersprichtbericht                       ~25 s -> 0.04 s
-- The visible rows were compared per role and table before and after
-- (apflora_manager, apflora_reader, apflora_ap_writer, apflora_freiwillig,
-- apflora_ap_reader with and without art grants): identical.
--
-- DROP POLICY takes an ACCESS EXCLUSIVE lock on each table, so it waits for
-- every query still reading it - and everything else queues behind it. Rather
-- than stall the api, fail (and roll back) when a table is busy; try again.

BEGIN;

SET lock_timeout = '10s';

DROP POLICY IF EXISTS reader ON apflora.ap;
DROP POLICY IF EXISTS reader_ap_reader ON apflora.ap;

CREATE POLICY reader ON apflora.ap
TO apflora_manager, apflora_reader, apflora_ap_writer, apflora_freiwillig
USING (TRUE)
WITH CHECK (
  CURRENT_USER IN ('apflora_manager', 'apflora_freiwillig')
  OR (
    CURRENT_USER IN ('apflora_ap_writer')
    AND apflora.current_user_granted_in_ap(id)
  )
);

CREATE POLICY reader_ap_reader ON apflora.ap
TO apflora_ap_reader
USING (
  id IN (
    SELECT ap_id
    FROM apflora.ap_user
    WHERE user_name = current_user_name()
  )
)
WITH CHECK (FALSE);

DROP POLICY IF EXISTS reader ON apflora.ap_file;
DROP POLICY IF EXISTS reader_ap_reader ON apflora.ap_file;

CREATE POLICY reader ON apflora.ap_file
TO apflora_manager, apflora_ap_writer, apflora_reader, apflora_freiwillig
USING (TRUE)
WITH CHECK (
  CURRENT_USER IN ('apflora_manager', 'apflora_freiwillig')
  OR (
    CURRENT_USER IN ('apflora_ap_writer')
    AND apflora.current_user_granted_in_ap(ap_id)
  )
);

CREATE POLICY reader_ap_reader ON apflora.ap_file
TO apflora_ap_reader
USING (
  ap_id IN (
    SELECT ap_id
    FROM apflora.ap_user
    WHERE user_name = current_user_name()
  )
)
WITH CHECK (FALSE);

DROP POLICY IF EXISTS reader ON apflora.ap_history;
DROP POLICY IF EXISTS reader_ap_reader ON apflora.ap_history;

CREATE POLICY reader ON apflora.ap_history
TO apflora_manager, apflora_ap_writer, apflora_reader, apflora_freiwillig
USING (TRUE)
WITH CHECK (
  CURRENT_USER IN ('apflora_manager', 'apflora_freiwillig')
  OR (
    CURRENT_USER IN ('apflora_ap_writer')
    AND apflora.current_user_granted_in_ap(id)
  )
);

CREATE POLICY reader_ap_reader ON apflora.ap_history
TO apflora_ap_reader
USING (
  id IN (
    SELECT ap_id
    FROM apflora.ap_user
    WHERE user_name = current_user_name()
  )
)
WITH CHECK (FALSE);

DROP POLICY IF EXISTS reader ON apflora.apber;
DROP POLICY IF EXISTS reader_ap_reader ON apflora.apber;

CREATE POLICY reader ON apflora.apber
TO apflora_manager, apflora_ap_writer, apflora_reader, apflora_freiwillig
USING (TRUE)
WITH CHECK (
  CURRENT_USER IN ('apflora_manager', 'apflora_freiwillig')
  OR (
    CURRENT_USER IN ('apflora_ap_writer')
    AND apflora.current_user_granted_in_ap(ap_id)
  )
);

CREATE POLICY reader_ap_reader ON apflora.apber
TO apflora_ap_reader
USING (
  ap_id IN (
    SELECT ap_id
    FROM apflora.ap_user
    WHERE user_name = current_user_name()
  )
)
WITH CHECK (FALSE);

DROP POLICY IF EXISTS reader ON apflora.apberuebersicht;
DROP POLICY IF EXISTS reader_ap_reader ON apflora.apberuebersicht;
DROP POLICY IF EXISTS reader_not_freiwillig ON apflora.apberuebersicht;

CREATE POLICY reader ON apflora.apberuebersicht
TO apflora_manager, apflora_reader, apflora_ap_writer, apflora_ap_reader
USING (TRUE)
WITH CHECK (CURRENT_USER = 'apflora_manager');

-- apflora_freiwillig inherits apflora_reader, so the policy above would cover it
-- too. Volunteers must not read or write apberuebersicht.
CREATE POLICY reader_not_freiwillig ON apflora.apberuebersicht
AS RESTRICTIVE FOR ALL
TO apflora_freiwillig
USING (FALSE);

DROP POLICY IF EXISTS reader ON apflora.assozart;
DROP POLICY IF EXISTS reader_ap_reader ON apflora.assozart;

CREATE POLICY reader ON apflora.assozart
TO apflora_manager, apflora_ap_writer, apflora_reader, apflora_freiwillig
USING (TRUE)
WITH CHECK (
  CURRENT_USER IN ('apflora_manager')
  OR (
    CURRENT_USER IN ('apflora_ap_writer')
    AND apflora.current_user_granted_in_ap(ap_id)
  )
);

CREATE POLICY reader_ap_reader ON apflora.assozart
TO apflora_ap_reader
USING (
  ap_id IN (
    SELECT ap_id
    FROM apflora.ap_user
    WHERE user_name = current_user_name()
  )
)
WITH CHECK (FALSE);

DROP POLICY IF EXISTS reader ON apflora.erfkrit;
DROP POLICY IF EXISTS reader_ap_reader ON apflora.erfkrit;

CREATE POLICY reader ON apflora.erfkrit
TO apflora_manager, apflora_ap_writer, apflora_reader, apflora_freiwillig
USING (TRUE)
WITH CHECK (
  CURRENT_USER IN ('apflora_manager', 'apflora_freiwillig')
  OR (
    CURRENT_USER IN ('apflora_ap_writer')
    AND apflora.current_user_granted_in_ap(ap_id)
  )
);

CREATE POLICY reader_ap_reader ON apflora.erfkrit
TO apflora_ap_reader
USING (
  ap_id IN (
    SELECT ap_id
    FROM apflora.ap_user
    WHERE user_name = current_user_name()
  )
)
WITH CHECK (FALSE);

DROP POLICY IF EXISTS reader ON apflora.idealbiotop;
DROP POLICY IF EXISTS reader_ap_reader ON apflora.idealbiotop;

CREATE POLICY reader ON apflora.idealbiotop
TO apflora_manager, apflora_ap_writer, apflora_reader, apflora_freiwillig
USING (TRUE)
WITH CHECK (
  CURRENT_USER IN ('apflora_manager', 'apflora_freiwillig')
  OR (
    CURRENT_USER IN ('apflora_ap_writer')
    AND apflora.current_user_granted_in_ap(ap_id)
  )
);

CREATE POLICY reader_ap_reader ON apflora.idealbiotop
TO apflora_ap_reader
USING (
  ap_id IN (
    SELECT ap_id
    FROM apflora.ap_user
    WHERE user_name = current_user_name()
  )
)
WITH CHECK (FALSE);

DROP POLICY IF EXISTS reader ON apflora.idealbiotop_file;
DROP POLICY IF EXISTS reader_ap_reader ON apflora.idealbiotop_file;

CREATE POLICY reader ON apflora.idealbiotop_file
TO apflora_manager, apflora_ap_writer, apflora_reader, apflora_freiwillig
USING (TRUE)
WITH CHECK (
  CURRENT_USER IN ('apflora_manager', 'apflora_freiwillig')
  OR (
    CURRENT_USER IN ('apflora_ap_writer')
    AND apflora.current_user_granted_in_idealbiotop(idealbiotop_id)
  )
);

CREATE POLICY reader_ap_reader ON apflora.idealbiotop_file
TO apflora_ap_reader
USING (
  idealbiotop_id IN (
    SELECT idealbiotop.id
    FROM apflora.idealbiotop
     join apflora.ap_user on ap_user.ap_id = idealbiotop.ap_id
    WHERE ap_user.user_name = current_user_name()
  )
)
WITH CHECK (FALSE);

DROP POLICY IF EXISTS reader ON apflora.pop;
DROP POLICY IF EXISTS reader_ap_reader ON apflora.pop;

CREATE POLICY reader ON apflora.pop
TO apflora_manager, apflora_ap_writer, apflora_reader, apflora_freiwillig
USING (TRUE)
WITH CHECK (
  CURRENT_USER IN ('apflora_manager', 'apflora_freiwillig')
  OR (
    CURRENT_USER IN ('apflora_ap_writer')
    AND apflora.current_user_granted_in_ap(ap_id)
  )
);

CREATE POLICY reader_ap_reader ON apflora.pop
TO apflora_ap_reader
USING (
  ap_id IN (
    SELECT ap_id
    FROM apflora.ap_user
    WHERE user_name = current_user_name()
  )
)
WITH CHECK (FALSE);

DROP POLICY IF EXISTS reader ON apflora.pop_file;
DROP POLICY IF EXISTS reader_ap_reader ON apflora.pop_file;

CREATE POLICY reader ON apflora.pop_file
TO apflora_manager, apflora_ap_writer, apflora_reader, apflora_freiwillig
USING (TRUE)
WITH CHECK (
  CURRENT_USER IN ('apflora_manager', 'apflora_freiwillig')
  OR (
    CURRENT_USER IN ('apflora_ap_writer')
    AND apflora.current_user_granted_in_pop(pop_id)
  )
);

CREATE POLICY reader_ap_reader ON apflora.pop_file
TO apflora_ap_reader
USING (
  pop_id IN (
    SELECT pop.id
    FROM apflora.pop
      inner join apflora.ap_user on ap_user.ap_id = pop.ap_id
    WHERE ap_user.user_name = current_user_name()
  )
)
WITH CHECK (FALSE);

DROP POLICY IF EXISTS reader ON apflora.pop_history;
DROP POLICY IF EXISTS reader_ap_reader ON apflora.pop_history;

CREATE POLICY reader ON apflora.pop_history
TO apflora_manager, apflora_ap_writer, apflora_reader, apflora_freiwillig
USING (TRUE)
WITH CHECK (
  CURRENT_USER IN ('apflora_manager', 'apflora_freiwillig')
  OR (
    CURRENT_USER IN ('apflora_ap_writer')
    AND ap_id IN (
      SELECT ap_id
      FROM apflora.ap_user
      WHERE user_name = current_user_name()
    )
  )
);

CREATE POLICY reader_ap_reader ON apflora.pop_history
TO apflora_ap_reader
USING (
  ap_id IN (
    SELECT ap_id
    FROM apflora.ap_user
    WHERE user_name = current_user_name()
  )
)
WITH CHECK (FALSE);

DROP POLICY IF EXISTS reader ON apflora.popber;
DROP POLICY IF EXISTS reader_ap_reader ON apflora.popber;

CREATE POLICY reader ON apflora.popber
TO apflora_manager, apflora_ap_writer, apflora_reader, apflora_freiwillig
USING (TRUE)
WITH CHECK (
  CURRENT_USER IN ('apflora_manager', 'apflora_freiwillig')
  OR (
    CURRENT_USER IN ('apflora_ap_writer')
    AND apflora.current_user_granted_in_pop(pop_id)
  )
);

CREATE POLICY reader_ap_reader ON apflora.popber
TO apflora_ap_reader
USING (
  pop_id IN (
    SELECT pop.id
    FROM apflora.pop
      inner join apflora.ap_user on ap_user.ap_id = pop.ap_id
    WHERE ap_user.user_name = current_user_name()
  )
)
WITH CHECK (FALSE);

DROP POLICY IF EXISTS reader ON apflora.popmassnber;
DROP POLICY IF EXISTS reader_ap_reader ON apflora.popmassnber;

CREATE POLICY reader ON apflora.popmassnber
TO apflora_manager, apflora_ap_writer, apflora_reader, apflora_freiwillig
USING (TRUE)
WITH CHECK (
  CURRENT_USER IN ('apflora_manager', 'apflora_freiwillig')
  OR (
    CURRENT_USER IN ('apflora_ap_writer')
    AND apflora.current_user_granted_in_pop(pop_id)
  )
);

CREATE POLICY reader_ap_reader ON apflora.popmassnber
TO apflora_ap_reader
USING (
  pop_id IN (
    SELECT pop.id
    FROM apflora.pop
      inner join apflora.ap_user on ap_user.ap_id = pop.ap_id
    WHERE ap_user.user_name = current_user_name()
  )
)
WITH CHECK (FALSE);

DROP POLICY IF EXISTS reader ON apflora.tpop;
DROP POLICY IF EXISTS reader_ap_reader ON apflora.tpop;

CREATE POLICY reader ON apflora.tpop
TO apflora_manager, apflora_ap_writer, apflora_reader, apflora_freiwillig
USING (TRUE)
WITH CHECK (
  CURRENT_USER IN ('apflora_manager', 'apflora_freiwillig')
  OR (
    CURRENT_USER IN ('apflora_ap_writer')
    AND apflora.current_user_granted_in_pop(pop_id)
  )
);

CREATE POLICY reader_ap_reader ON apflora.tpop
TO apflora_ap_reader
USING (
  pop_id IN (
    SELECT pop.id
    FROM apflora.pop
      inner join apflora.ap_user on ap_user.ap_id = pop.ap_id
    WHERE ap_user.user_name = current_user_name()
  )
)
WITH CHECK (FALSE);

DROP POLICY IF EXISTS reader ON apflora.tpop_file;
DROP POLICY IF EXISTS reader_ap_reader ON apflora.tpop_file;

CREATE POLICY reader ON apflora.tpop_file
TO apflora_manager, apflora_ap_writer, apflora_reader, apflora_freiwillig
USING (TRUE)
WITH CHECK (
  CURRENT_USER IN ('apflora_manager', 'apflora_freiwillig')
  OR (
    CURRENT_USER IN ('apflora_ap_writer')
    AND apflora.current_user_granted_in_tpop(tpop_id)
  )
);

CREATE POLICY reader_ap_reader ON apflora.tpop_file
TO apflora_ap_reader
USING (
  tpop_id IN (
    SELECT tpop.id
    FROM apflora.tpop
      inner join apflora.pop on tpop.pop_id = pop.id
      inner join apflora.ap_user on ap_user.ap_id = pop.ap_id
    WHERE ap_user.user_name = current_user_name()
  )
)
WITH CHECK (FALSE);

DROP POLICY IF EXISTS reader ON apflora.tpop_history;
DROP POLICY IF EXISTS reader_ap_reader ON apflora.tpop_history;

CREATE POLICY reader ON apflora.tpop_history
TO apflora_manager, apflora_ap_writer, apflora_reader, apflora_freiwillig
USING (TRUE)
WITH CHECK (
  CURRENT_USER IN ('apflora_manager', 'apflora_freiwillig')
  OR (
    CURRENT_USER IN ('apflora_ap_writer')
    AND apflora.current_user_granted_in_pop_history(pop_id)
  )
);

CREATE POLICY reader_ap_reader ON apflora.tpop_history
TO apflora_ap_reader
USING (
  pop_id IN (
    SELECT pop_history.id
    FROM apflora.pop_history
      inner join apflora.ap_user on ap_user.ap_id = pop_history.ap_id
    WHERE ap_user.user_name = current_user_name()
  )
)
WITH CHECK (FALSE);

DROP POLICY IF EXISTS reader ON apflora.tpopber;
DROP POLICY IF EXISTS reader_ap_reader ON apflora.tpopber;

CREATE POLICY reader ON apflora.tpopber
TO apflora_manager, apflora_ap_writer, apflora_reader, apflora_freiwillig
USING (TRUE)
WITH CHECK (
  CURRENT_USER IN ('apflora_manager', 'apflora_freiwillig')
  OR (
    CURRENT_USER IN ('apflora_ap_writer')
    AND apflora.current_user_granted_in_tpop(tpop_id)
  )
);

CREATE POLICY reader_ap_reader ON apflora.tpopber
TO apflora_ap_reader
USING (
  tpop_id IN (
    SELECT tpop.id
    FROM apflora.tpop
      inner join apflora.pop on pop.id = tpop.pop_id
      inner join apflora.ap_user on ap_user.ap_id = pop.ap_id
    WHERE ap_user.user_name = current_user_name()
  )
)
WITH CHECK (FALSE);

DROP POLICY IF EXISTS reader ON apflora.tpopkontr;
DROP POLICY IF EXISTS reader_ap_reader ON apflora.tpopkontr;

CREATE POLICY reader ON apflora.tpopkontr
FOR SELECT
TO apflora_manager, apflora_ap_writer, apflora_reader, apflora_freiwillig
USING (TRUE);

CREATE POLICY reader_ap_reader ON apflora.tpopkontr
FOR SELECT
TO apflora_ap_reader
USING (
  tpop_id IN (
    SELECT tpop.id
    FROM apflora.tpop
      inner join apflora.pop on tpop.pop_id = pop.id
      inner join apflora.ap_user on pop.ap_id = ap_user.ap_id
    WHERE ap_user.user_name = current_user_name()
  )
);

DROP POLICY IF EXISTS reader ON apflora.tpopkontr_file;
DROP POLICY IF EXISTS reader_ap_reader ON apflora.tpopkontr_file;

CREATE POLICY reader ON apflora.tpopkontr_file
FOR SELECT
TO apflora_manager, apflora_ap_writer, apflora_reader, apflora_freiwillig
USING (TRUE);

CREATE POLICY reader_ap_reader ON apflora.tpopkontr_file
FOR SELECT
TO apflora_ap_reader
USING (
  tpopkontr_id IN (
    SELECT tpopkontr.id
    FROM apflora.tpopkontr
      inner join apflora.tpop on tpopkontr.tpop_id = tpop.id
      inner join apflora.pop on tpop.pop_id = pop.id
      inner join apflora.ap_user on pop.ap_id = ap_user.ap_id
    WHERE ap_user.user_name = current_user_name()
  )
);

DROP POLICY IF EXISTS reader ON apflora.tpopkontrzaehl;
DROP POLICY IF EXISTS reader_ap_reader ON apflora.tpopkontrzaehl;

CREATE POLICY reader ON apflora.tpopkontrzaehl
FOR SELECT
TO apflora_manager, apflora_ap_writer, apflora_reader, apflora_freiwillig
USING (TRUE);

CREATE POLICY reader_ap_reader ON apflora.tpopkontrzaehl
FOR SELECT
TO apflora_ap_reader
USING (
  tpopkontr_id IN (
    SELECT tpopkontr.id
    FROM apflora.tpopkontr
      inner join apflora.tpop on tpopkontr.tpop_id = tpop.id
      inner join apflora.pop on tpop.pop_id = pop.id
      inner join apflora.ap_user on pop.ap_id = ap_user.ap_id
    WHERE ap_user.user_name = current_user_name()
  )
);

DROP POLICY IF EXISTS reader ON apflora.tpopmassn;
DROP POLICY IF EXISTS reader_ap_reader ON apflora.tpopmassn;

CREATE POLICY reader ON apflora.tpopmassn
TO apflora_manager, apflora_ap_writer, apflora_reader, apflora_freiwillig
USING (TRUE)
WITH CHECK (
  CURRENT_USER IN ('apflora_manager', 'apflora_freiwillig')
  OR (
    CURRENT_USER IN ('apflora_ap_writer')
    AND apflora.current_user_granted_in_tpop(tpop_id)
  )
);

CREATE POLICY reader_ap_reader ON apflora.tpopmassn
TO apflora_ap_reader
USING (
  tpop_id IN (
    SELECT tpop.id
    FROM apflora.tpop
      inner join apflora.pop on tpop.pop_id = pop.id
      inner join apflora.ap_user on pop.ap_id = ap_user.ap_id
    WHERE ap_user.user_name = current_user_name()
  )
)
WITH CHECK (FALSE);

DROP POLICY IF EXISTS reader ON apflora.tpopmassn_file;
DROP POLICY IF EXISTS reader_ap_reader ON apflora.tpopmassn_file;

CREATE POLICY reader ON apflora.tpopmassn_file
TO apflora_manager, apflora_ap_writer, apflora_reader, apflora_freiwillig
USING (TRUE)
WITH CHECK (
  CURRENT_USER IN ('apflora_manager', 'apflora_freiwillig')
  OR (
    CURRENT_USER IN ('apflora_ap_writer')
    AND apflora.current_user_granted_in_tpopmassn(tpopmassn_id)
  )
);

CREATE POLICY reader_ap_reader ON apflora.tpopmassn_file
TO apflora_ap_reader
USING (
  tpopmassn_id IN (
    SELECT tpopmassn.id
    FROM apflora.tpopmassn
      inner join apflora.tpop on tpopmassn.tpop_id = tpop.id
      inner join apflora.pop on tpop.pop_id = pop.id
      inner join apflora.ap_user on pop.ap_id = ap_user.ap_id
    WHERE ap_user.user_name = current_user_name()
  )
)
WITH CHECK (FALSE);

DROP POLICY IF EXISTS reader ON apflora.tpopmassnber;
DROP POLICY IF EXISTS reader_ap_reader ON apflora.tpopmassnber;

CREATE POLICY reader ON apflora.tpopmassnber
TO apflora_manager, apflora_ap_writer, apflora_reader, apflora_freiwillig
USING (TRUE)
WITH CHECK (
  CURRENT_USER IN ('apflora_manager', 'apflora_freiwillig')
  OR (
    CURRENT_USER IN ('apflora_ap_writer')
    AND apflora.current_user_granted_in_tpop(tpop_id)
  )
);

CREATE POLICY reader_ap_reader ON apflora.tpopmassnber
TO apflora_ap_reader
USING (
  tpop_id IN (
    SELECT tpop.id
    FROM apflora.tpop
      inner join apflora.pop on tpop.pop_id = pop.id
      inner join apflora.ap_user on pop.ap_id = ap_user.ap_id
    WHERE ap_user.user_name = current_user_name()
  )
)
WITH CHECK (FALSE);

DROP POLICY IF EXISTS reader ON apflora.ziel;
DROP POLICY IF EXISTS reader_ap_reader ON apflora.ziel;

CREATE POLICY reader ON apflora.ziel
TO apflora_manager, apflora_ap_writer, apflora_reader, apflora_freiwillig
USING (TRUE)
WITH CHECK (
  CURRENT_USER IN ('apflora_manager', 'apflora_freiwillig')
  OR (
    CURRENT_USER IN ('apflora_ap_writer')
    AND apflora.current_user_granted_in_ap(ap_id)
  )
);

CREATE POLICY reader_ap_reader ON apflora.ziel
TO apflora_ap_reader
USING (
  ap_id IN (
    SELECT ap_id
    FROM apflora.ap_user
    WHERE user_name = current_user_name()
  )
)
WITH CHECK (FALSE);

DROP POLICY IF EXISTS reader ON apflora.beob;
DROP POLICY IF EXISTS reader_ap_reader ON apflora.beob;
DROP POLICY IF EXISTS reader_not_freiwillig ON apflora.beob;

CREATE POLICY reader ON apflora.beob
TO apflora_manager, apflora_ap_writer, apflora_reader
USING (TRUE)
WITH CHECK (
  CURRENT_USER IN ('apflora_manager')
  OR (
    CURRENT_USER IN ('apflora_ap_writer')
    AND apflora.current_user_granted_for_art(art_id)
  )
);

CREATE POLICY reader_ap_reader ON apflora.beob
TO apflora_ap_reader
USING (
  art_id IN (
    SELECT apart.art_id
    FROM apflora.apart
      inner join apflora.ap_user on ap_user.ap_id = apart.ap_id
    WHERE ap_user.user_name = current_user_name()
  )
)
WITH CHECK (FALSE);

-- apflora_freiwillig inherits apflora_reader, so the policy above would cover it
-- too. Volunteers must not read or write beob.
CREATE POLICY reader_not_freiwillig ON apflora.beob
AS RESTRICTIVE FOR ALL
TO apflora_freiwillig
USING (FALSE);

DROP POLICY IF EXISTS reader ON apflora.apart;
DROP POLICY IF EXISTS reader_ap_reader ON apflora.apart;

CREATE POLICY reader ON apflora.apart
TO apflora_manager, apflora_ap_writer, apflora_reader, apflora_freiwillig
USING (TRUE)
WITH CHECK (
  CURRENT_USER IN ('apflora_manager', 'apflora_freiwillig')
  OR (
    CURRENT_USER IN ('apflora_ap_writer')
    AND apflora.current_user_granted_in_ap(ap_id)
  )
);

CREATE POLICY reader_ap_reader ON apflora.apart
TO apflora_ap_reader
USING (
  ap_id IN (
    SELECT ap_id
    FROM apflora.ap_user
    WHERE user_name = current_user_name()
  )
)
WITH CHECK (FALSE);
COMMIT;
