import json, re, os, sys, time, urllib.request
from concurrent.futures import ThreadPoolExecutor
KEY = os.environ["XAI_API_KEY"]
phrases = json.load(open("phrases.json"))
os.makedirs("public/audio", exist_ok=True)
def slug(t):
    return re.sub(r"[^a-z0-9]+", "-", t.lower()).strip("-")[:60]
names = {}; used = set()
for p in phrases:
    s = slug(p); base = s; k = 2
    while s in used:
        s = f"{base}-{k}"; k += 1
    used.add(s); names[p] = s + ".mp3"
def gen(p):
    path = os.path.join("public/audio", names[p])
    body = json.dumps({"text": p, "voice_id": "eve", "language": "en"}).encode()
    for attempt in range(5):
        try:
            req = urllib.request.Request("https://api.x.ai/v1/tts", data=body, headers={"Authorization": f"Bearer {KEY}", "Content-Type": "application/json"})
            data = urllib.request.urlopen(req, timeout=60).read()
            if len(data) > 1024 and data[:3] == b"ID3" or (len(data) > 1024 and data[0] == 0xFF):
                open(path, "wb").write(data); return True
        except Exception as e:
            print("retry", p, e, file=sys.stderr)
        time.sleep(1.5 * (attempt + 1))
    print("FAILED", p, file=sys.stderr); return False
with ThreadPoolExecutor(8) as ex:
    res = list(ex.map(gen, phrases))
json.dump(names, open("voice_names.json", "w"), indent=1, ensure_ascii=False)
print("ok", sum(res), "of", len(phrases))
