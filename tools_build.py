import re, os, sys
src = 'src'
files = ['board.js','patterns.js','evaluate.js','llm.js','store.js','search.js','engine.js','ai.js','render.js','app.js']
def parse_imports(t):
    """Return (imports[(names, from)], body_without_imports)"""
    imports = []
    lines = t.split('\n')
    out = []
    for ln in lines:
        m = re.match(r"^import\s+(.*?)\s+from\s+'([^']+)';\s*$", ln)
        if m:
            clause, frm = m.group(1), m.group(2)
            frm = frm.split('/')[-1]
            names = []  # (imported, local)
            # default import?
            c = clause.strip()
            if c.startswith('{'):
                for item in c.strip('{}').split(','):
                    item=item.strip()
                    if not item: continue
                    if ' as ' in item:
                        a,b = [s.strip() for s in item.split(' as ')]
                        names.append((a,b))
                    else: names.append((item,item))
            else:
                # default import (not used here)
                names.append(('default', c))
            imports.append((names, frm))
            continue
        out.append(ln)
    return imports, '\n'.join(out)

parts = ["// Auto-generated bundle (single-file classic script, no build tools needed).",
         "// Built from src/*.js by tools_build.py", "(function(){", "'use strict';",
         "var __defs = {}, __cache = {};",
         "function __req(name){ var c = __cache[name]; if (c) return c; var d = __defs[name]; if (!d) throw new Error('module missing: ' + name); var ex = {}; __cache[name] = ex; d(ex); return ex; }"]

for f in files:
    t = open(os.path.join(src, f)).read()
    imports, t = parse_imports(t)
    # export lists
    exports = []
    def repl(m):
        for item in m.group(1).split(','):
            item = item.strip()
            if not item: continue
            if ' as ' in item:
                a, b = [s.strip() for s in item.split(' as ')]
                exports.append((b, a))
            else:
                exports.append((item, item))
        return ''
    t = re.sub(r"^export\s*\{([^}]*)\};?", repl, t, flags=re.M)
    t = re.sub(r"^export\s+(async\s+)?function\s+(\w+)", lambda m: (m.group(1) or '') + 'function ' + m.group(2), t, flags=re.M)
    t = re.sub(r"^export\s+class\s+(\w+)", r"class \1", t, flags=re.M)
    t = re.sub(r"^export\s+(const|let|var)\s+(\w+)", r"\1 \2", t, flags=re.M)
    decl = re.findall(r"^(?:async\s+)?(?:function|class|const|let|var)\s+(\w+)", t, flags=re.M)
    allnames = {n: n for n in decl}
    for pub, loc in exports: allnames[pub] = loc

    parts.append("__defs[%r] = function(ex){" % f)
    # destructure imports inside module closure (bindings from other modules already defined)
    for names, frm in imports:
        if names and names[0][0] == 'default':
            parts.append("  var %s = __req(%r).default;" % (names[0][1], frm)); continue
        # get module exports object lazily: build object literal from names
        binds = ', '.join('%s: %s' % (local, pub) for pub, local in names)
        parts.append("  var { %s } = __req(%r);" % (binds, frm))
    parts.append(t)
    for pub, loc in allnames.items():
        parts.append("  try { ex[%r] = %s; } catch(e) {}" % (pub, loc))
    parts.append("};")
parts.append("__req('app.js');")
parts.append("})();")
open('build/bundle.js', 'w').write('\n'.join(parts))
print('bundle bytes', os.path.getsize('build/bundle.js'))
