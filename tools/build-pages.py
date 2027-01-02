# Builds the game pages from src/. Run it after every change:  python3 tools/build-pages.py
#   src/page.html + src/ui/styles/*.css + every file in src/load-order.txt  ->  public/index.html
# and from that page:
#   public/vr/index.html    Meta Quest / WebXR version (window.FLOW_VR)
#   public/demo/index.html  "Demo · Gods" page (own room prefix)
#   public/next/index.html  preview copy used for testing before a release (own room prefix)
#   public/fire/index.html  trial page for the realistic fighters (window.FLOW_FIRE, own room prefix)
# Options: --no-next  leave the preview page alone
#          --check    change nothing, only say whether the pages match src/
#          --force    build even if public/index.html was edited by hand (those edits are lost)
import hashlib, os, re, shutil, subprocess, sys, tempfile
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC, PUB = os.path.join(root, 'src'), os.path.join(root, 'public')
CHECK = '--check' in sys.argv
def stop(msg):
    sys.exit('STOPPED, nothing was written: ' + msg)
def read(p):
    with open(p, encoding='utf-8', newline='') as f: return f.read()

# ---- join src/ into one page
def load_order():
    order = [l.strip() for l in read(os.path.join(SRC, 'load-order.txt')).split('\n') if l.strip() and not l.startswith('#')]
    twice = sorted({f for f in order if order.count(f) > 1})
    if twice: stop('listed twice in src/load-order.txt: ' + ', '.join(twice))
    on_disk = {os.path.relpath(os.path.join(d, f), SRC).replace(os.sep, '/') for d, _, fs in os.walk(SRC) for f in fs if f.endswith('.js')} - {'core/boot-check.js'}
    missing, extra = [f for f in order if f not in on_disk], sorted(on_disk - set(order))
    if missing: stop('in src/load-order.txt but there is no such file: ' + ', '.join(missing))
    if extra: stop('these files are not in src/load-order.txt, so the game would not get them: ' + ', '.join(extra))
    return order
def part(f):
    s = read(os.path.join(SRC, f))
    if '\r' in s: stop('Windows line ends in src/' + f)
    return s if s.endswith('\n') else s + '\n'
game = ''.join('// ==== src/%s ====\n%s' % (f, part(f)) for f in load_order())
if '</script' in game: stop('"</script" inside the game code would end the page early')
src = read(os.path.join(SRC, 'page.html'))
src = re.sub(r'<!-- @include (\S+) -->\n', lambda m: part(m.group(1)), src)
if src.count('<!-- @game -->\n') != 1: stop('src/page.html needs the line <!-- @game --> once')
src = src.replace('<!-- @game -->\n', game)

# ---- catch typos, and two files using the same const or let name, before anything is written
if shutil.which('node'):
    with tempfile.TemporaryDirectory() as t:
        f = os.path.join(t, 'game.js')
        with open(f, 'w', encoding='utf-8') as h: h.write('{\n' + game + '}\n')
        r = subprocess.run(['node', '--check', f], capture_output=True, text=True)
        if r.returncode:
            m = re.search(r'game\.js:(\d+)', r.stderr); where = ''
            if m:
                ls = ('{\n' + game).split('\n'); i = n = int(m.group(1)) - 1
                while i > 0 and not ls[i].startswith('// ==== src/'): i -= 1
                where = '%s line %d\n' % (ls[i].strip('/= '), n - i)
            stop('the game code has an error. ' + where + '\n'.join(r.stderr.split('\n')[1:6]))
else:
    print('note: node is not installed, so the code was not checked for typos')

# ---- stamp content hashes on the big files so browsers (and sw.js) can keep them forever and still get updates
def ver(name):
    with open(os.path.join(PUB, name), 'rb') as f: return hashlib.sha1(f.read()).hexdigest()[:8]
ASSETS = ['three.min.js', 'GLTFLoader.js', 'SkeletonUtils.js', 'post.js', 'soldier.glb']
for a in ASSETS:
    src = re.sub(r'(?<=["\'/])' + re.escape(a) + r'(\?v=[0-9a-f]+)?(?=["\'])', a + '?v=' + ver(a), src)

# ---- the built page carries a fingerprint, so a hand edit to it is noticed instead of quietly lost
MARK = re.compile(r'<!-- Built from src/ by tools/build-pages\.py\. Edit src/, not this file\. ([0-9a-f]{12}) -->\n')
fp = lambda s: hashlib.sha1(MARK.sub('', s).encode('utf-8')).hexdigest()[:12]
first = src.index('\n') + 1
src = src[:first] + '<!-- Built from src/ by tools/build-pages.py. Edit src/, not this file. %s -->\n' % fp(src) + src[first:]
srcp = os.path.join(PUB, 'index.html')
if os.path.exists(srcp) and '--force' not in sys.argv and not CHECK:
    old = read(srcp); m = MARK.search(old)
    if not m or m.group(1) != fp(old):
        stop('public/index.html was edited by hand since the last build. Move that edit into src/ (git diff public/index.html shows it), '
             'then run this again with --force. After a merge that only touched built pages, --force is safe.')

pages = {'': src}
def rep(s, a, b):
    if a not in s: stop('missing from the page: ' + a[:80])
    return s.replace(a, b, 1)
if '<head>' not in src or '<title>Aura Flow</title>' not in src: stop('src/page.html lost its <head> or title')
# VR
s = rep(src, '<head>', '<head>\n<base href="/">\n<script>window.FLOW_VR = 1;</script>')
pages['vr'] = rep(s, '<title>Aura Flow</title>', '<title>Aura Flow VR</title>')
# Demo
s = rep(src, '<head>', '<head>\n<base href="/">')
s = rep(s, '<title>Aura Flow</title>', '<title>Aura Flow Demo · Gods</title>')
s = rep(s, '<h1>Aura Flow</h1>', '<h1>Aura Flow <span style="font-size:.32em;vertical-align:middle;background:#e8c66a;color:#1a1408;padding:4px 10px;border-radius:10px">DEMO · GODS</span></h1>')
pages['demo'] = rep(s, "room.join('tf-' + code)", "room.join('demo-' + code)")
# Fire trial: Fire on the realistic body with motion capture (public/fire/fire.js); own room prefix, the live game is unchanged
s = rep(src, '<head>', '<head>\n<base href="/">\n<meta name="robots" content="noindex">\n<script>window.FLOW_FIRE = 1;</script>')
s = rep(s, '<title>Aura Flow</title>', '<title>Aura Flow · Fire trial</title>')
pages['fire'] = rep(s, "room.join('tf-' + code)", "room.join('fire-' + code)")
# Preview
if '--no-next' not in sys.argv:
    s = rep(src, '<head>', '<head>\n<base href="/">\n<meta name="robots" content="noindex">')
    s = rep(s, '<title>Aura Flow</title>', '<title>Aura Flow · preview</title>')
    pages['next'] = rep(s, "room.join('tf-' + code)", "room.join('next-' + code)")

stale = []
for sub, s in pages.items():
    p = os.path.join(PUB, sub, 'index.html')
    if CHECK:
        if not os.path.exists(p) or read(p) != s: stale.append(os.path.relpath(p, root))
        continue
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, 'w', encoding='utf-8', newline='') as f: f.write(s)
    print('wrote ' + os.path.relpath(p, root))
if CHECK:
    sys.exit('these pages do not match src/, run tools/build-pages.py: ' + ', '.join(stale)) if stale else print('all pages match src/')
