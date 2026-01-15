# RBAC Implementation Checklist

## ✅ Backend Implementation (FastAPI)

### Step 1: Create Permission Routes File

* [ ] Create file: `app/api/v1/routes/permissions.py`
* [ ] Copy the complete permission routes code
* [ ] Verify all imports are correct

### Step 2: Update Roles Routes File

* [ ] Update file: `app/api/v1/routes/roles.py`
* [ ] Add the new role management endpoints
* [ ] Add user-role assignment endpoints
* [ ] Verify schemas are included

### Step 3: Register Routes in Main App

* [ ] Open `app/main.py` (or your main FastAPI file)
* [ ] Import the routes:
  ```python
  from app.api.v1.routes import permissions, roles
  ```
* [ ] Register the routers:
  ```python
  app.include_router(    permissions.router,     prefix="/api/v1",     tags=["Permissions"])app.include_router(    roles.router,     prefix="/api/v1/roles",     tags=["Roles"])
  ```

### Step 4: Verify Database Models

* [ ] Ensure `Permission` model exists in `app/models/user.py`
* [ ] Ensure `RolePermission` model exists
* [ ] Ensure `Role` model exists
* [ ] Check that relationships are properly defined

### Step 5: Run Database Migrations

* [ ] Create migration for any new tables/columns:
  ```bash
  alembic revision --autogenerate -m "Add permission tables"alembic upgrade head
  ```

### Step 6: Test Backend Endpoints

* [ ] Start FastAPI server: `uvicorn app.main:app --reload`
* [ ] Check Swagger docs: http://localhost:8000/docs
* [ ] Verify all new endpoints appear in docs
* [ ] Test `/permissions/system/sync` endpoint

### Step 7: Initialize System Data

* [ ] Login as super admin
* [ ] Run: `POST /api/v1/permissions/system/sync`
* [ ] Verify permissions are created in database
* [ ] Check with: `GET /api/v1/permissions`

---

## ✅ Frontend Implementation (Next.js)

### Step 1: Create Services

* [ ] Create: `src/services/user.service.ts`
* [ ] Copy the UserService code
* [ ] Verify axios configuration is correct

### Step 2: Create Permission Hooks

* [ ] Create: `src/hooks/usePermissions.ts`
* [ ] Copy all permission hooks
* [ ] Test hooks work with Redux store

### Step 3: Create Auth Components

* [ ] Create: `src/components/auth/PermissionGuard.tsx`
* [ ] Create: `src/components/auth/RoleGuard.tsx`
* [ ] Create: `src/components/auth/ProtectedRoute.tsx`

### Step 4: Create User Management Page

* [ ] Create: `src/app/admin/users/page.tsx`
* [ ] Copy complete dashboard code
* [ ] Verify all shadcn/ui components are installed

### Step 5: Create Admin Layout

* [ ] Create: `src/app/admin/layout.tsx`
* [ ] Add ProtectedRoute wrapper
* [ ] Set required permissions

### Step 6: Create Unauthorized Page

* [ ] Create: `src/app/unauthorized/page.tsx`
* [ ] Add appropriate messaging
* [ ] Add back button

### Step 7: Update Auth Initialization

* [ ] Update: `src/app/layout.tsx`
* [ ] Add AuthInitializer component
* [ ] Ensure user is fetched on app load

### Step 8: Install Required Dependencies

```bash
npm install @tanstack/react-query
npm install react-hook-form @hookform/resolvers zod
npm install sonner  # For toast notifications
```

### Step 9: Verify shadcn/ui Components

Ensure these components are installed:

* [ ] Button
* [ ] Input
* [ ] Dialog
* [ ] Form
* [ ] Table
* [ ] Badge
* [ ] Card
* [ ] Select
* [ ] Switch

If missing, install with:

```bash
npx shadcn-ui@latest add button
npx shadcn-ui@latest add input
# ... etc
```

---

## ✅ Integration Testing

### Backend Tests

* [ ] Test permission list endpoint
* [ ] Test permission creation
* [ ] Test permission sync
* [ ] Test role-permission assignment
* [ ] Test user-role assignment
* [ ] Test getting user permissions

### Frontend Tests

* [ ] Test user list loads
* [ ] Test search functionality
* [ ] Test create user dialog
* [ ] Test edit user dialog
* [ ] Test delete user dialog
* [ ] Test permission-based UI rendering
* [ ] Test protected routes redirect

