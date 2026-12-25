# Time and reset rules

All game-day calculations use the IANA time zone Europe/Athens.
The daily action pool resets to 24 at 00:00 local game time. Solo backups are
scheduled for 23:50. Do not replace this with a fixed UTC offset or rolling
per-action timers.