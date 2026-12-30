'use strict';
const VERSION='v2.9';
const DAY=864e5, GAPS=[0,1,2,4,8,16,32], MAX=500; // the ESV API allows storing 500 verses
const PK='verse-v2', LK='verse-v2-lib', KK='verse-v2-esvkey';
const app=document.getElementById('app'), nav=document.getElementById('nav');
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}};
function store(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch(e){return false}}
let S=Object.assign({week:0,set:today(),card:{},mode:'ref',scope:'week',lang:'ko',per:2},load(PK,{}));
let lib=load(LK,null);
let view='home', deck=[], pos=0, flipped=false, typed=null, done=0, again=new Set();
let draft=null, note='', busy='', wipeArmed='';

const T={
ko:{doubtful:n=>`⚠ ${n}개 구절은 잘못 불러왔을 수 있습니다. 표시된 구절을 원본과 비교해 주세요.`,noDoubt:'자동 점검에서 이상이 없었습니다. 글자까지 맞는지는 원본과 비교해 주세요.',saveAnyway:'⚠ 표시가 있습니다. 한 번 더 누르면 저장',
doubt:{ref:'장절을 알 수 없습니다.',empty:'본문이 없거나 너무 짧습니다.',long:'장절에 비해 본문이 너무 깁니다. 다른 구절이 섞였을 수 있습니다.',mixed:'본문에 다른 장절이나 제목이 섞여 있습니다.',numbers:'절 번호가 일부만 있습니다. 빠진 절이 있을 수 있습니다.',twice:'파일에 같은 장절이 서로 다른 본문으로 두 번 있습니다.'},title:'성경암송v2',week:'이번 주',start:'이번 주 암송 시작',prev:'이전 주',next:'다음 주',auto:'‹ › 로 현재 주를 맞추면 7일마다 다음 주로 넘어갑니다.',memo:'외운 말씀',due:'복습할 것',sofar:'지금까지 복습',groups:'과정별',all:'전체',wk:n=>`${n}주`,course:n=>`${n}과정`,
ref:'장절 → 말씀',text:'말씀 → 장절',first:'첫 글자',blank:'빈칸',type:'직접 쓰기',flipHint:'카드를 눌러 뒤집기',flip:'뒤집기',listen:'🔊 듣기',again:'다시 볼게요',got:'외웠어요',shuffle:'순서 섞기',prevC:'이전 카드',nextC:'다음 카드',gap:'빈칸 보기',well:'수고하셨습니다 🙌',count:n=>`${n}개의 말씀을 암송했습니다.`,redo:'다시 하기',home:'홈',cards:'카드',list:'목록',file:'파일',match:'% 일치',retype:'다시 쓰기',input:'말씀 입력',ph:'말씀을 적어 보세요',check:'확인',listT:'암송 목록',wipe:'암송 기록 지우기',sure:'한 번 더 누르면 지워집니다',none:'(본문 없음)',
welcome:'성경 구절이 담긴 PDF나 Word 파일을 올려 나만의 암송 카드를 만드세요.',upload:'파일 선택 (PDF, Word, 한글 hwpx, 엑셀, PPT, 사진 등)',pasted:'붙여넣은 글',pasteL:'또는 글을 붙여넣기',pasteGo:'구절 찾기',ocr:(p,n,x)=>`글자 인식 중… ${p}/${n}쪽. 화면을 켜 두세요.`,
spaced:'이 파일은 글자마다 띄어져 있어 모두 붙였습니다. 원래의 띄어쓰기는 파일에 없으니, 아래 본문에 띄어쓰기를 넣어 주세요.',ocrCheck:'사진이나 스캔에서 글자를 인식했습니다. 글자나 장절 숫자가 틀릴 수 있으니 원본과 비교해 주세요.',private:'파일은 이 휴대폰 안에서만 읽으며 어디에도 전송되지 않습니다.',per:'주 제목이 없는 파일: 한 주에',perUnit:'절',reading:'파일을 읽는 중…',found:(n,w)=>`${n}개 구절, ${w}주`,checkIt:'내용을 확인하고 고친 뒤 저장하세요.',save:'저장하고 시작',cancel:'취소',del:'삭제',add:'구절 추가',refL:'장절 (예: 요 3:16)',edit:'구절 고치기',newFile:'새 파일 올리기',clear:'올린 구절 모두 지우기',
nothing:'구절을 찾지 못했습니다. “요 3:16”이나 “요한복음 3장 16절”처럼 장절이 적혀 있는지 확인하세요. 사진은 밝고 반듯하게 찍어 주세요.',badFile:'파일을 열 수 없습니다. .hwp, .doc, .ppt, .xls는 .hwpx, .docx, .pptx, .xlsx나 PDF로 저장해 주세요. 400쪽이 넘는 스캔 PDF는 나누어 올려 주세요.',badRef:n=>`${n}번째 장절을 알 수 없습니다.`,tooMany:`최대 ${MAX}절까지 저장할 수 있습니다.`,full:'저장 공간이 부족합니다.',missing:n=>`본문이 없는 구절 ${n}개가 있습니다.`,
install:'홈 화면에 추가',installHow:'iPhone: Safari에서 공유 → ‘홈 화면에 추가’<br>Android: Chrome에서 ⋮ → ‘홈 화면에 추가’ 또는 ‘앱 설치’<br>카카오톡에서 열었다면 먼저 Safari나 Chrome으로 여세요.'},
en:{doubtful:n=>`⚠ ${n} verses may have loaded wrongly. Compare the marked ones with your file.`,noDoubt:'The automatic checks found no problem. Still compare the words with your file.',saveAnyway:'⚠ marks remain. Tap again to save',
doubt:{ref:'Reference not recognised.',empty:'No text, or very little.',long:'Too long for this reference. Another verse may be mixed in.',mixed:'Another reference or a heading is mixed into the text.',numbers:'Only some verse numbers were found. A verse may be missing.',twice:'The file has this reference twice with different text.'},title:'성경암송v2',week:'This week',start:'Start this week',prev:'Previous week',next:'Next week',auto:'Set your week with ‹ ›. It moves on every 7 days.',memo:'Memorised',due:'Due',sofar:'Review so far',groups:'By course',all:'All',wk:n=>`Week ${n}`,course:n=>`Course ${n}`,
ref:'Ref → Verse',text:'Verse → Ref',first:'First letters',blank:'Blanks',type:'Type it',flipHint:'Tap the card to flip',flip:'Flip',listen:'🔊 Listen',again:'Again later',got:'Got it',shuffle:'Shuffle',prevC:'Previous card',nextC:'Next card',gap:'Show word',well:'Well done 🙌',count:n=>`Verses recited: ${n}`,redo:'Again',home:'Home',cards:'Cards',list:'List',file:'File',match:'% match',retype:'Try again',input:'Type the verse',ph:'Write the verse',check:'Check',listT:'All verses',wipe:'Clear my progress',sure:'Tap again to erase',none:'(no text)',
welcome:'Upload a PDF or Word file of Bible verses to make your own memory cards.',upload:'Choose a file (PDF, Word, hwpx, Excel, PowerPoint, photo…)',pasted:'Pasted text',pasteL:'Or paste text',pasteGo:'Find verses',ocr:(p,n,x)=>`Recognising text… page ${p}/${n}. Keep the screen on.`,
spaced:'This file has a space between every character, so they were joined. The original word spacing is not in the file: please add it below.',ocrCheck:'Text was recognised from a picture or scan. Words and reference numbers may be wrong: compare with the original.',private:'The file is read on this phone and is not sent anywhere.',per:'For files without week headings:',perUnit:'verses a week',reading:'Reading the file…',found:(n,w)=>`${n} verses, ${w} weeks`,checkIt:'Check and correct them, then save.',save:'Save and start',cancel:'Cancel',del:'Delete',add:'Add a verse',refL:'Reference (e.g. John 3:16)',edit:'Edit verses',newFile:'Upload a new file',clear:'Delete all uploaded verses',
nothing:'No verses found. Check that references like “John 3:16” appear. Take photos straight and in good light.',badFile:'Could not open the file. Save .hwp, .doc, .ppt or .xls as .hwpx, .docx, .pptx, .xlsx or PDF. Split scanned PDFs over 400 pages.',badRef:n=>`Reference ${n} is not recognised.`,tooMany:`You can store up to ${MAX} verses.`,full:'Not enough storage space.',missing:n=>`${n} verses have no text.`,
install:'Add to Home Screen',installHow:'iPhone: in Safari, Share → Add to Home Screen<br>Android: in Chrome, ⋮ → Add to Home screen or Install app<br>Opened in KakaoTalk? Switch to Safari or Chrome first.'}};
// English is the public-domain World English Bible, except on a device with its own ESV key.
// To set a key on a device: tap the version number on the file tab five times.
let setup=false, taps=0;
const hasKey=()=>!!load(KK,'');
const t=()=>T[S.lang];
const en=()=>S.lang==='en';

