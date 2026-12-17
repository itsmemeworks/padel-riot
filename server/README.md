# Runtime boundaries

All HTTP operations pass through `handle` in `api.ts`. The SQLite, D1 and private preview adapters supply the store and receive a Fetch API response. The local developer host alone uses in-memory data with open organiser creation. The portable production adapters require a one-use setup token.

A successful mutation atomically increments the squad revision. Failed validation discards the whole candidate, including a partially validated import. Non-exclusive actions retry on a revision race. Draws and changes to scores, permissions or history require a fresh view. A short authenticated long poll reads the revision first, with a full snapshot on change. The client cancels the poll while hidden. Review deadlines use the server clock and require no scheduled task.

Never expose a whole stored row. It contains hashed credentials, device endpoints and a signing key. The response passes through `snapshot` and `boardFor` to restrict device information, pending join requests, notifications and unsealed picks.
