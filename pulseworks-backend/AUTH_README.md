# Authentication & Authorization System

This document describes the authentication and authorization system implemented in Pulseworks Backend.

## Overview

- **Authentication**: JWT-based with HttpOnly cookies
- **Password Security**: bcrypt hashing with salt rounds
- **Authorization**: Role-Based Access Control (RBAC)
- **Roles**: `admin`, `member`, `viewer`

## Features

✅ User Registration with email validation
✅ Secure Login with password hashing
✅ HttpOnly JWT cookies (CSRF-resistant)
✅ Token refresh on each request
✅ Role-Based Access Control (RBAC)
✅ Protected routes with middleware
✅ Change password functionality
✅ Profile management

## API Endpoints

### Authentication Routes (`/api/auth`)

#### 1. Register New User
```http
POST /api/auth/register
Content-Type: application/json

{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "securePassword123",
  "role": "member"  // optional, defaults to 'member'
}
```

**Response:**
```json
{
  "success": true,
  "message": "Registration successful",
  "data": {
    "user": {
      "_id": "...",
      "name": "John Doe",
      "email": "john@example.com",
      "role": "member",
      "createdAt": "...",
      "updatedAt": "..."
    },
    "token": "eyJhbGc..."
  }
}
```

#### 2. Login
```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "john@example.com",
  "password": "securePassword123"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "user": { ... },
    "token": "eyJhbGc..."
  }
}
```

**Note**: Token is also set as HttpOnly cookie named `auth_token`.

#### 3. Logout
```http
POST /api/auth/logout
```

**Response:**
```json
{
  "success": true,
  "message": "Logout successful"
}
```

#### 4. Get Current User
```http
GET /api/auth/me
Cookie: auth_token=<jwt_token>
```

**Response:**
```json
{
  "success": true,
  "data": {
    "_id": "...",
    "name": "John Doe",
    "email": "john@example.com",
    "role": "member",
    "createdAt": "...",
    "updatedAt": "..."
  }
}
```

#### 5. Update Profile
```http
PUT /api/auth/me
Cookie: auth_token=<jwt_token>
Content-Type: application/json

{
  "name": "John Smith"
}
```

#### 6. Change Password
```http
PUT /api/auth/change-password
Cookie: auth_token=<jwt_token>
Content-Type: application/json

{
  "currentPassword": "oldPassword123",
  "newPassword": "newSecurePassword456"
}
```

### User Management Routes (`/api/users`)

All routes require authentication. Admin-specific routes are marked below.

#### 1. List All Users (Admin Only)
```http
GET /api/users
Cookie: auth_token=<admin_jwt_token>
```

#### 2. Get User by ID
```http
GET /api/users/:id
Cookie: auth_token=<jwt_token>
```
*Users can view their own profile, admins can view anyone.*

#### 3. Create User (Admin Only)
```http
POST /api/users
Cookie: auth_token=<admin_jwt_token>
Content-Type: application/json

{
  "name": "Jane Doe",
  "email": "jane@example.com",
  "password": "password123",
  "role": "member"
}
```

#### 4. Update User (Admin Only)
```http
PUT /api/users/:id
Cookie: auth_token=<admin_jwt_token>
Content-Type: application/json

{
  "name": "Jane Smith",
  "role": "admin",
  "email": "jane.smith@example.com"
}
```

#### 5. Delete User (Admin Only)
```http
DELETE /api/users/:id
Cookie: auth_token=<admin_jwt_token>
```
*Admins cannot delete themselves.*

### Task Routes (`/api/tasks`)

All task routes require authentication.

| Method | Route | Allowed Roles | Description |
|--------|-------|---------------|-------------|
| GET | `/api/tasks` | All | List all tasks |
| GET | `/api/tasks/:id` | All | Get task by ID |
| POST | `/api/tasks` | admin, member | Create task |
| PUT | `/api/tasks/:id` | admin, member | Update task |
| DELETE | `/api/tasks/:id` | admin | Delete task |

## Roles & Permissions

### Role Hierarchy

| Role | Permissions |
|------|-------------|
| **admin** | Full access to all resources, user management, task deletion |
| **member** | Create and update tasks, view all tasks, manage own profile |
| **viewer** | View tasks only (read-only access) |

### RBAC Matrix

| Resource | View | Create | Update | Delete |
|----------|------|--------|--------|--------|
| **Tasks** (admin) | ✅ | ✅ | ✅ | ✅ |
| **Tasks** (member) | ✅ | ✅ | ✅ | ❌ |
| **Tasks** (viewer) | ✅ | ❌ | ❌ | ❌ |
| **Users** (admin) | ✅ | ✅ | ✅ | ✅ |
| **Users** (member) | Own only | ❌ | Own only | ❌ |
| **Users** (viewer) | Own only | ❌ | Own only | ❌ |

## Middleware

### `authenticate`
Verifies JWT token from HttpOnly cookie and attaches user to `req.user`.

**Usage:**
```javascript
const { authenticate } = require('./middleware/auth')

router.get('/protected', authenticate, (req, res) => {
  res.json({ user: req.user })
})
```

### `authorize(...roles)`
Checks if authenticated user has one of the allowed roles.

