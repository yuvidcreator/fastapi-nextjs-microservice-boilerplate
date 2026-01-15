# Complete RBAC API Reference

## 🎯 Quick Setup Guide

### 1. Copy Files to Your Backend

```bash
# Create the permissions route file
backend/app/api/v1/routes/permissions.py

# Update your roles route file
backend/app/api/v1/routes/roles.py
```

### 2. Register Routes in main.py

```python
from app.api.v1.routes import auth, users, roles, permissions

app.include_router(permissions.router, prefix="/api/v1", tags=["Permissions"])
app.include_router(roles.router, prefix="/api/v1/roles", tags=["Roles"])
```

### 3. Initialize System Permissions

**IMPORTANT:** Run this endpoint once to sync all enum-defined permissions to database:

```bash
curl -X POST http://localhost:8000/api/v1/permissions/system/sync \
  -H "Cookie: access_token=YOUR_TOKEN"
```

---

## 📚 Complete API Endpoints

### Authentication Endpoints

| Method | Endpoint                  | Description            | Permission Required |
| ------ | ------------------------- | ---------------------- | ------------------- |
| POST   | `/api/v1/auth/register` | Register new user      | None                |
| POST   | `/api/v1/auth/login`    | Login with credentials | None                |
| POST   | `/api/v1/auth/logout`   | Logout current user    | None                |
| POST   | `/api/v1/auth/refresh`  | Refresh access token   | None                |

### User Management Endpoints

| Method | Endpoint                      | Description         | Permission Required    |
| ------ | ----------------------------- | ------------------- | ---------------------- |
| GET    | `/api/v1/users/me`          | Get current user    | Authenticated          |
| PUT    | `/api/v1/users/me`          | Update current user | Authenticated          |
| PUT    | `/api/v1/users/me/password` | Change password     | Authenticated          |
| GET    | `/api/v1/users`             | List all users      | `users:view`         |
| GET    | `/api/v1/users/{id}`        | Get user by ID      | `users:view_details` |
| POST   | `/api/v1/users`             | Create user (admin) | `users:create`       |
| PUT    | `/api/v1/users/{id}`        | Update user (admin) | `users:update`       |
| DELETE | `/api/v1/users/{id}`        | Delete user (admin) | `users:delete`       |

### Role Management Endpoints

| Method | Endpoint               | Description      | Permission Required |
| ------ | ---------------------- | ---------------- | ------------------- |
| GET    | `/api/v1/roles`      | List all roles   | `roles:view`      |
| POST   | `/api/v1/roles`      | Create role      | `roles:create`    |
| GET    | `/api/v1/roles/{id}` | Get role details | `roles:view`      |
| PUT    | `/api/v1/roles/{id}` | Update role      | `roles:update`    |
| DELETE | `/api/v1/roles/{id}` | Delete role      | `roles:delete`    |

### User-Role Assignment Endpoints

| Method | Endpoint                                       | Description            | Permission Required    |
| ------ | ---------------------------------------------- | ---------------------- | ---------------------- |
| POST   | `/api/v1/roles/users/{user_id}/roles`        | Assign role to user    | `users:assign_roles` |
| DELETE | `/api/v1/roles/users/{user_id}/roles/{role}` | Remove role from user  | `users:assign_roles` |
| GET    | `/api/v1/roles/users/{user_id}/roles`        | Get user's roles       | `users:view_details` |
| GET    | `/api/v1/roles/users/{user_id}/permissions`  | Get user's permissions | `users:view_details` |

### Permission Management Endpoints ⭐ NEW

| Method | Endpoint                     | Description            | Permission Required |
| ------ | ---------------------------- | ---------------------- | ------------------- |
| GET    | `/api/v1/permissions`      | List all permissions   | `roles:view`      |
| POST   | `/api/v1/permissions`      | Create permission      | `roles:create`    |
| GET    | `/api/v1/permissions/{id}` | Get permission details | `roles:view`      |
| PUT    | `/api/v1/permissions/{id}` | Update permission      | `roles:update`    |
| DELETE | `/api/v1/permissions/{id}` | Delete permission      | `roles:delete`    |

### System Permissions Endpoints ⭐ NEW

| Method | Endpoint                            | Description                  | Permission Required      |
| ------ | ----------------------------------- | ---------------------------- | ------------------------ |
| GET    | `/api/v1/permissions/system/all`  | Get enum-defined permissions | `roles:view`           |
| POST   | `/api/v1/permissions/system/sync` | Sync enums to database       | `system:manage_config` |

### Role-Permission Assignment Endpoints ⭐ NEW

| Method | Endpoint                                          | Description                 | Permission Required          |
| ------ | ------------------------------------------------- | --------------------------- | ---------------------------- |
| POST   | `/api/v1/roles/{role_id}/permissions`           | Assign permission to role   | `roles:assign_permissions` |
| DELETE | `/api/v1/roles/{role_id}/permissions/{perm_id}` | Remove permission from role | `roles:assign_permissions` |
| GET    | `/api/v1/roles/{role_id}/permissions`           | Get role's permissions      | `roles:view`               |
| POST   | `/api/v1/roles/{role_id}/permissions/bulk`      | Bulk assign permissions     | `roles:assign_permissions` |

