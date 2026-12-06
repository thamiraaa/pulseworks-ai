# Frontend Authentication Integration

This document describes the frontend authentication implementation for Pulseworks AI.

## Overview

The frontend uses React Context API for authentication state management, with protected routes and role-based UI rendering.

## Architecture

```
src/
├── api/
│   ├── client.js          # Base API client with credentials support
│   └── auth.js            # Authentication & user management API functions
├── contexts/
│   └── AuthContext.jsx    # Authentication state management
├── components/
│   ├── ProtectedRoute.jsx # Route protection wrapper
│   └── Navbar.jsx         # User menu with logout
└── pages/
    ├── LoginPage.jsx      # Login form
    └── RegisterPage.jsx   # Registration form
```

## Key Features

✅ Context-based authentication state
✅ Protected routes with automatic redirect
✅ Role-based access control (RBAC)
✅ HttpOnly cookie authentication
✅ Automatic session restoration
✅ User profile management
✅ Responsive login/register UI

## Authentication Context

### `AuthProvider`

Wraps the entire application to provide authentication state.

```jsx
import { AuthProvider } from './contexts/AuthContext'

function App() {
  return (
    <AuthProvider>
      {/* Your app components */}
    </AuthProvider>
  )
}
```

### `useAuth` Hook

Access authentication state and methods from any component.

```jsx
import { useAuth } from '../contexts/AuthContext'

function MyComponent() {
  const {
    user,              // Current user object or null
    loading,           // Loading state
    error,             // Error message or null
    isAuthenticated,   // Boolean: is user logged in
    isAdmin,           // Boolean: is user an admin
    isMember,          // Boolean: is user a member or admin
    register,          // Function: register(userData)
    login,             // Function: login(email, password)
    logout,            // Function: logout()
    updateProfile,     // Function: updateProfile(updates)
    changePassword,    // Function: changePassword(current, new)
    checkAuth,         // Function: re-check authentication
  } = useAuth()

  return <div>Welcome, {user?.name}!</div>
}
```

## Protected Routes

### Basic Protection

Redirect to login if not authenticated:

```jsx
import ProtectedRoute from './components/ProtectedRoute'

<Route
  path="/dashboard"
  element={
    <ProtectedRoute>
      <DashboardPage />
    </ProtectedRoute>
  }
/>
```

### Role-Based Protection

Only allow specific roles:

```jsx
<ProtectedRoute allowedRoles={['admin']}>
  <AdminPanel />
</ProtectedRoute>

<ProtectedRoute allowedRoles={['admin', 'member']}>
  <TaskCreationForm />
</ProtectedRoute>
```

## API Client Configuration

The API client is configured to send credentials (cookies) with every request:

```javascript
// src/api/client.js
const res = await fetch(url, {
  credentials: 'include', // Send cookies with requests
  ...options,
})
```

## Usage Examples

### Login Flow

```jsx
import { useAuth } from '../contexts/AuthContext'
import { useNavigate } from 'react-router-dom'

function LoginForm() {
  const { login } = useAuth()
  const navigate = useNavigate()

  async function handleSubmit(e) {
    e.preventDefault()
    try {
      await login(email, password)
      navigate('/tasks')
    } catch (error) {
      console.error('Login failed:', error.message)
    }
  }

  return <form onSubmit={handleSubmit}>{/* form fields */}</form>
}
```

### Registration Flow

```jsx
function RegisterForm() {
  const { register } = useAuth()
  const navigate = useNavigate()

  async function handleSubmit(e) {
    e.preventDefault()
    try {
      await register({ name, email, password })
      navigate('/tasks')
    } catch (error) {
      console.error('Registration failed:', error.message)
    }
  }

  return <form onSubmit={handleSubmit}>{/* form fields */}</form>
}
```

### Logout Flow

```jsx
function LogoutButton() {
  const { logout } = useAuth()
  const navigate = useNavigate()

  async function handleLogout() {
    try {
      await logout()
      navigate('/login')
    } catch (error) {
      console.error('Logout failed:', error)
    }
  }

  return <button onClick={handleLogout}>Sign out</button>
}
```

### Conditional Rendering Based on Role

```jsx
function TaskActions() {
  const { isAdmin, isMember } = useAuth()

  return (
    <div>
      {isMember && <button>Edit Task</button>}
      {isAdmin && <button>Delete Task</button>}
    </div>
  )
}
```

### Accessing User Information

```jsx
function UserProfile() {
  const { user } = useAuth()

  return (
    <div>
      <h2>{user.name}</h2>
      <p>{user.email}</p>
      <span>Role: {user.role}</span>
    </div>
  )
}
```

