"""Publication metadata and static assets for the web edition."""
import html
import json
import re
from hashlib import sha256
from pathlib import Path
from xml.etree import ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
CONFIG = json.loads((ROOT / 'wrangler.jsonc').read_text())
ORIGIN = 'https://' + CONFIG['routes'][0]['pattern']
OUTPUT = ROOT / 'site'
if (ROOT / CONFIG['assets']['directory']) != OUTPUT:
    raise ValueError('The web edition must be built in book/site')
IMAGE = ORIGIN + '/share.png'
LANG = 'zh-CN'
SITEMAPS = 'http://www.sitemaps.org/schemas/sitemap/0.9'


def path(file):
    return '/' if file == 'index.html' else '/' + file.removesuffix('.html')


def web_links(text):
    """Only rewrite reader navigation, never code examples or off-site links."""
    return re.sub(r'(<a\b[^>]*?\bhref=")([a-z0-9-]+\.html)(?=[#?"])',
                  lambda m: m[1] + path(m[2]), text)


def page_info(book, parts, chapters, lab_count):
    name = book['title']
    count = sum(len(p['chapters']) for p in parts)
    intro = (f'写给程序员的零基础硬件教程。用 {count} 章和 {lab_count} 个浏览器互动实验，'
             '从铜线里的电子学起，对照实物照片认元件，跟着 ESP32 示例点亮 LED、搭测距指针，模拟宠物定位和电子围栏告警，动手做电子会牌，再到三维模型里给双足机器人 Microduck 查断线。')
    info = {'index.html': (name, intro + ' 另有 3D 电路实验室和 20 道故障排查练习。', [], max(c["meta"]["updated"] for c in chapters))}
    sections = {
        'I': '从一盏 LED 开始，沿着回路学习电压、电流和电阻。用欧姆定律、RC 充电和带载压降实验，理解分压、储能与电源内阻。',
        'II': '从元件符号读到数字电路，看看引脚电压怎样表示 0 和 1。跟着 UART 波形读一帧数据，再用 ADC 和 PWM 连接传感器与执行器。',
        'III': '从三维面包板和万用表开始，学会检查接线、排查上电故障，在 ESP32 上运行第一段点灯程序，再把调试步骤用到陌生模块上。',
        'IV': '用 ESP32 读取距离并控制舵机，做一个桌面测距指针。观察双阈值如何避免反复切换，再做一个桌面版宠物定位器，和 Agent 一起检查固件，做电子会牌，跟着装配图认识 Microduck 的十五个关节。',
    }
    by_part = {}
    for p in parts:
        file = p['anchor'] + '.html'
        by_part[p['id']] = (file, p['title'])
        info[file] = (p['title'] + ' · 第' + p['cn'] + '部分', sections.get(p['id'], p['intro']), [(file, p['title'])], max(c['meta']['updated'] for c in p['chapters']))
    for ch in chapters:
        m, file = ch['meta'], ch['anchor'] + '.html'
        trail = [by_part[m['part']]] if m.get('part') else []
        label = '第 ' + m['num'] + ' 章' if 'num' in m else '附录 ' + m['letter'] if 'letter' in m else {'lab':'实验室','practice':'练习册'}.get(m.get('kind'), '前言')
        trail.append((file, m['title']))
        info[file] = (m.get('seo_title', m['title']) + ' · ' + label,
                      m.get('description') or m.get('lead') or m['subtitle'], trail, m['updated'])
    return info


def breadcrumbs(trail):
    if not trail:
        return ''
    items = ['<a href="/">全书目录</a>']
    items.extend(f'<a href="{path(f)}">{html.escape(t)}</a>' for f, t in trail[:-1])
    items.append(f'<span aria-current="page">{html.escape(trail[-1][1])}</span>')
    return '<nav class="crumbs" aria-label="当前位置">' + '<i aria-hidden="true">/</i>'.join(items) + '</nav>'


