// CSI scanning adapted from ESPConnect v1.1.26, SerialMonitorTab.vue.
// Copyright (c) 2025 The Last Outpost Workshop. See ESPConnect.txt (MIT).
function findCsiSequenceEnd(text, startIndex) {
  for (let index = startIndex; index < text.length; index++) {
    const code = text.charCodeAt(index)
    if (code >= 0x40 && code <= 0x7e) return index
  }
  return -1
}

// Keep the source for downloads. Only use plain text for display and analysis.
export function plain(text) {
  let out = ''
  for (let i = 0; i < text.length; i++) {
    if (text[i] === '\x1b' && text[i + 1] === '[') {
      const end = findCsiSequenceEnd(text, i + 2)
      if (end < 0) break
      i = end
    } else out += text[i]
  }
  return out.replace(/[\x00-\x08\x0b-\x1f\x7f\u202a-\u202e\u2066-\u2069]/g, '')
}

export function validBaud(n) {
  return Number.isInteger(n) && n >= 300 && n <= 2000000
}
export function encodeLine(line, ending) {
  if (!/^[\x20-\x7E]{1,64}$/.test(line) || !line.trim()) throw Error('line')
  if (ending !== 'lf' && ending !== 'crlf') throw Error('ending')
  return new TextEncoder().encode(line + (ending === 'crlf' ? '\r\n' : '\n'))
}

export class Receiver {
  async open(serial, ready, onLine, baudRate = 115200) {
    if (!validBaud(baudRate)) throw Error('baud')
    if (this.busy) return
    this.busy = true
    this.stopping = false
    let port, reader
    try {
      port = await serial.requestPort()
      if (this.stopping) return
      await port.open({ baudRate })
      if (this.stopping) return
      reader = this.reader = port.readable.getReader()
      const decoder = new TextDecoder()
      let tail = ''
      this.port = port
      ready(port.getInfo?.() || {})
      while (!this.stopping) {
        const { done, value } = await reader.read()
        if (done) {
          if (!this.stopping) throw Error('disconnected')
          break
        }
        const parts = (tail + decoder.decode(value, { stream: true })).split('\n')
        tail = parts.pop()
        // A trailing CR can be the first half of a split CRLF. Check the
        // unfinished line only after delivering complete lines in this chunk.
        for (const part of parts) {
          if (this.stopping) break
          const line = part.replace(/\r$/, '')
          if (line.length > 1024) throw Error('long')
          onLine(line)
        }
        if (!this.stopping && tail.replace(/\r$/, '').length > 1024) throw Error('long')
      }
    } finally {
      this.port = null
      this.reader = null
      reader?.releaseLock()
      try {
        if (this.writer) {
          await this.writer.abort().catch(() => {})
          await this.writing?.catch(() => {})
        }
        if (port?.readable || reader) await port.close()
      } finally {
        this.busy = false
      }
    }
  }
  async sendLine(line, ending, consent = false) {
    if (!consent || !this.port?.writable || this.stopping || this.writer) throw Error('not ready')
    const bytes = encodeLine(line, ending)
    const writer = (this.writer = this.port.writable.getWriter())
    try {
      this.writing = writer.write(bytes)
      await this.writing
      return bytes.length
    } finally {
      this.writing = this.writer = null
      writer.releaseLock()
    }
  }
  stop() {
    this.stopping = true
    this.reader?.cancel().catch(() => {})
  }
}
