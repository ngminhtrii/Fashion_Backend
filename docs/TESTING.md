# Kiểm thử (Fashion_Backend)

## Tầng kiểm thử

| Tầng | Công cụ | Vị trí |
|------|---------|--------|
| Unit | Vitest | `src/**/*.test.ts` — domain order, auth Zod, shipping fee, import logic… |
| API (integration) | Supertest + Express `app` | `src/app.http.test.ts` |
| DB integration | Cùng Supertest khi `RUN_DB_INTEGRATION_TESTS=true` | CI GitHub Actions |

## Lệnh

```bash
npm test                 # Chạy toàn bộ test
npm run test:coverage    # Báo cáo coverage (thư mục coverage/)
npm run migrate          # Migration trước khi test với DB thật
```

## Biến môi trường test

Xem `vitest.setup.ts`. CI đặt `RUN_DB_INTEGRATION_TESTS=true` và service PostgreSQL.

## Docker

```bash
docker compose up -d postgres
```

Sau đó `DATABASE_URL=postgresql://postgres:postgres@localhost:5432/fashion_db` và `npm run migrate`.