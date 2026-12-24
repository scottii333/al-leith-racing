# Serves the game on this computer for testing, always fresh and never from the browser's memory.
# With --phone it also answers phones on the same Wi-Fi, and then only the game itself, not the tools.
import http.server, sys, os, urllib.parse
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
PHONE = '--phone' in sys.argv
PORT = 8096 if PHONE else 8095
GAME = ('/index.html', '/game.css', '/js/', '/assets/', '/vendor/')

class H(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, '.js': 'text/javascript', '.webp': 'image/webp', '.glb': 'model/gltf-binary'}

    def send_head(self):
        if PHONE:
            path = urllib.parse.unquote(urllib.parse.urlsplit(self.path).path)
            if path != '/' and ('..' in path or path.endswith('/') or not path.startswith(GAME)):
                self.send_error(404)
                return None
        return super().send_head()

    def list_directory(self, path):
        self.send_error(404)
        return None

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

    def log_message(self, *a): pass

http.server.ThreadingHTTPServer.request_queue_size = 128
http.server.ThreadingHTTPServer(('0.0.0.0' if PHONE else '127.0.0.1', PORT), H).serve_forever()
