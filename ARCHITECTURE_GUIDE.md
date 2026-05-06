# Fashion Backend Architecture Guide

This guide adapts your Java/Spring reference structure into the current Node.js + Express + Prisma backend for Fashion Store.

## Layering Rules

- `controller`: only parse request, call service, return response.
- `service`: business logic, transaction flow, orchestration.
- `mappers`: map database models to API DTO.
- `utils`: technical helpers (token, pagination, response, async handler, request parser).

## Java Reference -> Node Mapping

- `controller/` -> `src/main/controller/`
- `service/` -> `src/main/service/`
- `mapper/` -> `src/main/mapper/` (TypeScript DTO mappers; persistence is Prisma, not MyBatis XML).
- `mapstruct/` -> reserved placeholder `src/main/mapstruct/` (hand-written mappers live under `mapper/`).
- `exception/` -> `src/main/exception/app-error.ts` + `src/main/middleware/error.middleware.ts`
- `util/` -> `src/main/util/`
- `db/changelog` (Liquibase) -> Prisma migrations in `prisma/migrations/`; optional raw SQL under `src/main/resources/db/view` or `fdw`

## What We Intentionally Skip

- **Unit tests**: API is exercised manually (e.g. Postman); no `src/test/` package.
- **Backend i18n**: UI copy is handled on the frontend only.
- **Liquibase/MyBatis**: migrations live in Prisma only.

## Current Refactor Status

- Done: `auth`, `category`, `brand`, `color` moved to service-oriented style.
- Next suggested: `product`, `order`, `cart`, `coupon`, `user`, `variant`, `size`, `review`, `dashboard`, `image`.

## Convention For New Modules

When creating a new domain module, create:

- `src/main/controller/<domain>.controller.ts`
- `src/main/service/<domain>.service.ts`
- `src/main/mapper/<domain>.mapper.ts`