function today(){const d=new Date();return Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/DAY)}
const save=()=>store(PK,S);
const lastWeek=()=>lib.weeks.length-1;
function curWeek(){return Math.max(0,Math.min(lastWeek(),S.week+Math.floor((today()-S.set)/7)))}
const st=id=>S.card[id]||{box:0,due:0};
const learned=id=>st(id).box>=3;
const due=v=>st(v.id).box>0&&st(v.id).due<=today();
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const book=v=>Verses.BOOKS[v.b][S.lang];
const ref=v=>`${book(v)} ${v.r}${en()&&!hasKey()?' (WEB)':''}`; // say which translation is shown
const txt=v=>(en()?(hasKey()?v.en:webText(v)):v.ko)||'';

/* ---------- World English Bible, one file per book in web/ ---------- */
const WEB={}, webBusy=new Set();
// v.r looks like "10:9-10", "3:16,18" or "11:36상"
function webText(v){
  const book=WEB[v.b];if(!book)return '';
  const [c,list]=v.r.split(':'), out=[];
  for(const part of list.replace(/[ab상하]$/,'').split(',')){
    const [a,b]=part.split('-').map(Number);
    for(let n=a;n<=(b||a);n++)if(book[c]?.[n])out.push(book[c][n]);
  }
  return out.join(' ');
}
function loadWeb(){
  if(!en()||hasKey()||!lib)return;
  for(const b of new Set(lib.verses.map(v=>v.b))){
    if(WEB[b]||webBusy.has(b))continue;
    webBusy.add(b);
    fetch(`web/${b}.json`).then(r=>{if(!r.ok)throw 0;return r.json()}).then(j=>{WEB[b]=j;webBusy.delete(b);render()})
      .catch(()=>{webBusy.delete(b)}); // tried again at the next screen change
  }
}
const shown=v=>txt(v)||t().none;
const byId=id=>lib.verses.find(v=>v.id===id);
// Weeks are numbered within their course.
function weekLabel(i){const c=lib.weeks[i].c, n=i-lib.weeks.findIndex(w=>w.c===c)+1;return (lib.courses.length>1?t().course(c+1)+' · ':'')+t().wk(n)}
const weekTitle=i=>lib.weeks[i].t||weekLabel(i);
const SCOPES={week:v=>v.wk===curWeek(),sofar:v=>v.wk<=curWeek(),due,all:()=>true};
const scopeFn=k=>SCOPES[k]||(v=>lib.weeks[v.wk].c===+k.slice(1));
const MODES=['ref','text','first','blank','type'];

