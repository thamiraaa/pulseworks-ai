const os = require('os')
const mongoose = require('mongoose')

beforeAll(async () => {
  process.env.NODE_ENV = 'test'
  process.env.JWT_SECRET = 'test-jwt-secret-key-for-jest-suite-32-chars'

  if (mongoose.connection.readyState === 0) {
    await mongoose.connect(process.env.MONGO_URI_TEST, {
      runtimeAdapters: { os },
    })
  }
}, 60000)

afterEach(async () => {
  if (mongoose.connection.readyState === 1) {
    const { collections } = mongoose.connection
    for (const key of Object.keys(collections)) {
      await collections[key].deleteMany({})
    }
  }
})

afterAll(async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect()
  }
})
