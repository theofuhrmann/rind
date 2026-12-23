"""Local preview or one private journal behind a trusted HTTPS reverse proxy."""
import hashlib
import hmac
import os
from pathlib import Path
import secrets
from http.server import BaseHTTPRequestHandler, HTTPServer
import sys

ROOT = Path(__file__).resolve().parent / 'web'
PROJECT = '/projects/rind'
TYPES = {'html':'text/html; charset=utf-8','js':'text/javascript','css':'text/css',
         'webmanifest':'application/manifest+json','svg':'image/svg+xml','png':'image/png'}
LIMIT = 64 * 1024 * 1024

def verifier(key):
    return hashlib.sha256(('rind:' + key).encode()).hexdigest()

class Handler(BaseHTTPRequestHandler):
    def reply(self, code, content=b'', kind='application/octet-stream', tag=None):
        self.send_response(code)
        self.send_header('Content-Type', kind)
        if code != 204:
            self.send_header('Content-Length', str(len(content)))
        self.send_header('Cache-Control', 'no-store')
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.send_header('X-Frame-Options', 'DENY')
        self.send_header('Referrer-Policy', 'no-referrer')
        if tag:
            self.send_header('ETag', tag)
        self.end_headers()
        if self.command != 'HEAD':
            self.wfile.write(content)

    def app_path(self):
        path = self.path.partition('?')[0]
        return path[len(PROJECT):] if path.startswith(PROJECT + '/') else path

    def do_GET(self):
        path = self.app_path()
        if path == PROJECT:
            self.send_response(308)
            self.send_header('Location', PROJECT + '/')
            self.end_headers()
            return
        if path == '/vault':
            return self.vault()
        name = 'index.html' if path == '/' else path[1:]
        kind = TYPES.get(name.rsplit('.',1)[-1])
        if not kind or '/' in name or not (ROOT/name).is_file():
            return self.reply(404)
        self.reply(200,(ROOT/name).read_bytes(),kind)

    do_HEAD = do_GET

    def do_PUT(self):
        if self.app_path() != '/vault':
            return self.reply(404)
        self.vault()

    def vault(self):
        folder = self.server.folder
        if not folder:
            return self.reply(404)
        auth = 'Bearer ' + (folder/'verifier').read_text().strip()
        if not hmac.compare_digest(self.headers.get('Authorization','').encode(),auth.encode()):
            return self.reply(401)
        file = folder/'journal.bin'
        data = file.read_bytes() if file.exists() else b''
        tag = '"' + hashlib.sha256(data).hexdigest() + '"'
        if self.command!='PUT':
            return self.reply(200 if data else 204,data,tag=tag)
        if self.headers.get('If-Match')!=tag:
            return self.reply(412)
        length = self.headers.get('Content-Length','')
        if not length.isdigit() or len(length)>9 or not 49<=int(length)<=LIMIT:
            return self.reply(413)
        body=self.rfile.read(int(length))
        if len(body)!=int(length) or not body.startswith(b'RIND1'):
            return self.reply(400)
        temp = folder/'journal.tmp'
        temp.write_bytes(body)
        temp.replace(file)
        self.reply(204)

if __name__=='__main__':
    os.umask(0o077)
    folder=Path(__file__).resolve().parent/'.vault'
    if '--init' in sys.argv:
        folder.mkdir(mode=0o700)
        key=secrets.token_hex(32)
        (folder/'verifier').write_text(verifier(key))
        print('Store this pairing key privately. It is shown once.',key,sep='\n')
        sys.exit()
    server=HTTPServer(('127.0.0.1',8765),Handler)
    server.folder=folder if '--sync' in sys.argv else None
    if server.folder and not (folder/'verifier').is_file():
        sys.exit('Initialize with --init first.')
    preview = 'http://127.0.0.1:8765' + PROJECT + '/'
    print('Rind at ' + preview,flush=True)
    if '--open' in sys.argv:
        import webbrowser
        webbrowser.open(preview)
    server.serve_forever()
