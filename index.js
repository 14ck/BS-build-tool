#!/usr/bin/env node
'use strict';

// bs-build: turns a built single-page UI (dist/) into the files for the root of a BrightSign
// player's SD card (bs-dist/): index.html and its assets, config.json and autorun.brs.
// Settings live in package.json under "bsBuild"; see docs/configuration.md.

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { Fail } = require('./lib/fail');
const { defaultBlock, resolveSettings, playerConfig, LOCAL_FILE } = require('./lib/config');
const { renderAutorun } = require('./lib/autorun');
const { inProject, prepareOutDir, listFiles, gitIgnored, formatSize } = require('./lib/files');

const VERSION = require('./package.json').version;
const GENERATED = new Set(['config.json', 'autorun.brs']);

const HELP = `bs-build-tool ${VERSION}

Usage: bs-build [--skip-build]

Runs bsBuild.buildCommand, then writes <outDir>/ (default bs-dist/) with index.html and the
other files from <distDir>/, a config.json and an autorun.brs. Copy the contents of that folder
to the root of the player's SD card.

Options:
  -s, --skip-build   Don't run bsBuild.buildCommand; use what's in <distDir>/ now
  -h, --help         Show this help
  -v, --version      Show the version

Settings: "bsBuild" in package.json. Secrets such as the access key: ${LOCAL_FILE}.
Docs: https://github.com/14ck/BS-build-tool/tree/main/docs`;

function parseArgs(argv) {
  const opts = { skipBuild: false, help: false, version: false };
  for (const a of argv) {
    if (a === '-s' || a === '--skip-build') opts.skipBuild = true;
    else if (a === '-h' || a === '--help') opts.help = true;
    else if (a === '-v' || a === '--version') opts.version = true;
    else throw new Fail(`Unknown option ${a}. Run bs-build --help.`);
  }
  return opts;
}

function readPkg(root) {
  const file = path.join(root, 'package.json');
  if (!fs.existsSync(file)) throw new Fail('No package.json here. Run bs-build from the project folder.');
  const text = fs.readFileSync(file, 'utf8');
  try {
    return { file, text, pkg: JSON.parse(text) };
  } catch (err) {
    throw new Fail(`package.json isn't valid JSON: ${err.message}`);
  }
}

