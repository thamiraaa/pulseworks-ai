# PulseWorks AI

A full-stack SaaS workspace with task tracking, **role-based authentication**, **AI task summarization**, real-time collaboration and document management.

## 🎉 Latest Updates

### ✨ AI Task Auto-Summarizer (New!)
- 🤖 Automatic AI-powered task summaries using GPT-3.5/GPT-4
- ⚡ Rate-limited proxy routes (10 requests per 15 min)
- 📊 Admin statistics dashboard
- 🔄 Fallback mode (works without OpenAI API key)
- 🎯 Smart task suggestions

### 🔐 Authentication & Authorization
- 🔐 Secure user registration and login
- 🍪 HttpOnly JWT cookies (XSS-resistant)
- 👥 Role-Based Access Control (admin, member, viewer)
- 🔒 Protected routes on backend and frontend
- 👤 User profile management

## 📚 Documentation

### Quick Links
- **[AI Quick Start](AI_QUICK_START.md)** - Setup AI summarization in 5 minutes
- **[AI Feature Documentation](AI_FEATURE_README.md)** - Complete AI feature guide
- **[Auth Quick Start](QUICK_START_AUTH.md)** - Get authentication running
- **[Implementation Summary](IMPLEMENTATION_SUMMARY.md)** - Complete overview
- **[Backend Auth Documentation](pulseworks-backend/AUTH_README.md)** - API reference
- **[Frontend Integration Guide](pulseworks-ai/AUTH_INTEGRATION.md)** - React implementation

## Structure

```
pulseworks-ai/       # React frontend (Vite + JS)
  ├── src/
  │   ├── api/
  │   │   ├── client.js       # API client with credentials
  │   │   ├── auth.js         # Auth API functions
  │   │   └── ai.js           # AI API functions ⚡ NEW
  │   ├── contexts/
  │   │   └── AuthContext.jsx # Auth state management
  │   ├── components/
  │   │   ├── ProtectedRoute.jsx   # Route protection
  │   │   ├── Navbar.jsx           # User menu & logout
  │   │   ├── AISummaryButton.jsx  # AI summary UI ⚡ NEW
  │   │   └── AIStatsPanel.jsx     # Admin stats ⚡ NEW
  │   └── pages/
  │       ├── LoginPage.jsx   # Login form
  │       └── RegisterPage.jsx # Registration form
  
pulseworks-backend/  # Express backend (Node.js + MongoDB)
  ├── src/
  │   ├── routes/
  │   │   ├── auth.js         # Auth endpoints
  │   │   ├── users.js        # User management
  │   │   ├── tasks.js        # Task routes
  │   │   └── ai.js           # AI endpoints ⚡ NEW
  │   ├── services/
  │   │   └── aiService.js    # OpenAI integration ⚡ NEW
  │   ├── middleware/
  │   │   ├── auth.js         # Auth & authorization
  │   │   └── rateLimiter.js  # Rate limiting ⚡ NEW
  │   └── models/
  │       ├── User.js         # User model with roles
  │       └── Task.js         # Task model + AI summary ⚡ NEW
```

## Getting Started

### Prerequisites
- Node.js (v16+)
- MongoDB (running locally or remote)
- npm or yarn

### 1. Backend Setup

```bash
cd pulseworks-backend

# Install dependencies
npm install

# Configure environment
cp .env.example .env

# Edit .env and set:
# - MONGO_URI (your MongoDB connection)
# - JWT_SECRET (strong random string, min 32 chars)
# - CLIENT_ORIGIN (frontend URL, default: http://localhost:5173)

# Start development server
npm run dev
```

Expected output:
```
MongoDB connected
Server running on port 5000
```

### 2. Frontend Setup

```bash
cd pulseworks-ai

# Install dependencies
npm install

# Start development server
npm run dev
```

Expected output:
```
VITE ready in XXX ms
Local: http://localhost:5173/
```

### 3. Create Your First User

Open http://localhost:5173 in your browser. You'll be redirected to the login page.

1. Click "create a new account"
2. Fill in your details
3. Click "Create account"
4. You'll be automatically logged in!

**To create an admin user**, update the role in MongoDB:
```bash
mongosh pulseworks
db.users.updateOne(
  { email: "your-email@example.com" },
  { $set: { role: "admin" } }
)
```

## 🔐 Authentication System

