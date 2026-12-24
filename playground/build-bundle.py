#!/usr/bin/env python3
"""Build the installable plugin and a self-contained Playground Blueprint."""

import io
import json
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / 'dist'
SLUG = 'wp-experiences'
PLUGIN = DIST / f'{SLUG}.zip'
BUNDLE = DIST / 'playground.zip'
BLUEPRINT = ROOT / 'playground' / 'blueprint.json'


def build():
    # Explicit runtime allowlist: no development tests, source research,
    # Git metadata, environment files or dependency caches.
    files = [ROOT / 'experiences.php']
    for directory in ('includes', 'build'):
        files.extend(p for p in (ROOT / directory).rglob('*') if p.is_file())
    required = {
        'experiences.php',
        'includes/admin.php',
        'includes/drafts.php',
        'includes/storage.php',
        'includes/releases.php',
        'includes/blocks.php',
        'includes/blocks/experience/block.json',
        'includes/examples/discount-calculator.json',
        'build/index.js',
        'build/index.asset.php',
        'build/block-editor.js',
        'build/block-editor.asset.php',
        'build/view.js',
        'build/view.asset.php',
    }
    relative = {p.relative_to(ROOT).as_posix() for p in files}
    if not required <= relative:
        raise SystemExit(f'Missing runtime files: {sorted(required - relative)}')
    if any(p.is_symlink() for p in files):
        raise SystemExit('Runtime package must not contain symlinks.')

    blueprint = json.loads(BLUEPRINT.read_text(encoding='utf-8'))
    install = next(step for step in blueprint['steps'] if step['step'] == 'installPlugin')
    if install['pluginData'] != {'resource': 'bundled', 'path': f'/{PLUGIN.name}'}:
        raise SystemExit('Blueprint must install the packaged plugin.')

    DIST.mkdir(exist_ok=True)
    with ZipFile(PLUGIN, 'w', ZIP_DEFLATED) as archive:
        for path in sorted(files):
            archive.write(path, f'{SLUG}/{path.relative_to(ROOT).as_posix()}')
    with ZipFile(BUNDLE, 'w', ZIP_DEFLATED) as archive:
        archive.write(BLUEPRINT, 'blueprint.json')
        archive.write(PLUGIN, PLUGIN.name)

    # Validate the final distributable, including its nested plugin archive.
    with ZipFile(BUNDLE) as bundle:
        if bundle.testzip() or set(bundle.namelist()) != {'blueprint.json', PLUGIN.name}:
            raise SystemExit('Invalid Playground bundle.')
        with ZipFile(io.BytesIO(bundle.read(PLUGIN.name))) as plugin:
            if plugin.testzip() or set(plugin.namelist()) != {f'{SLUG}/{p}' for p in relative}:
                raise SystemExit('Invalid plugin archive.')
    print(f'Created {PLUGIN} and {BUNDLE}')


if __name__ == '__main__':
    build()