---

## 🔐 Permission Categories

### System Permissions (`system:*`)

* `system:view_health` - View system health
* `system:view_metrics` - View system metrics
* `system:manage_config` - Manage system configuration
* `system:backup` - Perform system backup
* `system:restore` - Perform system restore
* `system:view_logs` - View system logs

### User Permissions (`users:*`)

* `users:view` - List/search users
* `users:view_details` - View individual user
* `users:create` - Create new users
* `users:update` - Update user info
* `users:delete` - Delete users
* `users:assign_roles` - Change user roles
* `users:deactivate` - Deactivate accounts
* `users:impersonate` - Login as another user

### Role Permissions (`roles:*`)

* `roles:view` - View roles
* `roles:create` - Create roles
* `roles:update` - Update roles
* `roles:delete` - Delete roles
* `roles:assign_permissions` - Assign permissions to roles

### Content Permissions (`content:*`, `comments:*`)

* `content:view` - View content
* `content:create` - Create content
* `content:update` - Update content
* `content:delete` - Delete content
* `content:publish` - Publish content
* `comments:view` - View comments
* `comments:create` - Create comments
* `comments:update` - Update comments
* `comments:delete` - Delete comments
* `comments:moderate` - Moderate comments

### Analytics Permissions (`analytics:*`)

* `analytics:view_basic` - View basic analytics
* `analytics:view_detailed` - View detailed analytics
* `analytics:export` - Export analytics data
* `analytics:view_users` - View user analytics

---

## 🚀 Common Usage Examples

### 1. Initialize System Permissions (First Time Setup)

```bash
# Sync all enum-defined permissions to database
curl -X POST http://localhost:8000/api/v1/permissions/system/sync \
  -H "Cookie: access_token=YOUR_TOKEN"

# Response:
{
  "message": "Synced system permissions: 45 created, 0 updated"
}
```

### 2. View All Available Permissions

```bash
# Get system-defined permissions grouped by category
curl -X GET http://localhost:8000/api/v1/permissions/system/all \
  -H "Cookie: access_token=YOUR_TOKEN"

# Response:
[
  {
    "category": "User Permissions",
    "permissions": [
      {
        "name": "users:view",
        "display_name": "View Users",
        "resource": "users",
        "action": "view"
      },
      ...
    ]
  },
  ...
]
```

### 3. List Permissions with Filtering

```bash
# List all permissions
curl -X GET "http://localhost:8000/api/v1/permissions?limit=100" \
  -H "Cookie: access_token=YOUR_TOKEN"

# Search permissions
curl -X GET "http://localhost:8000/api/v1/permissions?search=users" \
  -H "Cookie: access_token=YOUR_TOKEN"

# Filter by resource
curl -X GET "http://localhost:8000/api/v1/permissions?resource=users" \
  -H "Cookie: access_token=YOUR_TOKEN"

# Filter active permissions only
curl -X GET "http://localhost:8000/api/v1/permissions?is_active=true" \
  -H "Cookie: access_token=YOUR_TOKEN"
```

### 4. Create Custom Permission

```bash
curl -X POST http://localhost:8000/api/v1/permissions \
  -H "Content-Type: application/json" \
  -H "Cookie: access_token=YOUR_TOKEN" \
  -d '{
    "name": "posts:feature",
    "display_name": "Feature Posts",
    "description": "Can mark posts as featured on homepage",
    "resource": "posts",
    "action": "feature"
  }'

# Response:
{
  "id": "uuid-here",
  "name": "posts:feature",
  "display_name": "Feature Posts",
  "description": "Can mark posts as featured on homepage",
  "resource": "posts",
  "action": "feature",
  "is_system_permission": false,
  "is_active": true,
  "created_at": "2024-12-24T10:30:00Z",
  "updated_at": "2024-12-24T10:30:00Z"
}
```

### 5. Assign Permissions to Role

```bash
# Single permission assignment
curl -X POST http://localhost:8000/api/v1/roles/ROLE_ID/permissions \
  -H "Content-Type: application/json" \
  -H "Cookie: access_token=YOUR_TOKEN" \
  -d '{
    "permission_id": "PERMISSION_UUID"
  }'

# Bulk permission assignment
curl -X POST http://localhost:8000/api/v1/roles/ROLE_ID/permissions/bulk \
  -H "Content-Type: application/json" \
  -H "Cookie: access_token=YOUR_TOKEN" \
  -d '["perm_uuid_1", "perm_uuid_2", "perm_uuid_3"]'
```

### 6. View Role's Permissions

```bash
curl -X GET http://localhost:8000/api/v1/roles/ROLE_ID/permissions \
  -H "Cookie: access_token=YOUR_TOKEN"

# Response:
{
  "role_id": "uuid",
  "role_name": "editor",
  "permissions": [
    {
      "id": "uuid",
      "name": "content:create",
      "display_name": "Create Content",
      ...
    },
    ...
  ]
}
```

