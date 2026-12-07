const fs = require('fs')
const path = require('path')
const { MongoMemoryServer } = require('mongodb-memory-server')

function findLocalMongodBinary() {
  if (process.env.MONGOMS_SYSTEM_BINARY && fs.existsSync(process.env.MONGOMS_SYSTEM_BINARY)) {
    return process.env.MONGOMS_SYSTEM_BINARY
  }
  const winBase = 'C:\\Program Files\\MongoDB\\Server'
  if (process.platform === 'win32' && fs.existsSync(winBase)) {
    const versions = fs.readdirSync(winBase).sort().reverse()
    for (const version of versions) {
      const candidate = path.join(winBase, version, 'bin', 'mongod.exe')
      if (fs.existsSync(candidate)) {
        return candidate
      }
    }
  }
  return null
}

module.exports = async function globalSetup() {
  const systemBinary = findLocalMongodBinary()
  const mongoServer = await MongoMemoryServer.create(
    systemBinary ? { binary: { systemBinary } } : undefined
  )
  process.env.MONGO_URI_TEST = mongoServer.getUri()
  globalThis.__MONGOD__ = mongoServer
}
