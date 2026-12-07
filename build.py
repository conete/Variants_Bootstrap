"""Build Variants Bootstrap: src/css/*.css + src/js/*.js (file-name order) -> dist/.

    python build.py             dist/variants-bootstrap.css / .min.css / .js / .min.js (+ source maps)
                                and assets/vb-site.js (version, sizes, public URLs for the web pages)
    python build.py --check     exit 1 when dist/ is out of date with src/ (CI)
    python build.py --release   also copy the minified files to releases/<version>/ (kept for good on the CDN)
    python build.py --flybunny  also copy the minified files into ../FlyBunny/cdn/variants-bootstrap/dist

Minifying uses lightningcss (CSS) and terser (JS) from node_modules -- run `npm install` once. Without
them the build still works, with a comment-and-whitespace stripper and an unminified JS copy (it says so).
"""
from __future__ import annotations

import gzip
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SRC = ROOT / "src"
DIST = ROOT / "dist"
NAME = "variants-bootstrap"
VERSION = json.loads((ROOT / "package.json").read_text(encoding="utf-8"))["version"]
BIN = ROOT / "node_modules" / ".bin"
CONFIG = ROOT / "Deploy" / "deploy.config.env"
FLYBUNNY = ROOT.parent / "FlyBunny" / "cdn" / "variants-bootstrap"

BANNER = (f"/*! Variants Bootstrap v{VERSION} | MIT License | https://github.com/conete/Variants_Bootstrap\n"
          " *  Animated UI components with Bootstrap-style markup. Prefixes: .vb-*  data-vb-*  --vb-*\n"
          " *  Visual effects inspired by the Codrops demos (tympanus.net/codrops), re-implemented from scratch. */\n")


def public_config() -> dict:
    """The public values of Deploy/deploy.config.env (never a secret): where the site and the repo live."""
    cfg = {"CDN_PUBLIC_URL": "https://variantsbootstrap.com", "GITHUB_USER": "conete", "GITHUB_REPO": "Variants_Bootstrap"}
    for path in (CONFIG.with_name("deploy.config.env.example"), CONFIG):
        if path.exists():
            for line in path.read_text(encoding="utf-8").splitlines():
                m = re.match(r"\s*([A-Z_]+)\s*=\s*\"?([^\"#]*?)\"?\s*(#.*)?$", line)
                if m and m[1] in cfg and m[2]:
                    cfg[m[1]] = m[2].rstrip("/")
    return cfg


def read_parts(folder: Path, ext: str) -> list[tuple[str, str]]:
    return [(p.name, p.read_text(encoding="utf-8")) for p in sorted(folder.glob(f"*.{ext}"))]


# Strip styles (src/css/13-lines.css) are written ONCE for nav menus (.vb-nav > .vb-nav-link) AND tab strips
# (.vb-tabs > .vb-tab-nav > .vb-tab); these macros expand them. Names may be joined with "|": %L(a|b|c).
#   %L(n)   an item (nav link or tab) of variant n          %S(n)   the strip (the nav, or the tab-nav)
#   %NL(n)  nav links only     %TL(n)  tabs only            %NS(n)  the nav only    %TS(n)  the tab-nav only
#   %INK(n) the moving indicator (.vb-nav-ink / .vb-tab-ink)
#   %L(n)%ON...  "current" item: nav links on hover / focus / active, tabs when active (a tab strip
#                must never show two current items); expands to two selectors, the rest of the selector kept.
#   %LALL / %LFRAME  every line style / the four-line frame styles
LINE_NAMES = ("glide crossing thick-grow frame frame-thick frame-trace frame-center frame-open squash scribble drop late-line "
              "ticks corners lift-box converge slash swirl bounce-double glide-box box-rise preview run chase fade-frame pointer "
              "circle-box corners-fly lift-tab lift-rail lift-round lift-fill drop-pass late-pass swoop").split()
FRAME_NAMES = ("frame", "frame-thick", "frame-trace", "frame-center", "frame-open", "fade-frame")

