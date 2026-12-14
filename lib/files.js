'use strict';

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { Fail } = require('./fail');
const { GENERATED_MARK } = require('./autorun');

// Absolute path of a project-relative setting, refusing anything outside the project.
function inProject(root, rel, label) {
  const abs = path.resolve(root, rel);
  const fromRoot = path.relative(root, abs);
  if (!fromRoot || fromRoot.startsWith('..') || path.isAbsolute(fromRoot)) {
    throw new Fail(`${label} (${rel}) must be a folder inside the project, not the project itself or outside it.`);
  }
  return abs;
}

const isInside = (child, parent) => {
  const rel = path.relative(parent, child);
  return rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel));
};

// outDir is deleted on every run, so only ever delete a folder this tool made: one that is
// empty or holds an autorun.brs it generated.
function prepareOutDir(root, outDir, distDir) {
  if (isInside(outDir, distDir) || isInside(distDir, outDir)) {
    throw new Fail('bsBuild.outDir and bsBuild.distDir must be separate folders, neither inside the other.');
  }
  for (const name of ['node_modules', 'src', 'public', '.git']) {
    if (isInside(path.join(root, name), outDir)) {
      throw new Fail(`bsBuild.outDir (${path.relative(root, outDir)}) would delete ${name}/. Choose a folder of its own, such as bs-dist.`);
    }
  }
  if (fs.existsSync(outDir)) {
    if (!fs.statSync(outDir).isDirectory()) throw new Fail(`${path.relative(root, outDir)} exists and isn't a folder.`);
    const entries = fs.readdirSync(outDir);
    const autorun = path.join(outDir, 'autorun.brs');
    const ours = fs.existsSync(autorun) && fs.readFileSync(autorun, 'utf8').startsWith(GENERATED_MARK);
    if (entries.length && !ours) {
      throw new Fail(
        `${path.relative(root, outDir)}/ already holds files that bs-build-tool didn't write, and it's emptied on every run.\n` +
        'Move them somewhere else or set bsBuild.outDir to a new folder.'
      );
    }
    fs.rmSync(outDir, { recursive: true, force: true });
  }
  fs.mkdirSync(outDir, { recursive: true });
}

// Every file under dir, as paths relative to it with "/" separators, sorted.
function listFiles(dir) {
  const out = [];
  const walk = (sub) => {
    for (const entry of fs.readdirSync(path.join(dir, sub), { withFileTypes: true })) {
      const rel = sub ? `${sub}/${entry.name}` : entry.name;
      if (entry.isDirectory()) walk(rel);
      else out.push(rel);
    }
  };
  walk('');
  return out.sort();
}

// true: git ignores it; false: git would track it; null: not a git repo / no git.
function gitIgnored(root, rel) {
  const r = spawnSync('git', ['check-ignore', '-q', rel], { cwd: root, stdio: 'ignore' });
  if (r.status === 0) return true;
  if (r.status === 1) return false;
  return null;
}

function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}

module.exports = { inProject, prepareOutDir, listFiles, gitIgnored, formatSize };
