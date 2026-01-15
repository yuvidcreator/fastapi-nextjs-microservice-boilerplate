# CMS Portal API Gateway

Nginx-based API Gateway for routing requests to microservices.

## Endpoints

| Route                                        | Service         | Description      |
| -------------------------------------------- | --------------- | ---------------- |
| /`auth-service/api/v1/auth/*`              | Auth Service    | Authentication   |
| `/auth-service/api/v1/users/*`             | Auth Service    | User management  |
| `/content-service/api/v1/categories/*`     | Content Service | Categories       |
| `/content-service/api/v1/tags/*`           | Content Service | Tags             |
| `/content-service/api/v1/admin/articles/*` | Content Service | Articles (Admin) |
| `/content-service/api/v1/public/*`         | Content Service | PublicUI API     |

## Quick Start

### Option 1: Run gateway only (services already running)

```bash
docker compose up -d
```

### Option 2: Run entire stack

```bash
docker compose -f docker-compose.master.yml up -d
```

## Access Points

- **Gateway**: http://localhost:8080
- **Health**: http://localhost:8080/health
- **Auth Docs**: http://localhost:8080/docs/auth
- **Content Docs**: http://localhost:8080/docs/content

## Rate Limits

| Zone        | Rate | Endpoints            |
| ----------- | ---- | -------------------- |
| api_auth    | 5/s  | `/api/v1/auth/*`   |
| api_general | 30/s | Admin APIs           |
| api_public  | 60/s | `/api/v1/public/*` |
