import {ExifMetadata} from '../types/studio';

function readAscii(view: DataView, start: number, length: number): string {
  let out = '';
  for (let i = 0; i < length; i++) {
    const code = view.getUint8(start + i);
    if (code === 0) break;
    out += String.fromCharCode(code);
  }
  return out.trim();
}

function readRational(view: DataView, offset: number, littleEndian: boolean): number {
  const num = view.getUint32(offset, littleEndian);
  const den = view.getUint32(offset + 4, littleEndian);
  return den === 0 ? 0 : num / den;
}

export async function parseExifFromFile(file: File): Promise<ExifMetadata> {
  const baseMeta: ExifMetadata = {
    fileSize: file.size,
    format: file.type ? file.type.replace('image/', '').toUpperCase() : 'JPEG',
  };

  try {
    const slice = file.slice(0, 131072); // first 128 KB contains APP1 EXIF
    const buffer = await slice.arrayBuffer();
    const view = new DataView(buffer);

    if (view.byteLength < 12 || view.getUint16(0, false) !== 0xffd8) {
      return baseMeta;
    }

    let offset = 2;
    while (offset + 4 < view.byteLength) {
      const marker = view.getUint16(offset, false);
      offset += 2;
      if (marker === 0xffe1) {
        // APP1
        if (readAscii(view, offset + 2, 4) !== 'Exif') {
          return baseMeta;
        }
        const tiffStart = offset + 8;
        const littleEndian = view.getUint16(tiffStart, false) === 0x4949;
        const firstIfdOffset = view.getUint32(tiffStart + 4, littleEndian);
        let exifIfdPointer = 0;

        const parseIfd = (ifdStart: number, isExifSub: boolean) => {
          if (ifdStart + 2 >= view.byteLength) return;
          const entries = view.getUint16(ifdStart, littleEndian);
          for (let i = 0; i < entries; i++) {
            const entryOffset = ifdStart + 2 + i * 12;
            if (entryOffset + 12 > view.byteLength) break;
            const tag = view.getUint16(entryOffset, littleEndian);
            const type = view.getUint16(entryOffset + 2, littleEndian);
            const count = view.getUint32(entryOffset + 4, littleEndian);
            const valueOffset = entryOffset + 8;

            const getValueOffset = () => {
              const typeSize = type === 1 || type === 2 ? 1 : type === 3 ? 2 : type === 4 ? 4 : type === 5 ? 8 : 1;
              if (count * typeSize <= 4) return valueOffset;
              return tiffStart + view.getUint32(valueOffset, littleEndian);
            };

            if (!isExifSub) {
              if (tag === 0x010f && type === 2) {
                baseMeta.make = readAscii(view, getValueOffset(), count);
              } else if (tag === 0x0110 && type === 2) {
                baseMeta.model = readAscii(view, getValueOffset(), count);
              } else if (tag === 0x8769) {
                exifIfdPointer = tiffStart + view.getUint32(valueOffset, littleEndian);
              }
            } else {
              if (tag === 0x829a && type === 5) {
                const sec = readRational(view, getValueOffset(), littleEndian);
                if (sec > 0) {
                  baseMeta.exposureTime = sec >= 1 ? `${sec.toFixed(1)}s` : `1/${Math.round(1 / sec)}s`;
                }
              } else if (tag === 0x829d && type === 5) {
                const f = readRational(view, getValueOffset(), littleEndian);
                if (f > 0) baseMeta.aperture = `f/${f.toFixed(1).replace(/\.0$/, '')}`;
              } else if (tag === 0x8827 && type === 3) {
                baseMeta.iso = view.getUint16(valueOffset, littleEndian);
              } else if (tag === 0x920a && type === 5) {
                const fl = readRational(view, getValueOffset(), littleEndian);
                if (fl > 0) baseMeta.focalLength = `${Math.round(fl)}mm`;
              } else if (tag === 0x9003 && type === 2) {
                baseMeta.dateTaken = readAscii(view, getValueOffset(), count);
              } else if (tag === 0xa434 && type === 2) {
                baseMeta.lens = readAscii(view, getValueOffset(), count);
              }
            }
          }
        };

        parseIfd(tiffStart + firstIfdOffset, false);
        if (exifIfdPointer > 0) {
          parseIfd(exifIfdPointer, true);
        }
        return baseMeta;
      } else if ((marker & 0xff00) !== 0xff00) {
        break;
      } else {
        const size = view.getUint16(offset, false);
        offset += size;
      }
    }
  } catch {
    return baseMeta;
  }

  return baseMeta;
}
