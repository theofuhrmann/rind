"""Exercise real HTTP routing without binding a network port."""
import io
import json
import re
import unittest
from http.client import HTTPResponse
from types import SimpleNamespace
from urllib.parse import urljoin

from serve import Handler


class PreviewTests(unittest.TestCase):
    def get(self, path):
        request = io.BytesIO(f"GET {path} HTTP/1.0\r\n\r\n".encode())
        reply = io.BytesIO()
        socket = SimpleNamespace(makefile=lambda *args: request, sendall=reply.write)
        class QuietHandler(Handler):
            def log_message(self, *args):
                pass
        QuietHandler(socket, ("127.0.0.1", 8000), SimpleNamespace(folder=None))
        response = HTTPResponse(SimpleNamespace(makefile=lambda *args: io.BytesIO(reply.getvalue())))
        response.begin()
        return response

    def test_project_scope(self):
        prefix = '/projects/rind/'
        redirect = self.get(prefix.rstrip('/'))
        self.assertEqual(redirect.status, 308)
        self.assertEqual(redirect.getheader('Location'), prefix)
        html = self.get(prefix).read().decode()
        self.assertEqual(html, self.get('/').read().decode())
        self.assertIn('manifest.webmanifest', html)
        for asset in re.findall('(?:src|href)="([^"]+)"', html):
            url = urljoin(prefix, asset)
            self.assertTrue(url.startswith(prefix))
            self.assertEqual(self.get(url).status, 200, url)
        manifest = json.loads(self.get(prefix + 'manifest.webmanifest').read())
        for field in ('id', 'scope', 'start_url'):
            self.assertEqual(urljoin(prefix, manifest[field]), prefix)
        for asset in ['sw.js', 'taste.html', 'taste.js', *[i['src'] for i in manifest['icons']]]:
            self.assertEqual(self.get(prefix + asset).status, 200)
        for path in ('vault', '../serve.py', '.vault/journal.bin', 'other/index.html'):
            self.assertEqual(self.get(prefix + path).status, 404)
