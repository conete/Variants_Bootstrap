"""Size report: how many bytes each component (and each variant) adds to Variants Bootstrap and Variants Bootstrap Pro.

    python size_report.py          -> size-report.md + size-report.csv (next to this file)

How it is measured
  CSS  The built stylesheets (full and minified) are parsed rule by rule. A rule belongs to the component that owns the
       first vb- class of its selector (a selector list -- also inside :is() -- is split, each part counted for its own
       owner); its bytes are split equally between those parts. A part with data-vb-variant="x" (or data-vb-fill,
       data-vb-shape, data-vb-look ...) is counted for that variant; without one it is the component's base styles.
       @keyframes go to the component whose rules use them; comments, @property, @media headers etc. are "overhead".
  JS   The sources are cut at their "/* ----- name" section comments; a section belongs to the component it registers
       (VB.register). Full = the section as written; min = the section minified on its own with terser (same options as
       the build) -- minifying parts separately is a little larger than the real bundle, so the min JS column is scaled to
       the real .min.js size. JS can't be split by variant.
  1.1  The same measure on release 1.1.0 (min CSS from releases/1.1.0, JS sources from the v1.1.0 commit).
"""
from __future__ import annotations

import csv
import gzip
import json
import re
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent
PRO = ROOT            # Pro lives in this project now: src/Pro, dist/Pro, Pages/components_pro
OLD_COMMIT = "d66f30a"            # Variants Bootstrap v1.1.0
TERSER = ROOT / "node_modules" / "terser"

# ------------------------------------------------------------------ who owns a class / a JS section
BASE_CLASSES = """
btn:buttons pbtn:progress-buttons field:inputs label:inputs number:number input-group:input-group input-action:datepicker
check:checks radios:radios radio:radios was:radios select:select sel:select stepform:stepform step:stepform steps:stepform
search:search range:range rating:rating chips:chips-input chip:chips dropzone:dropzone ac:autocomplete email:email otp:otp
strength:strength likert:likert float:datepicker picker:datepicker calendar:calendar cal:calendar timepicker:timepicker
time:timepicker clock:timepicker colorpicker:colorpicker cp:colorpicker color:colorpicker container:grid container-fluid:grid
row:grid col:grid g:grid gx:grid gy:grid offset:grid order:grid card:cards table:tables cell:tables yes:tables no:tables
accordion:accordion list:list hero:hero footer:footer collapse:collapse heading:heading quote:quote figure:figure lb:lightbox
avatar:avatar avatar-group:avatar-group avatar-more:avatar-group kbd:kbd text:text ch:text word:text dt:datatable
pagination:pagination pager:pagination stat:stat kv:stat tabs:tabs tab:tabs nav:nav link:links dropdown:dropdown mlmenu:mlmenu
burger:burger offcanvas:offcanvas oc:offcanvas pusher:offcanvas navbar:navbar breadcrumb:breadcrumb fab:fab
scroll-hint:scroll-hint modal:modal notify:notify alert:alerts tooltip:tooltips tip:tooltips spinner:spinners
progress:progress topbar:loading-bar badge:badges popover:popover skeleton:skeleton icon-btn:icon-buttons pages:pages
page:pages shadow:effects hover:effects mask:effects gradient:effects motion:motion
phone:phone flag:phone ranking:ranking location:location address:address signature:signature imageupload:imageupload
iu:imageupload audio:audio emoji:emoji editor:editor code:code tok:code qr:qr barcode:barcode scan:scan
i:@core close:@core visually-hidden:@core ripple:@core scroll:@core w:@utilities mt:@utilities mb:@utilities p:@utilities
d:@utilities flex:@utilities gap:@utilities rounded:@utilities align:@utilities justify:@utilities items:@utilities
surface:@utilities kanban:@utilities caret:@utilities
"""
PRO_CLASSES = """
chat:chat msg:msg cite:msg prompt:prompt suggestions:suggestions suggestion:suggestions reasoning:reasoning cot:cot tool:tool
approval:approval sources:sources source:sources model:model-select attachments:attachments attachment:attachments
typing:loaders shimmer:loaders spinner-mini:loaders chatlist:chatlist chart:@charts spark:@charts kpi:kpi kpis:kpi trend:kpi
count:kpi app:app sidebar:sidebar toc:toc filetree:filetree ft:filetree carousel:carousel slide:carousel command:command
context:contextmenu hovercard:hovercard board:board tasks:tasks task:tasks drag:@pro-shared timeline:timeline tl:timeline
agenda:agenda event:agenda gantt:gantt task-row:gantt filters:filters filter:filters inbox:inbox empty:empty
product:product products:product fly:product items:items item:items cart:cart player:player reactions:reactions
reaction:reactions
"""
ATTR_OWNER = {"data-vb-motion": "motion", "data-vb-tooltip": "tooltips", "data-vb-lightbox": "lightbox", "data-vb-spy": "scrollspy",
              "data-vb-cart-badge": "product", "data-vb-hovercard": "hovercard", "data-vb-contextmenu": "contextmenu", "data-vb-ripple": "@core"}
