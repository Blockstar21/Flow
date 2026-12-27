# Builds the extra pages from public/index.html (the one source of truth):
#   public/vr/index.html    Meta Quest / WebXR version (window.FLOW_VR)
#   public/demo/index.html  "Demo · Gods" page (own room prefix)
#   public/next/index.html  preview copy used for testing before a release (own room prefix)
import os, sys
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
import hashlib, re
# stamp content hashes on the big files so browsers (and sw.js) can keep them forever and still get updates
srcp = os.path.join(root, 'public', 'index.html')
src = open(srcp).read()
def ver(name):
    return hashlib.sha1(open(os.path.join(root, 'public', name), 'rb').read()).hexdigest()[:8]
ASSETS = ['three.min.js', 'GLTFLoader.js', 'SkeletonUtils.js', 'post.js', 'soldier.glb']
for a in ASSETS:
    src = re.sub(r'(?<=["\'/])' + re.escape(a) + r'(\?v=[0-9a-f]+)?(?=["\'])', a + '?v=' + ver(a), src)
open(srcp, 'w').write(src)
def rep(s, a, b):
    assert a in s, 'missing: ' + a[:80]
    return s.replace(a, b, 1)
def write(sub, s):
    os.makedirs(os.path.join(root, 'public', sub), exist_ok=True)
    open(os.path.join(root, 'public', sub, 'index.html'), 'w').write(s)
    print('wrote public/%s/index.html' % sub)
assert '<head>' in src and '<title>Aura Flow</title>' in src
# VR
s = rep(src, '<head>', '<head>\n<base href="/">\n<script>window.FLOW_VR = 1;</script>')
write('vr', rep(s, '<title>Aura Flow</title>', '<title>Aura Flow VR</title>'))
# Demo
s = rep(src, '<head>', '<head>\n<base href="/">')
s = rep(s, '<title>Aura Flow</title>', '<title>Aura Flow Demo · Gods</title>')
s = rep(s, '<h1>Aura Flow</h1>', '<h1>Aura Flow <span style="font-size:.32em;vertical-align:middle;background:#e8c66a;color:#1a1408;padding:4px 10px;border-radius:10px">DEMO · GODS</span></h1>')
write('demo', rep(s, "room.join('tf-' + code)", "room.join('demo-' + code)"))
# Fire trial: Fire on the realistic body with motion capture (public/fire/fire.js); own room prefix, the live game is unchanged
s = rep(src, '<head>', '<head>\n<base href="/">\n<meta name="robots" content="noindex">\n<script>window.FLOW_FIRE = 1;</script>')
s = rep(s, '<title>Aura Flow</title>', '<title>Aura Flow · Fire trial</title>')
write('fire', rep(s, "room.join('tf-' + code)", "room.join('fire-' + code)"))
# Preview
if '--no-next' not in sys.argv:
    s = rep(src, '<head>', '<head>\n<base href="/">\n<meta name="robots" content="noindex">')
    s = rep(s, '<title>Aura Flow</title>', '<title>Aura Flow · preview</title>')
    write('next', rep(s, "room.join('tf-' + code)", "room.join('next-' + code)"))
