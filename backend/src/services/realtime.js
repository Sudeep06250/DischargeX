const { Server } = require('socket.io')
const { verify } = require('../auth')

let io

function initRealtime(httpServer, origin) {
  io = new Server(httpServer, { cors: { origin } })

  // Bina valid token ke socket connect nahi hoga
  io.use((socket, next) => {
    try {
      socket.user = verify(socket.handshake.auth?.token)
      next()
    } catch {
      next(new Error('unauthorized'))
    }
  })
}

// Data nahi bhejte, sirf "badla hai" signal. Har client apna role-filtered data khud mangta hai.
const emitChange = () => io && io.emit('cases:changed')
const emitBeds = () => io && io.emit('beds:changed')

module.exports = { initRealtime, emitChange, emitBeds }