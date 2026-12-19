---
status: in-progress
guidance: 1
owner: you
approval: none
---

## Decision

Supabase daily backups on the Pro plan. Avatars in Supabase Storage are not
covered by those backups, so a weekly copy goes to a separate bucket on another
provider.

## Tasks

- Restore the latest backup into a scratch project and run the app against it.
- Write down how long the restore took.
- Decide how account deletion interacts with backups: a deleted user comes back
  on restore unless deletions are replayed.

## Evidence

- supabase/backup-storage.sh
