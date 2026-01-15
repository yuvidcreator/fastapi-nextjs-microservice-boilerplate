# FastAPI + Next.js RBAC Authentication System

## Comprehensive Build Guide & Architecture Documentation

---

## 🎯 What We've Built So Far

You now have a **production-grade authentication system** with the following components:

### ✅ Completed Components

**1. Core Infrastructure (backend/app/core/)**

* `config.py` - Multi-environment configuration with OAuth settings
* `database.py` - Async SQLAlchemy 2.0 with connection pooling
* `security.py` - JWT tokens, password hashing, OAuth integration, httpOnly cookies

**2. Data Models (backend/app/models/)**

* `enums.py` - RBAC roles and permissions hierarchy
* `__init__.py` - Complete database models (User, Role, Permission, OAuth)

**3. API Schemas (backend/app/schemas/)**

* `__init__.py` - Pydantic models for request/response validation

**4. Repository Layer (backend/app/repositories/)**

* `base.py` - Generic repository with CRUD operations
* `user_repository.py` - User-specific queries

**5. Business Logic (backend/app/services/)**

* `auth_service.py` - Authentication, registration, OAuth, password reset

**6. API Dependencies (backend/app/api/v1/dependencies/)**

* `auth.py` - Authentication & authorization dependencies

---

## 🏗️ Architecture Overview

### The Layered Architecture Pattern

```
┌─────────────────────────────────────────────────┐
│              API Layer (FastAPI)                │
│  - Routes/Endpoints                             │
│  - Request/Response handling                    │
│  - Dependencies (auth, permissions)             │
└───────────────┬─────────────────────────────────┘
                │ Depends on ↓
┌───────────────┴─────────────────────────────────┐
│            Service Layer                        │
│  - Business logic                               │
│  - Transaction orchestration                    │
│  - Cross-repository operations                  │
└───────────────┬─────────────────────────────────┘
                │ Uses ↓
┌───────────────┴─────────────────────────────────┐
│          Repository Layer                       │
│  - Database queries                             │
│  - Data access abstraction                      │
│  - CRUD operations                              │
└───────────────┬─────────────────────────────────┘
                │ Queries ↓
┌───────────────┴─────────────────────────────────┐
│            Database (PostgreSQL)                │
│  - Users, Roles, Permissions                    │
│  - OAuth Accounts                               │
└─────────────────────────────────────────────────┘
```

### Why This Architecture?

**1. Separation of Concerns**

* Each layer has ONE job
* API layer handles HTTP, Service layer handles business logic, Repository handles data
* Changes in one layer don't affect others

**2. Testability**

* Mock repositories to test services
* Mock services to test API endpoints
* Each layer can be tested independently

**3. Maintainability**

* New developers can understand one layer at a time
* Bug fixes are localized to the appropriate layer
* Features can be added without touching existing code (Open/Closed Principle)

---

## 🔐 RBAC System Explained

### How Permissions Flow

```
User → UserRole → Role → RolePermission → Permission
```

**Example:**

1. User "john@example.com" has UserRole(role=ADMIN)
2. ADMIN role has RolePermission(permission="users:create")
3. When John tries to create a user, we check his permissions
4. If "users:create" is in his permission set, allow the action

### Permission Checking in Code

```python
# In your route
@router.post("/users")
async def create_user(
    user_data: UserCreate,
    current_user: User = Depends(require_permission("users:create"))
):
    # This only executes if user has "users:create" permission
    # current_user is automatically injected
    pass
```

### The Permission Hierarchy

```
SUPER_ADMIN (all permissions)
    ↓
ADMIN (user management, role assignment, system monitoring)
    ↓
EDITOR (content creation, publishing, analytics)
    ↓
MODERATOR (content moderation, user suspension)
    ↓
USER (basic authenticated actions)
    ↓
GUEST (public content viewing)
```

---

## 🍪 Cookie-Based Auth Explained

### Why HttpOnly Cookies?

**Traditional approach (localStorage):**

```javascript
// ❌ Vulnerable to XSS attacks!
localStorage.setItem('token', response.access_token);
```

If an attacker injects malicious JavaScript, they can:

```javascript
// Attacker's code
const stolenToken = localStorage.getItem('token');
// Send to attacker's server
```

**Our approach (httpOnly cookies):**

```python
# ✅ Secure!
response.set_cookie(
    key="access_token",
    value=token,
    httponly=True,  # JavaScript can't access this!
    secure=True,     # Only sent over HTTPS
    samesite="lax"   # CSRF protection
)
```

**Benefits:**

* XSS Protection: JavaScript can't read the cookie
* Auto-sent: Browser automatically includes cookie in requests
* CSRF Protection: SameSite attribute prevents cross-site attacks

