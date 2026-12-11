# M2 save backup and rollback

M2 expands `starstep-save-v1` from eight known crest IDs to eleven without changing its schema. The old writer filters unknown IDs on every save, including a sound toggle. **Never run a pre-M2 build on an origin that has received an M2 save.** A different path on the same host is not a different origin.

1. Before testing or releasing M2, capture the exact raw value of `starstep-save-v1` from the pre-M2 origin. After earning M2 crests, capture the exact M2 value and `starstep-prefs-v1` separately. Record a missing key as missing, not as the string `"null"`. Keep backups private and unmodified.
2. To verify an older build, use an isolated browser profile and a different origin. Restore only the pre-M2 backup before opening the older game. Earn or save progress, reload, and check that the original IDs survive. Do not import an eleven-ID backup into that build.
3. Verify the M2 backup on a fresh, separate origin with an M2-compatible writer. `SaveRepository.restoreRaw()` validates the backup and confirms the exact bytes by reading them back. Reload and compare the full crest set. Restore the preferences key separately if needed; preferences are not part of the crest backup.
4. If gameplay must revert for players on an M2 origin, roll back the gameplay separately from persistence. Keep the eleven-ID writer and preservation rules on that origin; restoring the pre-M2 gameplay must not discard the M2 IDs. Keep corrupt and unsupported data untouched and retain the raw backups until recovery is verified.