GENERIC = re.compile(r"^vb-(is|has|no)-|^vb-(primary|secondary|success|danger|warning|info|light|dark|accent|teal|xs|sm|lg|xl)$")
LOOK_ATTRS = "variant|fill|shape|look|anim|border|part|list|layout|hover|sticky|head|calendar|kind|side|status|role|placement|width|backdrop|mode|state|motion|responsive"
LOOK_RE = re.compile(r'\[data-vb-(' + LOOK_ATTRS + r''')=["']?([^"'\]]*)["']?\]''')   # the minifier drops the quotes
JS_REG = {  # VB.register name -> component (when they differ)
    "btn": "buttons", "btn2": "buttons", "pbtn": "progress-buttons", "field": "inputs", "field2": "inputs", "check": "checks",
    "link": "links", "link2": "links", "text2": "text", "dropdown2": "dropdown", "spinner": "spinners", "row": "grid", "card": "cards",
    "table": "tables", "table-more": "tables", "chip": "chips", "chips": "chips-input", "picker": "datepicker", "colorfield": "colorpicker",
    "emoji-inline": "emoji", "icon": "@core", "ripple": "@core", "attachment": "attachments", "typing": "loaders", "chart": "@charts",
    "spark": "@charts", "trend": "kpi", "count": "kpi"}
JS_KEYWORDS = [  # section comments without a registration
    ("tooltip", "tooltips"), ("notifications", "notify"), ("alerts", "alerts"), ("page-top loading bar", "loading-bar"),
    ("popover", "popover"), ("collapse", "collapse"), ("field options", "inputs"), ("moving \"ink\"", "nav"),
    ("floating panel", "datepicker"), ("dates", "calendar"), ("colour", "colorpicker"), ("time:", "timepicker"),
    ("barcodes", "barcode"), ("shared intersectionobserver", "@core"), ("music player", "player"), ("reactions", "reactions")]


def class_map(text: str) -> list[tuple[str, str]]:
    pairs = [p.split(":") for p in text.split()]
    return sorted(((f"vb-{a}", b) for a, b in pairs), key=lambda x: -len(x[0]))


def owner_of_class(cls: str, cmap) -> str | None:
    for pre, own in cmap:
        if cls == pre or cls.startswith(pre + "-"):
            return own
    return None


# ------------------------------------------------------------------ CSS parsing
def css_rules(text: str):
    """Yield (kind, selector_or_name, nbytes) for every rule, recursing into @media / @supports / @container / @layer."""
    out, i, n = [], 0, len(text)

    def skip_ws_comments(j):
        nonlocal out
        while j < n:
            if text.startswith("/*", j):
                k = text.find("*/", j + 2)
                k = n if k < 0 else k + 2
                out.append(("comment", "", k - j))
                j = k
            elif text[j].isspace():
                out.append(("space", "", 1))
                j += 1
            else:
                break
        return j

    def block_end(j):  # j at "{": index after matching "}"
        depth = 0
        while j < n:
            c = text[j]
            if c in "\"'":
                q = c; j += 1
                while j < n and text[j] != q:
                    j += 2 if text[j] == "\\" else 1
            elif text.startswith("/*", j):
                j = text.find("*/", j + 2) + 1
            elif c == "{":
                depth += 1
            elif c == "}":
                depth -= 1
                if depth == 0:
                    return j + 1
            j += 1
        return n

    def walk(j, end):
        while True:
            j = skip_ws_comments(j)
            if j >= end:
                return
            if text[j] == "}":
                out.append(("overhead", "", 1)); j += 1; continue
            if text[j] == "@":
                m = re.match(r"@([\w-]+)([^{;]*)([{;])", text[j:])
                if not m:
                    out.append(("overhead", "", end - j)); return
                name, rest, ch = m[1], m[2], m[3]
                if ch == ";":
                    out.append(("overhead", "", m.end())); j += m.end(); continue
                b = block_end(j + m.end() - 1)
                if name in ("media", "supports", "container", "layer"):
                    out.append(("overhead", "", m.end() + 1))   # header + closing brace
                    walk(j + m.end(), b - 1)
                elif name.endswith("keyframes"):
                    out.append(("keyframes", rest.strip(), b - j))
                else:
                    out.append(("overhead", f"@{name}", b - j))
                j = b
                continue
            k = text.find("{", j)
            if k < 0:
                out.append(("overhead", "", end - j)); return
            b = block_end(k)
            out.append(("rule", text[j:k].strip(), b - j, text[k:b]))
            j = b
    walk(0, n)
    return out


