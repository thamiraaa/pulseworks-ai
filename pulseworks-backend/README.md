# Pulseworks Backend - Real-time Workspace Application

## Overview

Pulseworks is a comprehensive real-time workspace collaboration platform with:
- Real-time chat and notifications
- Task management system
- Activity tracking
- File uploads
- AI-powered features
- Rate limiting and security

## ✅ Fixed Issues

### Rate Limiter IPv6 Error (RESOLVED)
The `express-rate-limit` package required proper IPv6 handling. The issue has been fixed by:
- Adding `ipKeyGenerator` import from `express-rate-limit`
- Updating all rate limiter middlewares to use proper IPv6 handlers
- Maintaining user-based rate limiting logic

See `FIX_APPLIED.md` for details.

## 🚀 Quick Start

```bash
# Install dependencies
npm install

# Start the server
npm start
```

Server runs on: **http://localhost:5000**

## 📋 Project Structure

```
pulseworks-backend/
├── server.js                    # Main Express server
├── src/
│   ├── middleware/              # Express middlewares
│   │   ├── auth.js             # JWT authentication
│   │   ├── errorHandler.js     # Error handling
│   │   ├── rateLimiter.js      # Rate limiting (FIXED)
│   │   └── upload.js           # File upload handling
│   ├── routes/                 # API routes
│   │   ├── auth.js             # Authentication routes
│   │   ├── tasks.js            # Task management
│   │   ├── users.js            # User management
│   │   ├── upload.js           # File uploads
│   │   ├── ai.js               # AI features
│   │   ├── chat.js             # Chat messaging
│   │   ├── notifications.js    # Notifications
│   │   └── activity.js         # Activity tracking
│   ├── models/                 # MongoDB schemas
│   ├── services/               # Business logic
│   │   ├── aiService.js        # AI integrations
│   │   ├── socketService.js    # WebSocket/Socket.io
│   │   ├── emailService.js     # Email notifications
│   │   └── notificationService.js
│   └── utils/                  # Utilities
│       └── jwt.js              # JWT token management
├── .env                        # Environment variables
├── package.json                # Dependencies
└── package-lock.json           # Lock file
```

## 🔐 Features

### Authentication
- JWT token-based authentication
- HTTP-only cookie storage
- User session management
- Role-based access control

### Real-time Features
- Socket.io for live messaging
- Activity event broadcasting
- Real-time notifications
- Live user presence

### Rate Limiting
- AI endpoint limiting: 10 requests per 15 minutes
- Strict limiter: 20 requests per hour
- General limiter: 100 requests per 15 minutes
- User-based or IP-based tracking

### Task Management
- Create, read, update, delete tasks
- Task status tracking
- Deadline management
- AI-powered summaries and suggestions

### File Management
- File uploads with validation
- Secure storage
- File serving endpoints

### AI Features
- Task summarization (OpenAI integration)
- Task suggestions
- Fallback generation when API unavailable

## 📡 API Endpoints

### Authentication
- `POST /api/auth/register` - Register user
- `POST /api/auth/login` - Login
- `POST /api/auth/logout` - Logout

### Tasks
- `GET /api/tasks` - List tasks
- `POST /api/tasks` - Create task
- `GET /api/tasks/:id` - Get task
- `PUT /api/tasks/:id` - Update task
- `DELETE /api/tasks/:id` - Delete task

### Chat
- `GET /api/chat` - Get chat messages
- `POST /api/chat` - Send message
- `Socket: chat:message` - Real-time chat

### Notifications
- `GET /api/notifications` - List notifications
- `PUT /api/notifications/:id` - Mark as read
- `DELETE /api/notifications/:id` - Delete

### AI
- `POST /api/ai/summarize/:taskId` - Generate task summary
- `POST /api/ai/suggestions/:taskId` - Get task suggestions

### Activity
- `GET /api/activity` - Activity feed
- `POST /api/activity` - Log activity

### Upload
- `POST /api/upload` - Upload file
- `GET /api/upload/:filename` - Download file

