const hb = Array.from({ length: 10 }, (_, i) => 'HB hb-v1 ' + (i + 1) + ' ' + (i + 1) * 500)
export const lessons = [
  {
    id: 11,
    label: '第一盏灯',
    title: '收到计数，灯就一定亮了吗？',
    intro: '找找开机时的那句问候。为什么它只出现一次，下面的数字却一直在变？',
    link: 'ch11#ch11-5',
    variants: [
      ['从头看', ['Hello, ESP32!', 'cycle=1', 'cycle=2', 'cycle=3', 'cycle=4', 'cycle=5']],
      ['晚打开几秒', ['cycle=7', 'cycle=8', 'cycle=9', 'cycle=10']],
      ['中途重启', ['cycle=1', 'cycle=2', 'Hello, ESP32!', 'cycle=1', 'cycle=2', 'cycle=3']],
    ],
  },
  {
    id: 13,
    label: '测距离',
    title: '白卡移远了，读数变了吗？',
    intro: '看 mm= 后面的数。第 13 章只把 50 到 1000 毫米的读数当作候选值，再用直尺核对。',
    link: 'ch13#ch13-4',
    variants: [
      [
        '白卡往返',
        ['READY interval_ms=50', 'OK mm=101', 'OK mm=203', 'OK mm=299', 'OK mm=201', 'OK mm=100'],
      ],
      ['距离超出范围', ['OK mm=200', 'OK mm=601', 'OUT mm=1011']],
      ['传感器超时', ['READY interval_ms=50', 'OK mm=202', 'ERROR timeout or I2C']],
      [
        '300 mm · 混有错误',
        ['OK mm=302', 'ERROR timeout or I2C', 'OK mm=299', 'OUT mm=1370', 'OK mm=301'],
      ],
      ['150 mm · 异常读数', [149, 151, 612, 150, 148].map((n) => 'OK mm=' + n)],
    ],
  },
  {
    id: 18,
    label: '心跳验收',
    title: '平均半秒一条，就算合格吗？',
    intro:
      '每行最后两个数字是序号和板上时间。连续收 10 帧，检查每一段间隔是否都在 475 到 525 毫秒之间。',
    link: 'ch18#ch18-3',
    variants: [
      ['正常心跳', hb],
      ['漏掉一帧', hb.filter((_, i) => i !== 3)],
      ['平均数的陷阱', hb.map((v, i) => (i === 1 ? 'HB hb-v1 2 940' : v))],
    ],
  },
]
export function inspect(id, rows, offset = 0) {
  const clean = rows.map((r) => r.trim()).filter(Boolean)
  const result = (value, heading, tip, warn = false) => ({ value, heading, tip, warn })
  if (!clean.length)
    return result('—', '还没收到完整的一行', '收到一行以换行符结尾的消息后，再来看看这里。')
  if (id === 11) {
    const n = clean
      .map((r) => /^cycle=(\d{1,10})$/.exec(r))
      .filter(Boolean)
      .map((m) => Number(m[1]))
    if (!n.length)
      return result(
        '—',
        clean.includes('Hello, ESP32!') ? '收到开机问候' : '等一行 cycle=',
        '问候通常在 setup() 里出现一次。再看看 loop() 有没有报数。',
      )
    const latest = 'cycle=' + n.at(-1)
    const restarted = clean
      .slice(clean.findIndex((r) => r.startsWith('cycle=')) + 1)
      .includes('Hello, ESP32!')
    if (restarted || n.some((v, i) => i && v <= n[i - 1]))
      return result(
        latest,
        '计数中断了',
        '检查前后有没有重新出现的 Hello。开发板可能重启了，单凭这几行还不知道原因。',
        true,
      )
    if (n.some((v, i) => i && v !== n[i - 1] + 1))
      return result(latest, '计数有跳号', '保留前后两行再查。缺一行也有可能是电脑没有收到。', true)
    if (!clean.includes('Hello, ESP32!'))
      return result(
        latest,
        '没看到开机问候',
        '打开窗口时，程序可能已经跑了几轮。观察计数能否继续，不必急着重刷。',
      )
    return result(
      latest,
      n.length >= 3 ? '程序正在反复执行' : '再看两行',
      '计数说明程序走到了打印语句。还得亲眼看灯，才能知道它有没有亮。',
    )
  }
  if (id === 13) {
    const recent = clean.filter((line) => !line.startsWith('READY')).slice(-5)
    if (recent.length === 5) {
      const valid = recent
        .map((s) => Number(/^OK mm=(\d+)$/.exec(s)?.[1]))
        .filter((n) => n >= 50 && n <= 1000)
        .sort((a, b) => a - b)
      const n = valid.length
      if (!n)
        return result(
          '—',
          '五次都没得到有效读数',
          '先看错误行。没有有效读数时，中位数要留空。',
          true,
        )
      const mid = (valid[(n - 1) >> 1] + valid[n >> 1]) / 2
      const span = valid[n - 1] - valid[0]
      return result(
        mid + ' mm',
        '最近五行有 ' + n + ' 条有效读数',
        '按大小排好后，中位数是 ' +
          mid +
          ' mm。最大值和最小值相差 ' +
          span +
          ' mm。' +
          (n < 5 ? '保留无效行，逐条看原因。' : '如果白卡没有移动，试着找出偏离最远的那次。'),
        n < 5,
      )
    }
    const a = clean.at(-1),
      m = /^(OK|OUT) mm=(\d{1,6})$/.exec(a)
    if (a.startsWith('ERROR'))
      return result(
        'ERROR',
        '这次没有可靠距离',
        '先停下。断电后核对接线，再回到第 13 章单测传感器。',
        true,
      )
    if (!m)
      return result('—', '在等测距数据', 'READY 只说明初始化结束。下一行要找 OK mm= 或 OUT mm=。')
    const out = m[1] === 'OUT' || +m[2] < 50 || +m[2] > 1000
    return result(
      m[2] + ' mm',
      out ? '超出本章的测量范围' : '这是一次候选读数',
      out
        ? '先把白卡移回 200 毫米再试，超出范围不等于零距离。'
        : '用直尺量一下白卡到传感器的距离。移开再放回，看看前后两次相差多少。',
      out,
    )
  }
  let prev,
    fail = [],
    count = 0
  for (const [i, raw] of rows.entries()) {
    const line = raw.trim()
    if (!line) continue
    const m = /^HB (\S+) ([0-9]{1,10}) ([0-9]{1,10})$/.exec(line)
    if (!m || +m[2] >= 2 ** 32 || +m[3] >= 2 ** 32) {
      fail.push('第 ' + (offset + i + 1) + ' 行格式或范围不符')
      continue
    }
    const n = +m[2],
      ms = +m[3]
    if (m[1] !== 'hb-v1') fail.push('第 ' + (offset + i + 1) + ' 行版本不符')
    if (prev) {
      if ((n - prev.n) >>> 0 !== 1) fail.push('序号 ' + prev.n + ' → ' + n + ' 不连续')
      const dt = (ms - prev.ms) >>> 0
      if (Math.abs(dt - 500) > 25) fail.push(prev.n + ' → ' + n + ' 间隔 ' + dt + ' ms')
    }
    prev = { n, ms }
    count++
  }
  return result(
    count + ' 帧',
    fail.length
      ? '有记录需要复查'
      : count >= 10
        ? '这段记录符合要求'
        : '还差 ' + (10 - count) + ' 帧',
    fail.length
      ? fail.slice(0, 3).join('。') + '。请保留原始日志。'
      : '检查版本、序号和每个时间间隔。模拟数据只用来练习读日志。',
    !!fail.length,
  )
}
