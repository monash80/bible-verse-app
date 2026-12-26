"""Build the English (ESV) version in en/. Run by the "Build English version" workflow.
Fetches the verses from api.esv.org with the ESV_API_KEY environment variable.
The ESV API terms do not allow AI systems to access or process the text,
so run this yourself or through GitHub Actions, not through an AI assistant."""
import json,re,sys,os,time,urllib.request,urllib.parse
repo=sys.argv[1] if len(sys.argv)>1 else '.'
KEY=os.environ.get('ESV_API_KEY') or sys.exit('Add the ESV_API_KEY repository secret first.')
s=open(f'{repo}/index.html').read()
# drop the link added by an earlier run
s=s.replace('<p class="sub"><a href="en/">English (ESV)</a></p>','')
D=json.loads(re.search(r'const D=(\{.*?\});\n',s,re.S)[1])
BOOKS={'에베소서':'Ephesians','스가랴':'Zechariah','갈라디아서':'Galatians','마가복음':'Mark','마태복음':'Matthew','여호수아':'Joshua','빌립보서':'Philippians','디모데후서':'2 Timothy','베드로후서':'2 Peter','이사야':'Isaiah','역대상':'1 Chronicles','로마서':'Romans','고린도후서':'2 Corinthians','요한계시록':'Revelation','디도서':'Titus','고린도전서':'1 Corinthians','히브리서':'Hebrews','요한복음':'John','창세기':'Genesis','요한일서':'1 John','야고보서':'James','잠언':'Proverbs','사도행전':'Acts'}
TITLES=['Why a Whole Disciple?','The Way to Wholeness: The Cross','Scripture: Food for the Soul','Prayer: Breath of the Soul','What Is the Bible?','Who Is God?','What the Bible Says About Humanity','Jesus Christ, the Only Saviour','Salvation, the Greatest Gift','God the Holy Spirit','Understanding the Last Things','Sincere Toward People, Wholehearted Toward God','The Sent Disciple','Whole Thinking: Worldview','Whole Emotions','Whole Relationships','Whole Conduct 1: Speech','Whole Conduct 2: Money and Possessions','Whole Worship','The Whole Family 1','The Whole Family 2','Whole Work and Workplace','Whole Mission','The Only Way to Carry the Cross: Self-Denial']
D['courses']=['Foundations of a Whole Disciple','Doctrine of a Whole Disciple','Life of a Whole Disciple']
for w,t in zip(D['weeks'],TITLES,strict=True): w['t']=t
for v in D['verses']: v['b']=BOOKS[v['b']]
OFF=('passage-references','verse-numbers','first-verse-numbers','footnotes','headings','short-copyright','copyright')
def fetch(ref):
    q=urllib.parse.urlencode({'q':ref.rstrip('b'),**{f'include-{k}':'false' for k in OFF}})
    req=urllib.request.Request('https://api.esv.org/v3/passage/text/?'+q,headers={'Authorization':'Token '+KEY})
    with urllib.request.urlopen(req,timeout=30) as r: p=json.load(r)['passages']
    if len(p)!=1: sys.exit(f'No single passage returned for {ref}')
    x=' '.join(p[0].split())
    if ref.endswith('b'):  # second half of Zechariah 4:6
        i=x.find('Not by might')
        if i<0: sys.exit(f'Could not find the second half of {ref}')
        x=x[i:]
    time.sleep(1.2)  # the API allows 60 requests a minute
    return x
text={v['n']:fetch(f"{v['b']} {v['r']}") for v in D['verses']}
for v in D['verses']: v['x']=text[v['n']]
s=re.sub(r'const D=\{.*?\};\n',lambda m:'const D='+json.dumps(D,ensure_ascii=False,separators=(',',':'))+';\n',s,count=1,flags=re.S)
def sub(a,b,c=1):
    global s
    assert s.count(a)>=1,a
    s=s.replace(a,b) if c==0 else s.replace(a,b,c)