### 7. Assign Role to User

```bash
curl -X POST http://localhost:8000/api/v1/roles/users/USER_ID/roles \
  -H "Content-Type: application/json" \
  -H "Cookie: access_token=YOUR_TOKEN" \
  -d '{
    "role": "editor",
    "expires_at": "2025-12-31T23:59:59Z"
  }'
```

### 8. Get User's Permissions

```bash
curl -X GET http://localhost:8000/api/v1/roles/users/USER_ID/permissions \
  -H "Cookie: access_token=YOUR_TOKEN"

# Response:
{
  "permissions": [
    "users:view",
    "content:create",
    "content:update",
    ...
  ]
}
```

---

## 🧪 Testing Workflow

### Complete Setup Flow:

```bash
# 1. Register admin user
curl -X POST http://localhost:8000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@example.com",
    "username": "admin",
    "password": "SecurePass123!",
    "confirm_password": "SecurePass123!"
  }' \
  -c cookies.txt

# 2. Manually assign super_admin role in database (or via SQL)
# psql -d your_db -c "INSERT INTO user_roles (user_id, role, is_active) VALUES ('USER_UUID', 'super_admin', true);"

# 3. Login
curl -X POST http://localhost:8000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email_or_username": "admin@example.com",
    "password": "SecurePass123!"
  }' \
  -c cookies.txt

# 4. Sync system permissions
curl -X POST http://localhost:8000/api/v1/permissions/system/sync \
  -b cookies.txt

# 5. Create a custom role
curl -X POST http://localhost:8000/api/v1/roles \
  -H "Content-Type: application/json" \
  -b cookies.txt \
  -d '{
    "name": "content_manager",
    "display_name": "Content Manager",
    "description": "Manages all content and comments"
  }'

# 6. Assign permissions to the role
curl -X POST http://localhost:8000/api/v1/roles/ROLE_ID/permissions/bulk \
  -H "Content-Type: application/json" \
  -b cookies.txt \
  -d '["perm_id_1", "perm_id_2"]'

# 7. Create a user
curl -X POST http://localhost:8000/api/v1/users \
  -H "Content-Type: application/json" \
  -b cookies.txt \
  -d '{
    "email": "user@example.com",
    "username": "newuser",
    "password": "Pass123!",
    "confirm_password": "Pass123!"
  }'

# 8. Assign role to user
curl -X POST http://localhost:8000/api/v1/roles/users/USER_ID/roles \
  -H "Content-Type: application/json" \
  -b cookies.txt \
  -d '{
    "role": "content_manager"
  }'

# 9. Verify user's permissions
curl -X GET http://localhost:8000/api/v1/roles/users/USER_ID/permissions \
  -b cookies.txt
```

---

## 📊 Database Schema Overview

```
User
  └── UserRole (many-to-many)
       ├── role: string (enum value like 'admin', 'editor')
       └── role_id: FK to Role table (optional, for custom roles)

Role
  └── RolePermission (many-to-many)
       └── Permission

Permission
  ├── name: "resource:action"
  ├── resource: "users", "content", etc.
  └── action: "view", "create", "update", "delete"
```

---

## 🔍 API Response Examples

### Permission List Response

```json
{
  "items": [
    {
      "id": "uuid-1",
      "name": "users:view",
      "display_name": "View Users",
      "description": "Can list and search users",
      "resource": "users",
      "action": "view",
      "is_system_permission": true,
      "is_active": true,
      "created_at": "2024-12-24T10:00:00Z",
      "updated_at": "2024-12-24T10:00:00Z"
    }
  ],
  "total": 45,
  "page": 1,
  "page_size": 100
}
```

### Role with Permissions Response

```json
{
  "role_id": "uuid",
  "role_name": "editor",
  "permissions": [
    {
      "id": "uuid-1",
      "name": "content:create",
      "display_name": "Create Content",
      "description": "Can create new content",
      "resource": "content",
      "action": "create",
      "is_system_permission": true,
      "is_active": true,
      "created_at": "2024-12-24T10:00:00Z",
      "updated_at": "2024-12-24T10:00:00Z"
    }
  ]
}
```

---

## ⚠️ Important Notes

1. **First-Time Setup** : Always run `/permissions/system/sync` after deployment to populate permissions
2. **System Permissions** : Cannot be modified or deleted (is_system_permission = true)
3. **Custom Permissions** : Can be created for application-specific needs
4. **Role Inheritance** : Permission changes to a role affect all users with that role
5. **Permission Format** : Always use "resource:action" format (e.g., "posts:delete")

---

## 🐛 Troubleshooting

### No permissions showing in database?

→ Run `/api/v1/permissions/system/sync` endpoint

### Getting 403 Forbidden errors?

→ Check user's roles and permissions with `/api/v1/roles/users/{user_id}/permissions`

### Can't create custom permission?

→ Ensure you have `roles:create` permission

### Permission not taking effect?

→ User may need to logout and login again to refresh JWT token with new permissions