def _top_split(s: str) -> list[str]:
    out, depth, cur = [], 0, ""
    for ch in s:
        if ch in "([":
            depth += 1
        elif ch in ")]":
            depth -= 1
        if ch == "," and depth == 0:
            out.append(cur); cur = ""
        else:
            cur += ch
    out.append(cur)
    return [x.strip() for x in out if x.strip()]


def split_fragments(sel: str) -> list[str]:
    """the parts of a selector list; a part that starts with :is( / :where( (the shared nav + tab styles) is opened up
    into its alternatives, each keeping what follows the parenthesis"""
    out = []
    for part in _top_split(sel):
        m = re.match(r":(?:is|where)\(", part)
        if m:
            depth, i = 0, m.end() - 1
            for i in range(m.end() - 1, len(part)):
                depth += part[i] == "("
                depth -= part[i] == ")"
                if depth == 0:
                    break
            inner, rest = part[m.end():i], part[i + 1:]
            out.extend(a + rest for a in _top_split(inner))
        else:
            out.append(part)
    return out


def attribute_css(text: str, cmap, add, animation_users: dict):
    """add(owner, variant_label_or_None, bytes, kind)"""
    rules = css_rules(text)
    pending_kf = []
    for kind, sel, nb, *_ in rules:
        if kind == "rule":
            frags = split_fragments(sel)
            share = nb / max(1, len(frags))
            body_owners = set()
            for f in frags:
                classes = [c for c in re.findall(r"\.(vb-[a-z0-9-]+)", f) if not GENERIC.match(c)]
                own = None
                for c in classes:
                    own = owner_of_class(c, cmap)
                    if own:
                        break
                if not own:
                    a = re.search(r"\[(data-vb-[a-z-]+)", f)
                    own = ATTR_OWNER.get(a[1]) if a else None
                own = own or "@core"
                looks = LOOK_RE.findall(f)
                label = None
                if looks:
                    attr, val = looks[-1] if looks[0][0] == "theme" else looks[0]
                    label = f"{attr}={val or '(none)'}"
                add(own, label, share, "css")
                body_owners.add(own)
        elif kind == "keyframes":
            pending_kf.append((sel, nb))
        elif kind in ("comment", "space", "overhead"):
            add("@overhead" if kind != "space" else "@overhead", None, nb, "css")
    for name, nb in pending_kf:
        users = animation_users.get(name)
        add(users or "@core", "keyframes", nb, "css")


def keyframe_users(text: str, cmap) -> dict:
    """keyframe name -> the component whose rules use it most"""
    counts: dict[str, dict[str, int]] = {}
    for kind, sel, nb, *rest in css_rules(text):
        if kind != "rule":
            continue
        body = rest[0] if rest else ""
        names = [n for v in re.findall(r"animation(?:-name)?\s*:\s*([^;}]*)", body) for n in re.findall(r"\bvb-[\w-]+", v)]
        if not names:
            continue
        classes = [c for c in re.findall(r"\.(vb-[a-z0-9-]+)", sel) if not GENERIC.match(c)]
        own = next((o for o in (owner_of_class(c, cmap) for c in classes) if o), None) or "@core"
        for nm in names:
            counts.setdefault(nm, {}).setdefault(own, 0)
            counts[nm][own] += 1
    return {k: max(v, key=v.get) for k, v in counts.items()}


