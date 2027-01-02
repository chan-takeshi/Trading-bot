"""Build a portable offline copy of Signal Lab with the repository's engine and bars."""
import json
from pathlib import Path

here = Path(__file__).resolve().parent
root = here.parent
data = {p.stem: {k: v for k, v in json.loads(p.read_text()).items() if k in ('1d', '1wk')}
        for p in sorted((root / 'docs/history').glob('*.json'))}
page = (here / 'index.html').read_text(encoding='utf8')
for tag, path in [('ENGINE', root / 'research/compare.cjs'), ('APP', here / 'lab.js')]:
    page = page.replace('/*'+tag+'*/', path.read_text(encoding='utf8'))
page = page.replace('/*DATA*/', json.dumps(data, separators=(',', ':')).replace('<', r'\u003c'))
target = root / 'dist/Signal Lab.html'
target.parent.mkdir(exist_ok=True)
target.write_text(page, encoding='utf8')
print(target)
