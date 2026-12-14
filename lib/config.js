'use strict';

// Reads and checks the "bsBuild" block in package.json and the secrets in bs-build.local.json.

const fs = require('fs');
const path = require('path');
const { Fail } = require('./fail');

const LOCAL_FILE = 'bs-build.local.json';

const KEYS = [
  'buildCommand', 'distDir', 'outDir', 'output', 'startDelayMs',
  'virtualKeyboard', 'inspector', 'insecureHttps', 'config',
];

const KEYBOARD_DEFAULTS = { widthPct: 80, heightPct: 65 };

// The block written into package.json on first run. coreIp is left empty on purpose: the tool
// stops until it's filled in.
function defaultBlock(root, pkg) {
  return {
    buildCommand: pkg.scripts && pkg.scripts.build ? `${packageManager(root)} run build` : '',
    distDir: 'dist',
    outDir: 'bs-dist',
    output: { width: 1920, height: 1080 },
    startDelayMs: 10000,
    virtualKeyboard: false,
    inspector: false,
    insecureHttps: true,
    config: { coreIp: '', redundantCoreIp: '', secure: true },
  };
}

function packageManager(root) {
  if (fs.existsSync(path.join(root, 'pnpm-lock.yaml'))) return 'pnpm';
  if (fs.existsSync(path.join(root, 'yarn.lock'))) return 'yarn';
  return 'npm';
}

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const isPosInt = (v) => Number.isInteger(v) && v > 0;

// Fills in defaults and checks every field. Returns { settings, warnings }; throws Fail listing
// every problem at once.
function resolveSettings(block) {
  const errors = [];
  const warnings = [];
  const d = defaultBlock('', {});

  for (const key of Object.keys(block)) {
    if (!KEYS.includes(key)) warnings.push(`bsBuild.${key} isn't a bs-build-tool setting and is ignored (typo?).`);
  }

  const s = { ...d, ...block };
  s.buildCommand = block.buildCommand === undefined ? '' : block.buildCommand;

  if (typeof s.buildCommand !== 'string') errors.push('bsBuild.buildCommand must be a string ("" to skip the build).');
  for (const key of ['distDir', 'outDir']) {
    if (typeof s[key] !== 'string' || !s[key].trim()) errors.push(`bsBuild.${key} must be a folder name.`);
  }
  if (!isObj(s.output) || !isPosInt(s.output.width) || !isPosInt(s.output.height)) {
    errors.push('bsBuild.output must be { "width": <pixels>, "height": <pixels> }, whole numbers above 0.');
  }
  if (!Number.isInteger(s.startDelayMs) || s.startDelayMs < 0) {
    errors.push('bsBuild.startDelayMs must be a whole number of milliseconds, 0 or more.');
  }
  for (const key of ['inspector', 'insecureHttps']) {
    if (typeof s[key] !== 'boolean') errors.push(`bsBuild.${key} must be true or false.`);
  }

  if (s.virtualKeyboard === false || s.virtualKeyboard === undefined || s.virtualKeyboard === null) {
    s.virtualKeyboard = false;
  } else if (!isObj(s.virtualKeyboard)) {
    errors.push('bsBuild.virtualKeyboard must be false, or { "source": "<folder with bsvirtualkb.html>" }.');
  } else {
    const kb = { ...KEYBOARD_DEFAULTS, ...s.virtualKeyboard };
    if (typeof kb.source !== 'string' || !kb.source.trim()) {
      errors.push('bsBuild.virtualKeyboard.source must name the folder that holds bsvirtualkb.html.');
    }
    for (const key of ['widthPct', 'heightPct']) {
      if (!Number.isInteger(kb[key]) || kb[key] < 10 || kb[key] > 100) {
        errors.push(`bsBuild.virtualKeyboard.${key} must be a whole number from 10 to 100.`);
      }
    }
    for (const key of Object.keys(kb)) {
      if (!['source', 'widthPct', 'heightPct'].includes(key)) {
        warnings.push(`bsBuild.virtualKeyboard.${key} isn't a keyboard setting and is ignored (typo?).`);
      }
    }
    s.virtualKeyboard = kb;
  }

  if (!isObj(s.config)) errors.push('bsBuild.config must be an object: it becomes config.json on the player.');

  if (errors.length) throw new Fail(`package.json "bsBuild" has problems:\n  - ${errors.join('\n  - ')}`);
  return { settings: s, warnings };
}

// bsBuild.config with bs-build.local.json merged over it (one level deep).
function playerConfig(root, settings) {
  const file = path.join(root, LOCAL_FILE);
  let local = {};
  if (fs.existsSync(file)) {
    try {
      local = JSON.parse(fs.readFileSync(file, 'utf8'));
    } catch (err) {
      throw new Fail(`${LOCAL_FILE} isn't valid JSON: ${err.message}`);
    }
    if (!isObj(local)) throw new Fail(`${LOCAL_FILE} must hold a JSON object, such as { "apiKey": "…" }.`);
  }
  const config = { ...settings.config, ...local };

  const errors = [];
  if (typeof config.coreIp !== 'string' || !config.coreIp.trim()) {
    errors.push('coreIp is empty: set it to the Core\'s IP address or host name in bsBuild.config.');
  }
  if (config.redundantCoreIp !== undefined && typeof config.redundantCoreIp !== 'string') {
    errors.push('redundantCoreIp must be a string ("" when there is no redundant Core).');
  }
  if (config.secure !== undefined && typeof config.secure !== 'boolean') {
    errors.push('secure must be true (wss://) or false (ws://).');
  }
  if (config.apiKey !== undefined && typeof config.apiKey !== 'string') errors.push('apiKey must be a string.');
  if (errors.length) throw new Fail(`config.json can't be written:\n  - ${errors.join('\n  - ')}`);

  return {
    config,
    localFile: fs.existsSync(file) ? LOCAL_FILE : null,
    keyInPackageJson: typeof settings.config.apiKey === 'string' && settings.config.apiKey !== '' && !('apiKey' in local),
  };
}

module.exports = { defaultBlock, resolveSettings, playerConfig, LOCAL_FILE, KEYBOARD_DEFAULTS };
