import json
import os
import shutil
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT_DIR / "data"
OUT_DIR = ROOT_DIR / "_site"
DB_OUT_DIR = OUT_DIR / "db"


def strip_kotlin_comments(src: str) -> str:
    """Hapus komentar // dan /* */ tanpa merusak isi string literal."""
    out = []
    i = 0
    n = len(src)
    in_str = False
    while i < n:
        ch = src[i]
        if in_str:
            out.append(ch)
            if ch == "\\" and i + 1 < n:
                out.append(src[i + 1])
                i += 2
                continue
            if ch == '"':
                in_str = False
            i += 1
        else:
            if ch == '"':
                in_str = True
                out.append(ch)
                i += 1
            elif ch == "/" and i + 1 < n and src[i + 1] == "/":
                i += 2
                while i < n and src[i] != "\n":
                    i += 1
            elif ch == "/" and i + 1 < n and src[i + 1] == "*":
                i += 2
                while i + 1 < n and not (src[i] == "*" and src[i + 1] == "/"):
                    i += 1
                i += 2
            else:
                out.append(ch)
                i += 1
    return "".join(out)


def unescape_kotlin_string(raw: str) -> str:
    """Decode escape sequence Kotlin di dalam string."""
    res = []
    i = 0
    n = len(raw)
    escapes = {"n": "\n", "r": "\r", "t": "\t", '"': '"', "'": "'", "\\": "\\", "$": "$"}
    while i < n:
        if raw[i] == "\\" and i + 1 < n:
            nxt = raw[i + 1]
            if nxt == "u" and i + 5 < n:
                try:
                    res.append(chr(int(raw[i + 2 : i + 6], 16)))
                    i += 6
                    continue
                except ValueError:
                    pass
            res.append(escapes.get(nxt, nxt))
            i += 2
        else:
            res.append(raw[i])
            i += 1
    return "".join(res)


def split_top_level_args(block: str) -> list[str]:
    """Pisahkan argumen berdasarkan koma di luar tanda kutip."""
    args = []
    buf = []
    in_str = False
    depth = 0
    i = 0
    n = len(block)
    while i < n:
        ch = block[i]
        if in_str:
            buf.append(ch)
            if ch == "\\" and i + 1 < n:
                buf.append(block[i + 1])
                i += 2
                continue
            if ch == '"':
                in_str = False
        else:
            if ch == '"':
                in_str = True
                buf.append(ch)
            elif ch == "(":
                depth += 1
                buf.append(ch)
            elif ch == ")":
                depth -= 1
                buf.append(ch)
            elif ch == "," and depth == 0:
                part = "".join(buf).strip()
                if part:
                    args.append(part)
                buf = []
            else:
                buf.append(ch)
        i += 1
    tail = "".join(buf).strip()
    if tail:
        args.append(tail)
    return args


def extract_quoted_string(expr: str) -> str | None:
    expr = expr.strip()
    if len(expr) >= 2 and expr[0] == '"' and expr[-1] == '"':
        return unescape_kotlin_string(expr[1:-1])
    return None


