# Chiro API

The NestJS and Prisma backend for [Chiro](../README.md), a local marketplace for Kenya.

Live at https://chiro-3btb.onrender.com. It sleeps when idle, so the first request can take a minute.

- [Set it up locally](../README.md#backend)
- [Routes and who can use them](../README.md#api-overview)
- [Deploy it](../DEPLOYMENT.md)
- [Configure media uploads](docs/media.md)

## Layout

| Path | What's there |
| --- | --- |
| `src/` | Application code, with unit tests next to it |
| `prisma/` | Database schema, migrations and local demo data |
| `test/` | End-to-end and media tests |

## Tests

Run these from `api/`:

```bash
npm test
npm run test:e2e
npm run test:media
```