_NL = '.vb-nav[data-vb-variant="{n}"] .vb-nav-link'
_TL = '.vb-tabs[data-vb-variant="{n}"] > .vb-tab-nav > .vb-tab'
_NS = '.vb-nav[data-vb-variant="{n}"]'
_TS = '.vb-tabs[data-vb-variant="{n}"] > .vb-tab-nav'
_NI = '.vb-nav[data-vb-variant="{n}"] > .vb-nav-ink'
_TI = '.vb-tabs[data-vb-variant="{n}"] > .vb-tab-nav > .vb-tab-ink'


def _sel(names: str | list[str], *patterns: str) -> str:
    names = names.split("|") if isinstance(names, str) else names
    return ":is(" + ", ".join(pat.format(n=n) for n in names for pat in patterns) + ")"


def expand_macros(css: str) -> str:
    # %L(n)%ON<rest of selector>  ->  nav: hover/focus/active,  tabs: active only
    css = re.sub(r"%L\(([a-z0-9|-]+)\)%ON([^,{]*)",
                 lambda m: f"%NL({m[1]}):is(:hover, :focus-visible, .vb-is-active){m[2]}, %TL({m[1]}).vb-is-active{m[2]}", css)
    css = css.replace("%LALL", _sel(LINE_NAMES, _NL, _TL))
    css = css.replace("%LFRAME", _sel(list(FRAME_NAMES), _NL, _TL))
    table = {"INK": (_NI, _TI), "NL": (_NL,), "TL": (_TL,), "NS": (_NS,), "TS": (_TS,), "L": (_NL, _TL), "S": (_NS, _TS)}
    css = re.sub(r"%(INK|NL|TL|NS|TS|L|S)\(([a-z0-9|-]+)\)", lambda m: _sel(m[2], *table[m[1]]), css)
    left = re.findall(r"%[A-Z]+", re.sub(r"url\([^)]*\)", "", css))
    if left:
        raise SystemExit(f"unexpanded macro(s): {sorted(set(left))}")
    return css


def build_css() -> str:
    parts = read_parts(SRC / "css", "css")
    return BANNER + "\n".join(f"/* ---- {name} ---- */\n{expand_macros(text.strip())}\n" for name, text in parts)


def build_js() -> str:
    parts = read_parts(SRC / "js", "js")
    body = "\n".join(f"// ---- {name} ----\n{text.strip()}\n" for name, text in parts)
    return BANNER + "(function () {\n'use strict';\n" + body.replace("__VERSION__", VERSION) + "})();\n"


def _tool(name: str) -> Path | None:
    for cand in (BIN / f"{name}.cmd", BIN / name):
        if cand.exists():
            return cand
    return None


def _run(args: list) -> None:
    r = subprocess.run([str(a) for a in args], capture_output=True, text=True, shell=os.name == "nt")
    if r.returncode:
        raise SystemExit(f"{Path(str(args[0])).name} failed:\n{r.stderr or r.stdout}")


def minify(css: str, js: str) -> tuple[str, str, str | None, str | None, list[str]]:
    """(min css, min js, css map, js map, warnings)."""
    notes = []
    with tempfile.TemporaryDirectory() as tmp:
        tmp = Path(tmp)
        (tmp / f"{NAME}.css").write_text(css, encoding="utf-8", newline="\n")
        (tmp / f"{NAME}.js").write_text(js, encoding="utf-8", newline="\n")
        lcss, terser = _tool("lightningcss"), _tool("terser")
        if lcss:
            _run([lcss, "--minify", "--sourcemap", tmp / f"{NAME}.css", "-o", tmp / f"{NAME}.min.css"])
            mcss = (tmp / f"{NAME}.min.css").read_text(encoding="utf-8")
            mcss = re.sub(r"/\*# sourceMappingURL=.*?\*/\s*$", "", mcss).rstrip()
            if not mcss.startswith("/*!"):
                mcss = BANNER + mcss
            mcss += f"\n/*# sourceMappingURL={NAME}.min.css.map */\n"
            cmap = (tmp / f"{NAME}.min.css.map").read_text(encoding="utf-8")
        else:
            notes.append("lightningcss not installed (npm install): CSS only stripped of comments and spaces")
            body = re.sub(r"/\*.*?\*/", "", css, flags=re.S)
            body = re.sub(r"\s+", " ", body)
            body = re.sub(r"\s*([{};,>])\s*", r"\1", body).replace(";}", "}")
            mcss, cmap = BANNER + body.strip() + "\n", None
        if terser:
            _run([terser, tmp / f"{NAME}.js", "--compress", "passes=2", "--mangle", "--comments", "/^!/",
                  "--source-map", f"url='{NAME}.min.js.map',includeSources", "-o", tmp / f"{NAME}.min.js"])
            mjs = (tmp / f"{NAME}.min.js").read_text(encoding="utf-8").rstrip() + "\n"
            jmap = (tmp / f"{NAME}.min.js.map").read_text(encoding="utf-8")
        else:
            notes.append("terser not installed (npm install): the .min.js is an unminified copy")
            mjs, jmap = js, None
    return mcss, mjs, cmap, jmap, notes


