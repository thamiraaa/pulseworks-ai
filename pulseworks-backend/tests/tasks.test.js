const request = require('supertest')
const app = require('../src/app')

describe('Tasks CRUD, Sanitization, and RBAC API', () => {
  async function registerAndGetCookies(userData) {
    const res = await request(app).post('/api/auth/register').send(userData)
    return res.headers['set-cookie']
  }

  const sampleTask = {
    title: 'Implement Jest integration tests',
    description: 'Write full Supertest coverage for auth, RBAC, and task CRUD routes.',
    priority: 'high',
    status: 'in-progress',
    assignee: 'Alice',
    dueDate: '2026-12-31',
  }

  it('blocks unauthenticated requests to /api/tasks with 401', async () => {
    const res = await request(app).get('/api/tasks')
    expect(res.status).toBe(401)
  })

  it('supports full CRUD lifecycle with Admin-only DELETE enforcement', async () => {
    const memberCookies = await registerAndGetCookies({
      name: 'Member User',
      email: 'member@pulseworks.ai',
      password: 'Password123!',
      role: 'member',
    })
    const adminCookies = await registerAndGetCookies({
      name: 'Admin User',
      email: 'admin@pulseworks.ai',
      password: 'Password123!',
      role: 'admin',
    })
    const viewerCookies = await registerAndGetCookies({
      name: 'Viewer User',
      email: 'viewer@pulseworks.ai',
      password: 'Password123!',
      role: 'viewer',
    })

    // Viewer cannot create tasks
    const viewerCreate = await request(app)
      .post('/api/tasks')
      .set('Cookie', viewerCookies)
      .send(sampleTask)
    expect(viewerCreate.status).toBe(403)

    // Member creates a task
    const createRes = await request(app)
      .post('/api/tasks')
      .set('Cookie', memberCookies)
      .send(sampleTask)
    expect(createRes.status).toBe(201)
    expect(createRes.body.data.title).toBe(sampleTask.title)
    expect(createRes.body.data.createdBy).toBeDefined()
    const taskId = createRes.body.data._id

    // List and filter tasks
    const listRes = await request(app)
      .get('/api/tasks?status=in-progress&priority=high')
      .set('Cookie', viewerCookies)
    expect(listRes.status).toBe(200)
    expect(listRes.body.data).toHaveLength(1)

    // Get single task
    const getRes = await request(app).get(`/api/tasks/${taskId}`).set('Cookie', memberCookies)
    expect(getRes.status).toBe(200)
    expect(getRes.body.data._id).toBe(taskId)

    // Invalid task ID returns 400
    const badIdRes = await request(app).get('/api/tasks/not-a-valid-id').set('Cookie', memberCookies)
    expect(badIdRes.status).toBe(400)

    // Member updates task
    const updateRes = await request(app)
      .put(`/api/tasks/${taskId}`)
      .set('Cookie', memberCookies)
      .send({ status: 'done' })
    expect(updateRes.status).toBe(200)
    expect(updateRes.body.data.status).toBe('done')

    // Member cannot delete task (403)
    const memberDelete = await request(app)
      .delete(`/api/tasks/${taskId}`)
      .set('Cookie', memberCookies)
    expect(memberDelete.status).toBe(403)

    // Admin can delete task (200)
    const adminDelete = await request(app)
      .delete(`/api/tasks/${taskId}`)
      .set('Cookie', adminCookies)
    expect(adminDelete.status).toBe(200)

    const afterDelete = await request(app).get(`/api/tasks/${taskId}`).set('Cookie', adminCookies)
    expect(afterDelete.status).toBe(404)
  })

  it('validates task payload and strips NoSQL injection keys', async () => {
    const memberCookies = await registerAndGetCookies({
      name: 'Member User',
      email: 'sanitizer@pulseworks.ai',
      password: 'Password123!',
      role: 'member',
    })

    const invalidTask = await request(app)
      .post('/api/tasks')
      .set('Cookie', memberCookies)
      .send({ title: 'ab', description: 'short', priority: 'urgent' })
    expect(invalidTask.status).toBe(400)

    const injectedCreate = await request(app)
      .post('/api/tasks')
      .set('Cookie', memberCookies)
      .send({
        ...sampleTask,
        $where: 'malicious()',
        'nested.key': 'bad',
        attachments: [{ url: 'http://evil.example/a.png', publicId: 'fake' }],
      })
    expect(injectedCreate.status).toBe(201)
    // Sanitized fields are not persisted on task creation
    expect(injectedCreate.body.data.attachments).toHaveLength(0)

    // NoSQL operator query params are stripped before querying
    const queryInject = await request(app)
      .get('/api/tasks?status[$ne]=done')
      .set('Cookie', memberCookies)
    expect(queryInject.status).toBe(200)
  })
})
