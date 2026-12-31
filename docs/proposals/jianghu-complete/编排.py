"""用 Python 3 和 Markdown 生成离线规则书。输入为同目录的玩家手册和相邻的山河图。"""
from pathlib import Path
from html import escape
import argparse
import base64
import re
import markdown

ROOT = Path(__file__).resolve().parent
WORLD = ROOT.parent / 'jianghu-world'
CHAPTERS = {
    '规则': '完整规则', '首局': '第一次开局', '流程': '流程与裁定',
    '门派': '四派掌门手册', '牌库': '江湖牌库', '六域': '六域行规',
    '地图': '交互地图', '开发': '开发规格'
}
CSS = """
*{box-sizing:border-box}
html{scroll-padding-top:1.5rem}
body{margin:0;color:#24372f;background:#f6f3e9;font:17px/1.85 "PingFang SC","Microsoft YaHei",sans-serif}
nav{background:#173e35;color:#faf0d9;position:fixed;inset:0 auto 0 0;width:234px;padding:36px 26px;overflow:auto}
nav strong{font: bold 25px "Songti SC",serif;letter-spacing:2px;display:block;margin:0 0 22px}
nav a,nav button{display:block;text-align:left;color:inherit;padding:7px 0;font-size:15px;text-decoration:none}
nav a:hover,nav a:focus{color:#f6c276;text-decoration:underline}
nav button{background:none;border:none;cursor:pointer;margin:15px 0 0;border-top:1px solid #778d7c;width:100%}
main{margin-left:234px;padding:32px 5vw 100px}
section{max-width:920px;margin:0 auto 60px;border-bottom:1px solid #cbc6b4;padding-bottom:34px}
h1,h2,h3{font-family:"Songti SC",STSong,serif;color:#204636;line-height:1.45}
h1{font-size:clamp(26px,3.2vw,39px);margin-top:0}
h2{font-size:26px;margin-top:2em}
h3{font-size:21px;margin-top:1.8em}
p,ul,ol{margin:.85em 0}li{margin:.45em 0}
a{color:#855327;text-underline-offset:4px}
strong{color:#853b23}
blockquote{margin:18px 0;padding:5px 18px;border-left:4px solid #b48b55;background:#efe9d9}
.table{overflow:auto}
table{width:100%;border-collapse:collapse;font-size:15px;line-height:1.7;text-align:left}
td,th{border-bottom:1px solid #d5d0bd;padding:9px 10px;vertical-align:top}
th{background:#214b3d;color:white}
tr:nth-child(even){background:#edeadd}
td:first-child{font-weight:600;min-width:5em}
iframe{border:0;width:100%;height:82vh;min-height:580px}
#地图{max-width:none}#地图 img{display:none}
@media(max-width:800px){
nav{position:sticky;top:0;width:100%;padding:8px 14px;display:flex;gap:18px;align-items:center;white-space:nowrap}
nav a,nav button{font-size:14px;margin:0;border:0}
nav strong{display:none}
main{padding:24px 5vw;margin:0}body{font-size:16px}html{scroll-padding-top:70px}
td,th{padding:8px}table{min-width:450px}
}
@media print{
@page{size:A4;margin:16mm}
body{background:white;font-size:11pt;line-height:1.55}
nav,iframe{display:none}main{padding:0;margin:0}
section{break-before:page;margin:0;border:0}
section:first-child{break-before:auto}
h1,h2,h3{break-after:avoid}tr,blockquote{break-inside:avoid}
table{font-size:10pt;min-width:0}th{color:#222;background:#ddd}
.table{overflow:visible}#地图 img{display:block;width:100%}
}
"""

def render_chapter(key):
    text = (ROOT / (key + '.md')).read_text()
    html = markdown.markdown(text, extensions=['tables'])
    if key == '首局':
        example = (ROOT / '保单.html').read_text()
        html = html.replace('<h2>桌面准备</h2>', example + '<h2>桌面准备</h2>')
    for name in CHAPTERS:
        html = html.replace(f'href="{name}.md"', f'href="#{name}"')
    html = html.replace('href="../jianghu-world/地图.html"', 'href="#地图"')
    html = html.replace('href="../jianghu-world/地图说明.md"', 'href="#地图"')
    html = html.replace('href="../jianghu-world/world.json"', 'href="#地图"')
    html = html.replace('<table>', '<div class="table"><table>').replace('</table>', '</table></div>')
    assert not re.search(r'href="(?!#)', html), key
    return html

def map_chapter():
    html = (WORLD / '地图.html').read_text()
    for name in ('山河.js', '绘图.js'):
        source = (WORLD / name).read_text()
        html = html.replace(f'<script src="{name}"></script>', f'<script>{source}</script>')
    data = base64.b64encode((WORLD / 'world.json').read_bytes()).decode()
    html = html.replace('href="world.json" download', f'href="data:application/json;base64,{data}" download="world.json"')
    image = base64.b64encode((WORLD / '武林-山河图.png').read_bytes()).decode()
    return (f'<h1>山河图</h1><p>点选格子查看脚程，设为起点后再选终点。'
            f'这里展示基础地图，分舵和大会驿路按实际对局另算。</p>'
            f'<iframe title="交互地图" srcdoc="{escape(html, quote=True)}"></iframe>'
            f'<img alt="山河图" src="data:image/png;base64,{image}">')

def build():
    links = ''.join(f'<a href="#{key}">{label}</a>' for key, label in CHAPTERS.items())
    sections = []
    for key in CHAPTERS:
        content = map_chapter() if key == '地图' else render_chapter(key)
        sections.append(f'<section id="{key}">{content}</section>')
    return f"""<!doctype html>
<html lang="zh-CN"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>武林 · 山河争衡｜规则书 1.2</title><style>{CSS}</style></head>
<body><nav aria-label="章节"><strong>山河争衡</strong>{links}
<button onclick="window.print()">打印规则书</button></nav>
<main>{''.join(sections)}</main></body></html>"""

if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    args.output.write_text(build(), encoding='utf-8')