### Integration Tests

* [ ] Create user via frontend
* [ ] Assign role via frontend
* [ ] Verify permissions reflect in UI
* [ ] Test different user roles
* [ ] Verify buttons show/hide correctly

---

## ✅ Security Checklist

* [ ] CORS configured correctly
* [ ] Cookies are httpOnly
* [ ] withCredentials: true in axios
* [ ] JWT tokens include roles and permissions
* [ ] Super admin can't be deleted via API
* [ ] System permissions can't be modified
* [ ] Permission checks on all admin endpoints
* [ ] CSRF protection enabled (if needed)

---

## ✅ Production Readiness

### Documentation

* [ ] Document all API endpoints
* [ ] Create user guide for admin panel
* [ ] Document permission structure
* [ ] Create role hierarchy diagram

### Performance

* [ ] Add database indexes on user_roles
* [ ] Add indexes on role_permissions
* [ ] Optimize permission queries
* [ ] Add pagination where needed

### Monitoring

* [ ] Log permission changes
* [ ] Log role assignments
* [ ] Track failed authorization attempts
* [ ] Monitor API performance

### Backup & Recovery

* [ ] Backup permission configurations
* [ ] Document role setup process
* [ ] Create seed data for permissions
* [ ] Test permission restore process

---

## 🚀 Quick Start Commands

### Backend

```bash
# Start server
cd backend
uvicorn app.main:app --reload

# Check it's running
curl http://localhost:8000/health

# Check API docs
open http://localhost:8000/docs
```

### Frontend

```bash
# Install dependencies
cd frontend
npm install

# Start dev server
npm run dev

# Open browser
open http://localhost:3000
```

### Initialize System

```bash
# 1. Login as admin
curl -X POST http://localhost:8000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email_or_username": "admin@example.com",
    "password": "your-password"
  }' \
  -c cookies.txt

# 2. Sync permissions
curl -X POST http://localhost:8000/api/v1/permissions/system/sync \
  -b cookies.txt

# 3. Verify
curl -X GET http://localhost:8000/api/v1/permissions \
  -b cookies.txt
```

---

## 📝 Common Issues & Solutions

### Issue: "Module not found" errors

 **Solution** : Check all import paths match your project structure

### Issue: Permission endpoints returning 404

 **Solution** : Verify routes are registered in main.py

### Issue: No permissions in database

 **Solution** : Run `/permissions/system/sync` endpoint

### Issue: Frontend components not rendering

 **Solution** : Check shadcn/ui components are installed

### Issue: Permission checks not working

 **Solution** : Verify JWT includes roles and permissions in payload

### Issue: CORS errors

 **Solution** : Check CORS configuration allows credentials

---

## 🎯 Verification Steps

After completing implementation:

1. **Backend** :

* [ ] Visit http://localhost:8000/docs
* [ ] See all permission endpoints listed
* [ ] Test sync endpoint
* [ ] Verify permissions created

1. **Frontend** :

* [ ] Visit http://localhost:3000/admin/users
* [ ] See user list
* [ ] Create a test user
* [ ] Edit the user
* [ ] Verify buttons show based on permissions

1. **Integration** :

* [ ] Login as different users
* [ ] Verify different UI for different roles
* [ ] Test protected routes redirect
* [ ] Verify unauthorized page shows

---

## 📞 Need Help?

Common debugging commands:

```bash
# Check database for permissions
psql -d your_db -c "SELECT * FROM permission LIMIT 10;"

# Check user roles
psql -d your_db -c "SELECT * FROM user_roles WHERE user_id = 'USER_ID';"

# Check role permissions
psql -d your_db -c "SELECT * FROM role_permissions WHERE role_id = 'ROLE_ID';"

# Test API endpoint
curl -X GET http://localhost:8000/api/v1/permissions \
  -H "Cookie: access_token=YOUR_TOKEN" | jq

# Check frontend API calls (browser console)
# Open DevTools → Network tab → Filter by Fetch/XHR
```

---

## ✨ You're All Set!

Once all checkboxes are complete, you have a fully functional RBAC system with:

* ✅ Complete permission management
* ✅ Role-permission assignments
* ✅ User-role assignments
* ✅ Permission-based UI rendering
* ✅ Protected routes
* ✅ Admin dashboard
* ✅ Full CRUD operations

🎉 Happy coding!
