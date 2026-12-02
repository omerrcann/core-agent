"""CORE AGENT için penceresiz yerel web sunucusu (core-agent-baslat.bat çalıştırır).

pythonw ile çalışırken konsol olmadığı için sys.stderr None olur ve http.server her
isteği loglamaya çalışırken çöker. Bu yüzden loglar sessizce yutulur.
"""

import functools
import http.server
import os
import sys

if sys.stderr is None:
    sys.stderr = sys.stdout = open(os.devnull, "w")

ROOT = os.path.dirname(os.path.abspath(__file__))
Handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=ROOT)

# Sadece bu bilgisayardan erişilebilsin diye 127.0.0.1'e bağlanır.
with http.server.ThreadingHTTPServer(("127.0.0.1", 8000), Handler) as server:
    server.serve_forever()
