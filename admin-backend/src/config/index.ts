


export const API_BASE_URL = process.env.NEXT_PUBLIC_BACKEND_URL


export const API_CONFIG = {
    BASE_URL: API_BASE_URL || "http://localhost:8080",
    API_PREFIX: "/api/v1",
    AUTH_SERVICE_PREFIX: "/auth-service",
    CONTENT_SERVICE_PREFIX: "/content-service",
    ADMIN_SERVICE_PREFIX: "/admin-service",
}