## API Functions

### Authentication (`authApi`)

```javascript
import { authApi } from '../api/auth'

// Register
await authApi.register({ name, email, password, role })

// Login
await authApi.login(email, password)

// Logout
await authApi.logout()

// Get current user
await authApi.getCurrentUser()

// Update profile
await authApi.updateProfile({ name })

// Change password
await authApi.changePassword(currentPassword, newPassword)
```

### User Management (`userApi`) - Admin Only

```javascript
import { userApi } from '../api/auth'

// Get all users
await userApi.getAll()

// Get user by ID
await userApi.getById(id)

// Create user
await userApi.create({ name, email, password, role })

// Update user
await userApi.update(id, { name, role, email })

// Delete user
await userApi.delete(id)
```

## Error Handling

The API client throws `ApiError` with status code and message:

```javascript
import { ApiError } from '../api/client'

try {
  await authApi.login(email, password)
} catch (error) {
  if (error instanceof ApiError) {
    if (error.status === 401) {
      console.error('Invalid credentials')
    } else if (error.status === 500) {
      console.error('Server error')
    }
    console.error('Error:', error.message)
  }
}
```

## Session Persistence

Authentication is automatically restored on page load:

1. Component mounts
2. `AuthProvider` checks for existing session via `/api/auth/me`
3. If valid token exists, user is automatically logged in
4. If token is invalid/expired, user remains logged out

## UI Components

### Login Page

- Email and password inputs
- Form validation
- Error display
- Link to registration
- Automatic redirect on success

### Register Page

- Name, email, password, and confirm password inputs
- Password strength validation
- Password match validation
- Error display
- Link to login
- Automatic redirect on success

### Navbar

- User avatar with initials
- User name and role badge
- Dropdown menu with:
  - User email
  - Settings link
  - Sign out button

### Protected Route

- Loading spinner while checking auth
- Automatic redirect to `/login` if not authenticated
- Access denied message for insufficient permissions
- Role-based access control

## Styling

All components use Tailwind CSS classes with:
- Indigo color scheme for primary actions
- Responsive design
- Hover and focus states
- Loading states
- Error states

## Security Best Practices

✅ HttpOnly cookies prevent XSS attacks
✅ Credentials sent with every request
✅ Automatic session expiration (7 days)
✅ CORS configured to allow credentials
✅ No tokens stored in localStorage/sessionStorage
✅ Password validation on client and server
✅ Error messages don't leak sensitive information

## Testing

### Manual Testing

1. **Registration**:
   - Navigate to `/register`
   - Fill in name, email, password
   - Submit form
   - Should redirect to `/tasks`

2. **Login**:
   - Navigate to `/login`
   - Enter credentials
   - Submit form
   - Should redirect to `/tasks`

3. **Protected Routes**:
   - Try accessing `/tasks` without login
   - Should redirect to `/login`

4. **Logout**:
   - Click user avatar
   - Click "Sign out"
   - Should redirect to `/login`
   - Try accessing protected routes
   - Should redirect to `/login`

5. **Session Persistence**:
   - Login
   - Refresh page
   - Should remain logged in
   - Close and reopen browser
   - Should remain logged in (within 7 days)

6. **Role-Based Access**:
   - Login as viewer
   - Try to create/edit tasks (should fail)
   - Login as member
   - Should be able to create/edit tasks
   - Login as admin
   - Should be able to delete tasks and manage users

## Environment Variables

Frontend `.env`:

```env
VITE_API_BASE_URL=http://localhost:5000
```

## Troubleshooting

### "Authentication required" on every request

**Problem**: Cookies not being sent
**Solution**: Ensure `withCredentials: true` or `credentials: 'include'` is set in API client

### CORS error with credentials

**Problem**: Backend CORS not configured for credentials
**Solution**: Backend must have:
```javascript
cors({
  origin: 'http://localhost:5173',
  credentials: true
})
```

### Session not persisting

**Problem**: Cookie not being saved
**Solution**: 
- Check backend sends `Set-Cookie` header
- Check cookie domain matches
- Ensure HTTPS in production (or HTTP in development)

### User not updated after profile change

**Problem**: Context state not refreshed
**Solution**: Call `checkAuth()` or update state manually after API calls

## Future Enhancements

Consider adding:
- [ ] Remember me functionality
- [ ] Password reset via email
- [ ] Email verification
- [ ] Two-factor authentication
- [ ] Social login (Google, GitHub, etc.)
- [ ] Session timeout warning
- [ ] Refresh token mechanism
- [ ] Multi-device session management
- [ ] Security event logging
