# Runtime boundaries

All HTTP operations pass through `handle` in `api.ts`. The SQLite, D1 and private preview adapters supply the store and receive a Fetch API response. The local developer host alone uses in-memory data with open organiser creation. The portable production adapters require a one-use setup token.

A successful mutation atomically increments the squad revision. Failed validation discards the whole candidate, including a partially validated import. Non-exclusive actions retry on a revision race. Draws and changes to scores, permissions or history require a fresh view. An authenticated long poll checks the revision. After a change the client requests the new header and only the changed fixtures. The client cancels the poll while hidden. Review deadlines use the server clock and require no scheduled task.

## Archive format 2

The squad header contains settings, members, seasons, device credentials, bounded notices and usage totals. Matches, per-match chats, profile photos and append-only signed draws have their own tables. Every child write checks the previous revision and the header advances last inside the same transaction. The default SQLite transaction takes a write lock up front. D1 uses an atomic [batch](https://developers.cloudflare.com/d1/worker-api/d1-database/#batch).

The first authorised read or change extracts the old document in a single commit. A failed step leaves the original intact. The header key changes to prevent old servers from silently writing a partial squad. See [upgrade and rollback](../docs/archives.md).

The sync protocol pages changes in (revision, game ID) order. Moving a game to a later revision during a read can return it twice. The client merges by ID and checks the total. It loads chat and receipts only for the current fixture. Booking, import and Cup lookups use indexes. A draw loads earlier appearances and rests without downloading historical chat. The compatibility path for old clients asks for a reload before a full snapshot grows too large.

Never expose a whole stored row. It contains hashed credentials, device endpoints and a signing key. The response passes through `snapshot` and `boardFor` to restrict device information, pending join requests, notifications and unsealed picks.
