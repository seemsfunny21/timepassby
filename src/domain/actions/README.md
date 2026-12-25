# Daily actions

The player receives 24 actions for each Athens calendar day. The pool refills
to 24 at 00:00 Europe/Athens; unused actions do not carry over. The domain
calculation is pure and timezone-aware. The infrastructure service persists
the pool in Dexie and schedules an in-tab midnight refresh. Any action request
also rechecks the Athens day key, so correctness does not depend on the timer.