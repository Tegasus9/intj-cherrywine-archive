"""增删角色或迁移站点时用 Python + zxing-cpp 3 重新生成档案和测试二维码。常规构建不需要 Python。"""
from base64 import b64encode
from pathlib import Path
import json
import re

import zxingcpp as qr

root = Path(__file__).resolve().parents[1]
page = (root / "index.html").read_text("utf-8")
base = re.search(r'property="og:url" content="([^"]+)"', page)[1]
characters = (root / "characters.js").read_text("utf-8")
ids = re.findall(r'\bid: "([a-z0-9-]+)"', characters)
assert ids and "quiz" not in ids
routes = {key: "#profile/" + key for key in ids}
routes["quiz"] = "#quiz"
codes = {}
for key, route in routes.items():
    url = base + route
    image = qr.write_barcode_to_image(qr.create_barcode(url, qr.BarcodeFormat.QRCode))
    assert qr.read_barcode(image).text == url
    # 黑点为 1，按行从高位开始，包含四周留白。
    bits = "".join("0" if pixel else "1" for pixel in bytes(image))
    padded = bits + "0" * (-len(bits) % 8)
    data = int(padded, 2).to_bytes(len(padded) // 8, "big")
    codes[key] = [image.shape[0], b64encode(data).decode()]

source = "// 由 scripts/ticket-codes.py 生成 · " + base + "#profile/<id> 或 #quiz\n"
source += "const ticketCodes = " + json.dumps(codes, indent=2) + ";\n"
(root / "ticket-codes.js").write_text(source, encoding="utf-8", newline="\n")
