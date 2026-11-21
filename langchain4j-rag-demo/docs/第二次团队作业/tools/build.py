"""Rebuild editable diagrams and PDFs using bundled Python, ReportLab and Pillow."""
from pathlib import Path
import math, re, html, zipfile, hashlib, json
from PIL import Image, ImageDraw, ImageFont
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.styles import ParagraphStyle
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, Image as RLImage, PageBreak, KeepTogether
from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER

ROOT = Path(__file__).resolve().parents[1]
FIG = ROOT/'figures'
UML = ROOT/'uml'
FIG.mkdir(exist_ok=True)
UML.mkdir(exist_ok=True)
FONT = 'C:/Windows/Fonts/msyh.ttc'
INK='#23364d'; BLUE='#eaf2fc'; GRAY='#f4f6f8'; EDGE='#52677c'

class Diagram:
    def __init__(self,name,title,h=760):
        self.name=name; self.w=1400; self.h=h
        self.im=Image.new('RGB',(self.w,h),'white'); self.d=ImageDraw.Draw(self.im)
        self.svg=[f'<svg xmlns="http://www.w3.org/2000/svg" width="1400" height="{h}" viewBox="0 0 1400 {h}"><rect width="1400" height="{h}" fill="white"/>']
        self.text(700,34,title,34,anchor='mm')
    def text(self,x,y,t,size=25,anchor='mm',fill=INK):
        font=ImageFont.truetype(FONT,size)
        lines=t.split('\n')
        for i,line in enumerate(lines):
            yy=y+i*(size+8)
            self.d.text((x,yy),line,font=font,fill=fill,anchor=anchor)
            a='middle' if anchor.startswith('m') else 'start'
            self.svg.append(f'<text x="{x}" y="{yy}" text-anchor="{a}" dominant-baseline="central" font-family="Microsoft YaHei,sans-serif" font-size="{size}" fill="{fill}">{html.escape(line)}</text>')
    def rect(self,x,y,w,h,fill=BLUE,dash=False):
        self.d.rectangle((x,y,x+w,y+h),fill=fill,outline=EDGE,width=2)
        self.svg.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{fill}" stroke="{EDGE}" stroke-width="2"'+(' stroke-dasharray="9 6"' if dash else '')+'/>')
    def box(self,x,y,w,h,t,fill=BLUE,size=26,dash=False):
        self.rect(x,y,w,h,fill,dash); n=t.count('\n')+1
        self.text(x+w/2,y+h/2-(n-1)*(size+8)/2,t,size)
    def line(self,pts,dash=False,width=2):
        self.d.line(pts,fill=EDGE,width=width)
        self.svg.append('<polyline points="'+' '.join(f'{x},{y}' for x,y in pts)+f'" fill="none" stroke="{EDGE}" stroke-width="{width}"'+(' stroke-dasharray="8 6"' if dash else '')+'/>')
    def arrow(self,a,b,label='',dash=False,offset=-20,size=23):
        self.line([a,b],dash)
        ang=math.atan2(b[1]-a[1],b[0]-a[0]); L=13
        p1=(b[0]-L*math.cos(ang-.45),b[1]-L*math.sin(ang-.45)); p2=(b[0]-L*math.cos(ang+.45),b[1]-L*math.sin(ang+.45))
        self.line([p1,b,p2])
        if label:self.text((a[0]+b[0])/2,(a[1]+b[1])/2+offset,label,size)
    def ellipse(self,x,y,w,h,t='',size=25):
        self.d.ellipse((x,y,x+w,y+h),fill='white',outline=EDGE,width=2)
        self.svg.append(f'<ellipse cx="{x+w/2}" cy="{y+h/2}" rx="{w/2}" ry="{h/2}" fill="white" stroke="{EDGE}" stroke-width="2"/>')
        if t:self.text(x+w/2,y+h/2,t,size)
    def diamond(self,cx,cy,w,h,t):
        pts=[(cx,cy-h/2),(cx+w/2,cy),(cx,cy+h/2),(cx-w/2,cy)]
        self.d.polygon(pts,fill='white',outline=EDGE,width=2)
        self.svg.append('<polygon points="'+' '.join(f'{x},{y}' for x,y in pts)+'" fill="white" stroke="'+EDGE+'"/>')
        self.text(cx,cy,t,24)
    def dot(self,x,y,end=False):
        if end:self.ellipse(x-15,y-15,30,30)
        self.d.ellipse((x-9,y-9,x+9,y+9),fill=INK)
        self.svg.append(f'<circle cx="{x}" cy="{y}" r="9" fill="{INK}"/>')
    def actor(self,x,y,label):
        self.ellipse(x-17,y,34,34);self.line([(x,y+34),(x,y+100)])
        self.line([(x-35,y+60),(x+35,y+60)]);self.line([(x-32,y+140),(x,y+100),(x+32,y+140)])
        self.text(x,y+165,label,25)
    def save(self,source):
        self.im.save(FIG/(self.name+'.png'))
        (FIG/(self.name+'.svg')).write_text('\n'.join(self.svg)+ '</svg>',encoding='utf-8')
        (UML/(self.name+'.puml')).write_text('@startuml\nskinparam defaultFontName Microsoft YaHei\n'+source+'\n@enduml\n',encoding='utf-8')