def sizes(files: dict[str, str]) -> dict:
    out = {}
    for name, text in files.items():
        raw = text.encode("utf-8")
        out[name] = {"bytes": len(raw), "gzip": len(gzip.compress(raw, 9, mtime=0))}
    return out


def site_js(cfg: dict, size: dict) -> str:
    base = cfg["CDN_PUBLIC_URL"]
    repo = f"https://github.com/{cfg['GITHUB_USER']}/{cfg['GITHUB_REPO']}"
    data = {
        "name": "Variants Bootstrap", "version": VERSION, "site": base, "repo": repo,
        "css": f"{base}/releases/{VERSION}/{NAME}.min.css", "js": f"{base}/releases/{VERSION}/{NAME}.min.js",
        "cssLatest": f"{base}/dist/{NAME}.min.css", "jsLatest": f"{base}/dist/{NAME}.min.js",
        "jsdelivrCss": f"https://cdn.jsdelivr.net/gh/{cfg['GITHUB_USER']}/{cfg['GITHUB_REPO']}@v{VERSION}/dist/{NAME}.min.css",
        "jsdelivrJs": f"https://cdn.jsdelivr.net/gh/{cfg['GITHUB_USER']}/{cfg['GITHUB_REPO']}@v{VERSION}/dist/{NAME}.min.js",
        "sizes": size,
    }
    return ("/* generated by build.py -- the library's version, real file sizes and public URLs, for the web pages */\n"
            f"window.VB_SITE = {json.dumps(data, indent=2)};\n")


MOTION_VARS = re.compile(r"^--vb-(i|n|in|out|in-o|out-o|from|to|pass-a|pass-b|pan|beat|sx|sy)$")


def tokens_js(css: str) -> str:
    """The design tokens CSS Studio offers: the global ones (declared on :root) with their light values, and per
    component class the other --vb-* variables its rules read or set (with the first value the stylesheet gives).
    Built from the stylesheet itself, so a new variable in src/css shows up in the studio without any list to keep."""
    body = re.sub(r"/\*.*?\*/", "", css, flags=re.S)
    glob, values, per = {}, {}, {}
    for m in re.finditer(r"([^{}]+)\{([^{}]*)\}", body):
        sel, decl = m[1].strip(), m[2]
        if sel.startswith("@") or not decl.strip():
            continue
        decls = re.findall(r"(--vb-[a-z0-9-]+)\s*:\s*([^;]+)", decl)
        if sel == ":root":
            for name, val in decls:
                glob.setdefault(name, val.strip())
            continue
        used = set(re.findall(r"var\((--vb-[a-z0-9-]+)", decl)) | {n for n, _ in decls}
        for name, val in decls:
            values.setdefault(name, val.strip())
        used = {u for u in used if u not in glob and not MOTION_VARS.match(u)}
        if not used:
            continue
        for cls in set(re.findall(r"\.(vb-[a-z][a-z0-9-]*)", sel)):
            per.setdefault(cls, set()).update(used)
    data = {"global": glob, "values": {k: v for k, v in sorted(values.items()) if k not in glob and not MOTION_VARS.match(k)},
            "classes": {k: sorted(v) for k, v in sorted(per.items())}}
    return ("/* generated by build.py -- the --vb-* design tokens: global ones and the ones each component class uses (CSS Studio) */\n"
            f"window.VB_TOKENS = {json.dumps(data, separators=(',', ':'))};\n")


