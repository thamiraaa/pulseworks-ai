# Quick Start Guide - Authentication System

This guide will help you test the complete authentication system.

## Prerequisites

- MongoDB running on `mongodb://localhost:27017`
- Node.js installed
- Backend and frontend dependencies installed

## Step 1: Start MongoDB

Make sure MongoDB is running:

```bash
# If using MongoDB service
net start MongoDB

# Or if using mongod directly
mongod --dbpath="C:\path\to\your\data\db"
```

## Step 2: Start Backend Server

```bash
cd pulseworks-backend
npm run dev
```

Expected output:
```
MongoDB connected
Server running on port 5000
```

## Step 3: Start Frontend Development Server

In a new terminal:

```bash
cd pulseworks-ai
npm run dev
```

Expected output:
```
VITE ready in XXX ms
Local: http://localhost:5173/
```

## Step 4: Test Authentication Flow

### A. Register First Admin User

**Option 1: Using Browser**

1. Open http://localhost:5173
2. You'll be redirected to `/login`
3. Click "create a new account"
4. Fill in the registration form:
   - Name: `Admin User`
   - Email: `admin@example.com`
   - Password: `admin123`
   - Confirm Password: `admin123`
5. Click "Create account"
6. You'll be redirected to `/tasks`

**Option 2: Using cURL**

```bash
curl -X POST http://localhost:5000/api/auth/register ^
  -H "Content-Type: application/json" ^
  -d "{\"name\":\"Admin User\",\"email\":\"admin@example.com\",\"password\":\"admin123\",\"role\":\"admin\"}" ^
  -c cookies.txt
```

### B. Update User Role to Admin (if needed)

If you registered via the UI without specifying admin role, update it via MongoDB:

```bash
# Connect to MongoDB
mongosh pulseworks

# Update user role
db.users.updateOne(
  { email: "admin@example.com" },
  { $set: { role: "admin" } }
)
```

Or use the backend API if you have an admin user already:

```bash
curl -X PUT http://localhost:5000/api/users/<USER_ID> ^
  -H "Content-Type: application/json" ^
  -b cookies.txt ^
  -d "{\"role\":\"admin\"}"
```

### C. Test Login

1. Click the user avatar in top-right
2. Click "Sign out"
3. You'll be redirected to `/login`
4. Enter credentials:
   - Email: `admin@example.com`
   - Password: `admin123`
5. Click "Sign in"
6. You'll be redirected to `/tasks`

### D. Test Session Persistence

1. While logged in, refresh the page
2. You should remain logged in
3. Close the browser completely
4. Reopen and go to http://localhost:5173
5. You should still be logged in (session lasts 7 days)

### E. Test Protected Routes

1. Logout
2. Try to access http://localhost:5173/tasks
3. You should be redirected to `/login`
4. Login again to access protected routes

## Step 5: Test User Management (Admin Only)

### Create Additional Users

**Create a Member User:**

```bash
curl -X POST http://localhost:5000/api/users ^
  -H "Content-Type: application/json" ^
  -b cookies.txt ^
  -d "{\"name\":\"John Doe\",\"email\":\"john@example.com\",\"password\":\"password123\",\"role\":\"member\"}"
```

**Create a Viewer User:**

```bash
curl -X POST http://localhost:5000/api/users ^
  -H "Content-Type: application/json" ^
  -b cookies.txt ^
  -d "{\"name\":\"Jane Smith\",\"email\":\"jane@example.com\",\"password\":\"password123\",\"role\":\"viewer\"}"
```

### List All Users

```bash
curl -X GET http://localhost:5000/api/users ^
  -b cookies.txt
```

## Step 6: Test Role-Based Access Control

### Test as Admin
- ✅ View all tasks
- ✅ Create tasks
- ✅ Update tasks
- ✅ Delete tasks
- ✅ Manage users

### Test as Member

1. Logout from admin account
2. Login as `john@example.com` (password: `password123`)
3. Try the following:
   - ✅ View all tasks
   - ✅ Create tasks
   - ✅ Update tasks
   - ❌ Delete tasks (should get 403 Forbidden)
   - ❌ Access `/api/users` (should get 403)

**Test Task Deletion:**

```bash
# Should fail with 403
curl -X DELETE http://localhost:5000/api/tasks/<TASK_ID> ^
  -b cookies.txt
```

