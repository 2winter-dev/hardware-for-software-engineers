"""Read-only check of the deployed book against the local site/ build."""
from concurrent.futures import ThreadPoolExecutor
from subprocess import run

from template import site


def check(task):
    url, expected, status = task
    response = run([
        'curl', '--silent', '--show-error', '--max-time', '25', '--compressed',
        '--retry', '2', '--retry-all-errors', '--write-out', '\n%{http_code} %{redirect_url}', url,
    ], capture_output=True)
    if response.returncode:
        return f'{url} {response.stderr.decode().strip()}'
    body, info = response.stdout.rsplit(b'\n', 1)
    code, redirect = info.decode().split(' ', 1)
    if int(code) != status:
        return f'{url} HTTP {code}, expected {status}'
    if status == 301:
        if redirect != expected:
            return f'{url} redirects to {redirect}, expected {expected}'
    elif body != expected.read_bytes():
        return f'{url} differs from {expected.name}'


def checks():
    base, root = site.ORIGIN, site.OUTPUT
    if not (root / 'index.html').exists():
        raise SystemExit('Generate site/ with python3 release.py first')
    for file in sorted(root.glob('*.html')):
        if file.name == '404.html':
            continue
        target = base + site.path(file.name)
        yield target, file, 200
        yield base + '/' + file.name, target, 301
        if target != base + '/':
            yield target + '/', target, 301

    for path in ['sitemap.xml', 'robots.txt', 'share.png', 'favicon.svg', 'OFL.txt', 'LICENSE.txt']:
        yield base + '/' + path, root / path, 200
    for file in (root / 'assets').iterdir():
        if file.is_file() and not file.name.startswith('.'):
            yield base + '/assets/' + file.name, file, 200
    yield base + '/no-such-chapter', root / '404.html', 404
    for old, new in [('/', '/'), ('/ch9.html?ref=test', '/ch9?ref=test'),
                     ('/ch15', '/ch15'), ('/part-ii/', '/part-ii')]:
        yield base.replace('https:', 'http:') + old, base + new, 301


if __name__ == '__main__':
    tasks = list(checks())
    with ThreadPoolExecutor(5) as pool:
        failures = [msg for msg in pool.map(check, tasks) if msg]
    print(f'{len(tasks) - len(failures)}/{len(tasks)} live checks passed · {site.ORIGIN}')
    if failures:
        raise SystemExit('\n'.join(failures))
