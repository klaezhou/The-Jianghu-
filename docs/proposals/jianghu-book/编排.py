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
    '入局': '游戏介绍与开局', '行走': '一轮怎么走', '据点': '据点与门派',
    '人物': '二十四名侠客', '差事': 'NPC 与委托', '货物': '货单与托运',
    '武学': '秘籍与锦囊', '道具': '市集与道具', '事件': '江湖事件',
    '行规': '六域行规', '大会': '武林大会与胜负', '试玩': '四轮短局',
    '速查': '速查与裁定', '地图': '交互地图'
}
CSS = """
*{box-sizing:border-box}
html{scroll-padding-top:1.5rem}
body{margin:0;color:#24372f;background:#f6f3e9;font:17px/1.85 "PingFang SC","Microsoft YaHei",sans-serif}
nav{background:#173e35;color:#faf0d9;position:fixed;inset:0 auto 0 0;width:234px;padding:36px 26px;overflow:auto}
nav strong{font: bold 25px "Songti SC",serif;letter-spacing:2px;display:block;margin:0 0 22px}
nav a,nav button{display:block;text-align:left;color:inherit;padding:4px 0;font-size:15px;text-decoration:none}
nav a:hover,nav a:focus{color:#f6c276;text-decoration:underline}
nav a[aria-current]{color:#f6c276;font-weight:700}nav button{background:none;border:none;cursor:pointer;margin:15px 0 0;border-top:1px solid #778d7c;width:100%}
.index{display:flex;flex-wrap:wrap;gap:8px;margin:14px 0 24px}
.index a{background:#eae6d9;padding:4px 12px;text-decoration:none;font-size:14px}
.index a:hover{text-decoration:underline}
main{margin-left:234px;padding:32px 5vw 100px}
section{max-width:920px;margin:0 auto 60px;border-bottom:1px solid #cbc6b4;padding-bottom:34px}
h1,h2,h3{font-family:"Songti SC",STSong,serif;color:#204636;line-height:1.45}
h1{font-size:clamp(26px,3.2vw,39px);margin-top:0}
h2{font-size:26px;margin-top:2em}
h3{font-size:21px;margin-top:1.8em}
p,ul,ol{margin:.85em 0}li{margin:.45em 0}
a{color:#855327;text-underline-offset:4px}
strong{color:#853b23}
#入局 h1{font-size:clamp(38px,5vw,66px);letter-spacing:.08em;margin-bottom:8px}
#入局>p:nth-of-type(2){font-family:"Songti SC",STSong,serif;font-size:clamp(21px,2vw,28px);line-height:1.6}
#入局>p:nth-of-type(2) strong{color:#204636}
#人物 h3,#事件 h3{border-top:1px solid #ccbfa5;padding-top:18px;margin:0;color:#7c3926}
.entries{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:24px}
.entry{padding:18px;background:#f0ecdf;border-radius:4px;font-size:16px;line-height:1.7}
.entry ul{padding-left:1.4em}
.entry h3{font-size:20px}
.entry p:last-child,.entry ul:last-child{margin-bottom:0}
@media(max-width:980px){.entries{grid-template-columns:1fr}}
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
nav,iframe,.index{display:none}main{padding:0;margin:0}
section{break-before:page;margin:0;border:0}
section:first-child{break-before:auto}.entries{display:block}.entry{break-inside:avoid;padding:10px 0;background:white;font-size:10pt}
h1,h2,h3{break-after:avoid}tr,blockquote{break-inside:avoid}
table{font-size:10pt;min-width:0}th{color:#222;background:#ddd}
.table{overflow:visible}#地图 img{display:block;width:100%}
}
"""

def render_chapter(key):
    text = (ROOT / (key + '.md')).read_text()
    html = markdown.markdown(text, extensions=['tables'])
    if key in ('人物', '事件'):
        groups = re.split(r'(?=<h2>)', html)
        for index, group in enumerate(groups[1:], 1):
            heading, *cards = re.split(r'(?=<h3>)', group)
            entries = ''.join(f'<article class="entry">{card}</article>' for card in cards)
            groups[index] = heading + f'<div class="entries">{entries}</div>'
        html = ''.join(groups)
    if key in ('行走', '人物', '事件', '大会'):
        headings = re.findall(r'<h2>(.*?)</h2>', html)
        links = []
        for number, heading in enumerate(headings):
            anchor = f'{key}-{number}'
            html = html.replace(f'<h2>{heading}</h2>', f'<h2 id="{anchor}">{heading}</h2>', 1)
            links.append(f'<a href="#{anchor}">{heading}</a>')
        html = html.replace('</h1>', '</h1><div class="index">' + ''.join(links) + '</div>', 1)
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
<title>武林 · 江湖客｜玩家规则书</title><style>{CSS}</style></head>
<body><nav aria-label="章节"><strong>武林 · 江湖客</strong>{links}
<button onclick="window.print()">打印规则书</button></nav>
<main>{''.join(sections)}</main>
<script>
const anchors = Array.from(document.querySelectorAll('nav a'))
function markChapter() {{
  const current = anchors.filter(link => document.getElementById(decodeURIComponent(link.hash.slice(1))).getBoundingClientRect().top < 110).pop()
  for (const link of anchors) {{
    if (link === current) link.setAttribute('aria-current','location')
    else link.removeAttribute('aria-current')
  }}
}}
window.addEventListener('scroll', markChapter, {{passive:true}})
markChapter()
</script></body></html>"""

if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('output', type=Path)
    parser.add_argument('--markdown', type=Path)
    args = parser.parse_args()
    args.output.write_text(build(), encoding='utf-8')
    if args.markdown:
        chapters = [(ROOT / (key + '.md')).read_text().strip() for key in CHAPTERS if key != '地图']
        args.markdown.write_text('\n\n---\n\n'.join(chapters) + '\n', encoding='utf-8')
