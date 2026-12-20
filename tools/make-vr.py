# Builds public/vr/index.html (the Meta Quest / WebXR version) from the main game page.
# The VR code lives in public/index.html and only switches on when window.FLOW_VR is set.
import os
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
s = open(os.path.join(root, 'public', 'index.html')).read()
assert '<head>' in s and '<title>Aura Flow</title>' in s
s = s.replace('<head>', '<head>\n<base href="/">\n<script>window.FLOW_VR = 1;</script>', 1)
s = s.replace('<title>Aura Flow</title>', '<title>Aura Flow VR</title>', 1)
os.makedirs(os.path.join(root, 'public', 'vr'), exist_ok=True)
open(os.path.join(root, 'public', 'vr', 'index.html'), 'w').write(s)
print('wrote public/vr/index.html')