### Test as Viewer

1. Logout
2. Login as `jane@example.com` (password: `password123`)
3. Try the following:
   - ✅ View all tasks
   - ❌ Create tasks (should get 403)
   - ❌ Update tasks (should get 403)
   - ❌ Delete tasks (should get 403)

## Step 7: Test Password Change

### Via API:

```bash
curl -X PUT http://localhost:5000/api/auth/change-password ^
  -H "Content-Type: application/json" ^
  -b cookies.txt ^
  -d "{\"currentPassword\":\"admin123\",\"newPassword\":\"newpassword456\"}"
```

### Test New Password:

1. Logout
2. Try logging in with old password (should fail)
3. Login with new password (should succeed)

## Step 8: Test Profile Update

```bash
curl -X PUT http://localhost:5000/api/auth/me ^
  -H "Content-Type: application/json" ^
  -b cookies.txt ^
  -d "{\"name\":\"Admin User Updated\"}"
```

Refresh the page and check the navbar - name should be updated.

## API Endpoints Reference

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login
- `POST /api/auth/logout` - Logout
- `GET /api/auth/me` - Get current user
- `PUT /api/auth/me` - Update profile
- `PUT /api/auth/change-password` - Change password

### Users (Protected)
- `GET /api/users` - List all users (admin only)
- `GET /api/users/:id` - Get user by ID (admin or self)
- `POST /api/users` - Create user (admin only)
- `PUT /api/users/:id` - Update user (admin only)
- `DELETE /api/users/:id` - Delete user (admin only)

### Tasks (Protected)
- `GET /api/tasks` - List all tasks (authenticated)
- `GET /api/tasks/:id` - Get task by ID (authenticated)
- `POST /api/tasks` - Create task (admin, member)
- `PUT /api/tasks/:id` - Update task (admin, member)
- `DELETE /api/tasks/:id` - Delete task (admin only)

## Verification Checklist

- [ ] Backend server starts without errors
- [ ] Frontend server starts without errors
- [ ] Can register new user
- [ ] Can login with credentials
- [ ] Session persists on page refresh
- [ ] Protected routes redirect to login when not authenticated
- [ ] Can logout successfully
- [ ] After logout, cannot access protected routes
- [ ] Admin can access all endpoints
- [ ] Member can create/update but not delete tasks
- [ ] Viewer can only view tasks
- [ ] Can change password
- [ ] Can update profile
- [ ] User info displays in navbar
- [ ] Role badge shows correct role
- [ ] Dropdown menu works

## Troubleshooting

### Backend won't start

**Error: "MongoDB connection failed"**
- Ensure MongoDB is running
- Check `MONGO_URI` in `.env` file

**Error: "JWT_SECRET is not defined"**
- Add `JWT_SECRET` to `.env` file

### Frontend shows CORS errors

**Error: "CORS policy: credentials"**
- Check backend CORS config includes `credentials: true`
- Check `CLIENT_ORIGIN` matches frontend URL exactly

### Authentication not working

**"Authentication required" on every request**
- Check API client has `credentials: 'include'`
- Verify cookies are being set (check browser DevTools > Application > Cookies)

**Cookie not being saved**
- Check backend is running on correct port
- Verify `CLIENT_ORIGIN` environment variable

### Role-based access not working

**Admin can't delete tasks**
- Verify user role in database: `db.users.find({ email: "admin@example.com" })`
- Check JWT token includes role: decode token at jwt.io

**Member can delete tasks**
- Check tasks route uses `authorize('admin')` for DELETE

## Next Steps

Once authentication is working:

1. **Integrate with existing features**:
   - Update TasksPage to show/hide actions based on role
   - Add user assignment to tasks
   - Track task creator

2. **Add user management UI**:
   - Admin panel for user management
   - User list with roles
   - Edit/delete users

3. **Enhance security**:
   - Add password reset functionality
   - Implement email verification
   - Add 2FA option
   - Rate limiting on login attempts

4. **Improve UX**:
   - Add loading states
   - Better error messages
   - Toast notifications
   - Session timeout warnings

## Support

For more detailed information:
- Backend Auth: See `pulseworks-backend/AUTH_README.md`
- Frontend Integration: See `pulseworks-ai/AUTH_INTEGRATION.md`
