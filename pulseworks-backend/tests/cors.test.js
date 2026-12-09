const { createOriginValidator } = require('../src/config/cors')

describe('CORS origin validation', () => {
  const originalEnvironment = {
    clientOrigin: process.env.CLIENT_ORIGIN,
    nodeEnv: process.env.NODE_ENV,
  }

  afterEach(() => {
    if (originalEnvironment.clientOrigin === undefined) {
      delete process.env.CLIENT_ORIGIN
    } else {
      process.env.CLIENT_ORIGIN = originalEnvironment.clientOrigin
    }

    if (originalEnvironment.nodeEnv === undefined) {
      delete process.env.NODE_ENV
    } else {
      process.env.NODE_ENV = originalEnvironment.nodeEnv
    }
  })

  it('allows only the configured production origins', () => {
    process.env.NODE_ENV = 'production'
    process.env.CLIENT_ORIGIN = 'https://pulseworks.vercel.app, https://app.pulseworks.com'
    const validateOrigin = createOriginValidator()

    const allowedCallback = jest.fn()
    validateOrigin('https://app.pulseworks.com', allowedCallback)
    expect(allowedCallback).toHaveBeenCalledWith(null, true)

    const missingOriginCallback = jest.fn()
    validateOrigin(undefined, missingOriginCallback)
    expect(missingOriginCallback).toHaveBeenCalledWith(null, true)

    const deniedCallback = jest.fn()
    validateOrigin('https://attacker.example', deniedCallback)
    expect(deniedCallback).toHaveBeenCalledWith(null, false)
  })

  it('rejects insecure or missing production origin configuration', () => {
    process.env.NODE_ENV = 'production'
    process.env.CLIENT_ORIGIN = 'http://pulseworks.vercel.app'
    expect(() => createOriginValidator()).toThrow('Invalid CLIENT_ORIGIN')

    delete process.env.CLIENT_ORIGIN
    expect(() => createOriginValidator()).toThrow('CLIENT_ORIGIN must be set in production')
  })
})
