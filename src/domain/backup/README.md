# Backup policy

The pure backup policy chooses the scheduled Athens calendar day for a local
snapshot. A snapshot is due at 23:50 Europe/Athens. If the browser missed the
previous night's deadline, the last saved solo state is backed up on the next
launch before another solo mutation. Seven recovery points are retained.