def diagrams():
    d=Diagram('01-架构','图1 知愿系统分层架构',780)
    layers=[(100,'页面层','首页　院校分数　AI分析　助手抽屉'),(245,'控制层','UniversityController　ChatController　ChatHistoryController'),(390,'服务层','UniversityAdmissionService　AI服务工厂　ChatHistoryService'),(535,'数据访问与适配','MyBatis Mapper　RedisChatMemoryStore　模型与HTTP适配')]
    for y,n,t in layers:
        d.box(80,y,230,95,n);d.box(345,y,975,95,t,size=25)
        if y<535:d.arrow((835,y+95),(835,y+145))
    for x,t in [(80,'MySQL'),(405,'Redis'),(730,'录取数据接口'),(1055,'模型服务')]:d.box(x,690,265,65,t,GRAY)
    for x in [210,535,860,1185]:d.arrow((x,630),(x,690))
    d.save('component 页面层\ncomponent 控制层\ncomponent 服务层\ncomponent 数据适配层\ndatabase MySQL\ndatabase Redis\ncloud 录取接口\ncloud 模型服务\n页面层 --> 控制层\n控制层 --> 服务层\n服务层 --> 数据适配层\n数据适配层 --> MySQL\n数据适配层 --> Redis\n数据适配层 --> 录取接口\n数据适配层 --> 模型服务')

    d=Diagram('02-导航','图2 现有原型导航与设计边界',650)
    d.box(510,100,380,80,'前台导航');
    for x,t in [(80,'首页'),(490,'院校分数'),(900,'AI 志愿分析')]:d.box(x,270,350,80,t);d.arrow((700,180),(x+175,270))
    d.box(490,440,350,80,'专业详情弹窗');d.arrow((665,350),(665,440))
    d.box(900,440,350,80,'全局 AI 助手');d.arrow((1075,350),(1075,440))
    d.box(80,440,350,80,'后台登录 → 运行概览',GRAY,size=24)
    d.text(700,595,'缓存管理、知识库管理：仅设计；导出包缺少页面',25)
    d.save('rectangle 前台 {\n[首页]\n[院校分数]\n[AI志愿分析]\n[专业详情]\n[AI助手]\n[院校分数] --> [专业详情]\n[AI志愿分析] --> [AI助手]\n}\nrectangle 后台 {\n[模拟登录] --> [运行概览]\n}\nnote bottom: 缓存与知识库管理页面未导出')

    d=Diagram('03-用例','图3 系统用例图',830)
    d.rect(290,85,820,680,'white');d.text(700,112,'知愿系统边界',26)
    d.actor(130,230,'考生 / 家长');d.actor(1240,420,'管理员')
    for x,y,t in [(360,170,'查询院校'),(360,295,'查询专业'),(360,420,'志愿分析'),(360,545,'继续追问'),(780,205,'校验信息'),(780,350,'查询数据'),(780,510,'运行概览'),(780,635,'数据管理')]:
        d.ellipse(x,y,260,74,t)
    for y in [207,332,457,582]:d.line([(170,310),(360,y)])
    d.arrow((620,457),(780,242),'«include»',True,offset=-17,size=21)
    d.arrow((620,470),(780,387),'«include»',True,offset=22,size=21)
    d.line([(1200,500),(1040,547)]);d.line([(1200,510),(1040,672)])
    d.text(920,740,'管理用例：拟实现',23)
    d.save('left to right direction\nactor "考生 / 家长" as U\nactor 管理员 as A\nrectangle 知愿 {\nusecase 查询院校 as S\nusecase 查询专业 as M\nusecase 志愿分析 as P\nusecase 继续追问 as C\nusecase 校验信息 as V\nusecase 查询数据 as D\nusecase "运行概览（拟实现）" as O\nusecase "数据管理（拟实现）" as G\n}\nU -- S\nU -- M\nU -- P\nU -- C\nP ..> V : <<include>>\nP ..> D : <<include>>\nA -- O\nA -- G')

    d=Diagram('04-查询活动','图4 专业查询活动图',650)
    d.dot(80,165);d.arrow((90,165),(150,165));d.box(150,120,300,90,'解析院校、省份、年份',size=24)
    d.arrow((450,165),(520,165));d.diamond(650,165,260,105,'缓存可读？')
    d.arrow((780,165),(930,165),'是');d.box(930,120,350,90,'读取完整专业列表',size=25)
    d.arrow((650,220),(650,350),'否',offset=-3);d.box(475,350,350,90,'请求外部录取来源',size=25)
    d.arrow((825,395),(930,395));d.box(930,350,350,90,'尽力写回缓存',size=25)
    d.line([(1105,210),(1340,210),(1340,535),(1105,535)]);d.arrow((1105,440),(1105,500))
    d.box(500,500,780,80,'按科类、关键词筛选；返回列表或空结果',size=26)
    d.arrow((500,540),(170,540));d.dot(150,540,True)
    d.text(700,615,'读取失败尝试来源；写回失败不阻断返回；来源异常按错误或空结果处理',23)
    d.save('start\n:解析院校、省份、年份;\nif (缓存可读?) then (是)\n:读取完整列表;\nelse (否)\n:请求外部来源;\n:尽力写回缓存;\nendif\n:按科类和专业关键词筛选;\n:返回列表或空结果;\nstop')

    d=Diagram('05-分析活动','图5 AI 志愿分析活动图',650)
    d.dot(70,155);d.arrow((80,155),(130,155));d.box(130,110,270,90,'填写并校验信息',size=25)
    d.arrow((400,155),(460,155));d.diamond(565,155,210,100,'通过？')
    d.arrow((565,205),(565,300),'是',offset=-5);d.box(400,300,330,90,'恢复记忆并保存消息',size=25)
    d.arrow((670,155),(850,155),'否');d.box(850,110,380,90,'提示错误并保留输入',size=25)
    d.arrow((730,345),(850,345));d.box(850,300,380,90,'模型生成与工具查证',size=25)
    d.arrow((1040,390),(1040,495));d.box(850,495,380,90,'流式展示并支持追问',size=25)
    d.arrow((850,540),(700,540));d.diamond(570,540,260,95,'正常完成？')
    d.arrow((440,540),(350,540),'是');d.box(80,500,270,80,'保存完整 AI 回复',size=24)
    d.arrow((570,585),(570,620));d.text(800,622,'否：停止或错误提示，部分回复未保证落库',22)
    d.save('start\n:填写并校验信息;\nif (通过?) then (是)\n:恢复记忆并保存当前用户消息;\n:模型生成与工具查证;\n:流式展示;\nif (正常完成?) then (是)\n:保存完整AI回复;\nelse (否)\n:停止或错误提示;\nendif\nelse (否)\n:提示错误并保留输入;\nendif\nstop')

    d=Diagram('06-类图','图6 已实现核心类依赖图',1030)
    def cls(x,y,w,name,methods):
        h=75+len(methods)*40;d.rect(x,y,w,h,'white');d.box(x,y,w,60,name,BLUE,size=22)
        for i,m in enumerate(methods):d.text(x+15,y+90+i*40,m,21,anchor='lm')
        return h
    cls(70,110,420,'ChatController',['+chat(memoryId, message)','+analysis(profile)'])
    cls(850,110,480,'AiRagDemoServiceFactory',['+createAiRagDemoService(id)'])
    cls(70,385,420,'ChatHistoryService',['+save(message)','+listBySessionId(id)','+restoreMemory(id)'])
    cls(850,360,480,'UniversityAdmissionTool',['+searchUniversity(name)','+getMajorScores(...)','+getSchoolMinScore(...)'])
    cls(850,660,480,'UniversityAdmissionService',['+searchUniversities(...)','+getMajorScoresBySchoolId(...)'])
    cls(70,730,420,'ChatHistoryMapper',['+insert(history)','+listBySessionId(id)'])
    d.arrow((490,160),(850,160),'创建服务',offset=-25)
    d.arrow((280,265),(280,385),'保存历史',offset=0)
    d.arrow((850,205),(490,430),'恢复记忆',offset=-20)
    d.arrow((1090,225),(1090,360),'注入工具',offset=0)
    d.arrow((1090,555),(1090,660),'复用服务',offset=0)
    d.arrow((280,580),(280,730),'读写',offset=0)
    d.text(700,970,'UniversityController → UniversityAdmissionService → UniversityScoreCacheMapper',23)
    d.save('class ChatController {\n+chat(memoryId,message)\n+analysis(profile)\n}\nclass AiRagDemoServiceFactory {\n+createAiRagDemoService(id)\n}\nclass ChatHistoryService {\n+save(message)\n+listBySessionId(id)\n+restoreMemory(id)\n}\nclass UniversityAdmissionTool {\n+searchUniversity(name)\n+getMajorScores(...)\n+getSchoolMinScore(...)\n}\nclass UniversityAdmissionService {\n+searchUniversities(...)\n+getMajorScoresBySchoolId(...)\n}\nclass ChatHistoryMapper\nclass UniversityController\nclass UniversityScoreCacheMapper\nChatController --> AiRagDemoServiceFactory\nChatController --> ChatHistoryService\nAiRagDemoServiceFactory --> ChatHistoryService\nAiRagDemoServiceFactory --> UniversityAdmissionTool\nUniversityAdmissionTool --> UniversityAdmissionService\nChatHistoryService --> ChatHistoryMapper\nUniversityController --> UniversityAdmissionService\nUniversityAdmissionService --> UniversityScoreCacheMapper')

    def seq(name,title,labels,messages,h=760):
        d=Diagram(name,title,h);xs=[95+i*1210/(len(labels)-1) for i in range(len(labels))]
        for x,t in zip(xs,labels):d.box(x-87,95,174,74,t,BLUE,size=23);d.line([(x,169),(x,h-45)],True)
        for y,a,b,t,ret in messages:d.arrow((xs[a],y),(xs[b],y),t,ret,-19,23)
        return d
    d=seq('07-AI时序','图7 AI 分析时序图',['页面','控制器','服务工厂','历史服务','AI / 工具'],[
        (220,0,1,'1 分析请求',False),(290,1,2,'2 创建服务',False),(360,2,3,'3 恢复旧记忆',False),
        (430,1,3,'4 保存当前用户消息',False),(500,1,4,'5 对话与工具查询',False),
        (585,4,0,'6 分段输出',True),(680,1,3,'7 正常完成后保存 AI 回复',False)],820)
    d.save('actor 页面\nparticipant ChatController as C\nparticipant AiRagDemoServiceFactory as F\nparticipant ChatHistoryService as H\nparticipant "AI服务与工具" as A\n页面 -> C : 分析请求\nC -> F : 创建服务\nF -> H : 恢复旧记忆\nC -> H : 保存当前用户消息\nC -> A : 对话并按需查工具\nA --> 页面 : 分段输出\nC -> H : 正常完成后保存AI回复')
    d=seq('08-缓存时序','图8 专业分数缓存时序图',['页面 / 工具','院校服务','MySQL缓存','录取来源'],[
        (220,0,1,'查询专业',False),(300,1,2,'读取三元组缓存',False),(380,2,1,'命中：返回 JSON',True),
        (470,1,3,'未命中或损坏：拉取',False),(550,3,1,'完整专业列表',True),(630,1,2,'尽力写回',False),(710,1,0,'筛选科类与关键词后返回',True)],800)
    d.text(700,775,'命中时跳过拉取与写回；写回失败不阻断返回',22)
    d.save('participant "页面或工具" as P\nparticipant UniversityAdmissionService as S\ndatabase MySQL as D\nparticipant 录取来源 as E\nP -> S : 查询专业\nS -> D : 按院校省份年份查询\nalt 缓存命中且JSON可读\nD --> S : 完整列表\nelse 缓存未命中或损坏\nS -> E : 拉取完整列表\nE --> S : 结果\nS -> D : 尽力写回\nend\nS --> P : 按科类和关键词筛选后返回')

    d=Diagram('09-协作','图9 AI 对象协作图 通信图',820)
    d.box(70,115,340,90,':页面');d.box(540,115,350,90,':ChatController',size=25);d.box(1030,115,310,90,':服务工厂')
    d.box(1030,400,310,90,':历史服务');d.box(540,400,350,90,':AI服务');d.box(70,400,340,90,':查询工具')
    d.box(70,665,340,90,':院校服务');
    d.arrow((410,145),(540,145),'1 请求',offset=-24)
    d.arrow((890,145),(1030,145),'1.1 创建',offset=-24)
    d.arrow((1185,205),(1185,400),'1.1.1 恢复',offset=0)
    d.arrow((840,205),(1080,400),'1.2 保存用户',offset=-20,size=22)
    d.arrow((715,205),(715,400),'2 对话',offset=0)
    d.arrow((540,445),(410,445),'2.1 查询',offset=-24)
    d.arrow((240,490),(240,665),'2.1.1 查分',offset=0)
    d.arrow((540,410),(290,205),'3 流式返回',offset=-22)
    d.line([(890,175),(970,175),(970,565),(1185,565)])
    d.arrow((1185,565),(1185,490))
    d.text(1080,602,'4 正常完成后保存',22)
    d.text(850,700,'编号描述消息次序与嵌套调用\n4 仅在正常完成时执行',25)
    d.save('object ":页面" as P\nobject ":ChatController" as C\nobject ":服务工厂" as F\nobject ":历史服务" as H\nobject ":AI服务" as A\nobject ":查询工具" as T\nobject ":院校服务" as S\nP --> C : 1 请求\nC --> F : 1.1 创建\nF --> H : 1.1.1 恢复\nC --> H : 1.2 保存用户\nC --> A : 2 对话\nA --> T : 2.1 查询\nT --> S : 2.1.1 查分\nA --> P : 3 流式返回\nC --> H : 4 正常完成保存')

    d=Diagram('10-部署','图10 逻辑部署图',740)
    d.box(70,290,270,110,'«device»\n浏览器',GRAY);d.box(520,250,360,180,'«executionEnvironment»\nJava 21 / Spring Boot\n静态页面与应用 Jar',size=24)
    for x,y,t in [(1080,100,'«database»\nMySQL'),(1080,270,'«database»\nRedis'),(1080,440,'«external»\n录取数据接口'),(1080,610,'«external»\n模型服务')]:d.box(x,y,260,95,t,size=24);d.arrow((880,335),(1080,y+48))
    d.arrow((340,345),(520,345),'HTTP(S)',offset=-25)
    d.text(550,600,'部署配置不写入公开文档\nRAG 为可选依赖',25)
    d.save('node 浏览器 as B\nnode "Java21 Spring Boot" as A {\nartifact "应用Jar与静态页面"\n}\ndatabase MySQL as D\ndatabase Redis as R\ncloud 录取数据接口 as E\ncloud 模型服务 as M\nB --> A : HTTP(S)\nA --> D\nA --> R\nA --> E\nA --> M')

    d=Diagram('11-ER','图11 现有与目标实体关系图',1000)
    d.box(70,120,500,145,'chat_history [现有]\nPK id / sessionId\nmessage / messageType',size=27)
    d.box(800,120,520,145,'university_score_cache [现有]\nPK id / UK school,province,year\nscore_data',size=25)
    d.rect(35,365,1330,560,'#fafbfd',True);d.text(700,400,'虚线区域：拟新增实体；跨区域关系尚未落库',26)
    d.box(70,470,500,145,'chat_session\nPK id / UK public_token_hash\nstatus / title',size=26)
    d.box(800,470,520,145,'data_source\nPK id / source_url\nverified_at / enabled',size=26)
    d.box(70,735,500,145,'admin_account\nPK id / UK username\npassword_hash / enabled',size=26)
    d.box(800,735,520,145,'knowledge_document\nPK id / FK source_id\nFK maintainer_id / version',size=26)
    d.arrow((320,470),(320,265),'1 → 0..* 消息',True,offset=0,size=24)
    d.arrow((1060,470),(1060,265),'0..1 → 0..* 缓存',True,offset=0,size=23)
    d.arrow((1060,615),(1060,735),'1 → 0..* 文档',offset=0,size=24)
    d.arrow((570,810),(800,810),'0..1 → 0..*',offset=-26,size=22)
    d.text(700,965,'箭头父实体指向子实体；数字为基数；两张现有表彼此无外键',24)
    d.save('entity "chat_history [现有]" as H {\n*id : BIGINT <<PK>>\nsessionId : BIGINT\nmessage : TEXT\nmessageType : VARCHAR\n}\nentity "university_score_cache [现有]" as C {\n*id : BIGINT <<PK>>\nschool_id\nprovince_id\nyear\nscore_data\n}\npackage "拟新增" {\nentity chat_session as S {\n*id <<PK>>\npublic_token_hash <<UK>>\n}\nentity data_source as D {\n*id <<PK>>\nsource_url\n}\nentity admin_account as A {\n*id <<PK>>\nusername <<UK>>\n}\nentity knowledge_document as K {\n*id <<PK>>\nsource_id <<FK>>\nmaintainer_id <<FK>>\n}\n}\nS ||..o{ H : 目标会话归属\nD |o..o{ C : 目标缓存来源\nD ||--o{ K : 文档来源\nA |o--o{ K : 维护者')

