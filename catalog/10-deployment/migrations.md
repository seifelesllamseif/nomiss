# Production migrations

- **Parallel change**: Martin Fowler's short note on expand, migrate, contract. Fits when: a change must work with the old version and the new one. https://martinfowler.com/bliki/ParallelChange.html
- **GitLab's batched background migrations**: how a large product fills a busy table piece by piece. Fits when: writing a backfill. https://docs.gitlab.com/development/database/batched_background_migrations
