async (page) => {
  // playwright-cli run-code "$(cat esp/test-console.js)" after opening the ESP homepage.
  // Uses only fake ports. No hardware or stored user data is accessed.
  const base = new URL(page.url()).origin
  const ctx = await page
    .context()
    .browser()
    .newContext({
      locale: 'zh-CN',
      viewport: { width: 1280, height: 860 },
      reducedMotion: 'reduce',
    })
  await ctx.addInitScript(() => {
    window.testWrites = []
    Object.defineProperty(navigator, 'serial', {
      configurable: true,
      value: {
        requestPort: async () => {
          if (location.pathname.includes('device'))
            throw new DOMException('Cancel', 'NotFoundError')
          return {
            open: async (opt) => {
              window.speed = opt.baudRate
            },
            readable: new ReadableStream({
              start(c) {
                window.feed = (lines) =>
                  c.enqueue(new TextEncoder().encode(lines.join('\n') + '\n'))
                window.drop = () => c.close()
              },
            }),
            writable: new WritableStream({
              write(bytes) {
                window.testWrites.push(new TextDecoder().decode(bytes))
              },
            }),
            close: async () => {
              window.closedPort = true
            },
          }
        },
      },
    })
  })
  const p = await ctx.newPage(),
    failures = []
  p.setDefaultTimeout(4500)
  p.on('pageerror', (e) => failures.push(e.message))
  const assert = (ok, label) => {
    if (!ok) failures.push(label)
  }
  const click = (s) => p.click(s),
    txt = (s) => p.innerText(s),
    fill = (s, v) => p.fill(s, v)
  const opt = (s, v) => p.selectOption(s, v)
  const goto = (path) => p.goto(base + '/' + path)
  const widths = async (label) => {
    for (const width of [320, 375, 744, 861, 1040, 1280]) {
      await p.setViewportSize({ width, height: 860 })
      const extra = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)
      assert(extra <= 1, label + ' overflow ' + width + ' +' + extra)
    }
  }
  try {
    await goto('?tool=sample#13')
    await p.waitForSelector('#takeReading')
    for (let i = 0; i < 3; i++) await click('#takeReading')
    assert(
      (await txt('#readings')).includes('301') && (await txt('#interpretation')).includes('-1 mm'),
      'medians',
    )
    await widths('sample')
    await click('#compareDemo')
    assert(
      (await txt('#roundNote')).includes('小 462 mm') &&
        (await txt('#roundNote')).includes('远了 5 mm'),
      'steady vs accurate',
    )
    await widths('comparison')
    assert((await p.locator('#spanPlot').boundingBox()).width > 200, 'visible comparison chart')
    const loadA = (text) =>
      p.evaluate((value) => {
        const d = new DataTransfer()
        d.items.add(new File([value], 'card.json', { type: 'application/json' }))
        const input = document.querySelector('#roundFileA')
        input.files = d.files
        input.dispatchEvent(new Event('change'))
      }, text)
    const legacy = {
      experiment: '白卡往返',
      units: 'mm',
      groups: [
        {
          ref: 150,
          source: '粘贴',
          lines: ['OK 150', 'OK 151', 'ERROR', 'OUT 1999', 'OK 152'],
          median: 666,
        },
      ],
      partial: null,
    }
    await loadA(JSON.stringify(legacy))
    await p.waitForFunction(() =>
      document.querySelector('#roundMessage').innerText.includes('重算'),
    )
    const snapshot = await txt('#compareTable')
    assert(snapshot.includes('151') && !snapshot.includes('666'), 'ignore derived values')
    await loadA('{}')
    await p.waitForFunction(() =>
      document.querySelector('#roundMessage').innerText.includes('没有改变'),
    )
    assert(
      (await txt('#compareTable')) === snapshot && (await txt('#readings')).includes('301'),
      'invalid file keeps both',
    )
    const [csv] = await Promise.all([p.waitForEvent('download'), click('#compareCsv')])
    assert(csv.suggestedFilename().endsWith('.csv'), 'download table')
    await opt('#dataSource', 'paste')
    const short = 'OK 302\nERROR\nOK 299\nOUT 1370\nOK 301'
    await fill('#batch', short)
    await click('#takeReading')
    assert((await txt('#readings')).includes('301'), 'short sample')
    await click('[data-tool=scan]')
    await opt('#trial', '扫描中断')
    assert((await txt('#diagnosticTitle')).includes('中断'), 'scan')
    await widths('scan')
    await click('[data-tool=pointer]')
    assert((await txt('#diagnosticTitle')).includes('第 5 行应为 IDLE'), 'pointer')
    await widths('pointer')
    await click('[data-mode=paste]')
    await fill('#text', short)
    await click('#parse')
    assert((await txt('#value')) === '301 mm', 'short log')
    await click('[data-id="11"]')
    assert((await p.inputValue('#text')) === short, 'retain text')
    await click('#changeAnalysis')
    assert((await txt('#value')) === '301 mm', 'change to 13')
    const heartbeat = 'HB hb-v1 1 500\nHB hb-v1 2 1000'
    await fill('#text', heartbeat)
    await click('#parse')
    await click('#changeAnalysis')
    assert(
      (await txt('#value')) === '2 帧' && (await p.inputValue('#text')) === heartbeat,
      'change to 18',
    )
    await click('#connect')
    await fill('#baud', '19200')
    await click('#consent')
    await click('#port')
    await p.waitForSelector('#connected')
    assert(await p.evaluate(() => window.speed === 19200), 'speed')
    await click('[data-tool=terminal]')
    await click('#writeLine')
    assert(
      (await txt('#response')).includes('PONG') &&
        (await p.evaluate(() => !window.testWrites.length)),
      'simulation',
    )
    await opt('#target', 'usb')
    assert(await p.isDisabled('#writeLine'), 'default read only')
    await click('#oneLine')
    await fill('#command', 'ECHO 42')
    assert(await p.isDisabled('#writeLine'), 'editing resets permission')
    await click('#oneLine')
    await click('#writeLine')
    await p.waitForFunction(() => window.testWrites.length === 1)
    assert(
      (await p.evaluate(() => window.testWrites[0] === 'ECHO 42\n')) &&
        (await p.isDisabled('#writeLine')),
      'write once',
    )
    await widths('terminal')
    await click('[data-tool=sample]')
    await opt('#dataSource', 'usb')
    await click('#takeReading')
    await p.evaluate(() =>
      window.feed([
        'OK mm=149',
        'OK mm=150',
        'ERROR timeout or I2C',
        'OK mm=152',
        'OUT mm=1250',
        'OK mm=175',
      ]),
    )
    await p.waitForFunction(() => document.querySelector('#total').textContent === '6 行')
    assert(
      (await txt('#readings')).includes('3/5') &&
        (await txt('#readings')).includes('3/5\t150\t0\t3'),
      'collect exactly five',
    )
    await click('#takeReading')
    await p.evaluate(() => {
      window.feed(['OK mm=299'])
      window.drop()
    })
    await p.waitForSelector('#error')
    assert(
      (await txt('#captureState')).includes('没收满') ||
        (await txt('#captureState')).includes('没有收满'),
      'interrupted',
    )
    await click('#copyRoundB')
    assert(
      (await txt('#roundSlots')).includes('1/5') && (await txt('#captureState')).includes('收满'),
      'USB partial copy',
    )
    await click('[data-id="13"]')
    await click('[data-id="11"]')
    assert((await txt('#total')) === '7 行' && (await p.isEnabled('#save')), 'serial retention')
    await click('[data-mode=paste]')
    assert((await p.inputValue('#text')) === heartbeat, 'paste and serial isolated')
    await goto('device.html')
    await p.evaluate(async () => {
      const { default: pkg } = await import('./lessons/ch11.mjs')
      const data = new Uint8Array(pkg.flashSize).fill(255)
      for (const part of pkg.parts)
        data.set(
          Uint8Array.from(atob(part.data), (c) => c.charCodeAt(0)),
          part.address,
        )
      const files = new DataTransfer()
      files.items.add(new File([data], 'example.full-backup.bin'))
      const file = document.getElementById('file')
      file.files = files.files
      file.dispatchEvent(new Event('change'))
    })
    await p.waitForSelector('#checks')
    const sha = await txt('#sha')
    await click('#read')
    await click('#agree')
    await click('#open')
    await p.waitForSelector('#error')
    assert(
      (await txt('#origin')) === '来自文件' &&
        (await txt('#sha')) === sha &&
        (await p.isVisible('#checks')),
      'backup retained on cancel',
    )
  } catch (e) {
    failures.push(e.message.slice(0, 290))
  } finally {
    await ctx.close()
  }
  return { base, failures }
}
