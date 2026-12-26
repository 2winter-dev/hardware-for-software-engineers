// Run the exact browser script with only the web APIs it uses.
const assert = require('node:assert/strict');
const {execFileSync} = require('node:child_process');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const vm = require('node:vm');

const root = join(__dirname, '..');
const read = path => readFileSync(join(root, path), 'utf8');
const scope = {Blob, TextEncoder, Uint8ClampedArray};
vm.runInNewContext(read('template/badge_export.js'), scope);
const {badgeArchive} = scope;
const files = {
  'code.py': read('projects/conference-badge/code.py'),
  'LICENSE.txt': read('LICENSE')
};

function page(blue) {
  const pixels = new Uint8ClampedArray(160 * 128 * 4);
  for (let y = 0; y < 128; y++) {
    for (let x = 0; x < 160; x++) pixels.set([x, y, blue, 255], 4 * (y * 160 + x));
  }
  return pixels;
}

const first = page(180), second = page(240);
assert.throws(() => badgeArchive(first.subarray(4), second, files), /160/);
assert.throws(() => badgeArchive(first, second, {}), /code\.py/);
const archive = badgeArchive(first, second, files);
assert.equal(archive.type, 'application/zip');

// Python decodes the ZIP independently. Check every pixel in both directions.
const verify = `
import io, struct, sys, zipfile
from pathlib import Path

with zipfile.ZipFile(io.BytesIO(sys.stdin.buffer.read())) as archive:
    assert sorted(archive.namelist()) == ['LICENSE.txt', 'code.py', 'name.bmp', 'project.bmp']
    assert all(f.compress_type == zipfile.ZIP_STORED for f in archive.infolist())
    assert archive.testzip() is None
    assert archive.read('code.py') == Path('projects/conference-badge/code.py').read_bytes()
    assert archive.read('LICENSE.txt') == Path('LICENSE').read_bytes()
    for name, blue in [('name.bmp', 180), ('project.bmp', 240)]:
        bmp = archive.read(name)
        assert len(bmp) == 61494
        assert struct.unpack_from('<2sIIIIiiHHII', bmp) == (
            b'BM', 61494, 0, 54, 40, 160, 128, 1, 24, 0, 61440
        )
        for y in range(128):
            start = 54 + (127 - y) * 480
            row = b''.join(bytes((blue, y, x)) for x in range(160))
            assert bmp[start:start + 480] == row, (name, y)
`;

archive.arrayBuffer().then(buffer => {
  execFileSync('python3', ['-B', '-c', verify], {cwd: root, input: Buffer.from(buffer)});
  console.log('PASS badge ZIP, program, license and 40,960 pixels');
}).catch(error => {
  console.error(error);
  process.exitCode = 1;
});