def pdf(md):
    pdfmetrics.registerFont(TTFont('ZH','C:/Windows/Fonts/simhei.ttf'))
    normal=ParagraphStyle('Body',fontName='ZH',fontSize=10.3,leading=17,spaceAfter=7,wordWrap='CJK',textColor=colors.HexColor('#202c3a'))
    styles={
        'body':normal,
        'h1':ParagraphStyle('Title',parent=normal,fontSize=24,leading=36,spaceAfter=26,textColor=colors.black),
        'h2':ParagraphStyle('H2',parent=normal,fontSize=17,leading=25,spaceBefore=7,spaceAfter=14,textColor=colors.black,keepWithNext=True),
        'h3':ParagraphStyle('H3',parent=normal,fontSize=12,leading=20,spaceBefore=9,spaceAfter=8,textColor=colors.black,keepWithNext=True),
        'cell':ParagraphStyle('Cell',parent=normal,fontSize=8.8,leading=14,spaceAfter=0),
        'caption':ParagraphStyle('Caption',parent=normal,fontSize=9,leading=14,alignment=TA_CENTER,spaceAfter=9),
    }
    def clean(t):
        t=html.escape(t)
        t=re.sub(r'`([^`]+)`',r'\1',t)
        t=re.sub(r'\*\*([^*]+)\*\*',r'<b>\1</b>',t)
        t=re.sub(r'\[([^\]]+)\]\(([^)]+)\)',r'\1',t)
        # Break long identifiers / URLs safely for narrow cells.
        t=re.sub(r'([A-Za-z0-9_./?=&%:-]{24,})',lambda m:'<wbr/>'.join(m.group()[i:i+18] for i in range(0,len(m.group()),18)),t)
        return t
    lines=md.read_text(encoding='utf-8').splitlines();story=[];i=0
    while i<len(lines):
        s=lines[i].strip();i+=1
        if not s:continue
        if s=='<!-- PAGE -->':story.append(PageBreak());continue
        if s.startswith('|'):
            raw=[s]
            while i<len(lines) and lines[i].strip().startswith('|'):raw.append(lines[i].strip());i+=1
            rows=[[v.strip() for v in r.strip('|').split('|')] for r in raw if not re.match(r'^\|[ :|\-]+\|$',r)]
            n=len(rows[0]);widths=([125,160,214] if n==3 else [100,95,125,179] if n==4 else [115,384] if n==2 else [499/n]*n)
            if rows[0][0]=='关系名':widths=[135,210,154]
            if rows[0][0]=='Java对象或属性':widths=[170,150,179]
            data=[[Paragraph(clean(v),styles['cell']) for v in row] for row in rows]
            t=Table(data,colWidths=widths,repeatRows=1,hAlign='LEFT')
            t.setStyle(TableStyle([('BACKGROUND',(0,0),(-1,0),colors.HexColor('#e5edf7')),('GRID',(0,0),(-1,-1),.4,colors.HexColor('#d9d9d9')),('VALIGN',(0,0),(-1,-1),'MIDDLE'),('LEFTPADDING',(0,0),(-1,-1),7),('RIGHTPADDING',(0,0),(-1,-1),7),('TOPPADDING',(0,0),(-1,-1),5),('BOTTOMPADDING',(0,0),(-1,-1),5)]))
            story.extend([t,Spacer(1,10)]);continue
        match=re.match(r'!\[([^]]+)\]\(([^)]+)\)',s)
        if match:
            p=md.parent/match[2];im=Image.open(p);w=499;h=im.height*w/im.width
            hmax=285 if im.height<900 else 320
            if h>hmax:w*=hmax/h;h=hmax
            pic=RLImage(str(p),width=w,height=h);pic.hAlign='CENTER'
            story.append(KeepTogether([pic,Paragraph(clean(match[1]),styles['caption'])]));continue
        if s.startswith('### '):story.append(Paragraph(clean(s[4:]),styles['h3']));continue
        if s.startswith('## '):story.append(Paragraph(clean(s[3:]),styles['h2']));continue
        if s.startswith('# '):story.extend([Spacer(1,75),Paragraph(clean(s[2:]),styles['h1'])]);continue
        story.append(Paragraph(clean(s),styles['body']))
    def chrome(c,doc):
        c.saveState();c.setFont('ZH',8);c.setFillColor(colors.HexColor('#64748b'))
        c.drawString(48,811,'硅基打工人  |  知愿高考志愿平台  |  设计版本 1.0')
        c.line(48,800,547,800);c.drawString(48,27,'2026-11-21  ·  现有实现与目标设计分别标注')
        c.drawRightString(547,27,str(doc.page));c.restoreState()
    output=md.with_suffix('.pdf')
    doc=SimpleDocTemplate(str(output),pagesize=(595.28,841.89),rightMargin=48,leftMargin=48,topMargin=58,bottomMargin=48,title=md.stem,author='硅基打工人')
    doc.build(story,onFirstPage=chrome,onLaterPages=chrome)
    print(output.name)

def archive():
    path=Path('D:/谷歌下载/workspace-7336 (1).zip')
    dest=ROOT/'prototype';dest.mkdir(exist_ok=True)
    with zipfile.ZipFile(path) as z:
        for info in z.infolist():
            out=dest/info.filename
            if not out.resolve().is_relative_to(dest.resolve()):raise ValueError('unsafe archive path')
            if info.is_dir():out.mkdir(exist_ok=True,parents=True)
            else:out.parent.mkdir(exist_ok=True,parents=True);out.write_bytes(z.read(info))
    manifest={p.relative_to(dest).as_posix():hashlib.sha256(p.read_bytes()).hexdigest() for p in dest.rglob('*') if p.is_file()}
    (ROOT/'原型文件校验.json').write_text(json.dumps({'source':path.name,'sha256':hashlib.sha256(path.read_bytes()).hexdigest(),'files':manifest},ensure_ascii=False,indent=2),encoding='utf-8')

if __name__=='__main__':
    diagrams()
    archive()
    for name in ['硅基打工人_系统设计说明书.md','硅基打工人_数据库设计说明书.md']:pdf(ROOT/name)