# ------------------------------------------------------------------ JS sections
def js_sections(files: list[tuple[str, str]]):
    """[(owner, source_text)] -- cut at top-level /* ===== and /* ----- comments."""
    out = []
    for name, text in files:
        parts = re.split(r"(?m)^(?=/\* (?:-----|=====))", text)
        for part in parts:
            if not part.strip():
                continue
            regs = re.findall(r"^VB\.register\('([^']+)'", part, flags=re.M)
            own = None
            if regs:
                own = JS_REG.get(regs[0], regs[0])
            else:
                head = part.split("\n", 1)[0].lower()
                for kw, o in JS_KEYWORDS:
                    if kw in head:
                        own = o
                        break
            if own is None and part.lstrip().startswith("/* ====="):
                # a file header followed by code: the code's first registration decides, else core
                own = "@core"
            out.append((own or "@core", part, name))
    return out


def terser_sizes(chunks: list[str]) -> list[int]:
    """minified size of each chunk on its own (wrapped in a function so locals get mangled)"""
    with tempfile.TemporaryDirectory() as tmp:
        src = Path(tmp) / "chunks.json"
        src.write_text(json.dumps(chunks), encoding="utf-8")
        script = Path(tmp) / "min.js"
        script.write_text(f"""
const terser = require({json.dumps(str(TERSER))});
const chunks = require({json.dumps(str(src))});
const wrap = '!function(){{}}();';
(async () => {{
  const out = [];
  for (const c of chunks) {{
    try {{ const r = await terser.minify('(function(){{' + c + '\\n}})();', {{ compress: {{ passes: 2 }}, mangle: true }}); out.push(Math.max(0, r.code.length - wrap.length)); }}
    catch (e) {{ out.push(-1); }}
  }}
  process.stdout.write(JSON.stringify(out));
}})();
""", encoding="utf-8")
        r = subprocess.run(["node", str(script)], capture_output=True, text=True, encoding="utf-8")
        if r.returncode:
            raise SystemExit(r.stderr)
        return json.loads(r.stdout)


# ------------------------------------------------------------------ specs (menu order)
def load_specs(specs_js: Path, var: str) -> list[dict]:
    code = f"""
global.window = {{}}; global.document = {{ createElement: () => ({{ content: {{ children: [] }}, innerHTML: '' }}) }};
require({json.dumps(str(specs_js))});
process.stdout.write(JSON.stringify((window.{var} || []).map(s => ({{ id: s.id, name: s.name, group: s.group,
  looks: s.params.filter(p => p.attr && p.attr.startsWith('data-vb-') && p.options).map(p => ({{ attr: p.attr.slice(8), options: p.options }})) }}))));
"""
    r = subprocess.run(["node", "-e", code], capture_output=True, text=True, encoding="utf-8")
    if r.returncode:
        raise SystemExit(r.stderr)
    return json.loads(r.stdout)


def menu_groups(showcase: Path) -> list[str]:
    m = re.search(r"const groups = \[([^\]]*)\]", showcase.read_text(encoding="utf-8"))
    return re.findall(r"'([^']+)'", m[1])


# ------------------------------------------------------------------ measure one library
class Book:
    def __init__(self):
        self.d: dict[str, dict] = {}

    def add(self, owner, variant, nb, kind, col):
        e = self.d.setdefault(owner, {"variants": {}})
        e[col] = e.get(col, 0) + nb
        if variant:
            v = e["variants"].setdefault(variant, {})
            v[col] = v.get(col, 0) + nb


def measure(css_full: str, css_min: str, js_files: list[tuple[str, str]], cmap, js_min_total: int | None, book: Book, tag: str):
    users = keyframe_users(css_full, cmap)
    users_min = keyframe_users(css_min, cmap)
    if css_full:
        attribute_css(css_full, cmap, lambda o, v, nb, k: book.add(o, v, nb, k, f"{tag}css_full"), users)
    attribute_css(css_min, cmap, lambda o, v, nb, k: book.add(o, v, nb, k, f"{tag}css_min"), users_min)
    secs = js_sections(js_files)
    if not secs:
        return
    mins = terser_sizes([s for _, s, _ in secs])
    scale = (js_min_total / sum(m for m in mins if m > 0)) if js_min_total else 1
    for (own, text, _), m in zip(secs, mins):
        # comments on their own lines and blank lines go to "comments / whitespace", like the CSS ones
        notes = sum(len(x.encode()) for x in re.findall(r"(?ms)^[ \t]*/\*.*?\*/[ \t]*\n|^[ \t]*//[^\n]*\n|^[ \t]*\n", text))
        book.add(own, None, len(text.encode()) - notes, "js", f"{tag}js_full")
        book.add("@overhead", None, notes, "js", f"{tag}js_full")
        book.add(own, None, max(0, m) * scale, "js", f"{tag}js_min")


