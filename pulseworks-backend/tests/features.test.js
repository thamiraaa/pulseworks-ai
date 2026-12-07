const request = require('supertest')
const cloudinary = require('../src/config/cloudinary')
const app = require('../src/app')

describe('Security Headers, Uploads, and AI Summarizer API', () => {
  async function createAuthenticatedUser(role = 'member') {
    const res = await request(app).post('/api/auth/register').send({
      name: `Test ${role}`,
      email: `${role}-${Date.now()}-${Math.random()}@pulseworks.ai`,
      password: 'Password123!',
      role,
    })
    return res.headers['set-cookie']
  }

  async function createTask(cookies) {
    const res = await request(app).post('/api/tasks').set('Cookie', cookies).send({
      title: 'Audit security and uploads',
      description: 'Verify Helmet headers, Cloudinary HTTPS attachments, and AI rate limits.',
      priority: 'high',
      status: 'todo',
      assignee: 'Security Bot',
      dueDate: '2026-12-31',
    })
    return res.body.data
  }

  it('sets Helmet security headers and responds on /health', async () => {
    const res = await request(app).get('/health')
    expect(res.status).toBe(200)
    expect(res.body.status).toBe('ok')
    expect(res.headers['x-content-type-options']).toBe('nosniff')
  })

  it('enforces auth, image type, 5MB limit, and stores Cloudinary HTTPS URL', async () => {
    const memberCookies = await createAuthenticatedUser('member')
    const task = await createTask(memberCookies)

    // Unauthenticated upload blocked
    const unauthUpload = await request(app).post(`/api/upload/${task._id}`)
    expect(unauthUpload.status).toBe(401)

    // Rejects non-image file
    const textUpload = await request(app)
      .post(`/api/upload/${task._id}`)
      .set('Cookie', memberCookies)
      .attach('attachment', Buffer.from('not an image'), {
        filename: 'notes.txt',
        contentType: 'text/plain',
      })
    expect(textUpload.status).toBe(400)

    // Rejects file exceeding 5MB limit
    const oversizedBuffer = Buffer.alloc(5 * 1024 * 1024 + 10)
    const bigUpload = await request(app)
      .post(`/api/upload/${task._id}`)
      .set('Cookie', memberCookies)
      .attach('attachment', oversizedBuffer, {
        filename: 'huge.png',
        contentType: 'image/png',
      })
    expect(bigUpload.status).toBe(400)
    expect(bigUpload.body.message).toMatch(/5MB/i)

    // Mock Cloudinary upload_stream and destroy
    const uploadSpy = jest
      .spyOn(cloudinary.uploader, 'upload_stream')
      .mockImplementation((options, callback) => {
        const { Writable } = require('stream')
        return new Writable({
          write(chunk, encoding, next) {
            next()
          },
          final(cb) {
            callback(null, {
              secure_url: 'https://res.cloudinary.com/demo/image/upload/v1/pulseworks/test.png',
              public_id: 'pulseworks/attachments/test_img',
            })
            cb()
          },
        })
      })
    const destroySpy = jest
      .spyOn(cloudinary.uploader, 'destroy')
      .mockResolvedValue({ result: 'ok' })

    const validUpload = await request(app)
      .post(`/api/upload/${task._id}`)
      .set('Cookie', memberCookies)
      .attach('attachment', Buffer.from([0x89, 0x50, 0x4e, 0x47]), {
        filename: 'preview.png',
        contentType: 'image/png',
      })

    expect(validUpload.status).toBe(201)
    expect(validUpload.body.data).toHaveLength(1)
    expect(validUpload.body.data[0].url).toMatch(/^https:\/\//)

    const delRes = await request(app)
      .delete(`/api/upload/${task._id}/${encodeURIComponent('pulseworks/attachments/test_img')}`)
      .set('Cookie', memberCookies)
    expect(delRes.status).toBe(200)
    expect(delRes.body.data).toHaveLength(0)

    uploadSpy.mockRestore()
    destroySpy.mockRestore()
  })

  it('generates AI task summary and enforces AI rate limit per user', async () => {
    const memberCookies = await createAuthenticatedUser('member')
    const viewerCookies = await createAuthenticatedUser('viewer')
    const task = await createTask(memberCookies)

    // Viewer cannot trigger AI summary
    const viewerRes = await request(app)
      .post(`/api/ai/summarize/${task._id}`)
      .set('Cookie', viewerCookies)
    expect(viewerRes.status).toBe(403)

    // Member generates summary (uses fallback when OpenAI key is not configured)
    const sumRes = await request(app)
      .post(`/api/ai/summarize/${task._id}`)
      .set('Cookie', memberCookies)
    expect(sumRes.status).toBe(200)
    expect(sumRes.body.data.summary.text).toBeTruthy()

    // Rate limit allows 10 requests per 15 min; 11th request returns 429
    for (let i = 0; i < 9; i += 1) {
      const okRes = await request(app)
        .post(`/api/ai/summarize/${task._id}`)
        .set('Cookie', memberCookies)
      expect(okRes.status).toBe(200)
    }

    const limitedRes = await request(app)
      .post(`/api/ai/summarize/${task._id}`)
      .set('Cookie', memberCookies)
    expect(limitedRes.status).toBe(429)
  })

  it('creates AI chat session and saves messages without Mongoose pre-save next error', async () => {
    const memberCookies = await createAuthenticatedUser('member')

    const createSession = await request(app)
      .post('/api/chat/sessions')
      .set('Cookie', memberCookies)
      .send({})
    expect(createSession.status).toBe(201)
    expect(createSession.body.data._id).toBeDefined()

    const sessionId = createSession.body.data._id
    const sendMsg = await request(app)
      .post(`/api/chat/sessions/${sessionId}/messages`)
      .set('Cookie', memberCookies)
      .send({ message: 'mern?' })
    expect(sendMsg.status).toBe(200)
    expect(sendMsg.body.data.userMessage.content).toBe('mern?')
    expect(sendMsg.body.data.aiMessage.content).toBeTruthy()
  })
})