function start(list,shuffle){
  deck=list.map(v=>v.id);
  if(shuffle)for(let i=deck.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[deck[i],deck[j]]=[deck[j],deck[i]]}
  pos=0;done=0;again=new Set();reset();view='study';render();
}
function reset(){flipped=false;typed=null;try{speechSynthesis.cancel()}catch(e){}}
function go(d){pos=Math.max(0,Math.min(deck.length-1,pos+d));reset();render()}
function grade(ok){
  const id=deck[pos];
  const box=ok?(again.has(id)?1:Math.min(6,st(id).box+1)):1;
  S.card[id]={box,due:today()+(ok?GAPS[box]:0)};save();
  if(ok)done++;else{again.add(id);deck.push(id)}
  pos++;reset();render();
}
function speak(v){try{
  speechSynthesis.cancel();
  const r=v.r.replace(/[ab상하]$/,'');
  const said=en()?r.replace(':',' verse ').replace('-',' to '):r.replace(':','장 ').replace('-','절에서 ')+'절';
  const u=new SpeechSynthesisUtterance(`${book(v)} ${said}. ${txt(v)}`);u.lang=en()?'en-US':'ko-KR';u.rate=.9;speechSynthesis.speak(u);
}catch(e){}}

/* ---------- English text, fetched with the user's own ESV API key ---------- */
const needEn=()=>lib?lib.verses.filter(v=>!v.en):[];
async function fetchEsv(){
  const key=load(KK,'');
  if(!key||!lib||busy)return;
  const off=['passage-references','verse-numbers','first-verse-numbers','footnotes','headings','short-copyright','copyright'].map(k=>`include-${k}=false`).join('&');
  const mine=lib, todo=needEn();note='';
  try{
    for(let i=0;i<todo.length;i++){
      if(lib!==mine||!en())break;
      busy=`Fetching ESV text… ${i+1} / ${todo.length}`;render();
      const v=todo[i], q=encodeURIComponent(`${Verses.BOOKS[v.b].en} ${v.r.replace(/[ab상하]$/,'')}`);
      const res=await fetch(`https://api.esv.org/v3/passage/text/?q=${q}&${off}`,{headers:{Authorization:'Token '+key}});
      if(res.status===401||res.status===403){setup=true;store(KK,'');throw new Error('The ESV API did not accept this key. Please enter it again.')}
      if(res.status===429)throw new Error('Too many requests. Wait a while, then try again.');
      if(!res.ok)throw new Error(`The ESV API returned an error (${res.status}).`);
      const p=(await res.json()).passages||[];
      v.en=p.join(' ').replace(/\s+/g,' ').trim();
      if(lib===mine&&!store(LK,lib))throw new Error(T.en.full);
      if(i<todo.length-1)await new Promise(r=>setTimeout(r,1100)); // 60 requests a minute
    }
  }catch(e){note=e instanceof TypeError?'No internet connection.':e.message}
  busy='';render();
}
function esvPanel(){
  if(!en()||!lib)return '';
  if(busy)return `<div class="box" role="status">${esc(busy)}</div>`;
  const n=needEn().length, key=load(KK,'');
  if(!n)return '';
  if(!key)return !setup?'':`<div class="box"><b>ESV API key needed</b><p class="sub">English verses come from the ESV API. Get a free key: sign in at <a href="https://api.esv.org/account/create-application/" target="_blank" rel="noopener">api.esv.org</a> and create an API application (non-commercial use). The key is kept only on this phone.</p><input id="key" type="password" autocomplete="off" aria-label="ESV API key" placeholder="Paste your API key"><div class="row" style="margin-top:8px"><button class="pri" data-a="key">Save and get verses</button></div>${note?`<p class="err">${esc(note)}</p>`:''}</div>`;
  return `<div class="box"><span class="sub">${n} verses still need English text.</span>${note?`<p class="err">${esc(note)}</p>`:''}<div class="row" style="margin-top:8px"><button data-a="fetch">Get ESV text</button><button class="fit" data-a="forget">Change key</button></div></div>`;
}
const esvNotice=()=>!en()||!lib?'':!hasKey()?'<p class="sub">English: World English Bible (WEB), public domain.</p>':'<p class="sub">Scripture quotations are from the ESV® Bible (The Holy Bible, English Standard Version®), © 2001 by Crossway, a publishing ministry of Good News Publishers. Used by permission. All rights reserved. <a href="https://www.esv.org" target="_blank" rel="noopener">www.esv.org</a></p>';