def metadata(book, file, title, desc, trail, updated):
    url = ORIGIN + path(file)
    site_id, book_id = ORIGIN + '/#website', ORIGIN + '/#book'
    graph = [{'@type': 'WebSite', '@id': site_id, 'url': ORIGIN + '/',
              'name': book['imprint_cn'], 'alternateName': book['imprint'], 'inLanguage': LANG}]
    page = {'@type': 'WebPage', '@id': url + '#page', 'url': url, 'name': title,
            'description': desc, 'dateModified': updated, 'inLanguage': LANG, 'isPartOf': {'@id': site_id}, 'image': IMAGE}
    graph.append(page)
    volume = {'@type': 'Book', '@id': book_id, 'name': book['title'], 'url': ORIGIN + '/',
              'alternateName': book['en_title'], 'inLanguage': LANG, 'image': IMAGE,
              'bookFormat': 'https://schema.org/EBook', 'bookEdition': book['edition'],
              'author': {'@type': 'Person', 'name': 'Winter'}, 'creditText': book['authors'] + ' 共同创作。' + book['credit'] + '。',
              'publisher': {'@type': 'Organization', 'name': book['imprint_cn']},
              'license': 'https://creativecommons.org/licenses/by-sa/4.0/'}
    graph.append(volume)
    if not trail:
        page['mainEntity'] = {'@id': book_id}
        volume['description'] = desc
    else:
        crumbs = [('index.html', book['title'])] + trail
        page['breadcrumb'] = {'@type': 'BreadcrumbList', 'itemListElement': [
            {'@type': 'ListItem', 'position': i, 'name': t, 'item': ORIGIN + path(f)}
            for i, (f, t) in enumerate(crumbs, 1)]}
        page['mainEntity'] = {'@type': 'Chapter', '@id': url + '#chapter', 'url': url,
                              'name': trail[-1][1], 'description': desc, 'dateModified': updated, 'inLanguage': LANG,
                              'isPartOf': {'@id': book_id}}
    data = json.dumps({'@context': 'https://schema.org', '@graph': graph},
                      ensure_ascii=False, separators=(',', ':')).replace('<', r'\u003c')
    kind = 'website' if not trail else 'article'
    title, desc = html.escape(title), html.escape(desc)
    return f'''<link rel="canonical" href="{url}">
<link rel="icon" type="image/svg+xml" sizes="any" href="/favicon.svg">
<meta name="robots" content="index,follow,max-image-preview:large">
<meta property="og:locale" content="zh_CN">
<meta property="og:site_name" content="{book['imprint_cn']}">
<meta property="og:type" content="{kind}">
<meta property="og:url" content="{url}">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{desc}">
<meta property="og:image" content="{IMAGE}">
<meta property="og:image:type" content="image/png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="《{book['title']}》封面，木刻比熊犬与电路图">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{title}">
<meta name="twitter:description" content="{desc}">
<meta name="twitter:image" content="{IMAGE}">
<meta name="twitter:image:alt" content="比熊工坊 · {book['title']}">
<script type="application/ld+json">{data}</script>'''


def asset(directory, name, content):
    data = content.encode('utf-8') if isinstance(content, str) else content
    stem, suffix = name.rsplit('.', 1)
    route = f"assets/{stem}.{sha256(data).hexdigest()[:12]}.{suffix}"
    (directory / route).parent.mkdir(exist_ok=True)
    (directory / route).write_bytes(data)
    return '/' + route


def write_support(directory, files, dates):
    root = ET.Element('urlset', xmlns=SITEMAPS)
    for file in files:
        el = ET.SubElement(root, 'url')
        ET.SubElement(el, 'loc').text = ORIGIN + path(file)
        ET.SubElement(el, 'lastmod').text = dates[file]
    ET.indent(root)
    ET.ElementTree(root).write(directory / 'sitemap.xml', encoding='utf-8', xml_declaration=True)
    (directory / 'robots.txt').write_text(f'User-agent: *\nAllow: /\n\nSitemap: {ORIGIN}/sitemap.xml\n')
    redirects = [f'/{f} {path(f)} 301\n' for f in files]
    redirects.extend(f'{path(f)}/ {path(f)} 301\n' for f in files if f != 'index.html')
    (directory / '_redirects').write_text(''.join(redirects))
    (directory / '_headers').write_text("""/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
/assets/*
  Cache-Control: public, max-age=31536000, immutable
/OFL.txt
  X-Robots-Tag: noindex
/LICENSE.txt
  X-Robots-Tag: noindex
""")
    (directory / 'share.png').write_bytes((ROOT / 'assets' / 'share.png').read_bytes())
    icons = (ROOT / 'template' / 'icons.svg').read_text()
    mark = re.search(r'<symbol id="i-mark"[^>]*>(.*?)</symbol>', icons, re.S)[1]
    (directory / 'favicon.svg').write_text(f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="-5 -6 46 46">
<rect x="-5" y="-6" width="46" height="46" rx="9" fill="#204db1"/>
<g stroke="white" color="white" stroke-linejoin="round" fill="none">{mark}</g></svg>''')
    (directory / '404.html').write_text((ROOT / 'template' / '404.html').read_text())