def readme_block(cfg: dict) -> str:
    base = cfg["CDN_PUBLIC_URL"]
    return (f'```html\n<link rel="stylesheet" href="{base}/releases/{VERSION}/{NAME}.min.css">\n'
            f'<script src="{base}/releases/{VERSION}/{NAME}.min.js" defer></script>\n```')


def main() -> int:
    cfg = public_config()
    css, js = build_css(), build_js()
    mcss, mjs, cmap, jmap, notes = minify(css, js)
    outputs = {f"{NAME}.css": css, f"{NAME}.js": js, f"{NAME}.min.css": mcss, f"{NAME}.min.js": mjs}
    maps = {f"{NAME}.min.css.map": cmap, f"{NAME}.min.js.map": jmap}
    size = sizes(outputs)
    extra = {ROOT / "assets" / "vb-site.js": site_js(cfg, size), ROOT / "assets" / "vb-tokens.js": tokens_js(css)}
    readme = ROOT / "README.md"
    if readme.exists():
        text = readme.read_text(encoding="utf-8")
        new = re.sub(r"(<!-- vb:cdn -->\n).*?(\n<!-- /vb:cdn -->)", lambda m: m[1] + readme_block(cfg) + m[2], text, flags=re.S)
        table = "| file | size | gzip |\n|---|---|---|\n" + "\n".join(
            f"| `{n}` | {size[n]['bytes'] / 1024:.0f} KB | {size[n]['gzip'] / 1024:.0f} KB |" for n in (f"{NAME}.min.css", f"{NAME}.min.js"))
        new = re.sub(r"(<!-- vb:sizes -->\n).*?(\n<!-- /vb:sizes -->)", lambda m: m[1] + table + m[2], new, flags=re.S)
        new = re.sub(r"(img\.shields\.io/badge/version-)[0-9.]+(-)", lambda m: m[1] + VERSION + m[2], new)
        extra[readme] = new
    if "--check" in sys.argv:
        stale = [n for n, t in outputs.items() if not (DIST / n).exists() or (DIST / n).read_text(encoding="utf-8") != t]
        stale += [p.name for p, t in extra.items() if not p.exists() or p.read_text(encoding="utf-8") != t]
        print("out of date: " + ", ".join(stale) if stale else "dist/ is up to date")
        return 1 if stale else 0
    DIST.mkdir(exist_ok=True)
    for name, text in {**outputs, **{k: v for k, v in maps.items() if v}}.items():
        (DIST / name).write_text(text, encoding="utf-8", newline="\n")
    for path, text in extra.items():
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(text, encoding="utf-8", newline="\n")
    for name, s in size.items():
        print(f"  dist/{name:28} {s['bytes'] / 1024:7.1f} KB   gzip {s['gzip'] / 1024:6.1f} KB")
    for n in notes:
        print("  ! " + n)
    mins = [f"{NAME}.min.css", f"{NAME}.min.js"] + [m for m, v in maps.items() if v]
    if "--release" in sys.argv:
        rel = ROOT / "releases" / VERSION
        rel.mkdir(parents=True, exist_ok=True)
        for f in mins:
            shutil.copy2(DIST / f, rel / f)
        print(f"  copied to releases/{VERSION}/")
    if "--flybunny" in sys.argv:
        if not FLYBUNNY.parent.is_dir():
            raise SystemExit(f"FlyBunny cdn folder not found: {FLYBUNNY.parent}")
        (FLYBUNNY / "dist").mkdir(parents=True, exist_ok=True)
        for f in mins:
            shutil.copy2(DIST / f, FLYBUNNY / "dist" / f)
        (FLYBUNNY / "VERSION").write_text(VERSION + "\n", encoding="utf-8", newline="\n")
        print(f"  copied the minified build to {FLYBUNNY}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