/* ---------- screens ---------- */
const langBar=()=>`<div class="lang">${[['ko','한국어'],['en',hasKey()?'English':'English (WEB)']].map(([k,l])=>`<button data-a="lang" data-v="${k}" aria-pressed="${S.lang===k}">${l}</button>`).join('')}</div>`;
const installHint=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone?'':`<h2>${t().install}</h2><div class="box sub">${t().installHow}</div>`;
function home(){
  if(!lib)return `${langBar()}<h1>${t().title}</h1><div class="box"><p>${t().welcome}</p><div class="row"><button class="pri" data-a="tab" data-v="file">${t().newFile}</button></div></div>${installHint()}`;
  const w=curWeek(), vs=lib.verses.filter(v=>v.wk===w), total=lib.verses.length, c=lib.weeks[w].c;
  const n=lib.verses.filter(v=>learned(v.id)).length, d=lib.verses.filter(due).length;
  return `${langBar()}<h1>${t().title}</h1>
  <div class="box"><div class="row"><button class="fit" data-a="wk" data-v="-1" aria-label="${t().prev}" ${w?'':'disabled'}>‹</button>
  <div style="text-align:center"><div class="sub">${t().week} · ${weekLabel(w)}</div><div class="big">${esc(weekTitle(w))}</div><div class="sub">${esc(lib.courses[c])}</div></div>
  <button class="fit" data-a="wk" data-v="1" aria-label="${t().next}" ${w<lastWeek()?'':'disabled'}>›</button></div>
  <p style="text-align:center">${vs.map(v=>esc(ref(v))).join(' · ')}</p>
  <div class="row"><button class="pri" data-a="scope" data-v="week">${t().start}</button></div>
  <p class="sub" style="margin:8px 0 0">${t().auto}</p></div>
  <div class="box"><div class="row"><span>${t().memo}</span><b class="fit">${n} / ${total}</b></div><div class="bar"><i style="width:${n/total*100}%"></i></div>
  <div class="row"><button data-a="scope" data-v="due" ${d?'':'disabled'}>${t().due} ${d}</button><button data-a="scope" data-v="sofar">${t().sofar}</button></div></div>
  <h2>${t().groups}</h2><div class="chips">${lib.courses.length>1?lib.courses.map((x,i)=>`<button data-a="scope" data-v="c${i}">${i+1}. ${esc(x)}</button>`).join(''):''}<button data-a="scope" data-v="all">${t().all} ${total}</button></div>`+installHint();
}
function hide(v){
  const words=txt(v).split(' ');
  if(S.mode==='first')return words.map(x=>/[가-힣]/.test(x)?esc(x[0])+'<span aria-hidden="true">'+'○'.repeat(x.length-1)+'</span>':esc(x.replace(/(?<=[A-Za-z’'])[A-Za-z]/g,'_'))).join(' ');
  return words.map((x,i)=>(i+v.r.length)%3===0?`<button class="gap" data-a="gap" aria-label="${t().gap}">${esc(x)}</button>`:esc(x)).join(' ');
}
function check(answer,input){
  const norm=s=>s.toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
  const a=answer.split(' '), b=input.split(/\s+/).map(norm).filter(Boolean);
  const L=Array.from({length:a.length+1},()=>Array(b.length+1).fill(0));
  for(let i=a.length-1;i>=0;i--)for(let j=b.length-1;j>=0;j--)L[i][j]=norm(a[i])===b[j]?L[i+1][j+1]+1:Math.max(L[i+1][j],L[i][j+1]);
  const out=[];for(let i=0,j=0;i<a.length;){
    if(j<b.length&&norm(a[i])===b[j]){out.push(`<span class="hit">${esc(a[i])}</span>`);i++;j++}
    else if(j<b.length&&L[i][j+1]>L[i+1][j])j++;
    else{out.push(`<span class="miss">${esc(a[i])}</span>`);i++}}
  return {html:out.join(' '),score:Math.round(L[0][0]/a.length*100)};
}
function study(){
  if(!lib)return home();
  if(!deck.length){const l=lib.verses.filter(scopeFn(S.scope));deck=(l.length?l:lib.verses.filter(SCOPES.week)).map(v=>v.id);pos=0}
  const chips=`<div class="chips">${MODES.map(k=>`<button data-a="mode" data-v="${k}" aria-pressed="${S.mode===k}">${t()[k]}</button>`).join('')}</div>`;
  if(pos>=deck.length)return `<div class="box" style="text-align:center;margin-top:20vh"><div class="big">${t().well}</div><p>${t().count(done)}</p><div class="row"><button data-a="redo">${t().redo}</button><button class="pri" data-a="tab" data-v="home">${t().home}</button></div></div>`;
  const v=byId(deck[pos]);
  const head=`<div class="row sub"><span>${weekLabel(v.wk)} · ${esc(lib.weeks[v.wk].t)}</span><span class="fit">${pos+1} / ${deck.length}</span></div>`;
  const full=`<p class="verse">${esc(shown(v))}</p><b>${esc(ref(v))}</b>`;
  let body;
  if(S.mode==='type'){
    const r=typed===null||!txt(v)?null:check(txt(v),typed);
    body=`<div class="box" style="margin-top:10px"><div class="big">${esc(ref(v))}</div></div>`+(r?`<div class="box"><b>${r.score}${t().match}</b><p class="verse">${r.html}</p></div><div class="row"><button data-a="retype">${t().retype}</button></div>`:`<textarea id="in" aria-label="${t().input}" placeholder="${t().ph}"></textarea><div class="row" style="margin-top:8px"><button class="pri" data-a="check">${t().check}</button></div>`);
  }else{
    const front=S.mode==='ref'?`<div class="big">${esc(ref(v))}</div>`:S.mode==='text'?`<p class="verse">${esc(shown(v))}</p>`:`<p class="verse">${txt(v)?hide(v):t().none}</p><b>${esc(ref(v))}</b>`;
    body=`<div class="scene"><div class="flip${flipped?' on':''}" data-a="flip"><div class="face" ${flipped?'inert':''}>${front}<span class="sub">${t().flipHint}</span></div><div class="face back" ${flipped?'':'inert'}>${full}</div></div></div><div class="row" style="margin-bottom:8px"><button data-a="flip">${t().flip}</button><button data-a="say">${t().listen}</button></div>`;
  }
  return chips+head+body+`<div class="row" style="margin-top:8px"><button class="fit" data-a="go" data-v="-1" aria-label="${t().prevC}" ${pos?'':'disabled'}>‹</button><button data-a="grade" data-v="0" style="color:var(--no)">${t().again}</button><button data-a="grade" data-v="1" class="pri">${t().got}</button><button class="fit" data-a="go" data-v="1" aria-label="${t().nextC}" ${pos<deck.length-1?'':'disabled'}>›</button></div><div class="row" style="margin-top:8px"><button data-a="shuffle">${t().shuffle}</button></div>`;
}
function list(){
  if(!lib)return home();
  let h=`<h1>${t().listT}</h1>`, c=-1;
  lib.weeks.forEach((w,i)=>{
    if(w.c!==c){c=w.c;if(lib.courses.length>1)h+=`<h2>${c+1}. ${esc(lib.courses[c])}</h2>`}
    h+=`<div class="sub" style="margin:10px 0 4px">${weekLabel(i)} · ${esc(w.t)}${i===curWeek()?' · '+t().week:''}</div>`;
    lib.verses.filter(v=>v.wk===i).forEach(v=>h+=`<button class="item" data-a="one" data-v="${esc(v.id)}"><b>${learned(v.id)?'✓ ':''}${esc(ref(v))}</b><span>${esc(shown(v))}</span></button>`);
  });
  return h+`<div class="row" style="margin-top:20px"><button data-a="wipe">${wipeArmed==='wipe'?t().sure:t().wipe}</button></div>`;
}
function file(){
  const msg=note?`<p class="err" role="alert">${esc(note)}</p>`:'';
  const why=draft?draft.verses.map(doubts):[], bad=why.filter(w=>w.length).length;
  if(draft)return `<h1>${t().found(draft.verses.length,draft.weeks.length)}</h1><p class="${bad?'err':'sub'}" role="status">${bad?t().doubtful(bad):t().noDoubt}</p><p class="sub">${t().checkIt}</p>${draft.spaced?`<p class="err">${t().spaced}</p>`:''}${draft.ocr?`<p class="err">${t().ocrCheck}</p>`:''}${msg}
  ${draft.verses.map((v,i)=>`<div class="box entry"><div class="row"><input data-f="r" data-i="${i}" value="${esc(v.label)}" aria-label="${t().refL}" placeholder="${t().refL}"><button class="fit" data-a="del" data-v="${i}">${t().del}</button></div><textarea data-f="ko" data-i="${i}" aria-label="${t().input}">${esc(v.ko)}</textarea>${why[i].map(w=>`<p class="err">⚠ ${t().doubt[w]}</p>`).join('')}</div>`).join('')}
  <div class="row"><button data-a="add">${t().add}</button></div><div class="row" style="margin-top:8px"><button data-a="cancel">${t().cancel}</button><button class="pri" data-a="savelib">${t().save}</button></div>`;
  return `${langBar()}<h1>${t().file}</h1><div class="box"><label class="file"><input type="file" id="file" multiple><span id="busy" role="status">${busy?esc(busy):t().upload}</span></label><p class="sub">${t().private} <span data-a="ver">(${VERSION})</span></p>
  <label class="row sub"><span>${t().per}</span><input id="per" class="fit" type="number" min="1" max="20" value="${S.per}" style="width:5rem"><span class="fit">${t().perUnit}</span></label>${msg}<details><summary class="sub" style="padding:10px 0;cursor:pointer">${t().pasteL}</summary><textarea id="paste" aria-label="${t().pasteL}"></textarea><div class="row" style="margin-top:8px"><button data-a="paste">${t().pasteGo}</button></div></details></div>
  ${lib?`<div class="box"><b>${esc(lib.title)}</b><div class="sub">${t().found(lib.verses.length,lib.weeks.length)}</div>${lib.verses.some(v=>!v.ko)?`<p class="err">${t().missing(lib.verses.filter(v=>!v.ko).length)}</p>`:''}<div class="row" style="margin-top:8px"><button data-a="edit">${t().edit}</button></div><div class="row" style="margin-top:8px"><button data-a="clear">${wipeArmed==='clear'?t().sure:t().clear}</button></div></div>`:''}`;
}
function render(){
  loadWeb();
  document.documentElement.lang=S.lang;
  app.innerHTML=(view!=='file'||!draft?esvPanel():'')+{home,study,list,file}[view]()+esvNotice();
  nav.innerHTML=[['home',t().home],['study',t().cards],['list',t().list],['file',t().file]].map(([k,l])=>`<button data-a="tab" data-v="${k}" ${view===k?'aria-current="page"':''}>${l}</button>`).join('');
}

/* ---------- reading files ---------- */
let mammothReady;
const addScript=src=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>{mammothReady=null;no()};document.head.append(s)});
const unsupported=/\.(hwp|doc|ppt|xls|pages|key|numbers)$/;
const loadScript=(src,name)=>window[name]?Promise.resolve():new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>{s.remove();no(new Error('load'))};document.head.append(s)});
const xmlText=s=>s.replace(/<(?:\w+:)?(?:tab)\b[^>]*\/>/g,' ').replace(/<(?:\w+:)?(?:br|lineBreak|line-break)\b[^>]*\/>|<\/(?:a:p|hp:p|text:p|text:h)>/g,'\n').replace(/<[^>]+>/g,'')
  .replace(/&(#x?[0-9a-f]+|lt|gt|quot|apos|amp);/gi,(m,e)=>e[0]==='#'?String.fromCodePoint(parseInt(e.replace(/^#x/i,'0x').replace('#',''))):{lt:'<',gt:'>',quot:'"',apos:"'",amp:'&'}[e.toLowerCase()]);
// Word-processor, slide and spreadsheet files that are zipped XML: .hwpx .odt .pptx .xlsx
async function zipText(buf,ext){
  await loadScript('lib/fflate.js','fflate');
  const files=fflate.unzipSync(new Uint8Array(buf)), dec=new TextDecoder(), read=n=>dec.decode(files[n]);
  const pick=re=>Object.keys(files).filter(n=>re.test(n)).sort((a,b)=>a.localeCompare(b,undefined,{numeric:true}));
  if(ext==='xlsx'){
    const xml=n=>new DOMParser().parseFromString(read(n),'application/xml'), all=(d,t)=>[...d.getElementsByTagName(t)];
    const shared=files['xl/sharedStrings.xml']?all(xml('xl/sharedStrings.xml'),'si').map(si=>all(si,'t').map(x=>x.textContent).join('')):[];
    return pick(/^xl\/worksheets\/[^/]+\.xml$/).flatMap(n=>all(xml(n),'row').map(r=>all(r,'c').map(c=>{
      const v=c.getElementsByTagName('v')[0]?.textContent;
      return c.getAttribute('t')==='s'?shared[v]:c.getAttribute('t')==='inlineStr'?c.textContent:v||''}).join('   ').trim())).join('\n');
  }
  const re={hwpx:/^Contents\/section\d+\.xml$/,odt:/^content\.xml$/,pptx:/^ppt\/slides\/slide\d+\.xml$/}[ext];
  return pick(re).map(n=>xmlText(read(n))).join('\n');
}
function htmlText(s){
  const d=new DOMParser().parseFromString(s,'text/html');
  d.querySelectorAll('script,style').forEach(e=>e.remove());
  d.querySelectorAll('p,div,li,tr,h1,h2,h3,h4,h5,h6,br,blockquote').forEach(e=>e.after('\n'));
  d.querySelectorAll('td,th').forEach(e=>e.after('   '));
  return d.body.textContent;
}
function plainText(buf){
  const u=new Uint8Array(buf);
  if(u[0]===255&&u[1]===254)return new TextDecoder('utf-16le').decode(u);
  try{return new TextDecoder('utf-8',{fatal:true}).decode(u)}catch(e){return new TextDecoder('euc-kr').decode(u)}
}
// The newer engine reads Korean words well but often misreads the numbers in a reference.
// The older engine is reliable on numbers, so it reads each reference line a second time.
async function fixNumbers(data,image,reader){
  let text=data.text;
  // Drop a card or page heading such as "... 94": a short numbered line set well apart at the top.
  const [head,next]=data.lines;
  if(next&&head.text.trim().length<25&&/[\d\/]\s*$/.test(head.text)&&!/[장편]|:/.test(head.text)&&next.bbox.y0-head.bbox.y1>head.bbox.y1-head.bbox.y0)text=text.replace(head.text.trim(),'');
  for(const line of data.lines){
    const old=line.text.trim(), at=old.search(/\d+\s*[장편]/);
    if(at<0||old.length>40)continue;
    const {x0,y0,x1,y1}=line.bbox, k=80/(y1-y0), crop=canvas((x1-x0)*k+80,140), g=crop.getContext('2d');
    g.fillStyle='#fff';g.fillRect(0,0,crop.width,crop.height);g.drawImage(image,x0,y0,x1-x0,y1-y0,40,30,(x1-x0)*k,80);
    const again=(await reader.recognize(crop)).data.text.replace(/끄/g,'11').replace(/펀/g,'편').replace(/_/g,'-').replace(/〉/g,')').replace(/질/g,'절').trim();
    // Use the whole second reading if it is a real reference, otherwise just its numbers.
    const bare=again.replace(/^[(（\[\s]+|[)）\]\s.,]+$/g,''), digits=again.match(/\d+\s*[장편]\s*\d+.*$/);
    if(Verses.oneRef(bare))text=text.replace(old,()=>`(${bare})`);
    else if(digits)text=text.replace(old,()=>old.slice(0,at)+digits[0]);
  }
  return text;
}
/* Text recognition for photos, screenshots and scanned pages. Runs on the phone. */
let usedOcr=false;
async function ocr(canvases){
  await loadScript('lib/ocr/tesseract.min.js','Tesseract');
  let awake;try{awake=await navigator.wakeLock?.request('screen')}catch(e){}
  const url=p=>new URL(p,location.href).href;
  let page=0;
  const paths={workerPath:url('lib/ocr/worker.min.js'),corePath:url('lib/ocr/core'),workerBlobURL:false};
  let reader;
  const worker=await Tesseract.createWorker(['kor','eng'],1,{...paths,langPath:url('lib/ocr/lang'),
    logger:m=>{if(m.status==='recognizing text'){busy=t().ocr(page,canvases.length,Math.round(m.progress*100));const el=document.getElementById('busy');if(el)el.textContent=busy}}});
  try{
    let out='';
    for(const make of canvases){
      page++;const c=await make();
      let data=(await worker.recognize(c)).data;
      const hangul=(data.text.match(/[가-힣]/g)||[]).length, latin=(data.text.match(/[A-Za-z]/g)||[]).length;
      if(page===1&&hangul){
        // Korean on its own reads Korean far better, but only use it if there is hardly any English.
        if(latin<hangul*.15){await worker.reinitialize('kor',1);data=(await worker.recognize(c)).data}
        reader=await Tesseract.createWorker('kor',0,{...paths,langPath:url('lib/ocr/legacy'),cachePath:'legacy',legacyCore:true,legacyLang:true});
        await reader.setParameters({tessedit_pageseg_mode:'7'});
      }
      out+=(reader?await fixNumbers(data,c,reader):data.text)+'\n';c.width=c.height=0; // free the memory, phones have little
    }
    usedOcr=true;return out;
  }finally{await worker.terminate();await reader?.terminate();awake?.release().catch(()=>{})}
}
const canvas=(w,h)=>Object.assign(document.createElement('canvas'),{width:Math.round(w),height:Math.round(h)});
const imageCanvas=f=>async()=>{
  const img=await createImageBitmap(f), k=Math.min(1,2600/Math.max(img.width,img.height)), c=canvas(img.width*k,img.height*k);
  c.getContext('2d').drawImage(img,0,0,c.width,c.height);img.close();return c;
};
async function fileText(f){
  const name=f.name.toLowerCase(), buf=await f.arrayBuffer();
  // RTF is recognised by its content: some are named .doc
  const head=new Uint8Array(buf,0,Math.min(5,buf.byteLength));
  if(String.fromCharCode(...head)==='{\\rtf'){
    const b=new Uint8Array(buf);let s='';for(let i=0;i<b.length;i+=32768)s+=String.fromCharCode(...b.subarray(i,i+32768));
    return Verses.rtfText(s);
  }
  if(name.endsWith('.pdf')){
    const pdfjs=await import('./lib/pdf.min.mjs');
    pdfjs.GlobalWorkerOptions.workerSrc='lib/pdf.worker.min.mjs';
    const doc=await pdfjs.getDocument({data:new Uint8Array(buf),cMapUrl:'lib/cmaps/',cMapPacked:true,isEvalSupported:false}).promise;
    let out='';
    for(let i=1;i<=doc.numPages;i++)out+=Verses.pdfLines((await(await doc.getPage(i)).getTextContent()).items)+'\n';
    if(out.replace(/\s/g,'').length>=20*doc.numPages)return out;
    if(doc.numPages>400)throw new Error('pages');
    return ocr(Array.from({length:doc.numPages},(_,i)=>async()=>{
      const page=await doc.getPage(i+1), vp=page.getViewport({scale:1}), view=page.getViewport({scale:Math.min(4.5,2200/Math.max(vp.width,vp.height))});
      const c=canvas(view.width,view.height);await page.render({canvasContext:c.getContext('2d'),viewport:view}).promise;page.cleanup();return c;
    }));
  }
  if(/\.(jpe?g|png|webp|gif|bmp|heic|heif)$/.test(name)||f.type.startsWith('image/'))return ocr([imageCanvas(f)]);
  if(/\.(hwpx|odt|pptx|xlsx)$/.test(name))return zipText(buf,name.split('.').pop());
  if(/\.html?$/.test(name))return htmlText(plainText(buf));
  if(unsupported.test(name))throw new Error('type');
  if(name.endsWith('.docx')){
    await (mammothReady||=addScript('lib/mammoth.browser.min.js'));
    return (await mammoth.extractRawText({arrayBuffer:buf})).value;
  }
  const s=plainText(buf);
  if(s.slice(0,2000).includes('\0'))throw new Error('type');
  return s;
}
// Reasons an entry may be wrong. They cannot prove that the words themselves are right.
function doubts(d){
  const x=d.ko.trim(), r=Verses.oneRef(d.label), out=[];
  if(!r)out.push('ref');
  const m=r&&r.r.match(/:(\d+)(?:-(\d+))?/), n=m?(m[2]||m[1])-m[1]+1:1;
  if(x.replace(/[\s\d월주일과번.:]/g,'').length<8)out.push('empty');
  else if(x.length>220*n+80)out.push('long');
  if(/\d\s*(:|장)\s*\d|\d+\s*(월|주|권)(\s|:|$)/.test(x))out.push('mixed');
  if(d.warn)out.push(d.warn);
  return out;
}
const asDraft=(data,title)=>({title,spaced:data.spaced,ocr:usedOcr,courses:data.courses,weeks:data.weeks,verses:data.verses.map(v=>({...v,label:`${Verses.BOOKS[v.b].ko} ${v.r}`}))});
async function onFiles(files,pasted){
  note='';usedOcr=false;busy=t().reading;render();
  try{
    let text=pasted||'';
    for(const f of files)text+=await fileText(f)+'\n';
    const data=Verses.parse(text,S.per);
    if(!data.verses.length)note=t().nothing;
    else if(data.verses.length>MAX)note=t().tooMany;
    else draft=asDraft(data,files[0]?.name||t().pasted);
  }catch(e){console.error(e);note=`${t().badFile} [${VERSION}: ${e?.name||''} ${String(e?.message||e).slice(0,120)}]`}
  busy='';render();scrollTo(0,0);
}
function saveDraft(){
  const found=new Map(), old=new Map((lib?.verses||[]).map(v=>[v.id,v]));
  for(let i=0;i<draft.verses.length;i++){
    const d=draft.verses[i];
    if(!d.label.trim()&&!d.ko.trim())continue;
    const r=Verses.oneRef(d.label);
    if(!r){note=t().badRef(i+1);render();return}
    const id=r.b+':'+r.r;
    found.set(id,{id,...r,ko:d.ko.replace(/\s+/g,' ').trim(),en:old.get(id)?.en||'',wk:d.wk});
  }
  const verses=[...found.values()].sort((a,b)=>a.wk-b.wk);
  if(!verses.length){note=t().nothing;render();return}
  if(verses.length>MAX){note=t().tooMany;render();return}
  // drop weeks that lost all their verses
  const used=[...new Set(verses.map(v=>v.wk))], cs=[...new Set(used.map(i=>draft.weeks[i].c))];
  const next={title:draft.title,courses:cs.map(c=>draft.courses[c]),weeks:used.map(i=>({c:cs.indexOf(draft.weeks[i].c),t:draft.weeks[i].t})),verses:verses.map(v=>({...v,wk:used.indexOf(v.wk)}))};
  if(!store(LK,next)){note=t().full;render();return}
  const fresh=!lib||draft.title!==lib.title;
  lib=next;draft=null;note='';deck=[];
  if(fresh){S.week=0;S.set=today();S.scope='week';save()}
  view='home';render();scrollTo(0,0);
  if(en())fetchEsv();
}
document.addEventListener('change',e=>{
  if(e.target.id==='file'&&e.target.files[0])onFiles([...e.target.files]);
  else if(e.target.id==='per'){S.per=Math.max(1,Math.min(20,+e.target.value||2));save()}
});
document.addEventListener('input',e=>{const f=e.target.dataset.f;if(f&&draft)draft.verses[e.target.dataset.i][f==='r'?'label':'ko']=e.target.value});
document.addEventListener('click',e=>{
  const el=e.target.closest('[data-a]');if(!el)return;
  const a=el.dataset.a, x=el.dataset.v;
  if(a!==wipeArmed)wipeArmed='';
  if(a==='tab'){view=x;note='';reset();render();scrollTo(0,0)}
  else if(a==='lang'){S.lang=x;save();note='';reset();render();if(en())fetchEsv()}
  else if(a==='key'){const k=document.getElementById('key').value.trim().replace(/^Token\s+/i,'');if(k){store(KK,k);note='';fetchEsv()}}
  else if(a==='fetch')fetchEsv();
  else if(a==='ver'){if(++taps>=5){taps=0;setup=true;render()}}
  else if(a==='forget'){setup=true;store(KK,'');note='';render()}
  else if(a==='wk'){S.week=curWeek()+ +x;S.set=today();save();deck=[];render()}
  else if(a==='scope'){S.scope=x;save();start(lib.verses.filter(scopeFn(x)));scrollTo(0,0)}
  else if(a==='mode'){S.mode=x;save();reset();render()}
  else if(a==='flip'){flipped=!flipped;const f=document.querySelector('.flip');f.classList.toggle('on',flipped);[...f.children].forEach((c,i)=>c.inert=i===(flipped?0:1))}
  else if(a==='gap'){e.stopPropagation();el.classList.toggle('show')}
  else if(a==='say')speak(byId(deck[pos]));
  else if(a==='check'){typed=document.getElementById('in').value;render()}
  else if(a==='retype'){typed=null;render()}
  else if(a==='grade')grade(x==='1');
  else if(a==='go')go(+x);
  else if(a==='shuffle')start([...new Set(deck.slice(pos))].map(byId),true);
  else if(a==='redo')start([...new Set(deck)].map(byId));
  else if(a==='one'){const v=byId(x);start(lib.verses.filter(u=>u.wk===v.wk));pos=deck.indexOf(x);render();scrollTo(0,0)}
  else if(a==='wipe'){if(wipeArmed){S.card={};save();wipeArmed=''}else wipeArmed=a;render()}
  else if(a==='del'){draft.verses.splice(+x,1);render()}
  else if(a==='add'){const last=draft.verses[draft.verses.length-1];draft.verses.push({label:'',ko:'',wk:last?last.wk:0});render()}
  else if(a==='cancel'){draft=null;note='';render()}
  else if(a==='savelib'){if(!wipeArmed&&draft.verses.some(v=>doubts(v).length)){wipeArmed=a;el.textContent=t().saveAnyway}else{wipeArmed='';saveDraft()}}
  else if(a==='paste'){const v=document.getElementById('paste').value;if(v.trim())onFiles([],v)}
  else if(a==='edit'){draft=asDraft(lib,lib.title);note='';render();scrollTo(0,0)}
  else if(a==='clear'){if(wipeArmed){lib=null;deck=[];wipeArmed='';try{localStorage.removeItem(LK)}catch(e){}}else wipeArmed=a;render()}
});
render();
if(en())fetchEsv();
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