def read(p: Path) -> str:
    return p.read_text(encoding="utf-8") if p.exists() else ""


def git_show(path: str) -> str:
    r = subprocess.run(["git", "show", f"{OLD_COMMIT}:{path}"], cwd=ROOT, capture_output=True, text=True, encoding="utf-8")
    return r.stdout if r.returncode == 0 else ""


def main() -> int:
    base_map = class_map(BASE_CLASSES)
    pro_map = class_map(PRO_CLASSES)
    D = ROOT / "dist" / "Base"
    files = {n: read(D / n) for n in ["variants-bootstrap.css", "variants-bootstrap.min.css", "variants-bootstrap.js", "variants-bootstrap.min.js",
                                       "variants-bootstrap.extras.css", "variants-bootstrap.extras.min.css", "variants-bootstrap.extras.js", "variants-bootstrap.extras.min.js"]}
    base, extras, old = Book(), Book(), Book()   # extras: the 1.2 extras file is gone (folded into Base / Pro), measures nothing
    src = lambda folder: [(p.name, p.read_text(encoding="utf-8")) for p in sorted(folder.glob("*.js"))]
    measure(files["variants-bootstrap.css"], files["variants-bootstrap.min.css"], src(ROOT / "src" / "Base" / "js"), base_map, len(files["variants-bootstrap.min.js"].encode()), base, "")
    measure(files["variants-bootstrap.extras.css"], files["variants-bootstrap.extras.min.css"], src(ROOT / "src" / "extras" / "js"), base_map, len(files["variants-bootstrap.extras.min.js"].encode()), extras, "")
    # 1.1.0: min CSS from the release, JS from the git commit
    old_names = re.findall(r"src/js/[\w.-]+\.js", subprocess.run(["git", "ls-tree", "-r", "--name-only", OLD_COMMIT, "src/js"], cwd=ROOT, capture_output=True, text=True).stdout)
    old_js = [(Path(n).name, git_show(n)) for n in old_names]
    old_min_js = ROOT / "releases" / "1.1.0" / "variants-bootstrap.min.js"
    measure("", read(ROOT / "releases" / "1.1.0" / "variants-bootstrap.min.css"), old_js, base_map, len(read(old_min_js).encode()) or None, old, "")
    pro = Book()
    P = ROOT / "dist" / "Pro"
    if P.exists():
        measure(read(P / "variants-bootstrap-pro.css"), read(P / "variants-bootstrap-pro.min.css"), src(ROOT / "src" / "Pro" / "js"), pro_map, len(read(P / "variants-bootstrap-pro.min.js").encode()), pro, "")

    base_specs = load_specs(ROOT / "Pages" / "components" / "specs.js", "VB_SPECS")
    base_groups = menu_groups(ROOT / "Pages" / "components" / "showcase.js")
    pro_specs = load_specs(ROOT / "Pages" / "components_pro" / "specs.js", "VB_PRO_SPECS") if P.exists() else []
    pro_groups = menu_groups(ROOT / "Pages" / "components_pro" / "showcase.js") if P.exists() else []
    write_report(files, base, extras, old, pro, base_specs, base_groups, pro_specs, pro_groups)
    return 0


# ------------------------------------------------------------------ report
def kb(n: float) -> str:
    return "–" if not n else f"{n / 1024:,.1f} KB" if n >= 1024 else f"{n:,.0f} B"


