# Proposal: PostgreSQL 19 upgrade

**Status:** Proposed, not scheduled.  
**Candidate window:** December 5–6, 2026, after rehearsal and approval.  
**Scope:** Upgrade PostgreSQL 18 to 19 while retaining PostGIS 3.7.

## Recommendation

Consider postponing: PostgreSQL 19 was released on November 19, 2026, and the
[PostGIS image maintainers](https://hub.docker.com/r/postgis/postgis/) recommend
`18-3.7` for production until PostgreSQL 19 has matured. Production currently
runs PostgreSQL 18.7 and PostGIS 3.7.0.

If proceeding, prefer a dump and restore into a **separate** PostgreSQL 19
instance, keeping the PostgreSQL 18 instance intact for rollback. A major
version upgrade cannot be performed by simply changing the image and reusing
the existing data directory.

## Preparation and rehearsal

1. Check the `postgis/postgis:19-3.7` image publication time and enforce the
   five-day cooldown. As checked on December 3, its latest amd64 image was
   published November 30 at 17:52 Swiss time, so that image qualifies after
   December 5 at 17:52. The tag is mutable: recheck at deployment, and pin the
   tested eligible image digest so a later rebuild cannot silently change it.
2. Inventory production extensions, foreign tables, roles, database settings,
   authentication and external dependencies. Production currently has
   `postgis`, `postgres_fdw`, `citext`, `pgcrypto`, `intarray`, `tablefunc`
   and `uuid-ossp`, and two foreign tables. Confirm the new image supports
   every installed extension and the foreign servers remain accessible.
3. Rehearse on an isolated instance with a recent production backup. Restore
   roles and globals as well as the database, provision secrets securely, and
   check ownership, grants, row-level security, database settings and PostGIS
   functions. Do not expose production credentials or data.
4. Make the restore fail on unexpected errors. In particular, review
   [02_restore.sh](../backend/db/init/02_restore.sh): its `pg_restore` does
   not currently use `--exit-on-error`. Handle expected existing-object
   conflicts explicitly rather than ignoring arbitrary restore errors.
5. Run the API and role/permission tests against the isolated instance;
   exercise login, filtering, exports, maps and spatial transformations.
   Compare representative row counts and data fingerprints, including data
   outside the backup fingerprint's scope. Measure restore and validation
   times to set a realistic maintenance window.
6. Prepare the separate production instance, its networking, TLS, monitoring,
   backup configuration and credentials. Rehearse cutover and rollback,
   including DNS propagation and stale connections. Do not run destructive
   tests against production.

## Cutover

1. Announce maintenance and block **all writes**, including direct database
   clients, jobs and API requests. Keep writes blocked until validation passes.
2. Take a fresh database dump and globals/environment backup; verify upload,
   decryptability and restore readiness. The current
   [backup script](../backend/db/backup.sh) skips dumps when its data
   fingerprint is unchanged, and the fingerprint excludes `error_report` and
   globals. Prepare and test an explicit force-backup mechanism beforehand;
   do not assume a successful skipped run created a fresh backup.
3. Restore the final backup into the separate PostgreSQL 19 instance.
   Confirm the restore completed without unexpected errors, then validate
   counts, permissions, settings, PostGIS and representative API reads.
4. Switch traffic only after validation. Confirm the new API is serving the
   intended database before reopening writes. Monitor errors and performance.
5. Immediately create a fresh PostgreSQL 19 backup, confirm the encrypted
   dump and metadata are available offsite, and restore-test them. Verify
   scheduled backups and alerts. See [production operations](../PRODUCTION.md).

## Rollback

Keep PostgreSQL 18 and its data untouched until the new system and its backups
are proven. Before writes resume on PostgreSQL 19, return traffic to PostgreSQL
18 if validation fails. Once writes resume, switching back without migrating or
reconciling those writes would lose data; stop writes again and agree on a
reconciliation or recovery procedure before rollback. Account for clients
that continue reaching either instance during DNS propagation.

## PostgreSQL 19 changes relevant to apflora

- **Compatibility:** `standard_conforming_strings` is always on. Production
  already uses `on`; nevertheless, verify the dump and restore in rehearsal.
- **Foreign tables:** `postgres_fdw` now propagates `READ ONLY` and
  `DEFERRABLE` transaction settings to remote sessions. Test existing foreign
  table usage, especially any writes through read-only transactions.
- **Performance:** JIT is disabled by default; production currently uses the
  PostgreSQL 18 default (`on`). Foreign-key checks and query planning have
  improved, but benchmark representative filters, exports and imports rather
  than assuming improvement.
- **Maintenance:** `REPACK (CONCURRENTLY)` can reclaim space without blocking
  ordinary reads and writes; autovacuum also gains prioritization and parallel
  index vacuuming. These are optional follow-up improvements, not cutover
  requirements.
- **Configuration:** `io_workers` is replaced by new I/O worker settings.
  Production currently uses its default; check for overrides before migrating.
  PostgreSQL 19 also warns on MD5 password authentication; production's
  `password_encryption` default is SCRAM, but existing role credentials and
  client connections still need checking.

Sources: [PostgreSQL 19 release notes](https://www.postgresql.org/docs/19/release-19.html)
and [PostgreSQL 19 announcement](https://www.postgresql.org/about/news/postgresql-19-released-3449/).
