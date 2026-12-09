const request = require('supertest')
const bcrypt = require('bcryptjs')
const app = require('../src/app')
const User = require('../src/models/User')

describe('Authentication & RBAC API', () => {
  const validUser = {
    name: 'Alice Member',
    email: 'alice@pulseworks.ai',
    password: 'Password123!',
  }

  describe('POST /api/auth/register', () => {
    it('registers a new user, sets an HttpOnly cookie, and hides passwordHash', async () => {
      const res = await request(app).post('/api/auth/register').send(validUser)

      expect(res.status).toBe(201)
      expect(res.body.success).toBe(true)
      expect(res.body.data.user.email).toBe(validUser.email)
      expect(res.body.data.user.role).toBe('member')
      expect(res.body.data.user.passwordHash).toBeUndefined()
      expect(res.body.data.token).toBeDefined()

      const cookies = res.headers['set-cookie']
      expect(cookies).toBeDefined()
      expect(cookies.some((c) => c.startsWith('auth_token=') && c.includes('HttpOnly'))).toBe(true)
    })

    it('rejects duplicate email registration with 409', async () => {
      await request(app).post('/api/auth/register').send(validUser)
      const res = await request(app).post('/api/auth/register').send(validUser)

      expect(res.status).toBe(409)
      expect(res.body.success).toBe(false)
    })

    it('rejects invalid email and short password with 400', async () => {
      const badEmail = await request(app)
        .post('/api/auth/register')
        .send({ ...validUser, email: 'not-an-email' })
      expect(badEmail.status).toBe(400)

      const shortPass = await request(app)
        .post('/api/auth/register')
        .send({ ...validUser, password: 'short' })
      expect(shortPass.status).toBe(400)
    })

    it('sets a Secure, cross-site cookie in production', async () => {
      const previousNodeEnv = process.env.NODE_ENV
      process.env.NODE_ENV = 'production'

      try {
        const res = await request(app).post('/api/auth/register').send(validUser)
        const cookie = res.headers['set-cookie'][0]

        expect(cookie).toContain('Secure')
        expect(cookie).toContain('SameSite=None')
      } finally {
        process.env.NODE_ENV = previousNodeEnv
      }
    })
  })

  describe('POST /api/auth/login & /api/auth/me & /api/auth/logout', () => {
    it('logs in with valid credentials and returns current user via HttpOnly cookie', async () => {
      await request(app).post('/api/auth/register').send(validUser)

      const loginRes = await request(app).post('/api/auth/login').send({
        email: validUser.email,
        password: validUser.password,
      })

      expect(loginRes.status).toBe(200)
      expect(loginRes.body.success).toBe(true)
      const cookies = loginRes.headers['set-cookie']
      expect(cookies.some((c) => c.startsWith('auth_token=') && c.includes('HttpOnly'))).toBe(true)

      const meRes = await request(app).get('/api/auth/me').set('Cookie', cookies)
      expect(meRes.status).toBe(200)
      expect(meRes.body.data.email).toBe(validUser.email)
      expect(meRes.body.data.passwordHash).toBeUndefined()

      const logoutRes = await request(app).post('/api/auth/logout').set('Cookie', cookies)
      expect(logoutRes.status).toBe(200)
      expect(logoutRes.headers['set-cookie'][0]).toMatch(/auth_token=;/)
    })

    it('rejects wrong password with 401 and unauthenticated /me with 401', async () => {
      await request(app).post('/api/auth/register').send(validUser)

      const badLogin = await request(app).post('/api/auth/login').send({
        email: validUser.email,
        password: 'WrongPassword1!',
      })
      expect(badLogin.status).toBe(401)

      const unauthMe = await request(app).get('/api/auth/me')
      expect(unauthMe.status).toBe(401)
    })

    it('allows authenticated user to update profile and change password', async () => {
      const regRes = await request(app).post('/api/auth/register').send(validUser)
      const cookies = regRes.headers['set-cookie']

      const updateRes = await request(app)
        .put('/api/auth/me')
        .set('Cookie', cookies)
        .send({ name: 'Alice Updated' })
      expect(updateRes.status).toBe(200)
      expect(updateRes.body.data.name).toBe('Alice Updated')

      const pwRes = await request(app)
        .put('/api/auth/change-password')
        .set('Cookie', cookies)
        .send({ currentPassword: validUser.password, newPassword: 'NewPassword456!' })
      expect(pwRes.status).toBe(200)

      const newLogin = await request(app).post('/api/auth/login').send({
        email: validUser.email,
        password: 'NewPassword456!',
      })
      expect(newLogin.status).toBe(200)
    })
  })

  describe('Admin vs Member RBAC on /api/users', () => {
    it('forbids members from /api/users while allowing admins full user management', async () => {
      const memberReg = await request(app).post('/api/auth/register').send(validUser)
      const memberCookies = memberReg.headers['set-cookie']

      const memberListRes = await request(app).get('/api/users').set('Cookie', memberCookies)
      expect(memberListRes.status).toBe(403)

      const passwordHash = await bcrypt.hash('AdminPass123!', 10)
      await User.create({
        name: 'Root Admin',
        email: 'admin@pulseworks.ai',
        role: 'admin',
        passwordHash,
      })

      const adminLogin = await request(app).post('/api/auth/login').send({
        email: 'admin@pulseworks.ai',
        password: 'AdminPass123!',
      })
      const adminCookies = adminLogin.headers['set-cookie']

      const adminListRes = await request(app).get('/api/users').set('Cookie', adminCookies)
      expect(adminListRes.status).toBe(200)
      expect(adminListRes.body.data.length).toBe(2)

      const createdUserRes = await request(app)
        .post('/api/users')
        .set('Cookie', adminCookies)
        .send({
          name: 'Bob Viewer',
          email: 'bob@pulseworks.ai',
          password: 'ViewerPass123!',
          role: 'viewer',
        })
      expect(createdUserRes.status).toBe(201)
      expect(createdUserRes.body.data.role).toBe('viewer')

      const delRes = await request(app)
        .delete(`/api/users/${createdUserRes.body.data._id}`)
        .set('Cookie', adminCookies)
      expect(delRes.status).toBe(200)
    })
  })
})
