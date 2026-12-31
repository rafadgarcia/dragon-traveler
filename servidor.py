"""Servidor local do inventário. Requer apenas Python 3."""
import json
import os
import tempfile
import threading
import urllib.request
import webbrowser
import sys
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parent
DB = ROOT / 'inventario.json'
BACKUP = ROOT / 'inventario.bak.json'
HOST, PORT = '127.0.0.1', 8765
URL = f'http://{HOST}:{PORT}'
LOCK = threading.Lock()
OPTIONS = {
    'kurumi': ['speed', 'crit', 'chaos'], 'tohka': ['attack', 'haste', 'mana'],
    'kotori': ['block', 'life'], 'aibell': ['attack'],
    'oberonnie': ['life', 'guard'], 'vivienne': ['power', 'heal']
}
PAGES = {'Drops.html', *(name + '.html' for name in OPTIONS)}
html = (ROOT / 'Drops.html').read_text(encoding='utf8')
ITEMS = set(json.loads(html.split('const data=', 1)[1].split(',seed=', 1)[0]))
DEFAULT = json.loads(html.split(',seed=', 1)[1].split(',key=', 1)[0])
DEFAULT['items'].update(typhons_wrath=2, rangers_gloves=2, sages_gloves=1,
                        quenched_armor=2, sages_crown=2)
DEFAULT.update(plan={k: v[0] for k, v in OPTIONS.items()}, reserve=False, revision=0)
del html


def validate(obj):
    if not isinstance(obj, dict):
        raise ValueError
    items, plan = obj.get('items'), obj.get('plan')
    if not isinstance(items, dict) or not set(items) <= ITEMS:
        raise ValueError
    if any(type(n) is not int or not 0 <= n <= 999999 for n in items.values()):
        raise ValueError
    if not isinstance(plan, dict) or set(plan) != set(OPTIONS):
        raise ValueError
    if any(v is not None and v not in OPTIONS[k] for k, v in plan.items()):
        raise ValueError
    if any(type(obj.get(k)) is not int or obj[k] < 0 for k in ('revision', 'date')):
        raise ValueError
    if type(obj.get('reserve')) is not bool:
        raise ValueError
    return {k: obj[k] for k in ('items', 'plan', 'reserve', 'revision', 'date')}


def atomic_write(path, obj):
    with tempfile.NamedTemporaryFile(dir=ROOT, delete=False) as tmp:
        name = Path(tmp.name)
        tmp.write((json.dumps(obj, ensure_ascii=False, indent=2) + '\n').encode())
        tmp.flush()
        os.fsync(tmp.fileno())
    try:
        os.replace(name, path)
    finally:
        name.unlink(missing_ok=True)


def read_db():
    return validate(json.loads(DB.read_text(encoding='utf-8-sig')))


class Handler(BaseHTTPRequestHandler):
    def reply(self, code, obj, mime='application/json'):
        body = obj if isinstance(obj, bytes) else json.dumps(obj).encode()
        self.send_response(code)
        self.send_header('Content-Type', mime + '; charset=utf-8')
        self.send_header('Content-Length', str(len(body)))
        self.send_header('Cache-Control', 'no-store')
        self.send_header('X-Frame-Options', 'DENY')
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.headers.get('Host') != f'{HOST}:{PORT}':
            return self.reply(403, {})
        path = urlsplit(self.path).path
        if path == '/api/health':
            return self.reply(200, {'app': 'shinobu-drops'})
        if path == '/api/inventario':
            try:
                with LOCK:
                    obj = read_db()
                return self.reply(200, obj)
            except (ValueError, OSError):
                return self.reply(500, {})
        page = 'Drops.html' if path == '/' else path[1:]
        if page in PAGES:
            return self.reply(200, (ROOT / page).read_bytes(), 'text/html')
        self.reply(404, {})

    def do_POST(self):
        if (self.path != '/api/inventario' or self.headers.get('Origin') != URL
                or self.headers.get('Host') != f'{HOST}:{PORT}'
                or self.headers.get_content_type() != 'application/json'):
            return self.reply(403, {})
        try:
            length = int(self.headers.get('Content-Length', '0'))
            if not 0 < length < 32768:
                raise ValueError
            obj = validate(json.loads(self.rfile.read(length)))
        except (ValueError, RecursionError):
            return self.reply(400, {})
        try:
            with LOCK:
                prev = read_db()
                if prev['revision'] != obj['revision']:
                    return self.reply(409, {})
                obj['revision'] += 1
                atomic_write(BACKUP, prev)
                atomic_write(DB, obj)
            self.reply(200, {'revision': obj['revision']})
        except (ValueError, OSError):
            self.reply(500, {})


if __name__ == '__main__':
    launch = '--no-browser' not in sys.argv
    try:
        server = ThreadingHTTPServer((HOST, PORT), Handler)
    except OSError:
        with urllib.request.urlopen(URL + '/api/health', timeout=2) as r:
            if json.load(r).get('app') != 'shinobu-drops':
                raise RuntimeError('Porta ocupada')
        if launch:
            webbrowser.open(URL)
        sys.exit()
    if not DB.exists():
        atomic_write(DB, (validate(json.loads(BACKUP.read_bytes())) if BACKUP.exists() else validate(DEFAULT)))
    read_db()
    print('Dragon Traveler', URL, ' | Ctrl+C para encerrar.', flush=True)
    if launch:
        webbrowser.open(URL)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()