### API Endpoints

**Public:**
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login

**Protected:**
- `GET /api/auth/me` - Get current user
- `POST /api/auth/logout` - Logout
- `PUT /api/auth/me` - Update profile
- `PUT /api/auth/change-password` - Change password

**Admin Only:**
- `GET /api/users` - List all users
- `POST /api/users` - Create user
- `PUT /api/users/:id` - Update user
- `DELETE /api/users/:id` - Delete user

### Role Permissions

| Feature | Admin | Member | Viewer |
|---------|-------|--------|--------|
| View Tasks | ✅ | ✅ | ✅ |
| Create Tasks | ✅ | ✅ | ❌ |
| Edit Tasks | ✅ | ✅ | ❌ |
| Delete Tasks | ✅ | ❌ | ❌ |
| Manage Users | ✅ | ❌ | ❌ |

## 🧪 Testing

See **[QUICK_START_AUTH.md](QUICK_START_AUTH.md)** for complete testing guide.

**Quick test with cURL:**
```bash
# Register
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Test User","email":"test@example.com","password":"password123"}' \
  -c cookies.txt

# Get current user
curl -X GET http://localhost:5000/api/auth/me -b cookies.txt
```

## 🔒 Security Features

- ✅ Password hashing with bcrypt (10 rounds)
- ✅ HttpOnly cookies (not accessible via JavaScript)
- ✅ Secure cookies in production (HTTPS only)
- ✅ SameSite=Strict (CSRF protection)
- ✅ JWT expiration (7 days)
- ✅ Email validation
- ✅ NoSQL injection prevention
- ✅ Role-based authorization
- ✅ Session persistence

## 🚀 Deployment

Before deploying to production:

1. Generate a strong `JWT_SECRET` (32+ characters)
2. Set `NODE_ENV=production`
3. Enable HTTPS
4. Update `CLIENT_ORIGIN` to your production frontend URL
5. Enable MongoDB authentication
6. Add rate limiting to prevent brute force attacks

See **[IMPLEMENTATION_SUMMARY.md](IMPLEMENTATION_SUMMARY.md)** for complete deployment checklist.

## 📖 API Documentation

For complete API documentation including:
- Request/response examples
- Error codes
- Security details
- Integration examples

See: **[pulseworks-backend/AUTH_README.md](pulseworks-backend/AUTH_README.md)**

## 🎨 Frontend Integration

For React integration details including:
- Using `useAuth()` hook
- Protected routes
- Role-based UI rendering
- API client configuration

See: **[pulseworks-ai/AUTH_INTEGRATION.md](pulseworks-ai/AUTH_INTEGRATION.md)**

## 🐛 Troubleshooting

### Common Issues

**"Authentication required" on every request**
- Ensure API client has `credentials: 'include'`
- Check cookies in browser DevTools

**CORS errors**
- Verify `CLIENT_ORIGIN` matches frontend URL exactly
- Ensure backend CORS config has `credentials: true`

**MongoDB connection failed**
- Check MongoDB is running
- Verify `MONGO_URI` in `.env`

For more troubleshooting, see the Quick Start Guide.

## 📝 Environment Variables

### Backend (`.env`)
```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb://localhost:27017/pulseworks
CLIENT_ORIGIN=http://localhost:5173
JWT_SECRET=<your-strong-secret-here-min-32-chars>

# AI Features (Optional - works without it)
OPENAI_API_KEY=sk-your-key-here
OPENAI_MODEL=gpt-3.5-turbo
```

### Frontend (`.env`)
```env
VITE_API_BASE_URL=http://localhost:5000
```

## 🤝 Contributing

1. Create a new branch for your feature
2. Make your changes
3. Test thoroughly (including authentication)
4. Submit a pull request

## 📄 License

MIT

## 🎯 Next Steps

### Authentication
- [ ] Add email verification
- [ ] Implement password reset
- [ ] Add two-factor authentication
- [ ] OAuth integration (Google, GitHub)

### AI Features
- [ ] Get OpenAI API key for real AI summaries
- [ ] Customize AI prompts for your workflow
- [ ] Add task categorization
- [ ] Implement smart task recommendations

### General
- [ ] Rate limiting on login attempts
- [ ] Audit logging
- [ ] Session management UI

---

**Built with ❤️ using React, Express, MongoDB, and JWT**