## 🗄️ Database

MongoDB is used for data persistence:
- Collections: Users, Tasks, Messages, Notifications, Activities, Files
- Proper indexing for queries
- Validation at schema level

## 🔌 Socket.io Events

### Client → Server
- `chat:message` - Send chat message
- `activity:log` - Log activity event
- `user:typing` - User is typing
- `notification:read` - Mark notification as read

### Server → Client
- `chat:new_message` - Receive message
- `activity:update` - Activity feed update
- `notification:new` - New notification
- `user:online` - User connected
- `user:offline` - User disconnected

## 🛡️ Security Features

✅ Rate limiting on all endpoints  
✅ JWT authentication  
✅ CORS configured  
✅ Helmet security headers  
✅ NoSQL injection sanitization  
✅ Password hashing  
✅ HTTP-only cookies  
✅ Input validation  
✅ Error handling  

## ⚙️ Configuration

Create `.env` file:
```env
# Server
PORT=5000
NODE_ENV=development

# Database
MONGO_URI=mongodb://localhost:27017/pulseworks

# JWT
JWT_SECRET=your-secret-key-here
JWT_EXPIRES_IN=7d

# Client
CLIENT_ORIGIN=http://localhost:5173

# File Upload
UPLOAD_DIR=./uploads
MAX_FILE_SIZE=5242880

# Email
EMAIL_SERVICE=gmail
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-password

# OpenAI (Optional)
OPENAI_API_KEY=your-openai-key
```

## 🧪 Testing

Run tests:
```bash
npm test
```

Health check:
```bash
curl http://localhost:5000/health
```

## 📊 Performance

- Rate limiting prevents abuse
- Caching for frequently accessed data
- Indexed MongoDB queries
- WebSocket for real-time updates
- Request validation and sanitization

## 🚀 Deployment

### Using PM2
```bash
npm install -g pm2
pm2 start server.js --name pulseworks
pm2 save
pm2 startup
```

### Using Docker
```dockerfile
FROM node:18
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
EXPOSE 5000
CMD ["npm", "start"]
```

## 📞 Troubleshooting

### Port Already in Use
```bash
# Kill process on port 5000
lsof -ti :5000 | xargs kill -9

# Or use different port
PORT=5001 npm start
```

### MongoDB Connection Error
- Ensure MongoDB is running
- Check `MONGO_URI` in `.env`
- Verify network connectivity

### Rate Limiter Errors
- Fixed! See `FIX_APPLIED.md` for details
- IPv6 addresses now properly handled

### Socket.io Connection Issues
- Check CORS configuration
- Verify client origin matches `CLIENT_ORIGIN`
- Check browser console for errors

## 🎓 Development

### Adding New Routes
1. Create route file in `src/routes/`
2. Import middleware as needed
3. Register in `server.js`

### Adding New Models
1. Create schema in `src/models/`
2. Create MongoDB model
3. Import in routes/services

### Adding Socket.io Events
1. Update `src/services/socketService.js`
2. Add `socket.on()` listeners
3. Add corresponding `socket.emit()` responses

## 📚 Documentation

- `FIX_APPLIED.md` - Rate limiter fix details
- API documentation in route files
- Socket.io events in socketService.js
- Model schemas in models/ directory

## 🔄 Git Workflow

```bash
# Create feature branch
git checkout -b feature/new-feature

# Make changes and test
npm start

# Commit
git commit -m "feat: add new feature"

# Push
git push origin feature/new-feature
```

## 📝 License

MIT

## 🤝 Support

For issues or questions:
1. Check documentation files
2. Review error messages in console
3. Check `.env` configuration
4. Verify MongoDB connection

## ✨ Next Steps

1. ✅ Backend is running and ready
2. Start the frontend: `npm start` in frontend directory
3. Test real-time features
4. Configure environment variables
5. Deploy to production

---

**Backend Status**: ✅ Running and Ready

Server is currently listening on port 5000 with all features enabled.
