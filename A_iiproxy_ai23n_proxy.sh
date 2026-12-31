#!/bin/sh
# =====================================
=======================================
==                                     
# MODULE : A_iiproxy_ai23n_proxy.sh (AN
DROID / TERMUX NO-FIFO EDITION)
# MODE   : 1-FILE BIN AUTONOME / ZÉRO D
ÉPENDANCE / PERMISSION TOTALE          
# =====================================
=======================================
==                                     

HOST="127.0.0.1"
PORT="8023"
AI_ENDPOINT="${AI_ENDPOINT:-}"

# Génération ou récupération d'un jeton
 persistant pour les sous-processus -e
TOKEN_FILE=***
if [ "$1" != "--handler" ] && [ "$1" !=
 "--exec" ]; then
  TOKEN=***
  [ -z "$TOKEN" ] && TOKEN=***
  printf "%s" "$TOKEN" > "$TOKEN_FILE"
  chmod 600 "$TOKEN_FILE"
else
  TOKEN=***
fi

HTML_UI='<!DOCTYPE html><html lang="fr"
><head><meta charset="UTF-8"><meta name
="viewport" content="width=device-width
,initial-scale=1"><title>A_iiproxy // A
I23N</title>
<style>*{box-sizing:border-box;margin:0
;padding:0}body{background:#090c10;colo
r:#3fb950;font-family:monospace;padding
:12px;display:flex;flex-direction:colum
n;height:100vh}#h{color:#8b949e;border-
bottom:1px solid #30363d;padding-bottom
:8px;margin-bottom:8px;font-size:.8em;d
isplay:flex;justify-content:space-betwe
en}#o{flex:1;overflow-y:auto;white-spac
e:pre-wrap;color:#c9d1d9;line-height:1.
4;font-size:.9em}#i{display:flex;border
-top:1px solid #30363d;padding-top:8px;
margin-top:8px}input{background:transpa
rent;border:none;color:#58a6ff;font-fam
ily:inherit;font-size:1em;flex:1;outlin
e:none;margin-left:8px}.err{color:#f851
49}.ai{color:#a371f7}</style></head>
<body><div id="h"><span>A_iiproxy_ai23n
</span><span>PERMISSION TOTALE</span></
div><div id="o"></div>
<div id="i"><span>zt@ai23n:~$</span><in
put id="c" autofocus autocomplete="off"
 spellcheck="false"></div>
<script>
const o=document.getElementById("o"),c=
document.getElementById("c"),t=new URLS
earchParams(location.search).get("t")||
"";
const p=(m,cl="")=>{const d=document.cr
eateElement("div");d.className=cl;d.tex
tContent=m;o.appendChild(d);o.scrollTop
=o.scrollHeight};
t?p("[OK] PERMISSION TOTALE ACTIVE. Tap
ez help, ai <prompt>, ou toute commande
."):p("[DENY] JETON MANQUANT (?t=***)",
"err");
c.onkeydown=***
if(v==="clear"){o.innerHTML="";return}
try{const r=await fetch("/exec?t="+enco
deURIComponent(t),{method:"POST",body:v
});p(await r.text(),r.ok?(v.startsWith(
"ai ")?"ai":""):"err")}catch(x){p("[ERR
] RUPTURE PROXY","err")}}};
</script></body></html>'

zt_router() {
  raw="$1"
  [ -z "$raw" ] && return 0
  case "$raw" in
    help) echo "MODE : PERMISSION TOTAL
E | PROXY : ai <prompt> | clear"; retur
n 0;;
    ai\ *)
      prompt="${raw#ai }"
      if [ -n "$AI_ENDPOINT" ] && comma
nd -v curl >/dev/null 2>&1; then
        curl -sS -X POST "$AI_ENDPOINT"
 -H "Content-Type: application/json" -d
 "{\"prompt\":\"$prompt\"}" 2>&1
      else
        echo "[AI23N] Prompt reçu: '$pr
ompt' (Définir AI_ENDPOINT pour relayer
)"
      fi
      return 0;;
  esac
  # PERMISSION TOTALE : Exécution direc
