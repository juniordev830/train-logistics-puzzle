"""Deterministic source ZIP, exclusive output, no symlinks."""
from pathlib import Path
import hashlib
import sys
import zipfile

ROOT=Path(__file__).resolve().parents[1]
FILES=(
    '.github/workflows/ci.yml',
    '.github/workflows/phaser-puzzle.yml',
    '.gitignore',
    'LICENSE',
    'README.md',
    'core.py',
    'docs/ENGENHARIA_REVERSA.md',
    'docs/specs/001-reproducible-install.md',
    'docs/specs/002-remover-trilho.md',
    'docs/specs/atalhos-sem-repeticao.md',
    'index.html',
    'package-lock.json',
    'package.json',
    'scripts/browser.mjs',
    'scripts/notices.mjs',
    'scripts/package.py',
    'src/board-cursor.ts',
    'src/history.ts',
    'src/levels.ts',
    'src/progress.ts',
    'src/main.ts',
    'src/rules.ts',
    'src/style.css',
    'tests/board-cursor.test.mjs',
    'tests/history.test.mjs',
    'tests/levels.test.mjs',
    'tests/progress.test.mjs',
    'tests/package_test.py',
    'tests/rules.test.mjs',
    'tests/test_core.py',
    'tsconfig.json',
    'tsconfig.rules.json',
    'vite.config.ts',
)

def checked(path):
    path=path.absolute()
    if any(p.is_symlink() for p in (path,*path.parents)):
        raise ValueError("Links simbólicos não permitidos.")
    return path.resolve()

def pack(output):
    output=checked(output)
    if output.is_relative_to(ROOT) or not output.parent.is_dir():
        raise ValueError("Escolha uma saída nova fora do projeto.")
    payload=[]
    for name in FILES:
        path=checked(ROOT/name)
        if not path.is_file() or not path.is_relative_to(ROOT):
            raise ValueError("Fonte inválida.")
        payload.append((name,path.read_bytes()))
    with zipfile.ZipFile(output,"x",zipfile.ZIP_DEFLATED,compresslevel=9) as archive:
        for name,data in sorted(payload):
            info=zipfile.ZipInfo(name,(2026,1,1,0,0,0))
            info.create_system=3
            info.external_attr=0o100644<<16
            archive.writestr(info,data,compress_type=zipfile.ZIP_DEFLATED,compresslevel=9)
    with zipfile.ZipFile(output) as archive:
        assert archive.testzip() is None
    print("ZIP",output.stat().st_size,"bytes SHA256",hashlib.sha256(output.read_bytes()).hexdigest())

if __name__=="__main__":
    pack(Path(sys.argv[1]))
