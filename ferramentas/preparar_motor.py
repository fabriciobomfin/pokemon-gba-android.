#!/usr/bin/env python3
"""Recria app/src/main/assets/www/engine a partir dos pacotes oficiais do EmulatorJS 4.2.3 no npm.

Uso: python3 ferramentas/preparar_motor.py      (precisa de npm, npx e `pip install py7zr`)

O que muda em relação ao original, para abrir mais rápido e rodar mais solto:
  - núcleos já descompactados (o original descompacta um 7z a cada abertura);
  - laço principal liberado para o app controlar (MainLoop.ext);
  - JavaScript do motor reunido e reduzido num arquivo só.
"""
import pathlib, shutil, subprocess, tempfile
import py7zr
V = '4.2.3'
OUT = pathlib.Path(__file__).resolve().parents[1] / 'app/src/main/assets/www/engine'
CORES = {'mgba': 'mgba-legacy-wasm.data', 'desmume2015': 'desmume2015-wasm.data'}
PATCH = [
    ('MainLoop.runIter(iterFunc);if(!checkIsRunning())return;MainLoop.scheduler()}', 'MainLoop.runIter(iterFunc);if(!checkIsRunning())return;if(!MainLoop.ext)MainLoop.scheduler()}'),
    ('MainLoop.scheduler()}if(simulateInfiniteLoop)', 'if(!MainLoop.ext)MainLoop.scheduler()}if(simulateInfiniteLoop)'),
    ('_emscripten_set_main_loop_timing(timingMode,timingValue);MainLoop.scheduler()}', '_emscripten_set_main_loop_timing(timingMode,timingValue);if(!MainLoop.ext)MainLoop.scheduler()}'),
    ('MainLoop.init();', 'MainLoop.init();window.LagannLoop=[MainLoop,Asyncify];'),
]
with tempfile.TemporaryDirectory() as t:
    t = pathlib.Path(t)
    def pack(name):
        d = t / name; d.mkdir()
        f = subprocess.check_output(['npm', 'pack', f'@emulatorjs/{name}@{V}', '--silent'], cwd=d, text=True).strip()
        subprocess.run(['tar', 'xzf', f], cwd=d, check=True)
        return d / 'package'
    new = t / 'engine'; (new / 'cores').mkdir(parents=True)
    ejs = pack('emulatorjs')
    src = ejs / 'data/src'
    js = '\n;\n'.join((src / f).read_text() for f in ('emulator.js', 'nipplejs.js', 'storage.js', 'gamepad.js', 'GameManager.js', 'compression.js'))
    (t / 'motor.js').write_text(js)
    for a, b in (('motor.js', new / 'motor.js'), (src / 'shaders.js', new / 'filtros.js')):
        subprocess.run(['npx', '--yes', 'esbuild', str(t / a), '--minify', '--charset=utf8', '--legal-comments=inline', f'--outfile={b}', '--log-level=warning'], check=True)
    shutil.copy(ejs / 'data/emulator.css', new / 'emulator.css')
    shutil.copy(ejs / 'LICENSE', new / 'LICENSE.txt')
    for core, data in CORES.items():
        x = t / ('x' + core)
        py7zr.SevenZipFile(pack('core-' + core) / data).extractall(x)
        code = next(x.glob('*.js')).read_text()
        for a, b in PATCH:
            assert code.count(a) == 1, (core, a)
            code = code.replace(a, b)
        (new / f'cores/{core}.js').write_text(code)
        shutil.copy(next(x.glob('*.wasm')), new / f'cores/{core}.wasm')
        shutil.copy(x / 'core.json', new / f'cores/{core}.json')
        if (x / 'license.txt').exists(): shutil.copy(x / 'license.txt', new / f'cores/{core}-licenca.txt')
    shutil.rmtree(OUT, ignore_errors=True)
    shutil.copytree(new, OUT)
for f in sorted(OUT.rglob('*')):
    if f.is_file(): print(f.stat().st_size, f.relative_to(OUT))
