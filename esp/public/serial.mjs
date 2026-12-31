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

export class Receiver {
  async open(serial, ready, onLine) {
    if (this.busy) return
    this.busy = true
    this.stopping = false
    let port, reader
    try {
      port = await serial.requestPort()
      if (this.stopping) return
      await port.open({ baudRate: 115200 })
      if (this.stopping) return
      reader = this.reader = port.readable.getReader()
      const decoder = new TextDecoder()
      let tail = ''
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
      this.reader = null
      reader?.releaseLock()
      try {
        if (port?.readable || reader) await port.close()
      } finally {
        this.busy = false
      }
    }
  }
  stop() {
    this.stopping = true
    this.reader?.cancel().catch(() => {})
  }
}
