from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Lock
from time import monotonic
from urllib.request import urlopen
import os
import re

OFFICES = {"130000", "270000", "016000", "400000", "471000"}
CACHE = {}
LOCK = Lock()
LIMIT = 512 * 1024

class AquariumServer(SimpleHTTPRequestHandler):
    def do_GET(self):
        if not self.path.startswith("/jma/"):
            return super().do_GET()
        match = re.fullmatch(r"/jma/([0-9]{6})[.]json", self.path)
        if not match or match[1] not in OFFICES:
            return self.send_error(404)
        office = match[1]
        try:
            with LOCK:
                when, data = CACHE.get(office, (0, None))
                if data is None or monotonic() - when >= 1800:
                    url = "https://www.jma.go.jp/bosai/warning/data/r8/" + office + ".json"
                    with urlopen(url, timeout=7) as response:
                        data = response.read(LIMIT + 1)
                    if len(data) > LIMIT:
                        return self.send_error(502)
                    CACHE[office] = monotonic(), data
        except OSError:
            return self.send_error(502)
        self.send_response(200)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

if __name__ == "__main__":
    os.chdir(Path(__file__).resolve().parent)
    print("Aquarium: http://localhost:8765/ (LAN port 8765)", flush=True)
    ThreadingHTTPServer(("0.0.0.0", 8765), AquariumServer).serve_forever()