**Usage:**
```javascript
const { authenticate, authorize } = require('./middleware/auth')

// Only admins can access
router.delete('/resource/:id', authenticate, authorize('admin'), handler)

// Admins and members can access
router.post('/resource', authenticate, authorize('admin', 'member'), handler)
```

### `optionalAuth`
Attaches user if token exists but doesn't require authentication.

**Usage:**
```javascript
const { optionalAuth } = require('./middleware/auth')

router.get('/public', optionalAuth, (req, res) => {
  // req.user exists if logged in, undefined otherwise
})
```

## Security Features

### 1. Password Security
- Passwords hashed with bcrypt (10 salt rounds)
- Minimum 8 characters required
- Password never returned in API responses

### 2. JWT Security
- Signed with secret key (minimum 32 characters recommended)
- 7-day expiration
- Stored in HttpOnly cookies (not accessible via JavaScript)
- Automatic expiration handling

### 3. Cookie Security
```javascript
{
  httpOnly: true,           // Not accessible via JavaScript
  secure: true,             // HTTPS only in production
  sameSite: 'strict',       // CSRF protection
  maxAge: 7 * 24 * 60 * 60 * 1000  // 7 days
}
```

### 4. CORS Configuration
```javascript
{
  origin: process.env.CLIENT_ORIGIN,
  credentials: true,  // Allow cookies
  methods: ['GET', 'POST', 'PUT', 'DELETE']
}
```

### 5. Input Validation
- Email format validation
- Password strength requirements
- NoSQL injection prevention
- Field sanitization

## Frontend Integration

### Setting up Axios with Credentials

```javascript
import axios from 'axios'

const api = axios.create({
  baseURL: 'http://localhost:5000/api',
  withCredentials: true,  // Important: Send cookies with requests
  headers: {
    'Content-Type': 'application/json'
  }
})

export default api
```

### Login Example

```javascript
import api from './api/client'

async function login(email, password) {
  try {
    const response = await api.post('/auth/login', { email, password })
    console.log('Logged in:', response.data.data.user)
    return response.data
  } catch (error) {
    console.error('Login failed:', error.response?.data?.message)
    throw error
  }
}
```

### Protected Request Example

```javascript
// No need to manually send token - cookie is sent automatically
async function getTasks() {
  const response = await api.get('/tasks')
  return response.data.data
}
```

### Logout Example

```javascript
async function logout() {
  await api.post('/auth/logout')
  // Cookie is cleared automatically
}
```

## Testing with cURL

### Register
```bash
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Admin User","email":"admin@example.com","password":"admin123","role":"admin"}' \
  -c cookies.txt
```

### Login
```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@example.com","password":"admin123"}' \
  -c cookies.txt
```

### Access Protected Route
```bash
curl -X GET http://localhost:5000/api/auth/me \
  -b cookies.txt
```

### Logout
```bash
curl -X POST http://localhost:5000/api/auth/logout \
  -b cookies.txt
```

## Environment Variables

Required in `.env`:

```env
# Server
PORT=5000
NODE_ENV=development

# Database
MONGO_URI=mongodb://localhost:27017/pulseworks

# Frontend
CLIENT_ORIGIN=http://localhost:5173

# JWT (IMPORTANT: Use strong secret in production)
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production-min-32-chars
```

## Error Responses

### 400 Bad Request
```json
{
  "success": false,
  "message": "Name, email, and password are required"
}
```

### 401 Unauthorized
```json
{
  "success": false,
  "message": "Authentication required. Please login."
}
```

### 403 Forbidden
```json
{
  "success": false,
  "message": "Access denied. Insufficient permissions."
}
```

### 409 Conflict
```json
{
  "success": false,
  "message": "Email already registered"
}
```

## Best Practices

1. **Always use HTTPS in production** - Set `NODE_ENV=production` to enable secure cookies
2. **Keep JWT_SECRET secure** - Never commit it to version control
3. **Use strong passwords** - Enforce minimum 8 characters (consider adding complexity requirements)
4. **Rotate secrets regularly** - Change JWT_SECRET periodically in production
5. **Monitor failed login attempts** - Consider implementing rate limiting
6. **Log security events** - Track authentication failures and permission denials
7. **Keep dependencies updated** - Regularly update bcrypt, jsonwebtoken, etc.

## Development vs Production

### Development
- Cookies work over HTTP
- Less strict CORS
- Detailed error messages

### Production
- `secure: true` enforces HTTPS-only cookies
- Strict CORS from CLIENT_ORIGIN
- Generic error messages to prevent information leakage

## Common Issues

### Issue: "Authentication required" on every request
**Solution**: Ensure frontend sends `withCredentials: true` in Axios config

### Issue: CORS error with credentials
**Solution**: Backend must have `credentials: true` in CORS config AND match the origin

### Issue: Cookie not being set
**Solution**: Check that CLIENT_ORIGIN matches the frontend URL exactly (including port)

### Issue: Token expired
**Solution**: User needs to login again. Consider implementing refresh tokens for longer sessions.

## Next Steps

Consider implementing:
- [ ] Refresh token mechanism for longer sessions
- [ ] Email verification on registration
- [ ] Password reset via email
- [ ] Two-factor authentication (2FA)
- [ ] Rate limiting on login attempts
- [ ] Session management (logout from all devices)
- [ ] Audit logging for security events
- [ ] OAuth integration (Google, GitHub, etc.)
