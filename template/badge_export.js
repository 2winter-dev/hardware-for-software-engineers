/* Keep both pictures and the board program together, including on file://. */
function badgeArchive(namePixels, projectPixels, files) {
  'use strict';
  const encoder = new TextEncoder();

  function bitmap(pixels) {
    const width = 160, height = 128, offset = 54;
    if (!(pixels instanceof Uint8ClampedArray) || pixels.length !== width * height * 4) {
      throw new TypeError('需要一页 160 × 128 的 RGBA 像素。');
    }
    // Each row is 480 bytes, already a multiple of four. No padding needed.
    const image = new Uint8Array(offset + width * height * 3);
    const header = new DataView(image.buffer);
    image.set([0x42, 0x4d]); // BM
    header.setUint32(2, image.length, true);
    header.setUint32(10, offset, true);
    header.setUint32(14, 40, true); // BITMAPINFOHEADER
    header.setInt32(18, width, true);
    header.setInt32(22, height, true);
    header.setUint16(26, 1, true);
    header.setUint16(28, 24, true); // BI_RGB, compression field stays zero
    header.setUint32(34, image.length - offset, true);
    // Canvas writes RGBA from the top. Positive-height BMP stores BGR from the bottom.
    let dest = offset;
    for (let y = height - 1; y >= 0; y--) {
      for (let x = 0; x < width; x++) {
        const src = (y * width + x) * 4;
        image[dest++] = pixels[src + 2];
        image[dest++] = pixels[src + 1];
        image[dest++] = pixels[src];
      }
    }
    return image;
  }

  function crc32(bytes) {
    let crc = 0xffffffff;
    for (const byte of bytes) {
      crc ^= byte;
      for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
    }
    return (crc ^ 0xffffffff) >>> 0;
  }

  // ZIP_STORED. Each directory entry repeats the corresponding local header's
  // version, flags, method, timestamp, CRC, sizes and two string lengths.
  const chunks = [], directory = [];
  let position = 0, directorySize = 0;
  function add(filename, data) {
    const name = encoder.encode(filename);
    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034b50, true);
    local.setUint16(4, 20, true);
    local.setUint16(12, 0x21, true); // 1980-01-01, a deterministic DOS date
    local.setUint32(14, crc32(data), true);
    local.setUint32(18, data.length, true);
    local.setUint32(22, data.length, true);
    local.setUint16(26, name.length, true);
    chunks.push(local, name, data);

    const entry = new DataView(new ArrayBuffer(46));
    entry.setUint32(0, 0x02014b50, true);
    entry.setUint16(4, 20, true);
    new Uint8Array(entry.buffer).set(new Uint8Array(local.buffer, 4), 6);
    entry.setUint32(42, position, true);
    directory.push(entry, name);
    directorySize += entry.byteLength + name.length;
    position += local.byteLength + name.length + data.length;
  }

  add('name.bmp', bitmap(namePixels));
  add('project.bmp', bitmap(projectPixels));
  for (const filename of ['code.py', 'LICENSE.txt']) {
    if (typeof files[filename] !== 'string') throw new TypeError('缺少 ' + filename);
    add(filename, encoder.encode(files[filename]));
  }
  const count = directory.length / 2;
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, count, true);
  end.setUint16(10, count, true);
  end.setUint32(12, directorySize, true);
  end.setUint32(16, position, true);
  return new Blob([...chunks, ...directory, end], {type: 'application/zip'});
}