### How It Works

**1. Login Flow:**

```
Client                    Server
  │                         │
  ├─── POST /auth/login ───>│
  │    {email, password}    │
  │                         ├─ Verify credentials
  │                         ├─ Generate JWT tokens
  │<── Set-Cookie ──────────┤
  │    access_token=<jwt>   │
  │    (httpOnly, secure)   │
```

**2. Authenticated Request:**

```
Client                    Server
  │                         │
  ├─── GET /api/users ─────>│
  │    Cookie: access_token │
  │                         ├─ Extract token from cookie
  │                         ├─ Validate JWT
  │                         ├─ Load user from DB
  │<── User data ───────────┤
```

---

## 📝 Remaining Files Needed

### 1. API Endpoints (backend/app/api/v1/endpoints/)

**auth.py** - Authentication routes
**users.py** - User management routes
**roles.py** - Role management routes (optional)

### 2. Main Application (backend/app/)

**main.py** - FastAPI application setup

### 3. Database Migrations (backend/)

**alembic.ini** - Alembic configuration
**alembic/env.py** - Migration environment setup

### 4. Environment & Dependencies

**.env** - Environment variables
**Dockerfile** - Container setup
**docker-compose.yml** - Multi-container orchestration

### 5. Frontend (Next.js)

Complete Next.js 14 application with App Router

---

## 🚀 Next Steps

### Option 1: I Can Provide All Remaining Files

I can generate:

* Complete API endpoints with all routes
* Main FastAPI application
* Alembic migrations
* Docker setup
* Complete Next.js frontend
* Testing examples

### Option 2: Step-by-Step Implementation

I can guide you through implementing one component at a time:

1. Auth endpoints
2. User management endpoints
3. Main application
4. Database setup
5. Frontend components

### Option 3: Focused Deep Dive

Pick any component you want to understand better:

* How OAuth really works
* How to test the system
* How to add custom permissions
* How to implement forgot password emails
* How to add 2FA

---

## 💡 Key Concepts to Remember

### 1. Dependency Injection (FastAPI)

```python
# This:
@router.get("/profile")
async def get_profile(current_user: User = Depends(get_current_user)):
    return current_user

# Means:
# 1. FastAPI calls get_current_user()
# 2. get_current_user() validates token and returns User
# 3. FastAPI injects User into get_profile()
# 4. If get_current_user() raises exception, route never executes
```

### 2. Async/Await (Python)

```python
# Async allows handling multiple requests concurrently
async def get_user(user_id: int):
    # While waiting for DB, Python can handle other requests
    user = await db.query(User).filter(User.id == user_id).first()
    return user

# This is crucial for high-performance APIs
```

### 3. Repository Pattern Benefits

```python
# Without Repository:
# Service has SQL queries scattered throughout
user = await session.execute(select(User).where(User.email == email))

# With Repository:
# Service is clean, only business logic
user = await user_repo.get_by_email(email)

# Benefits:
# - Easy to test (mock repository)
# - Can swap database without changing services
# - Reusable queries across services
```

---

## 🎓 Understanding the Design Patterns

### 1. Repository Pattern

**Problem:** Database queries scattered throughout codebase
**Solution:** Centralize data access in repository classes
**Benefit:** Change database without changing business logic

### 2. Service Pattern

**Problem:** Business logic mixed with HTTP handling
**Solution:** Separate services that orchestrate repositories
**Benefit:** Testable business logic, reusable across endpoints

### 3. Dependency Injection

**Problem:** Tight coupling, hard to test
**Solution:** FastAPI provides dependencies to routes
**Benefit:** Easy mocking, loose coupling

### 4. Strategy Pattern (OAuth)

**Problem:** Each OAuth provider has different API
**Solution:** Abstract provider behind common interface
**Benefit:** Easy to add new providers

### 5. Factory Pattern (Token Creation)

**Problem:** Complex token creation logic
**Solution:** Factory methods (create_access_token, create_refresh_token)
**Benefit:** Consistent token creation, easy to modify

---

## 🔍 How Authentication Flow Works

### Registration:

```
1. Client sends: {email, username, password}
2. API validates data (Pydantic schema)
3. Service checks email/username uniqueness
4. Service hashes password (never store plain!)
5. Service creates User record
6. Service assigns default role (USER)
7. Service generates verification email token
8. Service returns JWT tokens
9. API sets httpOnly cookies
10. Client receives authenticated response
```

### Login:

```
1. Client sends: {email_or_username, password}
2. Service finds user by email OR username
3. Service checks account status (active, not locked)
4. Service verifies password hash
5. Service updates last_login, resets failed attempts
6. Service loads user's roles and permissions
7. Service generates JWT with user data + permissions
8. API sets httpOnly cookies
9. Client receives authenticated response
```

