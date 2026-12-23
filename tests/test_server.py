import io
import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace
from serve import Handler, verifier

class SyncTests(unittest.TestCase):
    def test_vault(self):
        key='a'*64
        token='Bearer '+verifier(key)
        data=b'RIND1'+bytes(60)
        with tempfile.TemporaryDirectory() as d:
            folder=Path(d)
            (folder/'verifier').write_text(verifier(key))
            def request(method, auth=token, tag=''):
                handler=Handler.__new__(Handler)
                handler.server=SimpleNamespace(folder=folder)
                handler.headers={'Authorization':auth,'Content-Length':str(len(data)),'If-Match':tag}
                handler.rfile=io.BytesIO(data)
                handler.command=method
                result={}
                def reply(code,content=b'',**kw):
                    result.update(code=code,body=content,**kw)
                handler.reply=reply
                handler.vault()
                return result
            self.assertEqual(request('GET','')['code'],401)
            initial=request('GET')
            self.assertEqual(initial['code'],204)
            self.assertEqual(request('PUT',tag=initial['tag'])['code'],204)
            self.assertEqual(request('PUT',tag=initial['tag'])['code'],412)
            self.assertEqual(request('GET')['body'],data)
            self.assertEqual(request('GET','bad')['code'],401)
            self.assertEqual(request('PUT','bad')['code'],401)

