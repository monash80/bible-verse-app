// Turns the text of an uploaded file into weeks and verses. Works in the browser and in Node.
(function(root){
// Korean name | Korean short | English name | other English spellings
const BOOKS=`창세기|창|Genesis|Gen;Gn
출애굽기|출|Exodus|Exod;Exo;Ex
레위기|레|Leviticus|Lev
민수기|민|Numbers|Num
신명기|신|Deuteronomy|Deut;Dt
여호수아|수|Joshua|Josh
사사기|삿|Judges|Judg
룻기|룻|Ruth|
사무엘상|삼상|1 Samuel|1 Sam
사무엘하|삼하|2 Samuel|2 Sam
열왕기상|왕상|1 Kings|1 Kgs;1 Ki
열왕기하|왕하|2 Kings|2 Kgs;2 Ki
역대상|대상|1 Chronicles|1 Chron;1 Chr
역대하|대하|2 Chronicles|2 Chron;2 Chr
에스라|스|Ezra|
느헤미야|느|Nehemiah|Neh
에스더|에|Esther|Esth
욥기|욥|Job|
시편|시|Psalms|Psalm;Psa;Ps
잠언|잠|Proverbs|Prov;Pro
전도서|전|Ecclesiastes|Eccles;Eccl
아가|아|Song of Solomon|Song of Songs
이사야|사|Isaiah|Isa
예레미야|렘|Jeremiah|Jer
예레미야애가|애|Lamentations|Lam
에스겔|겔|Ezekiel|Ezek
다니엘|단|Daniel|Dan
호세아|호|Hosea|Hos
요엘|욜|Joel|
아모스|암|Amos|
오바댜|옵|Obadiah|Obad
요나|욘|Jonah|
미가|미|Micah|Mic
나훔|나|Nahum|Nah
하박국|합|Habakkuk|Hab
스바냐|습|Zephaniah|Zeph
학개|학|Haggai|Hag
스가랴|슥|Zechariah|Zech
말라기|말|Malachi|Mal
마태복음|마|Matthew|Matt;Mt
마가복음|막|Mark|Mk
누가복음|눅|Luke|Lk
요한복음|요|John|Jn
사도행전|행|Acts|
로마서|롬|Romans|Rom
고린도전서|고전|1 Corinthians|1 Cor
고린도후서|고후|2 Corinthians|2 Cor
갈라디아서|갈|Galatians|Gal
에베소서|엡|Ephesians|Eph
빌립보서|빌|Philippians|Phil
골로새서|골|Colossians|Col
데살로니가전서|살전|1 Thessalonians|1 Thess
데살로니가후서|살후|2 Thessalonians|2 Thess
디모데전서|딤전|1 Timothy|1 Tim
디모데후서|딤후|2 Timothy|2 Tim
디도서|딛|Titus|
빌레몬서|몬|Philemon|Phlm
히브리서|히|Hebrews|Heb
야고보서|약|James|Jas
베드로전서|벧전|1 Peter|1 Pet
베드로후서|벧후|2 Peter|2 Pet
요한일서|요일|1 John|1 Jn
요한이서|요이|2 John|2 Jn
요한삼서|요삼|3 John|3 Jn
유다서|유|Jude|
요한계시록|계|Revelation|Rev`.split('\n').map(l=>{const [ko,sh,en,alt]=l.split('|');return{ko,sh,en,alt:alt?alt.split(';'):[]}});
const key=s=>s.toLowerCase().replace(/[\s.]/g,'');
const BY={};
BOOKS.forEach(b=>{b.more=b.ko.endsWith('서')?[]:[b.ko+'서'];if(b.sh==='수')b.more.push('여호수아기');const n=b.ko.match(/^(요한|베드로)(일|이|삼)서$/)||b.ko.match(/^()$/);if(n&&n[1])b.more.push(n[1]+({일:1,이:2,삼:3})[n[2]]+'서')});
BOOKS.forEach((b,i)=>[b.ko,b.sh,b.en,...b.alt,...b.more].forEach(n=>BY[key(n)]=i));
const NAMES=BOOKS.flatMap(b=>[b.ko,b.sh,b.en,...b.alt,...b.more]).sort((a,b)=>b.length-a.length)
  .map(n=>n.replace(/^([123]) /,'$1\\s*').replace(/ /g,'\\s+'));
// group 1 book, 2 chapter, 3 verse, 4 last verse, 5 half-verse letter
const REF=`(?<![A-Za-z가-힣])(${NAMES.join('|')})\\.?\\s*(\\d{1,3})\\s*(?::|장|편)\\s*(\\d{1,3})((?:,\\d{1,3}(?![\\d:장편월주A-Za-z가-힣])|\\s*(?:절\\s*)?(?:[-~–—]|절에서|,)\\s*\\d{1,3}(?![\\d:장편]|\\s*(?!절)[A-Za-z가-힣]))*)([ab](?![A-Za-z])|[상하](?![가-힣]))?(?:\\s*절)?`;
// "16, 17" becomes "16-17"; "16, 18" stays a list.
function verseList(first,rest){
  const out=[[+first,+first]];
  for(const m of (rest||'').matchAll(/(,|[-~–—]|절에서)\s*(\d+)/g)){
    const last=out[out.length-1], n=+m[2];
    if(m[1]!==',')last[1]=n; else if(n===last[1]+1)last[1]=n; else out.push([n,n]);
  }
  return out.map(([a,b])=>a===b?a:a+'-'+b).join(',');
}
const mk=m=>({b:BY[key(m[1])],r:`${+m[2]}:${verseList(m[3],m[4])}${m[5]?m[5].toLowerCase():''}`});
// Some files put a space between every character. Join them so references can be read.
const oneChar=l=>{const w=l.split(/\s+/).filter(Boolean);return w.length?w.filter(x=>x.length===1).length/w.length:0};
function despace(lines){
  const words=lines.join(' ').split(/\s+/).filter(Boolean);
  const spaced=words.length>10&&words.filter(x=>x.length===1&&/[가-힣]/.test(x)).length/words.length>.55;
  return {spaced,lines:spaced?lines.map(l=>/[가-힣]/.test(l)&&oneChar(l)>.6?l.replace(/\s+/g,''):l):lines};
}
const oneRef=s=>{const m=String(s).trim().match(new RegExp('^'+REF+'$','i'));return m?mk(m):null};
const refs=s=>[...s.matchAll(new RegExp(REF,'gi'))];
const clean=s=>s.replace(/\s+/g,' ').replace(/^\s*(?:\d{1,3}\s*[.)]|[•·▪○●\-–*])\s*/,'').replace(/^[,\s]*["“](.*)["”]$/,'$1').replace(/^[\s:,;|\-–—]+|[\s:;|\-–—]+$/g,'').trim();

function parse(raw,perWeek=2){
  let lines=raw.replace(/[\u200b\ufeff]/g,'').replace(/\u00a0/g,' ').split(/\r?\n|\f/).map(l=>l.trim());
  const fix=despace(lines);lines=fix.lines;
  // page numbers and running page headers
  const seen={};lines.forEach(l=>seen[l]=(seen[l]||0)+1);
  lines=lines.filter(l=>!/^-?\s*\d{1,4}\s*-?$/.test(l)&&!(l&&seen[l]>=3&&l.length<40&&!refs(l).length));
  lines=titles(lines);
  const stem=l=>{const m=!refs(l).length&&l.match(/^(\D{2,30}?)\s*#?\d{1,3}$/);return m?m[1]:null};
  const stems={};lines.forEach(l=>{const s=stem(l);if(s)stems[s]=(stems[s]||0)+1});
  // A title is one that repeats, or one that carries on the numbering (141, 142, ...).
  let last=null;
  lines=lines.map(l=>{const s=stem(l);if(!s)return l;const n=+l.match(/\d+$/)[0];
    if(stems[s]>=3||(last!==null&&n>last&&n<=last+3)){last=n;return '\u0001'+s.trim()}return l});
  // references written after the text without brackets: "... - 요 3:16", or on the line below
  const only=new RegExp('^[-—–~\\s]*'+REF+'\\.?$','i'), dash=new RegExp('\\s[-—–]\\s*('+REF+')\\.?$','i');
  const content=lines.filter(l=>l&&l[0]!=='\u0001');
  const headed=new RegExp('^(\\d{1,3}\\s*(?:월|주차|주|일|과|번))\\s*[:：.)\\-–]?\\s*('+REF+')\\s*$','i');
  const headings=lines.filter(l=>headed.test(l)).length>=2;
  const below=!headings&&content.length>1&&only.test(content[content.length-1])&&!only.test(content[0])&&!refs(content[0]).length;
  lines=lines.map(l=>below&&only.test(l)?`[${l.replace(/^[-—–~\s]+|\.$/g,'')}]`:l.replace(dash,' [$1]'));
  const weekHead=l=>{
    let m=l.match(/^(\d{1,2})\.(\d{1,2})(?![\d:])\.?\s+(.+)$/)||l.match(/^(?:제\s*)?()(\d{1,2})\s*주(?:차)?(?![가-힣])[\s.:\-–]*(.*)$/)||l.match(/^()week\s*(\d{1,2})[\s.:\-–]*(.*)$/i);
    if(!m)return null;
    const r=refs(m[3]); const t=(r.length?m[3].slice(0,r[0].index):m[3]).replace(/[\s:|\-–]+$/,'').trim();
    return {c:m[1],t:t||`${+m[2]}주`,rest:r.length?m[3].slice(r[0].index):''};
  };
  const bracket=new RegExp(`[\\[(（【]\\s*${REF}\\s*[\\])）】]`,'i');
  // Which style is the file? "text [ref]" or "ref text". The more common one wins.
  const atStart=new RegExp('^(?:\\d{1,3}\\s*[.)]\\s*|[•·▪○●\\-*]\\s*)?'+REF,'i'), atEnd=new RegExp(bracket.source+'\\s*$','i');
  const trailing=!headings&&lines.filter(l=>atEnd.test(l)).length>lines.filter(l=>!weekHead(l)&&atStart.test(l)).length;
  const weeks=[],courses={},found=new Map();
  let week=-1,buf='',cur=null,sec='',lastId=null,title='',before='';
  const labels=new Map(); // verse id -> [book, lesson, card title]
  const LABEL=/\s*(\d{1,2})\s*권\s*(\d{1,2})\s*과(?:\s*[A-Za-z])?\s*$/;
  const add=(ref,text)=>{
    const id=ref.b+':'+ref.r, x=clean(text), old=found.get(id);
    lastId=id;
    if(!old)found.set(id,{id,...ref,ko:x,en:'',wk:week,sec});
    else{
      if(x&&old.ko&&x.replace(/\s/g,'')!==old.ko.replace(/\s/g,''))old.warn='twice';if(x.length>old.ko.length){old.ko=x;old.wk=week} else if(old.wk<0)old.wk=week}
    return found.get(id);
  };
  const flush=()=>{if(cur){
    const v=add(cur.ref,cur.text);
    // verse numbers were found but the last ones of the range were not
    if(cur.next>cur.first&&cur.next<=cur.last)v.warn='numbers';
    cur=null}};
  // verse range of a single-chapter reference such as 12:1-3
  const begin=(ref,text)=>{const m=ref.r.match(/:(\d+)(?:-(\d+))?/);cur={ref,text:'',first:+m[1],next:+m[1],last:+(m[2]||m[1])};take(text)};
  // drop the verse number at the start of a line when it is the one expected next
  const take=l=>{
    const m=l.match(/^(\d{1,3})(?:\s*절)?[.)]?\s+(?=\D)/);
    if(m&&+m[1]===cur.next&&cur.next<=cur.last){cur.next++;l=l.slice(m[0].length)}
    cur.text+=' '+l;
  };
  // in card files the label ends a card, so a gap inside a card does not
  // the same when headings start each entry
  const labelled=headings||(!trailing&&lines.filter(l=>LABEL.test(l)).length>=3);
  lines.forEach((l,i)=>{
    if(l[0]==='\u0001'){flush();buf='';sec=l.slice(1);return}
    if(l[0]==='\u0002'){ // a week found by titles()
      flush();buf='';const [c,t]=l.slice(1).split('\u0002');week=weeks.length;weeks.push({c,t});courses[c]=c;return}
    const tag=!trailing&&l.match(LABEL);
    if(tag){
      const rest=l.slice(0,tag.index);if(cur&&rest)cur.text+=' '+rest;
      flush();if(lastId)labels.set(lastId,[+tag[1],+tag[2],title]);lastId=null;return;
    }
    const hd=headings&&l.match(headed);
    if(hd){flush();week=weeks.length;weeks.push({c:'',t:hd[1].replace(/\s+/g,'')});begin(mk([hd[2],...hd.slice(3)]),'');return}
    const h=weekHead(l);
    if(h){flush();buf='';week=weeks.length;weeks.push({c:h.c,t:h.t});return}
    const c=l.match(/^([1-9])\.\s+(\D[^\[\]]{1,40})$/);
    if(c&&weekHead(lines.slice(i+1).find(x=>x)||'')?.c===c[1]){flush();buf='';courses[c[1]]=c[2].trim();return}
    if(trailing){
      if(/^\d{1,3}\s*[.)]\s/.test(l))buf='';
      buf+=' '+l;
      let m;while((m=buf.match(bracket))){const before=buf.slice(0,m.index);if(clean(before))add(mk([m[0],...m.slice(1)]),before);buf=buf.slice(m.index+m[0].length)}
      return;
    }
    if(!l){if(!labelled&&cur&&clean(cur.text))flush();return}
    const all=refs(l), lead=l.match(new RegExp('^(?:\\d{1,3}\\s*[.)]\\s*|[•·▪○●\\-*]\\s*)?'+REF,'i'));
    const tail=!lead&&l.match(atEnd);
    if(tail){flush();add(mk([tail[0],...tail.slice(1)]),l.slice(0,tail.index));return}
    if(all.length>1&&!clean(l.replace(new RegExp(REF,'gi'),'').replace(/[,;/·|]/g,''))){flush();all.forEach(m=>add(mk(m),''))}
    else if(lead){flush();title=before;begin(mk(lead),l.slice(lead[0].length))}
    else if(cur)take(l);
    else if(all.length===1&&all[0].index+all[0][0].length===l.length)add(mk(all[0]),l.slice(0,all[0].index));
    if(!lead&&!cur)before=l;
  });
  flush();
  if(labels.size>=3)return {...byLabel([...found.values()],labels),spaced:fix.spaced};
  return {...group([...found.values()],weeks,courses,perWeek),spaced:fix.spaced};
}
// Weeks and courses from card labels. Verses without one (a schedule table) that are not on any card are dropped.
function byLabel(all,labels){
  const verses=all.filter(v=>labels.has(v.id)), key=v=>labels.get(v.id)[0]*100+labels.get(v.id)[1];
  verses.sort((a,b)=>key(a)-key(b));
  const books=[...new Set(verses.map(v=>labels.get(v.id)[0]))], keys=[...new Set(verses.map(key))];
  const weeks=keys.map(k=>({c:books.indexOf(Math.floor(k/100)),t:labels.get(verses.find(v=>key(v)===k).id)[2]}));
  verses.forEach(v=>{v.wk=keys.indexOf(key(v));delete v.sec});
  return {courses:books.map(b=>b+'권'),weeks,verses};
}
// Card files with titles: "A-1 title" above its verses, or "1. title 요 3:16" above the text.
function titles(lines){
  const coded=/^[A-Z]\s*-\s*\d{1,2}(?!\d)\s*([^\d\s][^:]{0,39})$/;
  const named=new RegExp('^\\d{1,2}\\s*[.)]\\s*([^\\d\\s][^:]{0,29}?)\\s*('+REF+')$','i'), starts=new RegExp('^'+REF,'i');
  const next=i=>lines.slice(i+1).find(x=>x)||'';
  const isCoded=l=>coded.test(l)&&!refs(l).length, isNamed=(l,i)=>named.test(l)&&!starts.test(next(i));
  const useCoded=lines.filter(isCoded).length>=4, useNamed=lines.filter(isNamed).length>=3;
  if(!useCoded&&!useNamed)return lines;
  const heading=(l,i)=>(useCoded&&isCoded(l))||(useNamed&&isNamed(l,i));
  let course='', n=0;
  return lines.flatMap((l,i)=>{
    if(useCoded&&isCoded(l))return ['\u0002'+course+'\u0002'+l.match(coded)[1].trim()];
    if(useNamed&&isNamed(l,i)){const m=l.match(named), head=n++%2?[]:['\u0002'+course+'\u0002'+course];return [...head,m[2]]}
    // a short line right above a heading names the course
    const j=lines.findIndex((x,k)=>k>i&&x);
    if(l&&l.length<30&&!refs(l).length&&j>0&&heading(lines[j],j)){course=l.replace(/\s*\d{1,2}$/,'');n=0;return []}
    return [l];
  });
}
// Text of an RTF document (also files named .doc that are really RTF). s holds one character per byte.
function rtfText(s){
  const page=(s.match(/\\ansicpg(\d+)/)||[])[1];
  const dec=new TextDecoder({949:'euc-kr',932:'shift_jis',936:'gbk',950:'big5',65001:'utf-8'}[page]||'windows-'+(page||1252));
  const skip=/^(fonttbl|colortbl|stylesheet|info|pict|object|header[lrf]?|footer[lrf]?|footnote|listtable|listoverridetable|rsidtbl|generator|themedata|datastore|latentstyles|xmlnstbl|fldinst|nonshppict|shprslt|sp)$/;
  const re=/\\'([0-9a-fA-F]{2})|\\([a-zA-Z]+)(-?\d+)? ?|\\([^a-zA-Z])|([{}])|[\r\n]+|([^\\{}\r\n]+)/g;
  let out='', bytes=[], stack=[], st={off:false,uc:1}, eat=0, star=false, m;
  const put=t=>{if(bytes.length){out+=dec.decode(new Uint8Array(bytes));bytes=[]}out+=t};
  while((m=re.exec(s))){
    const [,hex,word,num,sym,brace,text]=m;
    if(brace){put('');if(brace==='{'){stack.push(st);st={...st}}else st=stack.pop()||st;eat=0;star=false;continue}
    if(sym==='*'){star=true;continue}
    if(word){
      if(word==='bin'){re.lastIndex+=+num;continue}
      if(skip.test(word)||(star&&!/^(shpinst|shppict)$/.test(word)))st.off=true;
      star=false;
      if(st.off)continue;
      if(word==='uc')st.uc=+num;
      else if(word==='u'){put(String.fromCharCode(+num&0xffff));eat=st.uc}
      else if(/^(par|line|sect|page|row|cell|column)$/.test(word))put('\n');
      else if(word==='tab')put(' ');
      else{const c={emdash:'—',endash:'–',bullet:'•',lquote:'‘',rquote:'’',ldblquote:'“',rdblquote:'”'}[word];if(c)put(c)}
      continue;
    }
    if(st.off)continue;
    if(hex){if(eat)eat--;else bytes.push(parseInt(hex,16))}
    else if(sym){if(eat)eat--;else if('\\{}'.includes(sym))put(sym);else if(sym==='~')put(' ');else if(sym==='_')put('-');else if(sym==='\r'||sym==='\n')put('\n')}
    else if(text){const t=text.slice(eat);eat=Math.max(0,eat-text.length);
      // bytes written without escapes belong to the same code page
      for(const ch of t){const c=ch.charCodeAt(0);if(c>127||bytes.length&&bytes[bytes.length-1]>127)bytes.push(c);else put(ch)}}
  }
  put('');
  return out;
}
// Use the file's week headings if it has them, otherwise N verses a week.
function group(verses,weeks,courses,perWeek){
  if(!weeks.length||verses.some(v=>v.wk<0)){
    const names=[...new Set(verses.map(v=>v.sec))], out=[];
    let n=perWeek, at=null;
    verses.forEach(v=>{const c=names.indexOf(v.sec);if(n>=perWeek||c!==at){out.push({c,t:''});n=0;at=c}v.wk=out.length-1;n++;delete v.sec});
    verses.sort((a,b)=>a.wk-b.wk);
    return {courses:names,weeks:out,verses};
  }
  verses.forEach(v=>delete v.sec);
  const used=[...new Set(verses.map(v=>v.wk))].sort((a,b)=>a-b);
  const cs=[...new Set(used.map(i=>weeks[i].c))];
  verses.forEach(v=>v.wk=used.indexOf(v.wk));
  verses.sort((a,b)=>a.wk-b.wk);
  return {courses:cs.map(c=>courses[c]||''),weeks:used.map(i=>({c:cs.indexOf(weeks[i].c),t:weeks[i].t})),verses};
}
// Rebuild lines from the positioned text pieces of a PDF page.
// Pages set in columns (for example three cards across) are read one column at a time.
function pdfLines(items){
  const rows=[];
  for(const it of items){
    if(!it.str||!it.str.trim())continue;
    const y=it.transform[5],x=it.transform[4],h=it.height||Math.abs(it.transform[3])||10;
    let row=rows.find(r=>Math.abs(r.y-y)<h*.5);
    if(!row)rows.push(row={y,h,parts:[]});
    row.parts.push({x,w:it.width,h,s:it.str});
  }
  rows.sort((a,b)=>b.y-a.y);
  const join=parts=>{let out='',end=null;
    for(const p of parts){if(end!==null){const g=p.x-end;if(g>p.h*1.5)out+='   ';else if(g>p.h*.18&&!/\s$/.test(out))out+=' '}out+=p.s;end=p.x+p.w}
    // some Word-made PDFs record 순 and 란 as look-alike codes that Korean never uses
    return out.replace(/숚/g,'순').replace(/띾/g,'란')};
  const cols=columns(rows);
  if(!cols)return rows.map(r=>join(r.parts)).join('\n');
  return cols.map(([from,to])=>{let out='',last=null;
    for(const r of rows){
      const parts=r.parts.filter(p=>p.x>=from&&p.x<to);
      if(!parts.length)continue;
      if(last!==null&&last-r.y>r.h*1.9)out+='\n';
      out+=join(parts)+'\n';last=r.y;
    }
    return out}).join('\n');
}
// Columns are divided by vertical strips that (almost) no text crosses. Short table cells do not count.
function columns(rows){
  const parts=rows.flatMap(r=>r.parts).filter(p=>p.s.trim());
  if(parts.length<10)return null;
  const h=parts.map(p=>p.h).sort((a,b)=>a-b)[parts.length>>1];
  const lo=Math.floor(Math.min(...parts.map(p=>p.x))), hi=Math.ceil(Math.max(...parts.map(p=>p.x+p.w)));
  const cover=new Array(hi-lo+1).fill(0);
  for(const p of parts)for(let x=Math.floor(p.x);x<p.x+p.w;x++)cover[x-lo]++;
  const cuts=[];let from=null;
  cover.forEach((n,i)=>{if(n<=Math.floor(rows.length*.02)){from??=i}else{if(from!==null&&i-from>=h*.6)cuts.push(lo+(from+i)/2);from=null}});
  if(!cuts.length)return null;
  const cols=[-1e9,...cuts].map((c,i)=>[c,cuts[i]??1e9]);
  const prose=([a,b])=>{const len=rows.map(r=>r.parts.filter(p=>p.x>=a&&p.x<b).map(p=>p.s).join('').trim().length).filter(n=>n).sort((x,y)=>x-y);return len.length>=5&&len[Math.floor(len.length*.75)]>=11}; // mostly sentences, not cells
  return cols.every(prose)?cols:null;
}
const api={rtfText,BOOKS,parse,oneRef,pdfLines};
if(typeof module!=='undefined')module.exports=api;else root.Verses=api;
})(this);