def parse_text_items_from_kt(content: str) -> list[dict]:
    """Ekstrak semua TextItem(...) baik named maupun positional parameter."""
    clean = strip_kotlin_comments(content)
    items = []
    marker = "TextItem"
    pos = 0
    n = len(clean)

    while True:
        idx = clean.find(marker, pos)
        if idx == -1:
            break

        # Pastikan kata berdiri sendiri dan diikuti '('
        if idx > 0 and (clean[idx - 1].isalnum() or clean[idx - 1] == "_"):
            pos = idx + len(marker)
            continue

        j = idx + len(marker)
        while j < n and clean[j].isspace():
            j += 1
        if j >= n or clean[j] != "(":
            pos = j
            continue

        # Cari kurung tutup pasangannya dengan menghormati string literal
        depth = 1
        in_str = False
        k = j + 1
        while k < n and depth > 0:
            ch = clean[k]
            if in_str:
                if ch == "\\" and k + 1 < n:
                    k += 2
                    continue
                if ch == '"':
                    in_str = False
            else:
                if ch == '"':
                    in_str = True
                elif ch == "(":
                    depth += 1
                elif ch == ")":
                    depth -= 1
            k += 1

        if depth != 0:
            break

        arg_block = clean[j + 1 : k - 1]
        pos = k

        args = split_top_level_args(arg_block)
        named = {}
        positional = []

        for arg in args:
            # Cek pola key = "value"
            eq_idx = -1
            in_s = False
            for c_i, c in enumerate(arg):
                if c == '"':
                    in_s = not in_s
                elif c == "=" and not in_s:
                    eq_idx = c_i
                    break

            if eq_idx != -1:
                key = arg[:eq_idx].strip()
                val = extract_quoted_string(arg[eq_idx + 1 :])
                if val is not None:
                    named[key] = val
            else:
                val = extract_quoted_string(arg)
                if val is not None:
                    positional.append(val)

        if named:
            bidang = named.get("bidang", "").strip()
            tema = named.get("tema", "").strip()
            jenis = named.get("jenis", "").strip()
            norwegian = named.get("norwegian", "").strip()
            indonesian = named.get("indonesian", "").strip()
        elif len(positional) >= 6:
            bidang, tema, jenis, norwegian, _, indonesian = positional[:6]
        elif len(positional) == 5:
            bidang, tema, jenis, norwegian, indonesian = positional
        else:
            continue

        if bidang and tema and jenis and norwegian and indonesian:
            items.append({
                "bidang": bidang,
                "tema": tema,
                "jenis": jenis,
                "norwegian": norwegian,
                "indonesian": indonesian,
            })

    return items


def build():
    if OUT_DIR.exists():
        shutil.rmtree(OUT_DIR)
    DB_OUT_DIR.mkdir(parents=True, exist_ok=True)

    # Salin aset web utama ke _site/
    for filename in ["index.html", "style.css", "app.js", "icon.png"]:
        src_file = ROOT_DIR / filename
        if src_file.exists():
            shutil.copy2(src_file, OUT_DIR / filename)

    # Cegah Jekyll memproses folder _site
    (OUT_DIR / ".nojekyll").write_text("", encoding="utf-8")

    # Pindai semua file .kt di folder data/
    kt_files = sorted(DATA_DIR.rglob("*.kt")) if DATA_DIR.exists() else []
    grouped: dict[str, dict[str, dict[str, list[list[str]]]]] = {}
    total_items = 0

    for kt_file in kt_files:
        text = kt_file.read_text(encoding="utf-8-sig", errors="replace")
        parsed = parse_text_items_from_kt(text)
        print(f"  ✓ {kt_file.name}: {len(parsed)} item")
        for it in parsed:
            b, t, j = it["bidang"], it["tema"], it["jenis"]
            grouped.setdefault(b, {}).setdefault(t, {}).setdefault(j, []).append(
                [it["norwegian"], it["indonesian"]]
            )
            total_items += 1

    # Tulis file JSON terpisah per (bidang, tema, jenis) agar loading super cepat
    meta_counts: dict = {}
    file_counter = 0

    for bidang, tema_map in grouped.items():
        meta_counts[bidang] = {}
        for tema, jenis_map in tema_map.items():
            meta_counts[bidang][tema] = {}
            for jenis, pairs in jenis_map.items():
                rel_path = f"db/list_{file_counter}.json"
                out_file = OUT_DIR / rel_path
                out_file.write_text(
                    json.dumps(pairs, ensure_ascii=False, separators=(",", ":")),
                    encoding="utf-8",
                )
                meta_counts[bidang][tema][jenis] = {
                    "count": len(pairs),
                    "file": rel_path,
                }
                file_counter += 1

    meta_payload = {
        "totalFiles": len(kt_files),
        "totalItems": total_items,
        "counts": meta_counts,
    }
    (DB_OUT_DIR / "meta.json").write_text(
        json.dumps(meta_payload, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )

    print(f"\n✅ Selesai! {len(kt_files)} file .kt → {total_items} item ({file_counter} file JSON).")


if __name__ == "__main__":
    build()
