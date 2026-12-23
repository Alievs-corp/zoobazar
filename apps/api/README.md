# ZooBazar API

Spring Boot 3, Java 21, Gradle, PostgreSQL 16, Redis 7, Liquibase.

## Run

```bash
cp .env.example .env
docker compose up -d postgres redis
./gradlew bootRun
```

Fill `DB_PASSWORD` and `JWT_SECRET` (at least 32 bytes) in `.env` first. The API listens on `http://localhost:8080/api/v1`. Health: `/api/v1/actuator/health`.

Full stack in containers: `docker compose up --build`.

## Tests

```bash
./gradlew test
```

Tests use H2 in PostgreSQL mode and run the real Liquibase changelog. No Docker needed.

## Profiles

| Profile | Effect |
|---|---|
| `local` | Demo categories, products, coupon `WELCOME10`, delivery zone and content; OTP codes are logged; Epoint checkout and refunds return deterministic sandbox results (`app.payment.epoint.sandbox`, refused in staging and production) |
| `staging`, `production` | No OTP logging, no demo data; OTP sending fails until a real `OtpSender` is wired in |

## Environment variables

| Name | Purpose |
|---|---|
| `DB_URL`, `DB_USERNAME`, `DB_PASSWORD` | PostgreSQL |
| `REDIS_HOST`, `REDIS_PORT`, `REDIS_PASSWORD` | Redis (OTP, rate limits, token blacklist) |
| `JWT_SECRET` | HMAC key, at least 32 bytes |
| `CORS_ALLOWED_ORIGINS` | Comma separated origins |
| `ADMIN_PHONE`, `ADMIN_NAME` | Seeds one ADMIN user at startup when the phone does not exist yet |
| `EPOINT_PUBLIC_KEY`, `EPOINT_PRIVATE_KEY`, `EPOINT_BASE_URL`, `EPOINT_RESULT_URL`, `EPOINT_SUCCESS_URL`, `EPOINT_ERROR_URL` | Epoint integration |

## Adding an admin resource

Copy `catalog/admin`: a request record, a service that writes through `AuditService`, and a controller guarded by `@PreAuthorize`. Vendor scoping lives in `AdminProductService`.