def write_report(files, base, extras, old, pro, base_specs, base_groups, pro_specs, pro_groups):
    md, rows = [], []
    gz = lambda s: len(gzip.compress(s.encode(), 9, mtime=0))
    size = lambda s: len(s.encode())
    ver = json.loads((ROOT / "package.json").read_text(encoding="utf-8"))["version"]
    pver = json.loads((PRO / "package.json").read_text(encoding="utf-8"))["version"] if PRO.exists() else "?"
    rel = ROOT / "releases" / "1.1.0"
    old_css, old_js = read(rel / "variants-bootstrap.min.css"), read(rel / "variants-bootstrap.min.js")
    md.append(f"# Size report -- Variants Bootstrap {ver} and Pro {pver}\n")
    md.append("Generated by `python size_report.py`. Every component in the order of the components page menu, with the bytes "
              "its CSS and JavaScript add to the library, full (readable) and minified -- and, for the base library, the "
              "minified size it had in 1.1.0. Open a component's **variants** to see what each look costs. "
              "How it is measured: see the end of the file.\n")
    md.append("## The files\n")
    md.append("| file | full | minified | min + gzip | 1.1.0 minified |\n|---|--:|--:|--:|--:|")
    for label, full, mn, oldv in [("variants-bootstrap.css", "variants-bootstrap.css", "variants-bootstrap.min.css", old_css),
                                  ("variants-bootstrap.js", "variants-bootstrap.js", "variants-bootstrap.min.js", old_js),
                                  ("variants-bootstrap.extras.css (loaded on demand)", "variants-bootstrap.extras.css", "variants-bootstrap.extras.min.css", ""),
                                  ("variants-bootstrap.extras.js (loaded on demand)", "variants-bootstrap.extras.js", "variants-bootstrap.extras.min.js", "")]:
        md.append(f"| `{label}` | {kb(size(files[full]))} | {kb(size(files[mn]))} | {kb(gz(files[mn]))} | {kb(size(oldv)) if oldv else 'new'} |")
    if PRO.exists():
        for n in ("css", "js"):
            f, m = read(PRO / "dist" / f"variants-bootstrap-pro.{n}"), read(PRO / "dist" / f"variants-bootstrap-pro.min.{n}")
            md.append(f"| `variants-bootstrap-pro.{n}` (Pro) | {kb(size(f))} | {kb(size(m))} | {kb(gz(m))} | new |")
    tot_new = size(files["variants-bootstrap.min.css"]) + size(files["variants-bootstrap.min.js"])
    tot_old = size(old_css) + size(old_js)
    md.append(f"\nA page that uses only 1.1-era components downloads **{kb(tot_new)}** minified now against **{kb(tot_old)}** in 1.1.0 "
              f"(+{(tot_new / tot_old - 1) * 100:.0f} %); gzip: {kb(gz(files['variants-bootstrap.min.css']) + gz(files['variants-bootstrap.min.js']))} "
              f"against {kb(gz(old_css) + gz(old_js))}. The extras are only fetched by pages that use an extras component.\n")

    def tot(e, k):
        return e.get(f"css_{k}", 0) + e.get(f"js_{k}", 0)

    # where the 1.2 growth went
    growth = []
    allnew = {}
    for book in (base, extras):
        for o, e in book.d.items():
            a = allnew.setdefault(o, {"css_min": 0, "js_min": 0, "where": set()})
            a["css_min"] += e.get("css_min", 0); a["js_min"] += e.get("js_min", 0)
            a["where"].add("extras" if book is extras else "main")
    names = {s["id"]: s["name"] for s in base_specs}
    names.update({"@core": "Core (tokens, motion, icons, init, shared helpers)", "@utilities": "Utility classes", "@overhead": "Comments / whitespace / @media wrappers"})
    for o, a in allnew.items():
        before = tot(old.d.get(o, {}), "min")
        growth.append((a["css_min"] + a["js_min"] - before, o, before, a))
    growth.sort(reverse=True)
    md.append("## Where the 1.2 growth went (minified, biggest first)\n")
    md.append("| component | file | 1.1.0 min | 1.2.0 min | added |\n|---|---|--:|--:|--:|")
    for d, o, before, a in growth[:30]:
        if d < 200:
            break
        md.append(f"| {names.get(o, o)} | {' + '.join(sorted(a['where']))} | {kb(before)} | {kb(a['css_min'] + a['js_min'])} | +{kb(d)} |")
    md.append("")

    ADDED_11 = {"radios"}          # components that came in 1.1.0 (CHANGELOG); the rest of the 1.1.0 ones are 1.0
    BASE_HEAD = ("| component | added in | file | CSS full | JS full | **full total** | CSS min | JS min | **min total** | 1.1.0 min total |\n"
                 "|---|---|---|--:|--:|--:|--:|--:|--:|--:|")
    PRO_HEAD = ("| component | added in | file | CSS full | JS full | **full total** | CSS min | JS min | **min total** |\n"
                "|---|---|---|--:|--:|--:|--:|--:|--:|")

    def added_in(lib, cid, e, olde):
        if lib == "pro":
            return f"Pro {pver}"
        if cid.startswith("@"):
            return "all"
        if not olde:
            return "**1.2 new**"
        first = "1.1" if cid in ADDED_11 else "1.0"
        before, now = tot(olde, "min"), tot(e, "min")
        return f"{first} · **changed in 1.2**" if abs(now - before) > max(300, before * .03) else first

    def comp_block(lib, s, e, olde, where):
        cid = s.get("id", "")
        if not e:
            md.append(f"| {s['name']} | | | — | — | — | — | — | — |{' — |' if lib == 'base' else ''}")
            return
        full, mn = tot(e, "full"), tot(e, "min")
        cols = [f"**{s['name']}**", added_in(lib, cid, e, olde), where, kb(e.get('css_full', 0)), kb(e.get('js_full', 0)), f"**{kb(full)}**",
                kb(e.get('css_min', 0)), kb(e.get('js_min', 0)), f"**{kb(mn)}**"]
        if lib == "base":
            cols.append(kb(tot(olde, 'min')) if olde else "–")
        md.append("| " + " | ".join(cols) + " |")
        rows.append([lib, s["group"], s["name"], "(component)", cols[1].replace("*", ""), where, round(e.get('css_full', 0)), round(e.get('js_full', 0)), round(full),
                     round(e.get('css_min', 0)), round(e.get('js_min', 0)), round(mn), round(tot(olde, 'min')) if olde else ""])
        vs = e.get("variants", {})
        if vs:
            base_full = e.get("css_full", 0) - sum(v.get("css_full", 0) for v in vs.values())
            base_min = e.get("css_min", 0) - sum(v.get("css_min", 0) for v in vs.values())
            detail = [f"<details><summary>{s['name']}: {len(vs)} variant / option values</summary>\n",
                      "| part | CSS full | JS full | full total | CSS min | JS min | min total |\n|---|--:|--:|--:|--:|--:|--:|",
                      f"| *JavaScript (one script for every variant)* | – | {kb(e.get('js_full', 0))} | {kb(e.get('js_full', 0))} | – | {kb(e.get('js_min', 0))} | {kb(e.get('js_min', 0))} |",
                      f"| *base styles (every variant)* | {kb(base_full)} | – | {kb(base_full)} | {kb(base_min)} | – | {kb(base_min)} |"]
            for k, v in sorted(vs.items(), key=lambda kv: (kv[0].split('=')[0] != 'variant', kv[0].split('=')[0], -kv[1].get('css_min', 0))):
                detail.append(f"| {'*animations (@keyframes)*' if k == 'keyframes' else '`' + k + '`'} | {kb(v.get('css_full', 0))} | – | {kb(v.get('css_full', 0))} | {kb(v.get('css_min', 0))} | – | {kb(v.get('css_min', 0))} |")
                rows.append([lib, s["group"], s["name"], k, "", where, round(v.get('css_full', 0)), "", round(v.get('css_full', 0)), round(v.get('css_min', 0)), "", round(v.get('css_min', 0)), ""])
            detail.append(f"| **{s['name']} in all** | {kb(e.get('css_full', 0))} | {kb(e.get('js_full', 0))} | **{kb(full)}** | {kb(e.get('css_min', 0))} | {kb(e.get('js_min', 0))} | **{kb(mn)}** |")
            detail.append("\n</details>\n")
            pending.append("\n".join(detail))

    global pending
    # ---------------- base
    md.append(f"## Variants Bootstrap {ver}\n")
    md.append("**added in**: the version the component came in (**1.2 new**), and whether 1.2 changed its size. "
              "**file**: `main` = variants-bootstrap.css / .js, `extras` = variants-bootstrap.extras.css / .js (fetched by the main "
              "script only when a page uses one of these components). **full** = the readable files, **min** = the minified ones; "
              "total = CSS + JS. Open a component's variants (under each group's table) for what each look costs.\n")
    for g in base_groups:
        md.append(f"### {g}\n")
        md.append(BASE_HEAD)
        pending = []
        for s in [x for x in base_specs if x["group"] == g]:
            e_main, e_ext = base.d.get(s["id"]), extras.d.get(s["id"])
            e = merge(e_main, e_ext)
            where = "extras" if e_ext and not e_main else ("main + extras" if e_ext and e_main else "main")
            comp_block("base", s, e, old.d.get(s["id"], {}), where)
        md.extend(pending)
    md.append("### Not tied to one component\n")
    md.append(BASE_HEAD)
    labels = {"@core": "Core: tokens, theme, motion keyframes, icons, init / extras loader, shared helpers", "@utilities": "Utility classes (spacing, display, flex, width…)",
              "@overhead": "Comments, blank lines, whitespace, @media wrappers (gone when minified)"}
    pending = []
    for k, lab in labels.items():
        e_main, e_ext = base.d.get(k), extras.d.get(k)
        comp_block("base", {"id": k, "name": lab, "group": "(shared)"}, merge(e_main, e_ext), old.d.get(k, {}), "main + extras" if e_ext and e_main else ("extras" if e_ext else "main"))
    known = set(labels) | {s["id"] for s in base_specs}
    for k in sorted(set(base.d) | set(extras.d)):
        if k not in known:
            comp_block("base", {"id": k, "name": f"{k} (no page of its own)", "group": "(shared)"}, merge(base.d.get(k), extras.d.get(k)), old.d.get(k, {}), "main")
    md.append("")

    # ---------------- pro
    if pro.d:
        md.append(f"## Variants Bootstrap Pro {pver}\n")
        md.append("**file**: `pro` = variants-bootstrap-pro.css / .js. The eight chart pages share one engine (first row of Charts).\n")
        pnames = {s["id"] for s in pro_specs}
        for g in pro_groups:
            md.append(f"### {g}\n")
            md.append(PRO_HEAD)
            pending = []
            if g == "Charts":
                comp_block("pro", {"id": "@charts", "name": "Chart engine (VB.chart: area, bar, line, composed, pie, radar, radial, scatter, sparkline)", "group": g}, pro.d.get("@charts"), None, "pro")
            for s in [x for x in pro_specs if x["group"] == g]:
                if s["id"].startswith("chart-"):
                    md.append(f"| {s['name']} | Pro {pver} | pro | ↑ | ↑ | ↑ | ↑ | ↑ | in the engine |")
                    continue
                comp_block("pro", s, pro.d.get(s["id"]), None, "pro")
            md.extend(pending)
        md.append("### Not tied to one component\n")
        md.append(PRO_HEAD)
        pending = []
        plabels = {"@core": "Pro core: Markdown, number formats, count-up, icons, i18n words", "@overhead": "Comments, blank lines, whitespace, @media wrappers (gone when minified)", "@pro-shared": "Shared drag and drop (board + tasks)"}
        for k in sorted(pro.d):
            if k not in pnames and k != "@charts":
                comp_block("pro", {"id": k, "name": plabels.get(k, k), "group": "(shared)"}, pro.d.get(k), None, "pro")
        md.extend(pending)

    md.append("## How it is measured\n")
    md.append(__doc__.split("How it is measured", 1)[1].strip().replace("\n  ", "\n"))
    md.append("\nThe min columns of a library add up to its .min file (CSS exactly; JS scaled to the real .min.js). gzip compresses the "
              "whole file at once, so it can't be split fairly per component -- the variant selectors, which repeat a lot, compress best.")
    (ROOT / "size-report.md").write_text("\n".join(md) + "\n", encoding="utf-8", newline="\n")
    with (ROOT / "size-report.csv").open("w", encoding="utf-8", newline="") as f:
        w = csv.writer(f)
        w.writerow(["library", "group", "component", "variant", "added_in", "file", "css_full_bytes", "js_full_bytes", "full_total_bytes",
                    "css_min_bytes", "js_min_bytes", "min_total_bytes", "v1_1_0_min_total_bytes"])
        w.writerows(rows)
    print(f"wrote {ROOT / 'size-report.md'} and size-report.csv ({len(rows)} rows)")


def merge(a, b):
    if not a:
        return b
    if not b:
        return a
    out = {"variants": {}}
    for e in (a, b):
        for k, v in e.items():
            if k == "variants":
                for vk, vv in v.items():
                    t = out["variants"].setdefault(vk, {})
                    for kk, x in vv.items():
                        t[kk] = t.get(kk, 0) + x
            else:
                out[k] = out.get(k, 0) + v
    return out


pending: list = []

if __name__ == "__main__":
    sys.exit(main())