te de toutes les commandes et scripts
  sh -c "$raw" 2>&1
  return 0
}

if [ "$1" = "--exec" ]; then
  zt_router "$2"
  exit 0
fi

# MODE HANDLER HTTP (Appelé directement
 par netcat -e sans FIFO)
if [ "$1" = "--handler" ]; then
  read -r req || exit 0
  method=$(printf "%s" "$req" | awk '{p
rint $1}')
  path=$(printf "%s" "$req" | awk '{pri
nt $2}')
  len=0
  while read -r hdr && [ "$hdr" != "$(p
rintf '\r')" ] && [ -n "$hdr" ]; do
    case "$hdr" in Content-Length:*|con
tent-length:*) len=$(printf "%s" "$hdr"
 | awk '{print $2}' | tr -d '\r');; esa
c
  done
  body=""
  [ "$len" -gt 0 ] 2>/dev/null && body=
$(dd bs=1 count="$len" 2>/dev/null)

  case "$path" in
    *"t=${TOKEN}"*)
      if [ "$method" = "POST" ] && [ "$
{path#/exec}" != "$path" ]; then
        out=$(zt_router "$body")
        printf "HTTP/1.1 200 OK\r\nCont
ent-Type: text/plain; charset=utf-8\r\n
Connection: close\r\n\r\n%s" "$out"
      else
        printf "HTTP/1.1 200 OK\r\nCont
ent-Type: text/html; charset=utf-8\r\nC
onnection: close\r\n\r\n%s" "$HTML_UI"
      fi
      ;;
    *)
      printf "HTTP/1.1 403 Forbidden\r\
nContent-Type: text/plain\r\nConnection
: close\r\n\r\n[ZT-DENY] INVALID TOKEN"
      ;;
  esac
  exit 0
fi

# DÉMARRAGE DU SERVEUR TCP NATIF (ZÉRO 
FIFO)
trap 'rm -f "$TOKEN_FILE"; exit 0' INT 
TERM EXIT

echo "=================================
==========================="
echo " [A_iiproxy_ai23n_proxy.sh] ACTIF
 (ANDROID NO-FIFO / PERMISSION TOTALE)"
echo " LOCAL : http://127.0.0.1:${PORT}
/?t=${TOKEN}"
echo "=================================
==========================="

if command -v busybox >/dev/null 2>&1 &
& busybox nc --help 2>&1 | grep -q -- "
-e"; then
  exec busybox nc -ll -p "$PORT" -e "$0
" --handler
elif nc -h 2>&1 | grep -q -- "-e"; then
  while true; do nc -l -p "$PORT" -e "$
0" --handler 2>/dev/null; done
else
  echo "[INFO] Bascule sur moteur Pytho
n natif (aucun FIFO requis)..."
  python3 -c '
import http.server, subprocess, urllib.
parse
TOKEN = ***
HTML = """'"$HTML_UI"'"""
class H(http.server.BaseHTTPRequestHand
ler):
    def log_message(self, *a): pass
    def do_GET(self):
        if f"t={TOKEN}" not in self.pat
h:
            self.send_response(403); se
lf.end_headers(); self.wfile.write(b"[Z
T-DENY]"); return
        self.send_response(200); self.s
end_header("Content-Type","text/html; c
harset=utf-8"); self.end_headers()
        self.wfile.write(HTML.encode())
    def do_POST(self):
        if f"t={TOKEN}" not in self.pat
h:
            self.send_response(403); se
lf.end_headers(); return
        l = int(self.headers.get("Conte
nt-Length",0))
        cmd = self.rfile.read(l).decode
("utf-8","ignore")
        out = subprocess.check_output([
"/bin/sh", "'"$0"'", "--exec", cmd], st
derr=subprocess.STDOUT)
        self.send_response(200); self.s
end_header("Content-Type","text/plain; 
charset=utf-8"); self.end_headers()
        self.wfile.write(out)
http.server.HTTPServer(("127.0.0.1", '"
$PORT"'), H).serve_forever()
'
fi
