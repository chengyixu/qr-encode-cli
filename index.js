#!/usr/bin/env node
const QRCode = require('qrcode');

function renderAscii(data) {
  return QRCode.create(data, { errorCorrectionLevel: 'M' });
}

function toAscii(matrix) {
  const size = matrix.modules.length;
  let out = '';
  const block = '\u2588';
  const empty = '\u00a0';
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      out += matrix.modules[y][x] ? block : empty;
      out += matrix.modules[y][x] ? block : empty;
    }
    out += '\n';
  }
  return out;
}

async function main() {
  const args = process.argv.slice(2);
  let data = '';
  let outputFile = '';
  let format = 'ascii';
  let scale = 1;
  let dark = '\x1b[90m#\x1b[0m';
  let light = '\x1b[90m.\x1b[0m';
  let errorCorrection = 'M';

  for (let i = 0; i < args.length; i++) {
    if (args[i] === '-o' || args[i] === '--output') {
      outputFile = args[++i];
    } else if (args[i] === '-f' || args[i] === '--format') {
      format = args[++i] || 'png';
    } else if (args[i] === '-s' || args[i] === '--scale') {
      scale = parseInt(args[++i]) || 1;
    } else if (args[i] === '--dark') {
      dark = args[++i] || '#';
    } else if (args[i] === '--light') {
      light = args[++i] || '.';
    } else if (args[i] === '-e' || args[args[i] === '--error-correction']) {
      errorCorrection = (args[++i] || 'M').toUpperCase()[0];
    } else if (!args[i].startsWith('-')) {
      data = args[i];
    }
  }

  if (!data) {
    console.log(`qr-encode - Generate QR codes from CLI
Usage: qr-encode [options] <data>
Options:
  -o, --output FILE       Save to file (png, svg, eps, term)
  -f, --format FORMAT     Output format: png, svg, eps, utf8, term (default: utf8)
  -s, --scale N           Pixel scale for PNG output (default: 4)
  -e, --error-correction  Error correction level: L, M, Q, H (default: M)
Examples:
  qr-encode "Hello World"
  qr-encode -o qr.png "https://github.com"
  qr-encode -f svg "https://example.com"
  echo "secret123" | qr-encode`);
    return;
  }

  // If piped, read from stdin
  if (!process.stdin.isTTY) {
    let input = '';
    process.stdin.on('data', chunk => input += chunk);
    process.stdin.on('end', async () => {
      if (input.trim()) data = input.trim();
      await generate();
    });
  } else {
    await generate();
  }

  async function generate() {
    const opts = { errorCorrectionLevel: errorCorrection };
    if (format === 'png' || format === 'term') opts.scale = scale || 4;

    if (outputFile) {
      const ext = outputFile.split('.').pop().toLowerCase();
      const outFormat = ext === 'svg' ? 'svg' : ext === 'eps' ? 'eps' : 'png';
      if (outFormat === 'png') {
        await QRCode.toFile(outputFile, data, opts);
      } else if (outFormat === 'svg') {
        const svg = await QRCode.toString(data, { ...opts, type: 'svg' });
        require('fs').writeFileSync(outputFile, svg);
      } else if (outFormat === 'eps') {
        const eps = await QRCode.toString(data, { ...opts, type: 'eps' });
        require('fs').writeFileSync(outputFile, eps);
      }
      console.log(`Saved to ${outputFile}`);
    } else if (format === 'utf8' || format === 'term') {
      const matrix = renderAscii(data);
      console.log(toAscii(matrix));
    } else {
      const str = await QRCode.toString(data, { ...opts, type: 'terminal' });
      console.log(str);
    }
  }
}

main().catch(console.error);