### OAuth Login:

```
1. Frontend redirects to OAuth provider (Google, etc.)
2. User grants permission
3. Provider redirects back with authorization code
4. Backend exchanges code for access token
5. Backend fetches user info from provider
6. Backend finds or creates user account
7. Backend links OAuth account to user
8. Backend generates our JWT tokens
9. API sets httpOnly cookies
10. Client receives authenticated response
```

---

## 📚 What You Should Know Before Proceeding

### FastAPI Fundamentals

* Path parameters: `/users/{user_id}`
* Query parameters: `/users?skip=0&limit=10`
* Request body: Pydantic models
* Response models: Return type hints
* Dependencies: `Depends()` function

### SQLAlchemy 2.0 (Async)

* Models inherit from `Base`
* Use `async with session` for transactions
* `await session.execute(select(User))`
* Relationships: `relationship()`, `selectinload()`

### Pydantic V2

* Schemas for validation
* `model_validate()` for ORM objects
* Field validators with `@field_validator`
* Model validators with `@model_validator`

### SOLID Principles Applied

* **S**ingle Responsibility: Each class/module has one job
* **O**pen/Closed: Extend via inheritance, not modification
* **L**iskov Substitution: Repositories are interchangeable
* **I**nterface Segregation: Small, focused interfaces
* **D**ependency Inversion: Depend on abstractions (base classes)

---

## ❓ Common Questions Answered

**Q: Why so many layers? Isn't it overkill?**
A: For a 10-user app, yes. For a production app with:

* Multiple developers
* Changing requirements
* Need for testing
* Long-term maintenance
  These patterns are essential. They make the code EASIER to change.

**Q: Why both access and refresh tokens?**
A: Security trade-off:

* Short-lived access tokens (30 min) → Limited damage if stolen
* Long-lived refresh tokens (7 days) → Better UX, don't login constantly
* If refresh token stolen, you can revoke it (blacklist in Redis)

**Q: Why httpOnly cookies AND return tokens?**
A: Flexibility:

* Web browsers use cookies (automatic, secure)
* Mobile apps use tokens (no cookie support)
* Postman/testing use either

**Q: Can I skip the Repository layer?**
A: You CAN, but you SHOULDN'T. It seems like extra code now, but it saves
massive time later when you need to:

* Test business logic
* Change databases
* Optimize queries
* Add caching

---

## 🎯 Ready to Continue?

Choose your path:

**A) Get All Remaining Files**
Say "give me all remaining backend files" and I'll provide:

* Complete API endpoints
* Main application
* Migrations
* Docker setup

**B) Focus on Frontend**
Say "let's build the Next.js frontend" and I'll create:

* Complete Next.js 14 app
* Auth context
* Protected routes
* Social login buttons
* Cookie handling

**C) Deep Dive on Specific Topic**
Ask about:

* "How do I add email verification?"
* "Show me how to test this"
* "How do I add custom permissions?"
* "Explain the OAuth flow in detail"

**D) See Working Example**
Say "show me a complete endpoint example" and I'll provide:

* Full working route
* All dependencies
* Error handling
* Documentation

What would you like to explore next?

uv add fastapi uvicorn[standard] pydantic pydantic-settings sqlalchemy alembic psycopg2-binary asyncpg email-validator httpx redis starlette python-jose[cryptography] passlib[bcrypt] authlib

```
 python-jose passlib fastapi starlette authlib aiosqlite
```



# Alembic Diagosis --

```
compose exec auth-service alembic --config /app/alembic.ini revision --autogenerate -m "Initial Migrations"
```

or

```
docker compose exec auth-service alembic revision --autogenerate -m "Initial Migrations" --version-path=alembic/versions
```

**Inside docker run migrations**

alembic revision --autogenerate -m "Initial Migrations" --version-path=alembic/versions

# Check the current Alembic configuration

docker compose exec auth-service alembic --version

# List the alembic directory structure

docker compose exec auth-service find /app/alembic -type d


## **Clean Up Multiple Version Directories**

**Check for multiple version directories**

docker compose exec auth-service find /app -name "versions" -type d

**If you find multiple, remove the extra ones**

docker compose exec auth-service rm -rf /app/migrations/versions  # Example if this exists



## **Troubleshooting Commands**

**Check what alembic sees as version locations**

docker compose exec auth-service python -c "
from alembic.config import Config
config = Config('/app/alembic.ini')
print('Version locations:', config.get_main_option('version_locations'))
print('Script location:', config.get_main_option('script_location'))
"

**Check for duplicate version files**

docker compose exec auth-service find /app -name "*.py" -path "*/versions/*" -type f | sort

**View generated migration**

ls -la alembic/versions/
