#!/usr/bin/env python3
"""
Escanea todas las subcarpetas dentro de `fotos/` y genera `fotos/galeria.js`
para que el formulario muestre automáticamente las fotos que coloques en cada carpeta.

Uso:
    python3 actualizar_galeria.py
"""

import json
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
FOTOS_DIR = BASE_DIR / "fotos"
OUTPUT_FILE = FOTOS_DIR / "galeria.js"
ALLOWED_EXTS = {".jpg", ".jpeg", ".png", ".webp", ".avif"}


def build_manifest() -> dict:
    manifest = {}
    if not FOTOS_DIR.exists():
        return manifest

    for folder in sorted(FOTOS_DIR.rglob("*")):
        if not folder.is_dir():
            continue
        rel_folder = folder.relative_to(FOTOS_DIR).as_posix()
        images = [
            f"fotos/{rel_folder}/{item.name}"
            for item in sorted(folder.iterdir(), key=lambda p: p.name.lower())
            if item.is_file() and item.suffix.lower() in ALLOWED_EXTS
        ]
        manifest[rel_folder] = images

    return manifest


def main() -> None:
    manifest = build_manifest()
    content = (
        "// Generado automáticamente por actualizar_galeria.py\n"
        f"window.GALLERY_MANIFEST = {json.dumps(manifest, ensure_ascii=False, indent=2)};\n"
    )
    OUTPUT_FILE.write_text(content, encoding="utf-8")
    total_photos = sum(len(v) for v in manifest.values())
    print(f"Listo: {OUTPUT_FILE.name} actualizado ({total_photos} fotos encontradas en {len(manifest)} carpetas).")


if __name__ == "__main__":
    main()
