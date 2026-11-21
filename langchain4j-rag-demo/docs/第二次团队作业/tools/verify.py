"""Static delivery checks; does not claim production or MySQL execution tests."""
from pathlib import Path
import re, json, hashlib, zipfile, subprocess
from pypdf import PdfReader
from PIL import Image,ImageDraw,ImageOps

ROOT=Path(__file__).resolve().parents[1]
QA=ROOT.parents[1]/'tmp'/'assignment2-qa'
NODE='C:/Users/huang/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node.exe'
report={'scope':'文档、图源、原型文件与JavaScript语法静态检查；不连接MySQL或模型，不表示全部业务交互通过','pdf':{},'images':0,'uml_sources':0,'js_checked':0}
for p in ROOT.glob('*.pdf'):
    r=PdfReader(p);text=[page.extract_text() for page in r.pages]
    assert all(len(s)>200 for s in text), 'unexpected near-empty page'
    assert all('硅基打工人' in s for s in text)
    report['pdf'][p.name]={'pages':len(r.pages),'text_characters':sum(map(len,text))}
for p in ROOT.glob('*.md'):
    for link in re.findall(r'!\[[^]]*\]\(([^)]+)\)',p.read_text(encoding='utf-8')):
        assert (p.parent/link).is_file(),(p,link)
png=list((ROOT/'figures').glob('*.png'));uml=list((ROOT/'uml').glob('*.puml'))
assert len(png)==len(uml)==11
for p in png:
    assert p.with_suffix('.svg').exists()
    Image.open(p).verify()
report['images']=len(png);report['uml_sources']=len(uml)
for p in (ROOT/'prototype').rglob('*.js'):
    result=subprocess.run([NODE,'--check',str(p)],capture_output=True)
    assert result.returncode==0,(p,result.stderr)
    report['js_checked']+=1
manifest=json.loads((ROOT/'原型文件校验.json').read_text(encoding='utf-8'))
for file,sha in manifest['files'].items():assert hashlib.sha256((ROOT/'prototype'/file).read_bytes()).hexdigest()==sha
missing=[]
for p in (ROOT/'prototype').rglob('*.html'):
    for link in re.findall(r'(?:src|href)=[\'"]([^\'"]+)',p.read_text(encoding='utf-8')):
        if re.match(r'^(https?:|#|data:|mailto:)',link):continue
        target=link.split('?')[0].split('#')[0]
        if target and not (p.parent/target).exists():missing.append(str(p.relative_to(ROOT))+' -> '+target)
report['static_missing_links']=missing
report['known_unexported_admin_pages']=['admin/cache.html','admin/knowledge.html']
report['browser_verified']=['首页文字与视觉布局可见','热门院校卡片加载后可见','点击AI助手后抽屉展开']
report['browser_not_verified']=['其余页面逐项操作','原型公网分享访问','生产API与数据库运行','SQL迁移执行']
(ROOT/'交付校验记录.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')

# Full-size page montages for visual inspection, excluding old render leftovers.
QA.mkdir(exist_ok=True,parents=True)
for prefix,name in [('system','硅基打工人_系统设计说明书.pdf'),('db','硅基打工人_数据库设计说明书.pdf')]:
    count=len(PdfReader(ROOT/name).pages)
    for start in range(1,count+1,4):
        images=[Image.open(QA/f'{prefix}-{i:02}.png').convert('RGB') for i in range(start,min(count+1,start+4))]
        w=max(im.width for im in images);h=max(im.height for im in images)
        out=Image.new('RGB',(w*2+20,h*2+70),'#d1d5db');d=ImageDraw.Draw(out)
        for j,im in enumerate(images):
            x=j%2*(w+20);y=j//2*(h+35)
            out.paste(im,(x,y+25));d.text((x+10,y+5),f'{prefix} page {start+j}',fill='black')
        out.save(QA/f'{prefix}-review-{start:02}.png')
print(json.dumps(report,ensure_ascii=False,indent=2))
