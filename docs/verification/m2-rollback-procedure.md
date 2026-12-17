# M2 save backup and rollback

M2 expands `starstep-save-v1` from eight known crest IDs to eleven without changing its schema. The old writer filters unknown IDs on every save, including a sound toggle. **Never run a pre-M2 build on an origin that has received an M2 save.** A different path on the same host is not a different origin.

1. Before testing or releasing M2, capture the exact raw value of `starstep-save-v1` from the pre-M2 origin. After earning M2 crests, capture the exact M2 value and `starstep-prefs-v1` separately. Record a missing key as missing, not as the string `"null"`. Keep backups private and unmodified.
2. To verify an older build, use an isolated browser profile and a different origin. Restore only the pre-M2 backup before opening the older game. Earn or save progress, reload, and check that the original IDs survive. Do not import an eleven-ID backup into that build.
3. Verify the M2 backup on a fresh, separate origin with an M2-compatible writer. `SaveRepository.restoreRaw()` validates the backup and confirms the exact bytes by reading them back. Reload and compare the full crest set. Restore the preferences key separately if needed; preferences are not part of the crest backup.
4. If gameplay must revert for players on an M2 origin, roll back the gameplay separately from persistence. Keep the eleven-ID writer and preservation rules on that origin; restoring the pre-M2 gameplay must not discard the M2 IDs. Keep corrupt and unsupported data untouched and retain the raw backups until recovery is verified.

## M3 Save V2 addendum (December 16, 2026)

Added for M3 D12 on the study branch. The M2 steps above are unchanged.

M3 keeps all progress and settings in `starstep-save-v2` and never writes or deletes a V1 key. The four V1 records (`starstep-save-v1`, `starstep-prefs-v1`, `starstep-prefs-v1-mix` and `starstep-graphics-v1`) stay byte-for-byte as M2 left them, so they are the local fallback. M3 adds no backup key.

5. For operator rollback tests, capture a private JSON snapshot away from the origin, shaped `{ "format": "starstep-raw-1", "build": "<build>", "records": { … } }`. Include all five keys above, before and after the upgrade. Use `null` for a missing key and keep each value's raw string unparsed (`rawRecords()` in `src/game/save-v2.ts`). Never restore test data over a player origin. Run older writers only on disposable copies.
6. On an origin that has a V2 record, a gameplay rollback must keep a V2-aware writer. An M2 build ignores `starstep-save-v2`, so serving it there hides M3 progress, even though it does not delete it. Treat that as an incompatible downgrade and block it. If an older build must run anyway, it belongs on a separate origin restored from the V1 records.