// Rewrites package.json with its own indentation, so the diff is just the added lines.
function writePkg({ file, text }, pkg) {
  const indent = (text.match(/^([ \t]+)"/m) || [null, '  '])[1];
  fs.writeFileSync(file, `${JSON.stringify(pkg, null, indent)}${text.endsWith('\n') ? '\n' : ''}`);
}

// First run: add the bsBuild block (and a bs-build script), then stop so coreIp gets filled in.
function init(root, read) {
  const pkg = read.pkg;
  const block = defaultBlock(root, pkg);
  const legacy = pkg.config && typeof pkg.config === 'object' && 'newfile' in pkg.config;
  if (legacy && typeof pkg.config.buildCommand === 'string' && pkg.config.buildCommand.trim()) {
    block.buildCommand = pkg.config.buildCommand;
  }
  pkg.bsBuild = block;
  pkg.scripts = pkg.scripts || {};
  const addedScript = !pkg.scripts['bs-build'];
  if (addedScript) pkg.scripts['bs-build'] = 'bs-build';
  writePkg(read, pkg);

  const lines = ['Added a "bsBuild" block to package.json' + (addedScript ? ' and a "bs-build" script.' : '.')];
  if (legacy) {
    lines.push(
      '',
      'This project was set up for bs-build-tool 1.x ("config.newfile"). 2.0 no longer swaps a',
      'pool file into a BrightAuthor presentation: it writes the files for the root of the SD card.',
      'To keep the 1.x behaviour, install bs-build-tool@^1 instead. Otherwise, remove "filename",',
      '"newfile" and "buildCommand" from "config" in package.json.',
      'See docs/migrating-from-1.x.md.'
    );
  }
  lines.push(
    '',
    'Next:',
    '  1. In package.json "bsBuild": set config.coreIp (and redundantCoreIp, secure) for the site,',
    '     check buildCommand, and output (the player\'s screen resolution).',
    `  2. Put the access key, if the Core needs one, in ${LOCAL_FILE}: { "apiKey": "…" }`,
    `     and add ${LOCAL_FILE} and ${block.outDir}/ to .gitignore.`,
    '  3. Run bs-build again.'
  );
  console.log(lines.join('\n'));
  return 1;
}

function build(command) {
  console.log(`\n== Build: ${command}`);
  const r = spawnSync(command, {
    shell: true,
    stdio: 'inherit',
    env: { ...process.env, BS_BUILD_ACTIVE: '1' },
  });
  if (r.error) throw new Fail(`Couldn't run the build command: ${r.error.message}`);
  if (r.status !== 0) throw new Fail(`The build command failed (exit code ${r.status}). Nothing was written.`);
}

function run(argv) {
  const opts = parseArgs(argv);
  if (opts.help) { console.log(HELP); return 0; }
  if (opts.version) { console.log(VERSION); return 0; }

  const root = process.cwd();
  const read = readPkg(root);
  if (!read.pkg.bsBuild) return init(root, read);
  if (process.env.BS_BUILD_ACTIVE) {
    throw new Fail('bsBuild.buildCommand runs bs-build again. Point it at the project\'s build only.');
  }

  const { settings, warnings } = resolveSettings(read.pkg.bsBuild);
  const { config, localFile, keyInPackageJson } = playerConfig(root, settings);
  const distDir = inProject(root, settings.distDir, 'bsBuild.distDir');
  const outDir = inProject(root, settings.outDir, 'bsBuild.outDir');
  const outName = path.relative(root, outDir).split(path.sep).join('/');

  let keyboardDir = null;
  if (settings.virtualKeyboard) {
    keyboardDir = path.resolve(root, settings.virtualKeyboard.source);
    if (!fs.existsSync(path.join(keyboardDir, 'bsvirtualkb.html'))) {
      throw new Fail(
        `bsBuild.virtualKeyboard.source (${settings.virtualKeyboard.source}) has no bsvirtualkb.html.\n` +
        'It must be the unpacked BrightSign keyboard folder: bsvirtualkb.html, bsvirtualkb.json, css/ and js/.\n' +
        'See docs/virtual-keyboard.md.'
      );
    }
  }

  if (opts.skipBuild || !settings.buildCommand.trim()) {
    console.log(opts.skipBuild ? 'Skipping the build (--skip-build).' : 'No bsBuild.buildCommand: using the existing build.');
  } else {
    build(settings.buildCommand);
  }

  const index = path.join(distDir, 'index.html');
  if (!fs.existsSync(index) || fs.statSync(index).size === 0) {
    throw new Fail(`${settings.distDir}/index.html is missing or empty. Build the project first.`);
  }

  prepareOutDir(root, outDir, distDir);

  // The built files, except the two this tool writes and the keyboard folder.
  for (const rel of listFiles(distDir)) {
    if (GENERATED.has(rel)) {
      warnings.push(`${settings.distDir}/${rel} isn't copied: bs-build writes its own ${rel}.`);
      continue;
    }
    if (keyboardDir && rel.startsWith('virtualKeyboard/')) {
      warnings.push(`${settings.distDir}/${rel} isn't copied: the keyboard comes from bsBuild.virtualKeyboard.source.`);
      continue;
    }
    const dest = path.join(outDir, ...rel.split('/'));
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(path.join(distDir, ...rel.split('/')), dest);
  }
  if (keyboardDir) fs.cpSync(keyboardDir, path.join(outDir, 'virtualKeyboard'), { recursive: true });

  fs.writeFileSync(path.join(outDir, 'config.json'), `${JSON.stringify(config, null, 2)}\n`);
  fs.writeFileSync(path.join(outDir, 'autorun.brs'), renderAutorun(settings, VERSION));

  // Checks that never print the key itself.
  const apiKey = typeof config.apiKey === 'string' ? config.apiKey : '';
  if (apiKey && fs.readFileSync(path.join(outDir, 'index.html'), 'utf8').includes(apiKey)) {
    warnings.push('The access key is also compiled into index.html. Build so it comes only from config.json.');
  }
  if (localFile && gitIgnored(root, LOCAL_FILE) === false) {
    warnings.push(`${LOCAL_FILE} isn't in .gitignore. It holds secrets: add it so it's never committed.`);
  }
  if (apiKey && gitIgnored(root, `${outName}/config.json`) === false) {
    warnings.push(`${outName}/ isn't in .gitignore, and its config.json holds the access key. Add ${outName}/ to .gitignore.`);
  }
  if (keyInPackageJson) {
    warnings.push(`The access key is in package.json. Move it to ${LOCAL_FILE}, which stays out of git.`);
  }

  report({ settings, config, outDir, outName, localFile, apiKey, warnings });
  return 0;
}

function report({ settings, config, outDir, outName, localFile, apiKey, warnings }) {
  const files = listFiles(outDir);
  const sizes = files.map((f) => fs.statSync(path.join(outDir, ...f.split('/'))).size);
  const total = sizes.reduce((a, b) => a + b, 0);
  const width = Math.max(...files.map((f) => f.length));
  const scheme = config.secure === false ? 'ws' : 'wss';

  const lines = [`\n== ${outName}/ is ready: ${files.length} files, ${formatSize(total)}`];
  files.forEach((f, i) => lines.push(`  ${f.padEnd(width)}  ${formatSize(sizes[i]).padStart(9)}`));
  lines.push(
    '',
    `Core:         ${scheme}://${config.coreIp}${config.redundantCoreIp ? `, redundant ${scheme}://${config.redundantCoreIp}` : ''}`,
    `Access key:   ${apiKey ? `set in config.json${localFile ? ` (from ${LOCAL_FILE})` : ''}` : 'none'}`,
    `Certificates: ${settings.insecureHttps ? 'any accepted, including the Core\'s self-signed one (insecureHttps)' : 'must be trusted by the player (insecureHttps is off)'}`,
    `Screen:       ${settings.output.width}x${settings.output.height}, page shown after ${settings.startDelayMs / 1000} s`,
    `Keyboard:     ${settings.virtualKeyboard ? `on-screen keyboard from ${settings.virtualKeyboard.source}` : 'none'}`
  );
  if (settings.inspector) lines.push('Inspector:    on, port 2999 (turn it off for production)');
  if (warnings.length) lines.push('', 'Warnings:', ...warnings.map((w) => `  ! ${w}`));
  lines.push(
    '',
    `Next: copy everything inside ${outName}/ (not the folder itself) to the root of a FAT32 or`,
    'exFAT SD card, put it in the player and power-cycle it.'
  );
  console.log(lines.join('\n'));
}

try {
  process.exitCode = run(process.argv.slice(2));
} catch (err) {
  if (err instanceof Fail) {
    console.error(`bs-build: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