sub('<html lang="ko">','<html lang="en">')
sub('제자훈련 성경암송','Discipleship Memory Verses',0)
s=re.sub(r'(<meta name="claude:search" content=")[^"]*',r'\1An English Bible memory flashcard app for a 24-week discipleship course with 48 ESV verses.',s)
sub('content="성경암송"','content="Memory Verses"')
sub("KEY='kcpc-verse-v1'","KEY='kcpc-verse-en-v1'")
sub("return `${w.c}과정 ${w.w}주`","return `Course ${w.c} · Week ${w.w}`")
# first-letter mode: keep punctuation, blank the remaining letters
sub("esc(x[0])+'<span aria-hidden=\"true\">'+'○'.repeat(x.length-1)+'</span>'","esc(x.replace(/(?<=[A-Za-z’'])[A-Za-z]/g,'_'))")
sub("const norm=s=>s.replace(/[^\\p{L}\\p{N}]/gu,'');","const norm=s=>s.toLowerCase().replace(/[^\\p{L}\\p{N}]/gu,'');")
sub("`${v.b} ${v.r.replace(':','장 ').replace('-','절에서 ').replace('b',' 하반')}절. ${v.x}`","`${v.b} ${v.r.replace(':',' verse ').replace('-',' to ').replace('b','')}. ${v.x}`")
sub("'ko-KR'","'en-US'")
T={'이번 주 암송 시작':"Start this week",'이번 주 · ':'This week · ','이번 주':'This week','지금까지 복습':'Review so far','지금까지':'So far','복습할 것':'Due','1. 기초':'1. Foundations','2. 교리':'2. Doctrine','3. 삶':'3. Life','전체 48':'All 48',
'장절 → 말씀':'Ref → Verse','말씀 → 장절':'Verse → Ref','첫 글자':'First letters','빈칸 보기':'Show word','빈칸':'Blanks','직접 쓰기':'Type it','이전 주':'Previous week','다음 주로 넘어갑니다.':'the next week.','다음 주':'Next week',
'‹ › 로 현재 주를 맞추면 7일마다 ':'Set your week with ‹ ›. Every 7 days it moves to ','외운 말씀':'Memorised','과정별':'By course','수고하셨습니다 🙌':'Well done 🙌','${done}개의 말씀을 암송했습니다.':'Verses recited: ${done}','다시 하기':'Again','홈으로':'Home',
'% 일치':'% match','다시 쓰기':'Try again','말씀 입력':'Type the verse','말씀을 적어 보세요':'Write the verse','확인':'Check','카드를 눌러 뒤집기':'Tap the card to flip','뒤집기':'Flip','🔊 듣기':'🔊 Listen','이전 카드':'Previous card','다음 카드':'Next card','다시 볼게요':'Again later','외웠어요':'Got it','순서 섞기':'Shuffle',
'암송 목록':'All verses','주 · ${esc':': ${esc','암송 기록 지우기':'Clear my progress','한 번 더 누르면 모두 지워집니다':'Tap again to erase everything',"['home','홈'],['study','카드'],['list','목록']":"['home','Home'],['study','Cards'],['list','List']",'${w.w}: ':'Week ${w.w}: ',
'홈 화면에 추가':'Add to Home Screen','iPhone: Safari에서 공유 버튼 → ‘Add to Home Screen’':'iPhone: in Safari, Share → Add to Home Screen','Android: Chrome에서 ⋮ 메뉴 → ‘Add to Home Screen’ 또는 ‘앱 설치’':'Android: in Chrome, ⋮ → Add to Home screen or Install app','카카오톡에서 열었다면 먼저 Safari나 Chrome으로 여세요.':'Opened in KakaoTalk? Switch to Safari or Chrome first.'}
for a,b in T.items(): sub(a,b,0)
sub("</h1>\n  <div class=\"box\">","</h1><p class=\"sub\"><a href=\"../\">한국어</a></p>\n  <div class=\"box\">")
sub("return `<h1>Discipleship","return `<h1>Discipleship")
sub("app.innerHTML={home,study,list}[view]();","app.innerHTML={home,study,list}[view]()+'<p class=\"sub\">Scripture quotations are from the ESV® Bible (The Holy Bible, English Standard Version®), © 2001 by Crossway, a publishing ministry of Good News Publishers. Used by permission. All rights reserved. <a href=\"https://www.esv.org\">www.esv.org</a></p>';")
sub('href="icon-','href="../icon-',0)
sub("register('sw.js')","register('../sw.js')")
os.makedirs(f'{repo}/en',exist_ok=True)
open(f'{repo}/en/index.html','w').write(s)
m=json.load(open(f'{repo}/manifest.webmanifest'))
m.update(name='Discipleship Memory Verses',short_name='Memory Verses',lang='en')
for i in m['icons']: i['src']='../'+i['src']
json.dump(m,open(f'{repo}/en/manifest.webmanifest','w'),indent=1)
# link from the Korean screen to the English one
k=open(f'{repo}/index.html').read()
if 'href="en/"' not in k:
    a='<h1>제자훈련 성경암송</h1>'
    assert a in k
    open(f'{repo}/index.html','w').write(k.replace(a,a+'<p class="sub"><a href="en/">English (ESV)</a></p>',1))
print('Built en/ with',len(text),'verses')
