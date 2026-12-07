const http = require('http')
const request = require('supertest')
const { io: Client } = require('../../pulseworks-ai/node_modules/socket.io-client')
const app = require('../src/app')
const { initializeSocket } = require('../src/services/socketService')
const Notification = require('../src/models/Notification')

describe('Authenticated Socket.io One-to-One Chat & Activity Feed', () => {
  let server
  let baseUrl
  let ioServer

  beforeAll((done) => {
    server = http.createServer(app)
    ioServer = initializeSocket(server)
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address()
      baseUrl = `http://127.0.0.1:${port}`
      done()
    })
  })

  afterAll((done) => {
    if (ioServer) {
      ioServer.close()
    }
    server.close(done)
  })

  async function registerUser(name, email) {
    const res = await request(app).post('/api/auth/register').send({
      name,
      email,
      password: 'Password123!',
      role: 'member',
    })
    return {
      user: res.body.data.user,
      token: res.body.data.token,
      cookies: res.headers['set-cookie'],
    }
  }

  it('rejects unauthenticated socket connections', (done) => {
    const client = Client(baseUrl, { transports: ['websocket'] })
    client.on('connect_error', (err) => {
      expect(err.message).toMatch(/Authentication required/i)
      client.disconnect()
      done()
    })
  })

  it('connects two authenticated users (cookie + token) and delivers 1-to-1 chat messages', async () => {
    const u1 = await registerUser('User One', 'user1@pulseworks.ai')
    const u2 = await registerUser('User Two', 'user2@pulseworks.ai')

    const c1 = Client(baseUrl, {
      auth: { token: u1.token },
      transports: ['websocket'],
    })
    const c2 = Client(baseUrl, {
      extraHeaders: { Cookie: u2.cookies[0].split(';')[0] },
      transports: ['websocket'],
    })

    await Promise.all([
      new Promise((resolve) => c1.on('connect', resolve)),
      new Promise((resolve) => c2.on('connect', resolve)),
    ])

    const receivedOnC2 = new Promise((resolve) => {
      c2.on('chat_message', (msg) => {
        if (msg.text === 'hello from user1') resolve(msg)
      })
    })
    const receivedOnC1 = new Promise((resolve) => {
      c1.on('chat_message', (msg) => {
        if (msg.text === 'hello from user1') resolve(msg)
      })
    })

    c1.emit('chat_message', { recipientId: u2.user._id, text: 'hello from user1' })

    const [msg1, msg2] = await Promise.all([receivedOnC1, receivedOnC2])
    expect(msg1.senderId).toBe(u1.user._id)
    expect(msg2.recipientId).toBe(u2.user._id)
    expect(msg2.text).toBe('hello from user1')

    const notifications = await Notification.find({ recipient: u2.user._id })
    expect(notifications.some((n) => n.type === 'chat_message')).toBe(true)

    c1.disconnect()
    c2.disconnect()
  })
})
