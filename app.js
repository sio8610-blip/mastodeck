// 마스토덱 앱 코드. 화면(index.html)과 나눠 둔 이유: 보안 정책(CSP)으로 끼어든 스크립트를 막기 위해.
// 다른 사이트가 이 페이지를 몰래 iframe에 넣어 클릭을 유도하지 못하게 한다
if(window.top!==window.self){document.documentElement.innerHTML='<p style="font:16px sans-serif;padding:20px">마스토덱은 다른 사이트 안에서 열 수 없습니다.</p>';throw new Error('framed')}
{
/* ---------- 기본 ---------- */
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>Math.random().toString(36).slice(2,10);
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const KEY='mastodeck.v1';
// 이 기기에서 로그인해 받은 토큰 (기기마다 따로라서 드라이브로 동기화하지 않음). 있으면 공용 토큰보다 먼저 쓴다.
const DTKEY='mastodeck.dtok';
let DT={};try{DT=JSON.parse(localStorage.getItem(DTKEY))||{}}catch{}
const saveDT=()=>{try{localStorage.setItem(DTKEY,JSON.stringify(DT))}catch{}};
const tok=a=>(a.id&&DT[a.id])||a.token;
const COLORS=['#b4bcf7','#f7b8c8','#a8dfc5','#f9cf9f','#a9d4f2','#d3bdf0','#f3e19b','#c3ced8'];
const OLDC={'#6364ff':'#b4bcf7','#e8505b':'#f7b8c8','#22a96b':'#a8dfc5','#f2a531':'#f9cf9f','#1fa2d6':'#a9d4f2','#c35bd6':'#d3bdf0','#f06a3b':'#f3e19b','#7a8a99':'#c3ced8'};
let S=null;
try{S=JSON.parse(localStorage.getItem(KEY))}catch{}
if(!S||!Array.isArray(S.accounts))S={accounts:[],columns:[],width:340};
// 저장됐거나 동기화로 받은 계정 정보 검사: 서버 주소는 http(s)만, 색은 #색상 코드만, id는 영문·숫자만
const okColor=c=>/^#[0-9a-f]{3,8}$/i.test(c||'')?c:'#c3ced8';
const fixAccs=list=>(Array.isArray(list)?list:[]).filter(a=>{try{
  const u=new URL(a.base);if(!/^https?:$/.test(u.protocol)||!/^\w+$/.test(a.id)||typeof a.token!=='string'||!a.me)return false;
  a.base=u.origin;a.host=String(a.host||u.host).replace(/[^\w.:-]/g,'');a.color=okColor(OLDC[a.color]||a.color);return true;
}catch{return false}});
S.accounts=fixAccs(S.accounts);
S.done=S.done||{}; // 계정별 '답장했거나 답장 안 해도 되는' 멘션 글 id
const saveRaw=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch{}};
// kind: 'cfg'(계정·컬럼 등 설정이 바뀜, 기본) / 'done'(답장 처리 기록) / 'quiet'(동기화할 필요 없음)
const save=(kind='cfg')=>{if(kind==='cfg')S.tcfg=Date.now();saveRaw();if(kind!=='quiet')schedulePush()};
const accById=id=>S.accounts.find(a=>a.id===id);
const handle=a=>'@'+a.me.acct+'@'+a.host;

const I={
 reply:'M10 9V5l-7 7 7 7v-4.1c5 0 8.5 1.6 11 5.1-1-5-4-10-11-11z',
 boost:'M7 7h10v3l4-4-4-4v3H5v6h2V7zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2v4z',
 star:'M12 17.27 18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z',
 bookmark:'M17 3H7c-1.1 0-2 .9-2 2v16l7-3 7 3V5c0-1.1-.9-2-2-2z',
 more:'M6 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm6 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm6 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4z',
 pen:'M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04a1 1 0 0 0 0-1.41l-2.34-2.34a1 1 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z',
 plus:'M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z',
 gear:'M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58a.49.49 0 0 0 .12-.61l-1.92-3.32a.49.49 0 0 0-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54a.48.48 0 0 0-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96a.48.48 0 0 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58a.49.49 0 0 0-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6A3.6 3.6 0 1 1 12 8.4a3.6 3.6 0 0 1 0 7.2z',
 refresh:'M17.65 6.35A7.96 7.96 0 0 0 12 4a8 8 0 1 0 7.75 10h-2.08A6 6 0 1 1 12 6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z',
 x:'M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z',
 person:'M15 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm-9-2V7H4v3H1v2h3v3h2v-3h3v-2H6zm9 4c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z',
 bell:'M12 22c1.1 0 2-.9 2-2h-4a2 2 0 0 0 2 2zm6-6v-5c0-3.07-1.64-5.64-4.5-6.32V4a1.5 1.5 0 0 0-3 0v.68C7.63 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2z',
 image:'M21 19V5c0-1.1-.9-2-2-2H5a2 2 0 0 0-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2zM8.5 13.5l2.5 3.01L14.5 12l4.5 6H5l3.5-4.5z',
 lock:'M18 8h-1V6A5 5 0 0 0 7 6v2H6a2 2 0 0 0-2 2v10c0 1.1.9 2 2 2h12a2 2 0 0 0 2-2V10a2 2 0 0 0-2-2zm-6 9a2 2 0 1 1 0-4 2 2 0 0 1 0 4zM9 8V6a3 3 0 0 1 6 0v2H9z',
 mail:'M20 4H4a2 2 0 0 0-2 2v12c0 1.1.9 2 2 2h16a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2zm0 4-8 5-8-5V6l8 5 8-5v2z',
 moon:'M12 3a9 9 0 1 0 9 9c0-.46-.04-.92-.1-1.36A5.39 5.39 0 0 1 12.4 4.1 9.2 9.2 0 0 0 12 3z',
 back:'M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z',
 check:'M9 16.17 4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z',
 at:'M12 2a10 10 0 0 0 0 20h5v-2h-5a8 8 0 1 1 8-8v1.43c0 .79-.71 1.57-1.5 1.57s-1.5-.78-1.5-1.57V12a5 5 0 1 0-1.46 3.53A3.5 3.5 0 0 0 18.5 17c1.97 0 3.5-1.6 3.5-3.57V12A10 10 0 0 0 12 2zm0 13a3 3 0 1 1 0-6 3 3 0 0 1 0 6z',
 home:'M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z',
 globe:'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm6.93 6h-2.95a15.65 15.65 0 0 0-1.38-3.56A8.03 8.03 0 0 1 18.93 8zM12 4.04c.83 1.2 1.48 2.53 1.91 3.96h-3.82c.43-1.43 1.08-2.76 1.91-3.96zM4.26 14a8.2 8.2 0 0 1 0-4h3.38a16.5 16.5 0 0 0 0 4H4.26zm.82 2h2.95c.32 1.25.78 2.45 1.38 3.56A7.99 7.99 0 0 1 5.08 16zm2.95-8H5.08a7.99 7.99 0 0 1 4.33-3.56A15.65 15.65 0 0 0 8.03 8zM12 19.96c-.83-1.2-1.48-2.53-1.91-3.96h3.82c-.43 1.43-1.08 2.76-1.91 3.96zM14.34 14H9.66a14.7 14.7 0 0 1 0-4h4.68a14.7 14.7 0 0 1 0 4zm.25 5.56c.6-1.11 1.06-2.31 1.38-3.56h2.95a8.03 8.03 0 0 1-4.33 3.56zM16.36 14a16.5 16.5 0 0 0 0-4h3.38a8.2 8.2 0 0 1 0 4h-3.38z',
 users:'M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5s-3 1.34-3 3 1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5C15 14.17 10.33 13 8 13zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z',
 hash:'M20 10V8h-4V4h-2v4h-4V4H8v4H4v2h4v4H4v2h4v4h2v-4h4v4h2v-4h4v-2h-4v-4h4zm-6 4h-4v-4h4v4z',
 list:'M3 13h2v-2H3v2zm0 4h2v-2H3v2zm0-8h2V7H3v2zm4 4h14v-2H7v2zm0 4h14v-2H7v2zM7 7v2h14V7H7z',
 cloud:'M19.35 10.04A7.49 7.49 0 0 0 12 4C9.11 4 6.6 5.64 5.35 8.04A5.99 5.99 0 0 0 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96z'
};
const ic=(n,s=18)=>`<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${I[n]}"/></svg>`;

/* ---------- API ---------- */
// 이 기기 전용 로그인이 거부되면(앱 권한 삭제·만료 등) 동기화된 공용 로그인으로 한 번 더 시도하고, 되면 그쪽으로 바꾼다
async function afetch(a,url,init={}){
  const go=t=>fetch(url,{...init,headers:{...init.headers,Authorization:'Bearer '+t}});
  const t=tok(a);let r=await go(t);
  if(r.status===401&&a.id&&DT[a.id]===t&&a.token&&a.token!==t){
    const r2=await go(a.token);
    if(r2.status!==401){
      if(DT[a.id]===t){delete DT[a.id];saveDT();disconnect(a.id);connect(a);
        toast(handle(a)+': 이 기기 로그인이 만료돼 다른 기기의 로그인으로 바꿨습니다. 이 기기로 알림을 받으려면 ⚙ 설정에서 다시 로그인하세요')}
      r=r2;
    }
  }
  return r;
}
async function fail(a,r){
  let m='HTTP '+r.status;try{const j=await r.json();if(j.error)m=j.error}catch{}
  const e=new Error(r.status===401?'로그인이 만료됐거나 권한이 취소됐습니다':m);
  if(r.status===401){e.auth=true;e.acc=a.id}
  throw e;
}
async function api(a,path,o={}){
  const h={};
  let body=o.form;
  if(o.json){h['Content-Type']='application/json';body=JSON.stringify(o.json)}
  if(o.idem)h['Idempotency-Key']=o.idem;
  const r=await afetch(a,path.startsWith('http')?path:a.base+path,{method:o.method||(body?'POST':'GET'),headers:h,body});
  if(!r.ok)await fail(a,r);
  return r.status===204?null:r.json();
}
async function page(a,url){
  const r=await afetch(a,url);
  if(!r.ok)await fail(a,r);
  const data=await r.json();
  const link=r.headers.get('Link');
  const m=(link||'').match(/<([^>]+)>;\s*rel="next"/);
  let next=m?m[1]:null;
  // Link 헤더가 있으면 그대로 믿는다(next가 없으면 끝). 헤더가 아예 없을 때만 글·알림 목록에 한해 max_id로 이어 붙인다.
  // 계정 목록(팔로워 등)은 계정 id가 페이지 기준이 아니라서 추측하면 같은 페이지가 무한 반복된다.
  if(!link&&!next&&Array.isArray(data)&&data.length&&!('username' in data[0])){const u=new URL(url);u.searchParams.set('max_id',data[data.length-1].id);u.searchParams.delete('min_id');next=u.toString()}
  return{data,next};
}

/* ---------- 컬럼 종류 ---------- */
const TYPES={
 home:{n:'홈',multi:1,i:'home',d:'팔로우하는 사람들의 글'},
 notifications:{n:'알림',multi:1,i:'bell',d:'좋아요·부스트·팔로우·멘션 전부'},
 mentions:{n:'댓글',multi:1,i:'at',d:'나에게 온 댓글·멘션'},
 unreplied:{n:'답장 안 한 댓글',multi:1,i:'reply',d:'아직 답장하지 않은 댓글만'},
 dm:{n:'DM',multi:1,i:'mail',d:'멘션한 사람만 보는 대화'},
 local:{n:'로컬',i:'users',d:'내 서버의 공개 글'},
 public:{n:'연합',i:'globe',d:'연합된 모든 공개 글'},
 bookmarks:{n:'북마크',i:'bookmark',d:'북마크한 글'},
 favourites:{n:'좋아요한 글',i:'star',d:'좋아요한 글'},
 tag:{n:'해시태그',i:'hash'},list:{n:'리스트',i:'list'}
};
const PICK=['home','mentions','unreplied','dm'];
const NOSTREAM=['bookmarks','favourites'];
const NOMIN=['bookmarks','favourites','dm'];
function endpoint(c){
  switch(c.type){
    case'home':return'/api/v1/timelines/home';
    case'notifications':return'/api/v1/notifications';
    case'mentions':case'unreplied':return'/api/v1/notifications?types[]=mention';
    case'dm':return'/api/v1/conversations';
    case'local':return'/api/v1/timelines/public?local=true';
    case'public':return'/api/v1/timelines/public';
    case'tag':return'/api/v1/timelines/tag/'+encodeURIComponent(c.arg);
    case'list':return'/api/v1/timelines/list/'+encodeURIComponent(c.arg);
    case'bookmarks':return'/api/v1/bookmarks';
    case'favourites':return'/api/v1/favourites';
  }
}
const colAccs=c=>c.acc==='*'?S.accounts:[accById(c.acc)].filter(Boolean);
const isNotif=c=>c.type==='notifications'||c.type==='mentions'||c.type==='unreplied';
function colTitle(c){
  if(c.type==='tag')return'#'+c.arg;
  if(c.type==='list')return c.label||'리스트';
  return(c.acc==='*'?'통합 ':'')+TYPES[c.type].n;
}

/* ---------- 런타임 상태 ---------- */
const R={}; // colId -> {cfg,items,map,next,unread,loading,el,body,list}
const statusOf=it=>it.cv?it.d.last_status:it.n?it.d.status:it.d;
function wrap(c,a,d){
  if(c.type==='dm'){
    if(!d.last_status)return null;
    return{k:a.id+':c'+d.id,acc:a.id,cv:true,d,t:Date.parse(d.last_status.created_at)||0};
  }
  const n=isNotif(c);
  const k=n?a.id+':n'+d.id:(c.acc==='*'?'u:'+(d.reblog?d.uri:d.uri):a.id+':'+d.id);
  return{k,acc:a.id,n,d,t:Date.parse(d.created_at)||0};
}

/* ---------- 렌더링 도우미 ---------- */
function rel(iso){
  const t=Date.parse(iso),d=(Date.now()-t)/1000;
  if(d<60)return'방금';if(d<3600)return Math.floor(d/60)+'분';
  if(d<86400)return Math.floor(d/3600)+'시간';if(d<604800)return Math.floor(d/86400)+'일';
  const x=new Date(t);return(x.getFullYear()!==new Date().getFullYear()?x.getFullYear()+'. ':'')+(x.getMonth()+1)+'. '+x.getDate()+'.';
}
function emojify(h,emojis){
  if(!emojis||!emojis.length)return h;
  const m=new Map(emojis.map(e=>[e.shortcode,e.url]));
  return h.replace(/:([\w]+):/g,(s,c)=>m.has(c)?`<img class="emo" src="${esc(m.get(c))}" alt=":${c}:" title=":${c}:">`:s);
}
const dn=p=>emojify(esc(p.display_name||p.username),p.emojis);
// 서버에서 온 링크는 http·https·mailto만 허용 (javascript: 같은 것은 버림)
function safeUrl(u){
  try{const x=new URL(String(u??'').replace(/[\u0000-\u0020\u007f]/g,''));return/^(https?|mailto):$/.test(x.protocol)?x.href:''}catch{return''}
}
const hrefOf=u=>esc(safeUrl(u)||'#');
// 서버에서 온 HTML(글 본문·소개글)을 '허용 목록' 방식으로 새로 만든다.
// 허용한 태그와 속성만 다시 쓰고, 나머지는 안의 글자만 남긴다. 파싱한 문서를 그대로 내보내지 않으므로
// 다시 해석될 때 모양이 바뀌는 공격(mXSS)도 막힌다. 커스텀 이모지는 글자 부분에서만 바꾼다.
const OKTAG=new Set(['p','br','a','span','strong','b','em','i','u','del','s','code','pre','blockquote','ul','ol','li','sub','sup','h1','h2','h3','h4','h5','h6']);
const DROPTAG=new Set(['script','style','template','noscript','iframe','object','embed','svg','math','title','textarea','select','head','button','form']);
const OKCLASS=/^(mention|hashtag|u-url|h-card|invisible|ellipsis|quote-inline|status-link|unhandled-link)$/;
function clean(html,emojis){
  const d=new DOMParser().parseFromString(html||'','text/html');
  const em=emojis?.length?new Map(emojis.map(e=>[e.shortcode,e.url])):null;
  const txt=t=>{const s=esc(t);return em?s.replace(/:(\w+):/g,(m,c)=>em.has(c)?`<img class="emo" src="${esc(em.get(c))}" alt=":${c}:" title=":${c}:">`:m):s};
  const walk=(n,depth)=>{
    let out='';
    for(const c of n.childNodes){
      if(c.nodeType===3){out+=txt(c.data);continue}
      if(c.nodeType!==1||depth>40)continue;
      const tag=c.localName;
      if(DROPTAG.has(tag))continue;
      if(!OKTAG.has(tag)){out+=walk(c,depth+1);continue}
      if(tag==='br'){out+='<br>';continue}
      let at='';
      if(tag==='a'){const h=safeUrl(c.getAttribute('href'));if(h)at+=` href="${esc(h)}" target="_blank" rel="noopener noreferrer"`}
      if(tag==='a'||tag==='span'){const k=(c.getAttribute('class')||'').split(/\s+/).filter(x=>OKCLASS.test(x)).join(' ');if(k)at+=` class="${k}"`}
      if(tag==='ol'&&/^\d{1,6}$/.test(c.getAttribute('start')||''))at+=` start="${c.getAttribute('start')}"`;
      out+=`<${tag}${at}>${walk(c,depth+1)}</${tag}>`;
    }
    return out;
  };
  return walk(d.body,0);
}
// 알림 같은 곳에 쓸 순수 글자
const plainText=html=>(new DOMParser().parseFromString(html||'','text/html').body.textContent||'').replace(/\s+/g,' ').trim();
const content=s=>s._h??(s._h=clean(s.content,s.emojis));
function whoBadge(it,c){
  if(!c||c.acc!=='*')return'';
  const a=accById(it.acc);if(!a)return'';
  return`<img class="who" src="${esc(a.me.avatar)}" style="--c:${okColor(a.color)}" title="${esc(handle(a))} 에서 받음" alt="">`;
}
function mediaHTML(it,s){
  const m=s.media_attachments||[];if(!m.length)return'';
  const hide=s.sensitive&&!it.reveal;
  return`<div class="media n${Math.min(m.length,4)}${hide?' sens':''}">${m.slice(0,4).map((x,i)=>`<button data-act="media" data-i="${i}" title="${esc(x.description||'')}">${x.type==='audio'?'<span class="aud">♪ 오디오</span>':`<img src="${esc(x.preview_url||x.url)}" alt="${esc(x.description||'')}" loading="lazy">`}${x.type==='video'?'<i class="play">▶ 영상</i>':x.type==='gifv'?'<i class="play">GIF</i>':''}</button>`).join('')}${hide?'<span class="sensl">민감한 미디어 · 눌러서 보기</span>':''}</div>`;
}
function pollHTML(s){
  const p=s.poll;if(!p)return'';
  const tot=p.votes_count||0;
  return`<div class="poll">${p.options.map(o=>{const pc=tot?Math.round((o.votes_count||0)/tot*100):0;return`<div class="po"><i style="width:${pc}%"></i><span>${emojify(esc(o.title),p.emojis)}</span><b>${pc}%</b></div>`}).join('')}<small>${tot}표 · ${p.expired?'마감':'진행 중'}</small></div>`;
}
function cardHTML(s){
  const c=s.card;if(!c||s.media_attachments?.length||s.poll)return'';
  return`<a class="card" href="${hrefOf(c.url)}" target="_blank" rel="noopener noreferrer">${c.image?`<img src="${esc(c.image)}" alt="" loading="lazy">`:''}<div><b>${esc(c.title)}</b><small>${esc(c.description||c.provider_name||'')}</small></div></a>`;
}
const VIS={private:['lock','팔로워만'],direct:['mail','멘션한 사람만'],unlisted:['moon','조용한 공개']};
const VISN={public:'공개',unlisted:'조용한 공개',private:'팔로워',direct:'멘션한 사람만'};
const fullDate=iso=>new Date(iso).toLocaleString('ko-KR',{year:'numeric',month:'long',day:'numeric',hour:'2-digit',minute:'2-digit'});
function metaLine(it,s){
  const app=s.application?.name;
  if(it.focus)return`<div class="det"><span>${esc(fullDate(s.created_at))}${app?` · <b>${esc(app)}</b>`:''} · ${VISN[s.visibility]||''}</span><span>답장 ${s.replies_count||0} · 인용 ${s.quotes_count||0} · 부스트 ${s.reblogs_count||0} · 좋아요 ${s.favourites_count||0}</span></div>`;
  return app?`<div class="via">${esc(app)}</div>`:'';
}

function statusInner(it,s0,ctx,c){
  const s=s0.reblog||s0,p=s.account;
  if(s0.reblog&&!ctx)ctx=`<span class="boost">${ic('boost',14)}</span><span><b data-pid="${esc(s0.account.id)}">${dn(s0.account)}</b>님이 부스트</span>`;
  const v=VIS[s.visibility];
  const body=`<div class="ct">${content(s)}</div>${pollHTML(s)}${mediaHTML(it,s)}${cardHTML(s)}`;
  const main=s.spoiler_text?`<div class="cw"><span>${emojify(esc(s.spoiler_text),s.emojis)}</span><button class="cwb" data-act="cw">${it.open?'접기':'펼치기'}</button></div>${it.open?body:''}`:body;
  const noBoost=s.visibility==='private'||s.visibility==='direct';
  return`${ctx?`<div class="ctx">${ctx}</div>`:''}<button class="avb" data-pid="${esc(p.id)}" title="프로필 보기"><img class="av" src="${esc(p.avatar)}" alt="" loading="lazy"></button>
<div class="sb"><div class="meta"><span class="nm" data-pid="${esc(p.id)}">${dn(p)}</span><span class="ac" data-pid="${esc(p.id)}">@${esc(p.acct)}</span>${v?`<span class="vis" title="${v[1]}">${ic(v[0],13)}</span>`:''}${whoBadge(it,c)}<a class="tm" href="${hrefOf(s.url||s.uri)}" target="_blank" rel="noopener noreferrer" data-t="${esc(s.created_at)}" title="${esc(fullDate(s.created_at))}">${rel(s.created_at)}</a></div>
${s.in_reply_to_id?'<div class="rep">↳ 답글</div>':''}${main}${metaLine(it,s)}
<div class="acts"><button class="a" data-act="reply" title="답글">${ic('reply',17)}<span>${s.replies_count||''}</span></button><button class="a boost${s.reblogged?' on':''}" data-act="boost" title="부스트"${noBoost?' disabled':''}>${ic('boost',17)}<span>${s.reblogs_count||''}</span></button><button class="a fav${s.favourited?' on':''}" data-act="fav" title="좋아요">${ic('star',17)}<span>${s.favourites_count||''}</span></button><button class="a bm${s.bookmarked?' on':''}" data-act="bm" title="북마크">${ic('bookmark',17)}</button>${c?.type==='unreplied'?`<button class="a done" data-act="done" title="답장 안 해도 됨 (목록에서 빼기)">${ic('check',17)}</button>`:''}<button class="a" data-act="more" title="더보기">${ic('more',17)}</button></div></div>`;
}
const NL={favourite:['star','좋아합니다','fav'],reblog:['boost','부스트했습니다','boost'],follow:['person','팔로우했습니다','fol'],follow_request:['person','팔로우를 요청했습니다','fol'],poll:['bell','참여한 투표가 끝났습니다',''],status:['bell','새 글을 올렸습니다',''],update:['pen','글을 수정했습니다',''],'admin.sign_up':['person','가입했습니다',''],'admin.report':['bell','신고를 접수했습니다','']};
function notifInner(it,c){
  const n=it.d;
  if(n.type==='mention'&&n.status)return statusInner(it,n.status,'',c);
  const [icn,txt,cls]=NL[n.type]||['bell',n.type,''];
  const ctx=`<span class="${cls}">${ic(icn,14)}</span><span><b data-pid="${esc(n.account.id)}">${dn(n.account)}</b>님이 ${esc(txt)}</span>`;
  if(n.status)return statusInner(it,n.status,ctx,c);
  const p=n.account;
  return`<div class="ctx">${ctx}</div><button class="avb" data-pid="${esc(p.id)}" title="프로필 보기"><img class="av" src="${esc(p.avatar)}" alt="" loading="lazy"></button>
<div class="sb"><div class="meta"><span class="nm" data-pid="${esc(p.id)}">${dn(p)}</span><span class="ac">@${esc(p.acct)}</span>${whoBadge(it,c)}<span class="tm" data-t="${esc(n.created_at)}">${rel(n.created_at)}</span></div>
<div class="note">${p._h??(p._h=clean(p.note,p.emojis))}</div>${n.type==='follow_request'?'<div class="fr"><button class="btn" data-act="fr-ok">수락</button><button class="btn ghost" data-act="fr-no">거절</button></div>':''}</div>`;
}
function convInner(it,c){
  const a=accById(it.acc),cv=it.d;
  const who=(cv.accounts||[]).map(p=>'@'+p.acct).join(', ')||'나에게';
  const ctx=`<span class="fol">${ic('mail',14)}</span><span>${esc(who)}와의 대화</span>${cv.unread?'<em class="newb">새 메시지</em>':''}`;
  return statusInner(it,cv.last_status,ctx,c);
}
function itemHTML(it,c){
  if(it.cv)return`<article class="st${it.d.unread?' unread':''}" data-k="${esc(it.k)}">${convInner(it,c)}</article>`;
  const sub=it.n&&it.d.type!=='mention'&&it.d.status;
  return`<article class="st${sub?' sub':''}${it.focus?' focus':''}" data-k="${esc(it.k)}">${it.n?notifInner(it,c):statusInner(it,it.d,'',c)}</article>`;
}
function refreshK(k){
  document.querySelectorAll(`[data-k="${CSS.escape(k)}"]`).forEach(el=>{
    const r=R[el.closest('[data-c]')?.dataset.c];const it=r?.map.get(k);
    if(it)el.outerHTML=itemHTML(it,r.cfg);
  });
}
function eachStatus(accId,id,fn){
  for(const r of Object.values(R))for(const it of r.items){
    if(it.acc!==accId)continue;const s0=statusOf(it);if(!s0)continue;
    const t=s0.id===id?s0:s0.reblog?.id===id?s0.reblog:null;
    if(t&&fn(t,it,r)!==false){delete t._h;refreshK(it.k)}
  }
}
function removeStatus(accId,id){
  for(const r of Object.values(R)){
    r.items=r.items.filter(it=>{
      const s0=statusOf(it);
      if(it.acc===accId&&s0&&(s0.id===id||s0.reblog?.id===id)){r.map.delete(it.k);r.el?.querySelector(`[data-k="${CSS.escape(it.k)}"]`)?.remove();return false}
      return true;
    });
  }
}

/* ---------- 컬럼 ---------- */
function ensureR(c){
  let r=R[c.id];
  if(!r){r=R[c.id]={cfg:c,items:[],map:new Map(),next:{},unread:0,loading:false}}
  r.cfg=c;return r;
}
function colEl(c){
  const r=ensureR(c);
  const accs=colAccs(c),a=accs[0];
  const color=c.acc==='*'?'#d9d3ea':a?.color||'#888';
  const av=c.acc==='*'?`<span class="stack">${accs.slice(0,4).map(x=>`<img src="${esc(x.me.avatar)}" alt="">`).join('')}</span>`:a?`<img class="cav" src="${esc(a.me.avatar)}" alt="" data-pid="${esc(a.me.id)}" data-acc="${a.id}" title="내 프로필">`:'';
  const sub=c.acc==='*'?`모든 계정 (${accs.length})`:a?handle(a):'계정 없음';
  if(!r.el){
    r.el=document.createElement('section');r.el.className='col';r.el.dataset.c=c.id;
    r.el.innerHTML=`<header class="ch"></header><div class="rz" title="끌어서 너비 조절 · 두 번 누르면 기본 너비"></div><button class="newpill" data-cact="top" hidden></button><div class="body"><div class="list"></div><div class="foot"></div></div>`;
    r.body=r.el.querySelector('.body');r.list=r.el.querySelector('.list');
    const hd=r.el.querySelector('.ch');hd.draggable=!isPhone(); // 휴대폰(특히 iPhone)은 길게 누르면 끌기가 시작돼 버려서 끈다. 순서는 컬럼 메뉴로 바꾼다
    hd.title='누르면 맨 위로 · 끌어서 컬럼 순서 바꾸기';
    // 머리글 빈 곳(제목 등)을 누르면 맨 위로. 버튼과 프로필 사진은 원래 동작 그대로.
    hd.addEventListener('click',e=>{if(e.target.closest('button,[data-pid]'))return;r.body.scrollTo({top:0,behavior:'smooth'})});
    r.body.addEventListener('scroll',()=>{
      if(r.body.scrollTop<8&&r.unread){r.unread=0;pill(r)}
      if(r.body.scrollTop+r.body.clientHeight>r.body.scrollHeight-700)load(r.cfg,'older');
    },{passive:true});
  }
  r.el.style.setProperty('--c',color);
  if(c.w)r.el.style.setProperty('--w',c.w+'px');else r.el.style.removeProperty('--w');
  r.el.querySelector('.ch').innerHTML=`${av}<div class="t"><b>${esc(colTitle(c))}</b><small>${esc(sub)}</small></div><button class="ib" data-cact="refresh" title="새로고침">${ic('refresh',18)}</button><button class="ib" data-cact="menu" title="컬럼 메뉴">${ic('more',18)}</button>`;
  return r.el;
}
function pill(r){
  renderTabs();
  const b=r.el.querySelector('.newpill');
  b.hidden=!r.unread;b.textContent=`↑ 새 항목 ${r.unread}개`;
  const tot=Object.values(R).reduce((s,x)=>s+(x.unread||0),0);
  document.title=(tot?`(${tot}) `:'')+'마스토덱';
}
function foot(r,html){r.el&&(r.el.querySelector('.foot').innerHTML=html)}

function insert(c,list,mode){
  const r=R[c.id];if(!r)return;
  if(mode==='replace'){r.items=[];r.map.clear();r.unread=0}
  const fresh=list.filter(i=>!r.map.has(i.k)&&(r.map.set(i.k,i),true)).sort((x,y)=>y.t-x.t);
  if(!fresh.length&&mode!=='replace')return;
  if(mode==='top'&&r.items.length&&fresh[fresh.length-1].t<r.items[0].t)mode='full';
  if(mode==='bottom'&&r.items.length&&fresh[0].t>r.items[r.items.length-1].t)mode='full';
  const html=fresh.map(i=>itemHTML(i,c)).join('');
  if(mode==='top'){
    const h0=r.body.scrollHeight,st=r.body.scrollTop;
    r.items=fresh.concat(r.items);r.list.insertAdjacentHTML('afterbegin',html);
    if(st>8){r.body.scrollTop=st+(r.body.scrollHeight-h0);r.unread+=fresh.length;pill(r)}
  }else if(mode==='bottom'){
    r.items=r.items.concat(fresh);r.list.insertAdjacentHTML('beforeend',html);
  }else if(mode==='replace'){
    r.items=fresh;r.list.innerHTML=html;r.body.scrollTop=0;pill(r);
  }else{
    const st=r.body.scrollTop;r.items=r.items.concat(fresh).sort((x,y)=>y.t-x.t);
    r.list.innerHTML=r.items.map(i=>itemHTML(i,c)).join('');r.body.scrollTop=st;
  }
  // 오래 켜 둔 컬럼이 무거워지지 않게 정리
  if(r.items.length>700&&r.body.scrollTop<40){
    const drop=r.items.splice(500);
    drop.forEach(i=>{r.map.delete(i.k);r.list.querySelector(`[data-k="${CSS.escape(i.k)}"]`)?.remove()});
    for(const a of colAccs(c)){
      const last=[...r.items].reverse().find(i=>i.acc===a.id);
      if(last&&!NOSTREAM.includes(c.type)){const u=new URL(a.base+endpoint(c));u.searchParams.set('limit','30');u.searchParams.set('max_id',last.d.id);r.next[a.id]=u.toString()}
    }
  }
}

async function load(c,mode){
  const r=R[c.id];if(!r||r.loading)return;
  const accs=colAccs(c);if(!accs.length)return foot(r,'이 컬럼의 계정이 없습니다');
  if(mode==='older'&&!accs.some(a=>r.next[a.id]))return;
  r.loading=true;
  const btn=r.el.querySelector('[data-cact=refresh]');btn?.classList.add('spin');
  if(mode!=='newer')foot(r,'불러오는 중…');
  const res=await Promise.allSettled(accs.map(async a=>{
    let url;
    if(mode==='older'){url=r.next[a.id];if(!url)return[]}
    else{
      const u=new URL(a.base+endpoint(c));u.searchParams.set('limit','30');
      if(mode==='newer'&&!NOMIN.includes(c.type)){const top=r.items.find(i=>i.acc===a.id);if(top)u.searchParams.set('min_id',top.d.id)}
      url=u.toString();
    }
    let{data,next}=await page(a,url);
    if(mode!=='newer')r.next[a.id]=data.length?next:null;
    if(c.type==='unreplied'){if(mode==='init')delete RP[a.id];data=await unreplied(a,data)}
    return data.map(d=>wrap(c,a,d)).filter(Boolean);
  }));
  r.loading=false;btn?.classList.remove('spin');
  if(R[c.id]!==r)return;
  const got=res.flatMap(x=>x.status==='fulfilled'?x.value:[]);
  if(c.type==='dm')got.forEach(i=>dropK(r,i.k)); // 대화는 같은 id로 내용이 바뀜
  insert(c,got,mode==='init'?'replace':mode==='older'?'bottom':'top');
  const bad=res.filter(x=>x.status==='rejected');
  const more=accs.some(a=>r.next[a.id]);
  const authBad=bad.find(x=>x.reason?.auth&&S.accounts.some(a=>a.id===x.reason.acc))?.reason;
  if(authBad){const a=S.accounts.find(x=>x.id===authBad.acc);foot(r,`${esc(handle(a))}: 로그인이 만료됐거나 권한이 취소됐습니다 · <button data-relog="${esc(a.id)}">다시 로그인</button>`)}
  else if(bad.length)foot(r,`불러오지 못했습니다: ${esc(bad[0].reason?.message||'오류')} · <button data-cact="retry">다시 시도</button>`);
  else if(mode!=='newer')foot(r,more?'':r.items.length?'더 이상 없습니다':c.type==='unreplied'?'답장할 멘션이 없습니다 ✓':'아직 아무것도 없습니다');
  // 화면이 덜 찼으면 (답장 안 한 멘션처럼 걸러지는 컬럼) 조금 더 불러오기
  if(mode==='init')r.auto=0;
  if(!bad.length&&mode!=='newer'&&more&&r.body.scrollHeight<r.body.clientHeight+200&&(r.auto=(r.auto||0)+1)<=6)setTimeout(()=>load(c,'older'),50);
}
function dropK(r,k){
  if(!r.map.has(k))return;
  r.map.delete(k);r.items=r.items.filter(i=>i.k!==k);
  r.list?.querySelector(`[data-k="${CSS.escape(k)}"]`)?.remove();
}
/* ---------- 답장 안 한 멘션 ---------- */
const doneSet=a=>new Set(S.done[a.id]||[]);
function markDone(a,sid){
  const d=S.done[a.id]||(S.done[a.id]=[]);
  if(!d.includes(sid)){d.push(sid);if(d.length>800)d.splice(0,d.length-800);save('done')}
  RP[a.id]?.set.add(sid);
  for(const c of S.columns){
    if(c.type!=='unreplied'||(c.acc!==a.id&&c.acc!=='*'))continue;
    const r=R[c.id];if(!r)continue;
    r.items.filter(i=>i.acc===a.id&&i.d.status?.id===sid).forEach(i=>dropK(r,i.k));
    if(!r.items.length)foot(r,'답장할 멘션이 없습니다 ✓');
  }
}
// 내가 쓴 글을 거꾸로 훑어서 '내가 답장한 글 id'를 모은다.
// (replies_count는 공개·조용한 공개 답장만 세기 때문에 믿을 수 없음)
const RP={};
async function myReplies(a,since){
  const m=RP[a.id]||(RP[a.id]={set:new Set(),next:`${a.base}/api/v1/accounts/${a.me.id}/statuses?exclude_reblogs=true&limit=40`,oldest:Infinity,q:Promise.resolve()});
  // 같은 계정의 여러 컬럼이 동시에 불러도 한 줄로 처리
  m.q=m.q.then(async()=>{
    for(let p=0;m.next&&m.oldest>since&&p<10;p++){
      const{data,next}=await page(a,m.next);
      for(const s of data){if(s.in_reply_to_id)m.set.add(s.in_reply_to_id);m.oldest=Math.min(m.oldest,Date.parse(s.created_at)||m.oldest)}
      m.next=data.length?next:null;m.ok=true;
    }
  }).catch(()=>{});
  await m.q;
  return m;
}
async function unreplied(a,list){
  const done=doneSet(a);
  const cand=list.filter(n=>n.status&&!done.has(n.status.id)&&n.status.account.id!==a.me.id);
  const keep=new Set();
  if(!cand.length)return[];
  const since=Math.min(...cand.map(n=>Date.parse(n.status.created_at)||0));
  let mine=null;try{mine=await myReplies(a,since)}catch{}
  const left=[];
  for(const n of cand){
    if(mine?.set.has(n.status.id)){(S.done[a.id]||(S.done[a.id]=[])).push(n.status.id);continue}
    // 내 글 목록이 이 멘션 시점까지 닿았으면 그걸로 확정, 아니면 스레드로 확인
    if(mine&&(mine.oldest<=Date.parse(n.status.created_at)||(!mine.next&&mine.ok)))keep.add(n);else left.push(n);
  }
  let i=0;
  const work=async()=>{
    while(i<left.length){
      const n=left[i++];
      try{
        const cx=await api(a,`/api/v1/statuses/${n.status.id}/context`);
        if(cx.descendants.some(x=>x.account.id===a.me.id&&x.in_reply_to_id===n.status.id)){
          const d=S.done[a.id]||(S.done[a.id]=[]);d.push(n.status.id);
        }else keep.add(n);
      }catch{keep.add(n)}
    }
  };
  await Promise.all([work(),work(),work(),work()]);
  save('done');
  return list.filter(n=>keep.has(n));
}

/* ---------- 컬럼 이동 (휴대폰 탭 줄·계정 아이콘) ---------- */
const isPhone=()=>matchMedia('(max-width:700px)').matches;
const SHORT={unreplied:'미답장',notifications:'알림',favourites:'좋아요'};
let CUR=null; // 지금 화면에 보이는 컬럼(휴대폰)
function jumpCol(id){
  const r=R[id];if(!r?.el)return;
  // 이미 보고 있는 컬럼을 다시 누르면 맨 위로
  if(isPhone()&&CUR===id){r.body.scrollTo({top:0,behavior:'smooth'});return}
  r.el.scrollIntoView({behavior:'smooth',inline:'start',block:'nearest'});
  r.el.classList.remove('flash');void r.el.offsetWidth;r.el.classList.add('flash');
  setCur(id);
}
function accJump(accId){
  const a=accById(accId);if(!a)return;
  const c=S.columns.find(c=>c.acc===accId&&c.type==='home')||S.columns.find(c=>c.acc===accId);
  if(c)jumpCol(c.id);else openProfile(a.id,a.me.id);
}
function setCur(id){
  if(CUR===id)return;CUR=id;
  document.querySelectorAll('#ctabs [data-ct]').forEach(b=>{const on=b.dataset.ct===id;b.classList.toggle('on',on);b.setAttribute('aria-selected',on);if(on)b.scrollIntoView({inline:'nearest',block:'nearest'})});
  const acc=S.columns.find(c=>c.id===id)?.acc;
  document.querySelectorAll('#rail [data-ra]').forEach(b=>b.classList.toggle('cur',b.dataset.ra===acc));
}
function renderTabs(){
  const el=$('#ctabs');if(!el)return;
  el.innerHTML=S.accounts.length?S.columns.map(c=>{
    const a=accById(c.acc),u=R[c.id]?.unread||0;
    const icon=c.acc==='*'?`<span class="ctall">${ic('home',13)}</span>`:a?`<img src="${esc(a.me.avatar)}" alt="" style="--c:${okColor(a.color)}">`:'';
    return`<button data-ct="${c.id}" role="tab" class="${c.id===CUR?'on':''}" aria-selected="${c.id===CUR}">${icon}<span>${esc(c.acc==='*'?'통합 '+(SHORT[c.type]||TYPES[c.type]?.n||''):SHORT[c.type]||colTitle(c))}</span>${u?`<em>${u>99?'99+':u}</em>`:''}</button>`;
  }).join(''):'';
}
function trackCur(){
  const deck=$('#deck'),x=deck.getBoundingClientRect().left;
  let best=null,bd=1e9;
  for(const c of S.columns){const el=R[c.id]?.el;if(!el)continue;const d=Math.abs(el.getBoundingClientRect().left-x);if(d<bd){bd=d;best=c.id}}
  if(best)setCur(best);
}

function renderDeck(){
  const deck=$('#deck');
  deck.style.setProperty('--w',(S.width||340)+'px');
  if(!S.accounts.length){
    deck.innerHTML=`<div class="welcome"><div class="logo"><i></i><i></i><i></i></div><h1>마스토덱</h1><p>여러 마스토돈 계정의 홈·알림·멘션을 컬럼으로 나란히 보는 덱입니다. 마스토돈 계정으로 로그인하면 시작됩니다. 계정은 몇 개든 추가할 수 있어요.</p><div class="mb"><button class="btn" id="wAdd">마스토돈 계정으로 로그인</button><button class="btn ghost" id="wImp">설정 코드 가져오기</button></div>${gid()?'<div class="mb"><button class="btn ghost" id="wDrive">구글 드라이브에서 불러오기</button></div><p class="wnote" id="wNote" hidden></p>':''}<p class="ver"><a href="about.html">마스토덱 소개 · 개인정보 안내</a> · 버전 ${BUILD}</p></div>`;
    return;
  }
  deck.querySelector('.welcome')?.remove();
  const ids=new Set(S.columns.map(c=>c.id));
  for(const id of Object.keys(R))if(id!=='modal'&&!ids.has(id)){R[id].el?.remove();delete R[id]}
  S.columns.forEach(c=>{
    const fresh=!R[c.id];const el=colEl(c);deck.appendChild(el);
    if(fresh)load(c,'init');
  });
  if(!S.columns.length)deck.innerHTML=`<div class="welcome"><h1>컬럼이 없습니다</h1><p>+ 버튼으로 컬럼을 추가하세요.</p><div class="mb"><button class="btn" id="wCol">컬럼 추가</button></div></div>`;
  if(!S.columns.some(c=>c.id===CUR))CUR=null;
  renderTabs();requestAnimationFrame(trackCur);
}
function renderRail(){
  $('#rail').innerHTML=`<button class="rb pen" id="bCompose" title="새 글 (N)">${ic('pen',22)}</button><div class="racc">${S.accounts.map(a=>`<button class="rbA${S.columns.find(c=>c.id===CUR)?.acc===a.id?' cur':''}" data-ra="${a.id}" title="${esc(handle(a))} · ${isPhone()?'누르면 홈, 길게 누르면 프로필':'누르면 프로필'}"><img class="rav" src="${esc(a.me.avatar)}" style="--c:${okColor(a.color)}" alt=""><i class="sd${WS[a.id]?.ws?.readyState===1?' on':''}" data-sd="${a.id}"></i></button>`).join('')}</div><span class="sp"></span><button class="rb" id="bAdd" title="컬럼 고르기">${ic('plus',24)}</button><button class="rb${syncWarn()?' warn':''}" id="bSet" title="${syncWarn()?'드라이브에 아직 안 올라간 변경이 있습니다 · ':''}설정 · 계정">${ic('gear',22)}</button>`;
}

/* ---------- 실시간 스트리밍 ---------- */
const WS={};
function wantedStreams(a){
  const m=new Map([['user',{stream:'user'}]]);
  for(const c of S.columns){
    if(c.type==='dm'&&(c.acc===a.id||c.acc==='*'))m.set('direct',{stream:'direct'});
    if(c.acc!==a.id)continue;
    if(c.type==='local')m.set('public:local',{stream:'public:local'});
    if(c.type==='public')m.set('public',{stream:'public'});
    if(c.type==='tag')m.set('hashtag:'+c.arg.toLowerCase(),{stream:'hashtag',tag:c.arg});
    if(c.type==='list')m.set('list:'+c.arg,{stream:'list',list:c.arg});
  }
  return m;
}
function syncStreams(a){
  const w=WS[a.id];if(!w||w.ws.readyState!==1)return;
  const want=wantedStreams(a);
  for(const[k,v]of want)if(!w.subs.has(k)){if(k!=='user')w.ws.send(JSON.stringify({type:'subscribe',...v}));w.subs.set(k,v)}
  for(const[k,v]of w.subs)if(!want.has(k)){w.ws.send(JSON.stringify({type:'unsubscribe',...v}));w.subs.delete(k)}
}
function dot(a){const d=document.querySelector(`[data-sd="${a.id}"]`);if(d)d.classList.toggle('on',WS[a.id]?.ws?.readyState===1)}
function connect(a){
  const old=WS[a.id];
  if(old?.ws&&old.ws.readyState<2)return syncStreams(a);
  const base=(a.stream||a.base.replace(/^http/,'ws')).replace(/\/$/,'');
  let ws;
  try{ws=new WebSocket(`${base}/api/v1/streaming?stream=user&access_token=${encodeURIComponent(tok(a))}`)}catch{return}
  const w=WS[a.id]={ws,subs:new Map([['user',{stream:'user'}]]),retry:old?.retry||0,was:!!old};
  ws.onopen=()=>{
    w.retry=0;dot(a);syncStreams(a);
    if(w.was)S.columns.filter(c=>c.acc===a.id||c.acc==='*').forEach(c=>load(c,'newer'));
  };
  ws.onmessage=e=>{try{onEvent(a,JSON.parse(e.data))}catch(err){console.warn(err)}};
  ws.onclose=()=>{
    dot(a);
    if(!accById(a.id)||WS[a.id]!==w)return;
    const d=Math.min(60,2**w.retry++)*1000;
    setTimeout(()=>{if(accById(a.id)&&WS[a.id]===w)connect(a)},d);
  };
}
function disconnect(id){const w=WS[id];delete WS[id];try{w?.ws.close()}catch{}}
function onEvent(a,m){
  const st=m.stream||['user'],name=st[0];
  const pay=()=>typeof m.payload==='string'?JSON.parse(m.payload):m.payload;
  if(m.event==='delete')return removeStatus(a.id,String(m.payload));
  if(m.event==='status.update'){const s=pay();eachStatus(a.id,s.id,t=>{Object.assign(t,s)});return}
  if(m.event==='notification'){
    const n=pay();liveNotify(a,n);
    for(const c of S.columns){
      if(c.acc!==a.id&&c.acc!=='*')continue;
      if(c.type==='notifications'||((c.type==='mentions'||c.type==='unreplied')&&n.type==='mention'))insert(c,[wrap(c,a,n)],'top');
    }
    return;
  }
  if(m.event==='conversation'){
    const cv=pay();
    for(const c of S.columns){
      if(c.type!=='dm'||(c.acc!==a.id&&c.acc!=='*'))continue;
      const it=wrap(c,a,cv);if(!it)continue;
      const r=R[c.id];if(r){dropK(r,it.k);insert(c,[it],'top')}
    }
    return;
  }
  if(m.event!=='update')return;
  const s=pay();
  if(s.account?.id===a.me.id&&s.in_reply_to_id)markDone(a,s.in_reply_to_id);
  for(const c of S.columns){
    if(c.acc!==a.id&&c.acc!=='*')continue;
    const ok=(c.type==='home'&&name==='user')||(c.acc!=='*'&&(
      (c.type==='local'&&name==='public:local')||(c.type==='public'&&name==='public')||
      (c.type==='tag'&&name==='hashtag'&&String(st[1]).toLowerCase()===c.arg.toLowerCase())||
      (c.type==='list'&&name==='list'&&String(st[1])===String(c.arg))));
    if(ok)insert(c,[wrap(c,a,s)],'top');
  }
}
// 스트리밍이 끊긴 계정·스트림 없는 컬럼은 주기적으로 확인
setInterval(()=>{
  for(const c of S.columns){
    const down=colAccs(c).some(a=>WS[a.id]?.ws?.readyState!==1);
    if(down||NOSTREAM.includes(c.type))load(c,'newer');
  }
},90000);
setInterval(()=>document.querySelectorAll('[data-t]').forEach(e=>e.textContent=rel(e.dataset.t)),60000);

/* ---------- 글 동작 ---------- */
const TG={fav:['favourited','favourite','unfavourite','favourites_count','좋아요'],boost:['reblogged','reblog','unreblog','reblogs_count','부스트'],bm:['bookmarked','bookmark','unbookmark',null,'북마크']};
async function toggle(it,what){
  const a=accById(it.acc);const s0=statusOf(it);if(!a||!s0)return;
  const s=s0.reblog||s0;const[f,on,off,cnt]=TG[what];const was=!!s[f];
  const set=v=>eachStatus(a.id,s.id,t=>{if(!!t[f]===v)return false;t[f]=v;if(cnt)t[cnt]=Math.max(0,(t[cnt]||0)+(v?1:-1))});
  set(!was);
  try{await api(a,`/api/v1/statuses/${s.id}/${was?off:on}`,{method:'POST'})}
  catch(e){set(was);toast(`${TG[what][4]} 실패: ${e.message}`)}
}
async function resolveOn(a,from,s){
  if(from&&from.base===a.base)return s;
  const r=await api(a,'/api/v2/search?type=statuses&resolve=true&limit=1&q='+encodeURIComponent(s.uri));
  return r.statuses?.[0]||null;
}
async function crossAct(a,from,s,what){
  try{
    toast(`${handle(a)} 에서 글을 찾는 중…`);
    const t=await resolveOn(a,from,s);
    if(!t)throw new Error('이 계정의 서버에서 글을 찾지 못했습니다');
    if(what==='reply')return openCompose({reply:{acc:a.id,status:t}});
    const[f,on]=TG[what];
    if(t[f])return toast(`${handle(a)}(으)로 이미 ${TG[what][4]}한 글입니다`);
    await api(a,`/api/v1/statuses/${t.id}/${on}`,{method:'POST'});
    eachStatus(a.id,t.id,x=>{if(x[f])return false;x[f]=true;const c=TG[what][3];if(c)x[c]=(x[c]||0)+1});
    toast(`${handle(a)}(으)로 ${TG[what][4]}했습니다`);
  }catch(e){toast('실패: '+e.message)}
}
function itemAction(it,act,btn,cid){
  const a=accById(it.acc);const s0=statusOf(it);const s=s0&&(s0.reblog||s0);
  if(act==='cw'){it.open=!it.open;return refreshK(it.k)}
  if(act==='done'){markDone(a,it.d.status.id);return toast('답장 목록에서 뺐습니다')}
  if(act==='media'){
    if(s.sensitive&&!it.reveal){it.reveal=true;return refreshK(it.k)}
    return lightbox(s.media_attachments,+btn.dataset.i);
  }
  if(act==='reply')return openCompose({reply:{acc:it.acc,status:s}});
  if(TG[act])return toggle(it,act);
  if(act==='fr-ok'||act==='fr-no'){
    api(a,`/api/v1/follow_requests/${it.d.account.id}/${act==='fr-ok'?'authorize':'reject'}`,{method:'POST'})
      .then(()=>{toast(act==='fr-ok'?'팔로우 요청을 수락했습니다':'팔로우 요청을 거절했습니다');const r=R[cid];r.items=r.items.filter(x=>x!==it);r.map.delete(it.k);btn.closest('.st').remove()})
      .catch(e=>toast('실패: '+e.message));
    return;
  }
  if(act==='more'){
    const items=[
      {l:'원문 열기',fn:()=>{const u=safeUrl(s.url||s.uri);if(u)window.open(u,'_blank','noopener')}},
      {l:'링크 복사',fn:()=>navigator.clipboard.writeText(s.url||s.uri).then(()=>toast('링크를 복사했습니다'),()=>toast('복사하지 못했습니다'))},
      {l:'스레드 보기',fn:()=>thread(it)}
    ];
    if(a&&s.account.id===a.me.id)items.push({l:'이 글 삭제',danger:1,fn:async()=>{
      if(!confirm('이 글을 삭제할까요? 되돌릴 수 없습니다.'))return;
      try{await api(a,'/api/v1/statuses/'+s.id,{method:'DELETE'});removeStatus(a.id,s.id);toast('삭제했습니다')}catch(e){toast('삭제 실패: '+e.message)}
    }});
    for(const o of S.accounts){
      if(o.id===it.acc)continue;
      items.push({lab:handle(o)+' (으)로'});
      items.push({l:'　좋아요',fn:()=>crossAct(o,a,s,'fav')});
      if(s.visibility!=='private'&&s.visibility!=='direct')items.push({l:'　부스트',fn:()=>crossAct(o,a,s,'boost')});
      items.push({l:'　답글',fn:()=>crossAct(o,a,s,'reply')});
    }
    return menu(btn,items);
  }
}

/* ---------- 스레드 ---------- */
// 모달 안에서 스레드 → 프로필 → 팔로워 → 프로필… 로 이동하고 '뒤로'로 돌아오기
const VIEW=[];
function pushView(fn){VIEW.push(fn);fn()}
function backView(){VIEW.pop();const f=VIEW[VIEW.length-1];if(f)f();else closeModal()}
const backBtn=()=>VIEW.length>1?`<button class="ib" data-back title="뒤로">${ic('back',20)}</button>`:'';
const mhead=(title,a)=>`<div class="mh">${backBtn()}<div class="t"><b>${title}</b><small>${esc(handle(a))} 계정으로 보는 중</small></div><button class="ib" data-close title="닫기">${ic('x',20)}</button></div>`;
function thread(it){pushView(()=>threadView(it))}
async function threadView(it){
  const a=accById(it.acc);const s0=statusOf(it);if(!a||!s0)return;
  const t=s0.reblog||s0;
  if(it.cv&&it.d.unread){it.d.unread=false;refreshK(it.k);api(a,`/api/v1/conversations/${it.d.id}/read`,{method:'POST'}).catch(()=>{})}
  const box=modal(`${mhead('스레드',a)}<div data-c="modal"><div class="foot">불러오는 중…</div></div>`,'wide');
  const r=R.modal={cfg:{acc:a.id,type:'thread'},items:[],map:new Map(),next:{}};
  try{
    const cx=await api(a,`/api/v1/statuses/${t.id}/context`);
    if(R.modal!==r)return;
    r.items=[...cx.ancestors,t,...cx.descendants].map(x=>({k:a.id+':'+x.id,acc:a.id,n:false,d:x,t:0,focus:x.id===t.id}));
    r.items.forEach(i=>r.map.set(i.k,i));
    const host=box.querySelector('[data-c=modal]');
    host.innerHTML=r.items.map(i=>itemHTML(i,null)).join('');
    host.querySelector('.focus')?.scrollIntoView({block:'center'});
  }catch(e){box.querySelector('.foot').textContent='불러오지 못했습니다: '+e.message}
}

/* ---------- 모달·메뉴·토스트 ---------- */
function modal(html,cls=''){
  const m=$('#modal'),b=m.querySelector('.box');
  b.className='box '+cls;b.innerHTML=html;b.onscroll=null;b._pl=null;b.scrollTop=0;m.hidden=false;
  return b;
}
function closeModal(){$('#modal').hidden=true;$('#modal .box').innerHTML='';delete R.modal;VIEW.length=0}

/* ---------- 프로필 ---------- */
const num=n=>(+n||0).toLocaleString('ko-KR');
const fullAcct=(p,a)=>p.acct.includes('@')?p.acct:p.acct+'@'+a.host;
function lastAct(d){
  if(!d)return'활동 없음';
  // last_status_at은 UTC 기준 날짜라 UTC 오늘과 비교
  const[y,m,dd]=d.slice(0,10).split('-').map(Number),n=new Date();
  const days=Math.round((Date.UTC(n.getUTCFullYear(),n.getUTCMonth(),n.getUTCDate())-Date.UTC(y,m-1,dd))/864e5);
  const s=days<=0?'오늘':days<30?days+'일 전':days<365?Math.floor(days/30)+'개월 전':Math.floor(days/365)+'년 전';
  return`<b>${s}</b> 최근 활동`;
}
function accRow(p,a){
  return`<div class="ar" data-pid="${esc(p.id)}" tabindex="0"><img class="av" src="${esc(p.avatar)}" alt="" loading="lazy"><div class="arb"><div class="arn"><b>${dn(p)}</b>${p.locked?`<span class="lk" title="승인제 계정">${ic('lock',14)}</span>`:''}${p.bot?'<em class="tag">봇</em>':''}</div><small>@${esc(fullAcct(p,a))}</small><div class="ars"><span><b>${num(p.followers_count)}</b> 팔로워</span><span><b>${num(p.statuses_count)}</b> 게시물</span><span>${lastAct(p.last_status_at)}</span></div></div></div>`;
}
function openProfile(accId,pid){const a=accById(accId);if(a&&pid)pushView(()=>profileView(a,pid,'posts'))}
const PTABS=[['posts','글'],['all','글과 답글'],['media','미디어'],['following','팔로잉'],['followers','팔로워']];
async function profileView(a,pid,tab){
  const box=modal(`${mhead('프로필',a)}<div class="pf"><div class="foot">불러오는 중…</div></div>`,'wide');
  const mine=pid===a.me.id;
  let p,rl=null;
  try{
    [p,rl]=await Promise.all([api(a,'/api/v1/accounts/'+encodeURIComponent(pid)),mine?null:api(a,'/api/v1/accounts/relationships?id[]='+encodeURIComponent(pid)).then(x=>x[0]).catch(()=>null)]);
  }catch(e){const f=box.querySelector('.foot');if(f)f.textContent='프로필을 불러오지 못했습니다: '+e.message;return}
  if(!box.isConnected||!box.querySelector('.pf'))return;
  const fbtn=()=>mine?`<a class="btn ghost" href="${hrefOf(a.base+'/settings/profile')}" target="_blank" rel="noopener">프로필 편집 ↗</a>`:rl?`<button class="btn${rl.following||rl.requested?' ghost':''}" id="pfFollow">${rl.following?'팔로잉':rl.requested?'요청함':'팔로우'}</button>`:'';
  const fields=(p.fields||[]).map(f=>`<div class="pff${f.verified_at?' ok':''}"><dt>${emojify(esc(f.name),p.emojis)}</dt><dd>${clean(f.value,p.emojis)}${f.verified_at?' '+ic('check',14):''}</dd></div>`).join('');
  const joined=p.created_at?new Date(p.created_at).toLocaleDateString('ko-KR',{year:'numeric',month:'long',day:'numeric'}):'';
  queueMicrotask(()=>box.querySelector('.pfh img')?.addEventListener('error',e=>e.target.remove()));
  box.querySelector('.pf').outerHTML=`<div class="pf">
<div class="pfh">${p.header?`<img src="${esc(p.header)}" alt="">`:''}</div>
<div class="pfb"><div class="pftop"><img class="pfa" src="${esc(p.avatar)}" alt=""><div class="pfbtn">${fbtn()}<a class="btn ghost" href="${hrefOf(p.url)}" target="_blank" rel="noopener noreferrer">원문 ↗</a></div></div>
<h3>${dn(p)}${p.locked?`<span class="lk" title="승인제 계정">${ic('lock',16)}</span>`:''}${p.bot?'<em class="tag">봇</em>':''}</h3>
<small class="pfacct">@${esc(fullAcct(p,a))}</small>${rl?.followed_by?'<em class="tag">나를 팔로우합니다</em>':''}${mine?'<em class="tag">내 계정</em>':''}
<div class="pfn ct">${clean(p.note,p.emojis)}</div>
${fields?`<dl class="pfd">${fields}</dl>`:''}
<div class="pfs"><button data-go="posts" title="글 보기"><b>${num(p.statuses_count)}</b> 게시물</button><button data-go="following" title="팔로잉 목록 보기"><b>${num(p.following_count)}</b> 팔로잉</button><button data-go="followers" title="팔로워 목록 보기"><b>${num(p.followers_count)}</b> 팔로워</button><span>${lastAct(p.last_status_at)}</span>${joined?`<span>${esc(joined)} 가입</span>`:''}</div></div>
<div class="ptabs">${PTABS.map(([k,l])=>`<button data-tab="${k}"${k===tab?' class="on"':''}>${l}</button>`).join('')}</div>
<div class="pl" data-c="modal" data-acc="${a.id}"></div><div class="foot" id="pfFoot"></div></div>`;
  const fb=box.querySelector('#pfFollow');
  if(fb)fb.onclick=async()=>{
    const on=rl.following||rl.requested;
    if(on&&!confirm(`@${fullAcct(p,a)} 님을 언팔로우할까요?`))return;
    fb.disabled=true;
    try{rl=await api(a,`/api/v1/accounts/${p.id}/${on?'unfollow':'follow'}`,{method:'POST'});fb.outerHTML=fbtn();box.querySelector('#pfFollow')&&(box.querySelector('#pfFollow').onclick=fb.onclick)}
    catch(e){fb.disabled=false;toast('실패: '+e.message)}
  };
  box.querySelector('.ptabs').onclick=e=>{
    const b=e.target.closest('[data-tab]');if(!b)return;
    box.querySelectorAll('.ptabs button').forEach(x=>x.classList.toggle('on',x===b));
    VIEW[VIEW.length-1]=()=>profileView(a,pid,b.dataset.tab);
    plist(box,a,p,b.dataset.tab);
  };
  box.querySelector('.pfs').onclick=e=>{
    const g=e.target.closest('[data-go]');if(!g)return;
    const tb=box.querySelector(`.ptabs [data-tab="${g.dataset.go}"]`);
    if(tb.classList.contains('on'))return toTabs(box);
    box._toTabs=true;tb.click(); // 목록을 다 불러온 뒤 plist가 스크롤한다
  };
  plist(box,a,p,tab);
}
function toTabs(box){
  const pt=box.querySelector('.ptabs');if(!pt)return;
  box.scrollTo({top:box.scrollTop+pt.getBoundingClientRect().top-box.getBoundingClientRect().top-62,behavior:'smooth'});
}
async function plist(box,a,p,tab){
  const host=box.querySelector('.pl'),ft=box.querySelector('#pfFoot');
  const isAcc=tab==='following'||tab==='followers';
  const base=`${a.base}/api/v1/accounts/${encodeURIComponent(p.id)}/`;
  const st={next:isAcc?`${base}${tab}?limit=40`:`${base}statuses?limit=20${tab==='posts'?'&exclude_replies=true':''}${tab==='media'?'&only_media=true':''}`,busy:false,tab,seen:new Set()};
  box._pl=st;host.innerHTML='';
  const r=R.modal={cfg:{acc:a.id,type:'profile'},items:[],map:new Map(),next:{}};
  const add=(list,pinned)=>{
    if(isAcc){
      const fresh=list.filter(x=>!st.seen.has(x.id));fresh.forEach(x=>st.seen.add(x.id));
      host.insertAdjacentHTML('beforeend',fresh.map(x=>accRow(x,a)).join(''));
      return fresh.length;
    }
    const its=list.filter(x=>!r.map.has(a.id+':'+x.id)).map(x=>({k:a.id+':'+x.id,acc:a.id,n:false,d:x,t:0,pin:pinned}));
    its.forEach(i=>{r.items.push(i);r.map.set(i.k,i)});
    host.insertAdjacentHTML('beforeend',its.map(i=>(i.pin?'<div class="pin">고정된 글</div>':'')+itemHTML(i,null)).join(''));
  };
  const more=async()=>{
    if(st.busy||!st.next||box._pl!==st)return;
    st.busy=true;ft.textContent='불러오는 중…';
    try{
      const{data,next}=await page(a,st.next);
      if(box._pl!==st)return;
      const added=add(data,false);st.next=data.length?next:null;
      if(isAcc&&data.length&&!added)st.next=null; // 이미 본 사람만 왔으면 끝으로 본다
      ft.textContent=st.next?'':(host.children.length?'더 이상 없습니다':isAcc?'목록이 비어 있거나 공개되지 않았습니다':'글이 없습니다');
    }catch(e){ft.textContent='불러오지 못했습니다: '+e.message+(e.message.includes('403')?' (비공개 목록일 수 있습니다)':'')}
    finally{st.busy=false}
  };
  if(tab==='posts'){try{const pins=await api(a,`${base}statuses?pinned=true`);if(box._pl===st)add(pins,true)}catch{}}
  await more();
  if(box._toTabs&&box._pl===st){box._toTabs=false;toTabs(box)}
  box.onscroll=()=>{if(box.scrollTop+box.clientHeight>box.scrollHeight-500)more()};
}
function lightbox(list,i){
  const show=()=>{
    const x=list[i];
    const el=x.type==='image'?`<img src="${esc(x.url)}" alt="${esc(x.description||'')}">`:x.type==='audio'?`<audio src="${esc(x.url)}" controls autoplay></audio>`:`<video src="${esc(x.url)}" controls autoplay playsinline${x.type==='gifv'?' loop muted':''}></video>`;
    const b=modal(`${el}${x.description?`<p>${esc(x.description)}</p>`:''}<div class="lbn">${list.length>1?`<button data-lb="-1">← 이전</button><span style="color:#fff;align-self:center">${i+1} / ${list.length}</span><button data-lb="1">다음 →</button>`:''}<button data-close>닫기</button></div>`,'lb');
    b.querySelectorAll('[data-lb]').forEach(btn=>btn.onclick=e=>{e.stopPropagation();i=(i+ +btn.dataset.lb+list.length)%list.length;show()});
  };
  show();
}
function menu(anchor,items){
  const m=$('#menu');
  m.innerHTML=items.map((x,i)=>x.lab?`<div class="mlab">${esc(x.lab)}</div>`:`<button data-mi="${i}"${x.danger?' class="danger"':''}>${esc(x.l)}</button>`).join('');
  m.hidden=false;
  const r=anchor.getBoundingClientRect();
  const w=m.offsetWidth,h=m.offsetHeight;
  m.style.left=Math.max(8,Math.min(innerWidth-w-8,r.right-w))+'px';
  m.style.top=(r.bottom+h+8>innerHeight?Math.max(8,r.top-h-4):r.bottom+4)+'px';
  m.onclick=e=>{const b=e.target.closest('[data-mi]');if(!b)return;m.hidden=true;items[+b.dataset.mi].fn()};
}
function toast(t){
  const d=document.createElement('div');d.textContent=t;$('#toast').appendChild(d);
  setTimeout(()=>d.remove(),t.length>60?6000:3200);
}

/* ---------- 글쓰기 ---------- */
const C={sel:new Set(),reply:null,files:[],cw:false};
function visRank(v){return['public','unlisted','private','direct'].indexOf(v)}
function openCompose(o={}){
  if(!S.accounts.length)return addAccountModal();
  $('#compose').hidden=false;fitCompose();
  if(o.reply){
    C.reply=o.reply;C.rexp=false;C.sel=new Set([o.reply.acc]);
    const s=o.reply.status,me=accById(o.reply.acc).me;
    const names=[s.account,...(s.mentions||[])].map(x=>x.acct).filter((x,i,arr)=>x!==me.acct&&arr.indexOf(x)===i);
    $('#cText').value=names.map(n=>'@'+n+' ').join('');
    const v=$('#cVis');if(visRank(s.visibility)>visRank(v.value))v.value=s.visibility;
    if(s.spoiler_text){C.cw=true;$('#cCw').value=s.spoiler_text}
  }
  if(!C.sel.size)C.sel.add(S.accounts[0].id);
  for(const id of C.sel)if(!accById(id))C.sel.delete(id);
  renderCompose();
  const t=$('#cText');t.focus();t.setSelectionRange(t.value.length,t.value.length);
}
function closeCompose(){$('#compose').hidden=true;hideMention();fitCompose()}
// 휴대폰 키보드: iOS는 키보드가 올라와도 화면 크기를 줄이지 않고 페이지를 위로 밀어 버린다.
// 그래서 글쓰기 화면을 '키보드 위로 실제 보이는 영역(visualViewport)'에 맞춰 위치와 높이를 직접 정한다.
function fitCompose(){
  const c=document.getElementById('compose'),vv=window.visualViewport;
  if(!c)return;
  if(!vv||c.hidden||!matchMedia('(max-width:700px)').matches){c.style.top=c.style.height=c.style.bottom='';c.classList.remove('kb');return}
  const full=document.documentElement.clientHeight;
  c.style.top=Math.max(0,vv.offsetTop)+'px';c.style.height=vv.height+'px';c.style.bottom='auto';
  c.classList.toggle('kb',full-vv.height>120); // 키보드가 떠 있음
}
window.visualViewport?.addEventListener('resize',fitCompose);
window.visualViewport?.addEventListener('scroll',fitCompose);
function renderCompose(){
  $('#compose').classList.toggle('rep',!!C.reply);
  const list=C.reply?[accById(C.reply.acc)].filter(Boolean):S.accounts;
  $('#cAccs').innerHTML=list.map(a=>`<button class="chip${C.sel.has(a.id)?' on':''}" data-ca="${a.id}" style="--c:${okColor(a.color)}" title="${esc(handle(a))}"${C.reply?' disabled':''}><img src="${esc(a.me.avatar)}" alt="">@${esc(a.me.acct)}</button>`).join('');
  const rp=$('#cReply');
  if(C.reply){const s=C.reply.status;rp.hidden=false;
    // 원글 전체를 줄바꿈 그대로 보여 준다(길면 이 칸 안에서 스크롤)
    const txt=new DOMParser().parseFromString(String(s.content||'').replace(/<br\s*\/?>/gi,'\n').replace(/<\/p>\s*<p[^>]*>/gi,'\n\n'),'text/html').body.textContent.trim();
    rp.innerHTML=`<div class="crw"><div class="crh">↳ <b>@${esc(s.account.acct)}</b> 님에게 답글</div>${s.spoiler_text?`<div class="crcw">CW: ${esc(s.spoiler_text)}</div>`:''}<div class="crt">${esc(txt)}</div><button class="crx" id="cRexp" hidden></button></div><button class="ib" id="cRx" title="답글 취소">${ic('x',16)}</button>`;
    // 접힌 상태에서 넘치는 글일 때만 펼치기 버튼을 보여 준다
    // PC는 공간이 넉넉하니 원글을 항상 전부 펼쳐 둔다(접기 버튼 없음). 휴대폰만 접는다.
    const full=!isPhone();rp.classList.toggle('full',full);
    rp.classList.toggle('open',!!C.rexp);
    const ct=rp.querySelector('.crt'),xb=rp.querySelector('#cRexp');
    rp.classList.remove('fit');
    if(full)rp.classList.add('fit');
    else requestAnimationFrame(()=>{if(C.rexp||ct.scrollHeight>ct.clientHeight+4){xb.hidden=false;xb.textContent=C.rexp?'원문 접기':'원문 펼치기'}else rp.classList.add('fit')});
  }
  else{rp.hidden=true;rp.innerHTML=''}
  $('#cCw').hidden=!C.cw;$('#cCwB').classList.toggle('on',C.cw);
  $('#cFiles').innerHTML=C.files.map((f,i)=>`<div>${f.type.startsWith('image/')?`<img src="${f._u||(f._u=URL.createObjectURL(f))}" alt="">`:`<span class="aud">${esc(f.name.slice(0,10))}</span>`}<button data-cf="${i}" title="빼기">✕</button></div>`).join('');
  count();
}
function count(){
  const accs=[...C.sel].map(accById).filter(Boolean);
  const max=Math.min(...accs.map(a=>a.max||500),500*10);
  const used=$('#cText').value.length+(C.cw?$('#cCw').value.length:0);
  const el=$('#cCount');el.textContent=max-used;el.classList.toggle('over',used>max);
}
async function upload(a,f){
  const fd=new FormData();fd.append('file',f);
  let m=await api(a,'/api/v2/media',{form:fd});
  for(let i=0;!m.url&&i<40;i++){await sleep(1500);m=await api(a,'/api/v1/media/'+m.id).catch(()=>m)}
  return m.id;
}
async function post(){
  const accs=[...C.sel].map(accById).filter(Boolean);
  if(!accs.length)return toast('올릴 계정을 고르세요');
  const status=$('#cText').value;
  if(!status.trim()&&!C.files.length)return;
  const btn=$('#cPost');btn.disabled=true;btn.textContent='올리는 중…';
  const idem=uid(),done=[],errs=[];
  await Promise.all(accs.map(async a=>{
    try{
      const ids=[];for(const f of C.files)ids.push(await upload(a,f));
      const spoiler=C.cw?$('#cCw').value:'';
      await api(a,'/api/v1/statuses',{json:{status,visibility:$('#cVis').value,spoiler_text:spoiler,sensitive:!!spoiler,media_ids:ids,in_reply_to_id:C.reply?.status.id},idem:idem+a.id});
      if(C.reply)markDone(a,C.reply.status.id);
      done.push(a);
    }catch(e){errs.push(handle(a)+': '+e.message)}
  }));
  btn.disabled=false;btn.textContent='게시';
  if(errs.length){done.forEach(a=>C.sel.delete(a.id));renderCompose();toast('일부 실패\n'+errs.join('\n'));return}
  toast(accs.length>1?`${accs.length}개 계정에 게시했습니다`:'게시했습니다');
  const wasReply=!!C.reply;
  C.reply=null;C.files.forEach(f=>f._u&&URL.revokeObjectURL(f._u));C.files=[];C.cw=false;
  $('#cText').value='';$('#cCw').value='';
  renderCompose();if(wasReply)closeCompose();
  hideMention();
}

/* ---------- @ 자동완성 ---------- */
// @를 치면 글을 올릴 계정의 팔로워·팔로잉 중에서 맞는 사람을 보여 준다. 목록은 계정별로 10분간 기억한다.
const REL={};const MN={on:false,items:[],i:0,start:0,q:'',seq:0};
function mnAcc(){return accById(C.reply?C.reply.acc:S.accounts.find(a=>C.sel.has(a.id))?.id)}
async function relLoad(a){
  const c=REL[a.id];if(c&&(c.p||Date.now()-c.at<600000))return c.p||c;
  const out=new Map();
  const grab=async(kind)=>{let url=`${a.base}/api/v1/accounts/${a.me.id}/${kind}?limit=80`;
    for(let n=0;url&&n<25;n++){const r=await page(a,url);for(const p of r.data){const o=out.get(p.id)||{p,fr:0,fg:0};o[kind==='followers'?'fr':'fg']=1;out.set(p.id,o)}url=r.next}};
  const p=Promise.allSettled([grab('followers'),grab('following')]).then(()=>{
    out.delete(a.me.id);
    const list=[...out.values()].sort((x,y)=>(y.fr-x.fr)||String(y.p.last_status_at||'').localeCompare(String(x.p.last_status_at||'')));
    return REL[a.id]={at:Date.now(),list}});
  REL[a.id]={p};return p;
}
function mnScore(o,q){
  if(!q)return 1;
  const ac=o.p.acct.toLowerCase(),un=o.p.username.toLowerCase(),nm=String(o.p.display_name||'').toLowerCase();
  if(un.startsWith(q)||ac.startsWith(q))return 4;
  if(nm.startsWith(q))return 3;
  if(un.includes(q)||ac.includes(q)||nm.includes(q))return 2;
  return 0;
}
function mnTrigger(){
  const t=$('#cText');if(t.selectionStart!==t.selectionEnd)return hideMention();
  const before=t.value.slice(0,t.selectionStart);
  // 한글 표시 이름으로도 찾을 수 있게 글자 전체를 허용한다
  const m=before.match(/(^|[^\p{L}\p{N}_@/])@([\p{L}\p{N}_.\-]*(?:@[\w.\-]*)?)$/u);
  if(!m)return hideMention();
  const a=mnAcc();if(!a)return hideMention();
  MN.start=t.selectionStart-m[2].length-1;MN.q=m[2].toLowerCase();
  mnFill(a);
}
async function mnFill(a){
  const seq=++MN.seq,q=MN.q;
  const c=REL[a.id];
  if(!c||c.p){mnShow([],true);await relLoad(a).catch(()=>{});if(seq!==MN.seq)return}
  const list=(REL[a.id]?.list||[]).map(o=>[mnScore(o,q),o]).filter(x=>x[0]).sort((x,y)=>y[0]-x[0]).slice(0,6).map(x=>x[1]);
  mnShow(list,false);
  // 팔로워·팔로잉에서 잘 안 나오면 서버 검색으로 채운다
  if(list.length<4&&q.replace(/@.*/,'').length>=2){
    await sleep(250);if(seq!==MN.seq)return;
    const r=await api(a,'/api/v1/accounts/search?limit=6&resolve=false&q='+encodeURIComponent(q)).catch(()=>[]);
    if(seq!==MN.seq)return;
    const have=new Set(list.map(o=>o.p.id));
    mnShow(list.concat(r.filter(p=>!have.has(p.id)&&p.id!==a.me.id).map(p=>({p,fr:0,fg:0,s:1}))).slice(0,8),false);
  }
}
function mnShow(items,loading){
  const box=$('#cMention');MN.items=items;MN.i=0;
  if(!items.length&&!loading)return hideMention();
  MN.on=true;box.hidden=false;
  box.innerHTML=items.length?items.map((o,i)=>{const p=o.p,tag=o.fr&&o.fg?'맞팔':o.fr?'팔로워':o.fg?'팔로잉':'검색';
    return`<button type="button" class="mni${i===MN.i?' on':''}" data-mi="${i}" tabindex="-1"><img src="${esc(p.avatar_static||p.avatar)}" alt=""><span class="mnt"><b>${dn(p)}</b><small>@${esc(p.acct)}</small></span><em>${tag}</em></button>`}).join('')
    :`<div class="mnl">팔로워 목록을 불러오는 중…</div>`;
}
function hideMention(){MN.on=false;MN.seq++;const b=$('#cMention');if(b){b.hidden=true;b.innerHTML=''}}
function mnPick(i){
  const o=MN.items[i];if(!o)return;
  const t=$('#cText'),end=t.selectionStart,ins='@'+o.p.acct+' ';
  t.value=t.value.slice(0,MN.start)+ins+t.value.slice(end).replace(/^ /,'');
  const pos=MN.start+ins.length;t.focus();t.setSelectionRange(pos,pos);
  hideMention();count();
}
function mnMove(d){
  if(!MN.items.length)return;
  MN.i=(MN.i+d+MN.items.length)%MN.items.length;
  $('#cMention').querySelectorAll('.mni').forEach((b,i)=>{b.classList.toggle('on',i===MN.i);if(i===MN.i)b.scrollIntoView({block:'nearest'})});
}

/* ---------- 계정 추가 ---------- */
function normBase(v){
  v=v.trim().replace(/\/+$/,'');if(!v)return'';
  if(v.startsWith('@')&&v.split('@').length===3)v=v.split('@')[2];
  if(!/^https?:\/\//.test(v))v='https://'+v;
  try{return new URL(v).origin}catch{return''}
}
/* ---------- 마스토돈 로그인 (OAuth: 서버 주소 → 로그인 → 승인) ---------- */
const SCOPES='read write follow push';
const REDIR=()=>location.origin+location.pathname; // 로그인 후 돌아올 주소 (이 페이지)
const OKEY='mastodeck.oauth',AKEY='mastodeck.apps';
const b64url=u8=>btoa(String.fromCharCode(...u8)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const rnd=n=>{const u=new Uint8Array(n);crypto.getRandomValues(u);return b64url(u)};
const apps=()=>{try{return JSON.parse(localStorage.getItem(AKEY))||{}}catch{return{}}};
// 서버마다 '마스토덱' 앱을 한 번 등록해 두고 재사용
async function oauthApp(base){
  const all=apps(),k=base+'|'+REDIR();
  if(all[k])return all[k];
  const r=await fetch(base+'/api/v1/apps',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({client_name:'마스토덱',redirect_uris:REDIR(),scopes:SCOPES,website:REDIR()})});
  if(!r.ok){let m='HTTP '+r.status;try{const j=await r.json();m=j.error||m}catch{}throw new Error(m)}
  const j=await r.json();
  all[k]={id:j.client_id,secret:j.client_secret};localStorage.setItem(AKEY,JSON.stringify(all));
  return all[k];
}
// want: 다시 로그인하려는 계정(있으면). 같은 서버에 계정이 여럿이면, 서버에 이미 로그인된 계정으로
// 그냥 승인돼 버리므로 force_login으로 어느 계정인지 다시 고르게 한다
async function login(base,want){
  const app=await oauthApp(base);
  const verifier=rnd(48),state=rnd(16);
  const challenge=b64url(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier))));
  localStorage.setItem(OKEY,JSON.stringify({base,state,verifier,want:want?.id||null,t:Date.now()}));
  const u=new URL(base+'/oauth/authorize');
  const q={client_id:app.id,redirect_uri:REDIR(),response_type:'code',scope:SCOPES,state,code_challenge:challenge,code_challenge_method:'S256'};
  if(want||S.accounts.some(a=>a.base===base))q.force_login='true';
  for(const[k,v]of Object.entries(q))u.searchParams.set(k,v);
  location.href=u.href;
}
// 로그인 화면에서 돌아왔을 때 (?code=…&state=…)
async function finishLogin(q){
  let p=null;try{p=JSON.parse(localStorage.getItem(OKEY))}catch{}
  localStorage.removeItem(OKEY);
  history.replaceState(null,'',location.pathname);
  if(q.get('error'))return toast('로그인을 취소했습니다');
  if(!p||p.state!==q.get('state'))return toast('로그인 정보가 맞지 않습니다. 다시 시도해 주세요.');
  toast('로그인하는 중…');
  try{
    const app=await oauthApp(p.base);
    const body=new URLSearchParams({grant_type:'authorization_code',code:q.get('code'),client_id:app.id,client_secret:app.secret,redirect_uri:REDIR(),code_verifier:p.verifier,scope:SCOPES});
    const r=await fetch(p.base+'/oauth/token',{method:'POST',body});
    let j={};try{j=await r.json()}catch{}
    if(!r.ok||!j.access_token){
      if(j.error==='invalid_client'){const all=apps();delete all[p.base+'|'+REDIR()];localStorage.setItem(AKEY,JSON.stringify(all))}
      throw new Error(j.error_description||j.error||'HTTP '+r.status);
    }
    const msg=await addWithToken(p.base,j.access_token,true);
    const w=p.want&&S.accounts.find(a=>a.id===p.want);
    if(w){let me=null;try{me=await api({base:p.base,token:j.access_token},'/api/v1/accounts/verify_credentials')}catch{}
      if(me&&me.id!==w.me.id)return toast(`@${me.acct} 계정으로 로그인됐습니다. ${handle(w)} 계정은 아직입니다. 다시 로그인을 누른 뒤, 로그인 화면에서 ${handle(w)} 계정으로 들어가 주세요.`)}
    toast(msg);
  }catch(e){toast('로그인 실패: '+e.message)}
}
// 토큰으로 계정 추가. device=true면 이 기기 전용 로그인(기기마다 푸시를 따로 받기 위함)
async function addWithToken(base,token,device){
  const tmp={base,token};
  const me=await api(tmp,'/api/v1/accounts/verify_credentials');
  let inst={};try{inst=await api(tmp,'/api/v2/instance')}catch{try{inst=await api(tmp,'/api/v1/instance')}catch{}}
  const host=inst.domain||inst.uri||new URL(base).host;
  const dup=S.accounts.find(a=>a.base===base&&a.me.id===me.id);
  if(dup){ // 이미 있는 계정
    if(device){
      DT[dup.id]=token;saveDT();
      // 공용 로그인(다른 기기에도 동기화되는 것)도 죽어 있으면 새 로그인으로 바꿔 둔다
      let ok=false;try{ok=(await fetch(base+'/api/v1/accounts/verify_credentials',{headers:{Authorization:'Bearer '+dup.token}})).status!==401}catch{ok=true}
      if(!ok){dup.token=token;save()}
    }else{dup.token=token;save()}
    disconnect(dup.id);connect(dup);if(typeof writeAccMap==='function')writeAccMap();
    if(typeof PST!=='undefined')delete PST[dup.id];
    return device?handle(dup)+' 계정에 이 기기로 로그인했습니다':handle(dup)+' 계정의 토큰을 새것으로 바꿨습니다';
  }
  const a={id:uid(),base,host,token,
    me:{id:me.id,acct:me.acct,username:me.username,display_name:me.display_name,avatar:me.avatar,url:me.url,emojis:me.emojis},
    color:COLORS[S.accounts.length%COLORS.length],
    stream:inst.configuration?.urls?.streaming||inst.urls?.streaming_api||'',
    max:inst.configuration?.statuses?.max_characters||inst.max_toot_chars||500};
  S.accounts.push(a);
  if(device){DT[a.id]=token;saveDT()}
  S.columns.push({id:uid(),acc:a.id,type:'home'},{id:uid(),acc:a.id,type:'unreplied'});
  save();renderRail();renderDeck();connect(a);
  return handle(a)+' 계정을 추가했습니다';
}
const netMsg=e=>/Failed to fetch|NetworkError|Load failed/i.test(e.message)?'서버에 연결하지 못했습니다. 주소를 확인하세요.':'실패: '+(e.message==='The access token is invalid'?'토큰이 올바르지 않습니다':e.message);
function addAccountModal(){
  const b=modal(`<h2>계정 추가</h2>
<p class="lead">마스토돈 서버 주소를 넣고 로그인하세요. 마스토돈 로그인 화면에서 <b>승인</b>을 누르면 이곳으로 돌아옵니다. 비밀번호는 마스토덱에 전달되지 않습니다.</p>
<label>서버 주소<input class="field" id="mBase" placeholder="예: mastodon.social" autocomplete="off" inputmode="url" autocapitalize="off"></label>
<p class="err" id="mErr"></p>
<div class="mb"><button class="btn ghost" data-close>취소</button><button class="btn" id="mLogin">로그인</button></div>
<details class="manual"><summary>토큰을 직접 넣기 (고급)</summary>
<ol><li>아래 버튼으로 그 서버의 <b>새 애플리케이션</b> 페이지를 엽니다.</li><li>이름은 아무거나. 권한은 <b>read</b>, <b>write</b>, <b>follow</b>, <b>push</b>를 체크하고 제출합니다.</li><li>만들어진 앱의 <b>액세스 토큰</b>을 복사해 아래에 붙여넣습니다.</li></ol>
<div class="mb" style="justify-content:flex-start"><button class="btn ghost" id="mOpen">토큰 발급 페이지 열기 ↗</button></div>
<label>액세스 토큰<input class="field" id="mTok" type="password" autocomplete="off" spellcheck="false"></label>
<div class="mb" style="justify-content:flex-start"><button class="btn ghost" id="mOk">토큰으로 추가</button></div></details>`);
  const err=b.querySelector('#mErr'),inp=b.querySelector('#mBase');
  inp.focus();
  const base=()=>{const v=normBase(inp.value);if(!v)err.textContent='서버 주소를 먼저 넣어 주세요';return v};
  const doLogin=async()=>{
    const v=base();if(!v)return;
    const btn=b.querySelector('#mLogin');btn.disabled=true;err.textContent='로그인 화면으로 이동하는 중…';
    try{await login(v)}catch(e){err.textContent=netMsg(e);btn.disabled=false}
  };
  b.querySelector('#mLogin').onclick=doLogin;
  inp.onkeydown=e=>{if(e.key==='Enter')doLogin()};
  b.querySelector('#mOpen').onclick=()=>{const v=base();if(v)window.open(v+'/settings/applications/new','_blank','noopener')};
  const go=async()=>{
    const v=base(),token=b.querySelector('#mTok').value.trim(),ok=b.querySelector('#mOk');
    if(!v)return;if(!token)return err.textContent='토큰을 넣어 주세요';
    ok.disabled=true;err.textContent='확인 중…';
    try{const msg=await addWithToken(v,token,false);closeModal();toast(msg)}
    catch(e){err.textContent=netMsg(e);ok.disabled=false}
  };
  b.querySelector('#mOk').onclick=go;
  b.querySelector('#mTok').onkeydown=e=>{if(e.key==='Enter')go()};
}

/* ---------- 컬럼 추가 ---------- */
function addColumnModal(){
  if(!S.accounts.length)return addAccountModal();
  const scopes=[...S.accounts.map(a=>({id:a.id,a})),...(S.accounts.length>1?[{id:'*'}]:[])];
  const has=(id,t)=>S.columns.some(c=>c.acc===id&&c.type===t);
  const rows=()=>scopes.map(sc=>{
    const head=sc.a?`<img src="${esc(sc.a.me.avatar)}" alt=""><div><b>${dn(sc.a.me)}</b><small>${esc(handle(sc.a))}</small></div>`
      :`<span class="stack">${S.accounts.slice(0,4).map(x=>`<img src="${esc(x.me.avatar)}" alt="">`).join('')}</span><div><b>모든 계정 통합</b><small>여러 계정을 한 컬럼에 모아 보기</small></div>`;
    const types=PICK.filter(t=>sc.a||TYPES[t].multi);
    return`<div class="pk" style="--c:${sc.a?okColor(sc.a.color):'#d9d3ea'}"><div class="pkh">${head}</div><div class="pkc">${types.map(t=>`<button class="pc${has(sc.id,t)?' on':''}" data-pk="${sc.id}|${t}" title="${esc(TYPES[t].d)}" aria-pressed="${has(sc.id,t)}">${ic(TYPES[t].i,16)}<span>${TYPES[t].n}</span>${has(sc.id,t)?ic('check',15):''}</button>`).join('')}</div></div>`;
  }).join('');
  const order=()=>S.columns.length?S.columns.map((c,i)=>{
    const a=c.acc==='*'?null:accById(c.acc);
    return`<li style="--c:${a?okColor(a.color):'#d9d3ea'}"><i></i><span><b>${esc(colTitle(c))}</b><small>${esc(a?handle(a):'모든 계정')}</small></span><button class="ib" data-mv="${c.id}|-1" title="왼쪽으로"${i===0?' disabled':''}>↑</button><button class="ib" data-mv="${c.id}|1" title="오른쪽으로"${i===S.columns.length-1?' disabled':''}>↓</button></li>`;
  }).join(''):'<li><span><small>켜진 컬럼이 없습니다</small></span></li>';
  const b=modal(`<h2>컬럼 고르기</h2><p class="lead">보고 싶은 것만 켜세요. 켜면 컬럼이 바로 생기고, 끄면 사라집니다.</p>
<div id="pkRows">${rows()}</div>
<h3 class="ordh">컬럼 순서</h3><p class="lead" style="margin-bottom:10px">위에 있을수록 왼쪽에 놓입니다. 화면에서 컬럼 머리를 끌어서 옮겨도 됩니다.</p>
<ol id="ordRows" class="ord">${order()}</ol>
<div class="mb"><button class="btn" data-close>완료</button></div>`,'picker');
  b.querySelector('#ordRows').onclick=e=>{
    const m=e.target.closest('[data-mv]');if(!m)return;
    const[id,d]=m.dataset.mv.split('|');const i=S.columns.findIndex(c=>c.id===id);
    moveCol(i,+d);b.querySelector('#ordRows').innerHTML=order();
    b.querySelector(`[data-mv="${CSS.escape(m.dataset.mv)}"]:not(:disabled)`)?.focus();
  };
  b.querySelector('#pkRows').onclick=e=>{
    const p=e.target.closest('[data-pk]');if(!p)return;
    const[acc,type]=p.dataset.pk.split('|');
    if(has(acc,type))S.columns=S.columns.filter(c=>!(c.acc===acc&&c.type===type));
    else S.columns.push({id:uid(),acc,type});
    save();renderDeck();(acc==='*'?S.accounts:[accById(acc)]).forEach(a=>a&&syncStreams(a));
    const st=b.scrollTop;b.querySelector('#pkRows').innerHTML=rows();b.querySelector('#ordRows').innerHTML=order();b.scrollTop=st;
    b.querySelector(`[data-pk="${CSS.escape(p.dataset.pk)}"]`)?.focus();
  };
}
function colAction(cid,act,btn){
  const i=S.columns.findIndex(c=>c.id===cid);const c=S.columns[i];const r=R[cid];
  if(!c)return;
  if(act==='refresh')return load(c,'init');
  if(act==='retry')return load(c,r.items.length?'older':'init');
  if(act==='top'){r.body.scrollTo({top:0,behavior:'smooth'});return}
  if(act==='menu')return menu(btn,[
    {l:'← 왼쪽으로',fn:()=>moveCol(i,-1)},{l:'오른쪽으로 →',fn:()=>moveCol(i,1)},
    {l:'맨 위로',fn:()=>r.body.scrollTo({top:0})},
    {l:'컬럼 삭제',danger:1,fn:()=>{S.columns.splice(i,1);save();renderDeck();colAccs(c).forEach(a=>syncStreams(a))}}
  ]);
}
function moveCol(i,d){
  const j=i+d;if(j<0||j>=S.columns.length)return;
  [S.columns[i],S.columns[j]]=[S.columns[j],S.columns[i]];save();renderDeck();
}
function moveColTo(id,targetId,after){
  const from=S.columns.findIndex(c=>c.id===id);if(from<0||id===targetId)return;
  const[c]=S.columns.splice(from,1);
  let to=S.columns.findIndex(x=>x.id===targetId);if(to<0)return S.columns.splice(from,0,c);
  S.columns.splice(to+(after?1:0),0,c);save();renderDeck();
}
/* 컬럼 오른쪽 가장자리를 끌어서 너비 조절 */
{
  const deck=$('#deck');
  deck.addEventListener('pointerdown',e=>{
    const h=e.target.closest('.rz');if(!h||e.button!==0)return;
    e.preventDefault();
    const el=h.closest('.col'),c=S.columns.find(x=>x.id===el.dataset.c);if(!c)return;
    const x0=e.clientX,w0=el.getBoundingClientRect().width;let w=w0;
    h.setPointerCapture(e.pointerId);h.classList.add('on');document.body.classList.add('resizing');
    const move=ev=>{w=Math.round(Math.max(260,Math.min(760,w0+ev.clientX-x0)));el.style.setProperty('--w',w+'px')};
    const up=()=>{
      h.removeEventListener('pointermove',move);h.removeEventListener('pointerup',up);h.removeEventListener('pointercancel',up);
      h.classList.remove('on');document.body.classList.remove('resizing');
      if(Math.abs(w-w0)>1){c.w=w;save()}
    };
    h.addEventListener('pointermove',move);h.addEventListener('pointerup',up);h.addEventListener('pointercancel',up);
  });
  deck.addEventListener('dblclick',e=>{
    const h=e.target.closest('.rz');if(!h)return;
    const el=h.closest('.col'),c=S.columns.find(x=>x.id===el.dataset.c);if(!c)return;
    delete c.w;save();el.style.removeProperty('--w');toast('기본 너비로 되돌렸습니다');
  });
}
/* 컬럼 머리를 끌어서 순서 바꾸기 */
{
  let drag=null;const deck=$('#deck');
  // 휴대폰: 옆으로 밀 때 지금 보이는 컬럼을 탭 줄·계정 아이콘에 표시
  let st0=0;deck.addEventListener('scroll',()=>{cancelAnimationFrame(st0);st0=requestAnimationFrame(trackCur)},{passive:true});
  // 계정 아이콘을 길게 누르거나 오른쪽 클릭하면 그 계정 프로필
  const lpOpen=ra=>{if(Date.now()-(window._lp||0)<1000)return;window._lp=Date.now();const a=accById(ra.dataset.ra);if(a)openProfile(a.id,a.me.id)};
  $('#rail').addEventListener('contextmenu',e=>{const ra=e.target.closest('[data-ra]');if(!ra)return;e.preventDefault();lpOpen(ra)});
  // iPhone Safari는 길게 눌러도 contextmenu를 보내지 않으므로 터치 시간을 직접 잰다
  {let lt=0,x0=0,y0=0,fired=false;const stop=()=>{clearTimeout(lt);lt=0};
   $('#rail').addEventListener('touchstart',e=>{const ra=e.target.closest('[data-ra]');stop();fired=false;if(!ra||e.touches.length>1)return;x0=e.touches[0].clientX;y0=e.touches[0].clientY;lt=setTimeout(()=>{lt=0;fired=true;lpOpen(ra)},550)},{passive:true});
   $('#rail').addEventListener('touchmove',e=>{if(lt&&Math.hypot(e.touches[0].clientX-x0,e.touches[0].clientY-y0)>10)stop()},{passive:true});
   // 길게 눌러 프로필을 열었으면 손을 뗄 때 '누르기'(홈으로 이동)가 이어서 일어나지 않게 막는다
   $('#rail').addEventListener('touchend',e=>{stop();if(fired){fired=false;e.preventDefault()}});
   $('#rail').addEventListener('touchcancel',stop,{passive:true});}
  const clear=()=>deck.querySelectorAll('.drop-l,.drop-r,.dragging').forEach(e=>e.classList.remove('drop-l','drop-r','dragging'));
  deck.addEventListener('dragstart',e=>{
    const h=e.target.closest?.('.ch');const col=h?.closest('.col');if(!col)return;
    drag=col.dataset.c;col.classList.add('dragging');
    e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',drag);
  });
  deck.addEventListener('dragover',e=>{
    if(!drag)return;const col=e.target.closest('.col');if(!col||col.dataset.c===drag)return;
    e.preventDefault();e.dataTransfer.dropEffect='move';
    const r=col.getBoundingClientRect(),after=e.clientX>r.left+r.width/2;
    deck.querySelectorAll('.drop-l,.drop-r').forEach(x=>x!==col&&x.classList.remove('drop-l','drop-r'));
    col.classList.toggle('drop-r',after);col.classList.toggle('drop-l',!after);
  });
  deck.addEventListener('drop',e=>{
    const col=e.target.closest('.col');if(!drag||!col)return;e.preventDefault();
    const after=col.classList.contains('drop-r');const id=drag;drag=null;clear();
    moveColTo(id,col.dataset.c,after);
  });
  deck.addEventListener('dragend',()=>{drag=null;clear()});
}

/* ---------- 설정 ---------- */
const b64e=s=>btoa(String.fromCharCode(...new TextEncoder().encode(s)));
const b64d=s=>new TextDecoder().decode(Uint8Array.from(atob(s.trim()),c=>c.charCodeAt(0)));
function settingsModal(){
  const b=modal(`<h2>설정</h2>
<div class="sec" style="margin-top:0"><h3>계정</h3>${S.accounts.map(a=>`<div class="arow"><img src="${esc(a.me.avatar)}" alt=""><div><b>${dn(a.me)}</b><small>${esc(handle(a))}</small></div><button class="btn ghost sm" data-retok="${a.id}" title="이 기기에서 다시 로그인하거나 토큰 바꾸기">다시 로그인</button><input type="color" value="${esc(okColor(a.color))}" data-col="${a.id}" title="계정 색"><button class="ib" data-del="${a.id}" title="계정 빼기">${ic('x',18)}</button></div>`).join('')||'<p>아직 계정이 없습니다.</p>'}
<div class="mb" style="justify-content:flex-start"><button class="btn ghost" id="sAdd">+ 계정 추가</button></div></div>
<div class="sec"><h3>기본 컬럼 너비 <span id="sWv" style="color:var(--dim);font-weight:400">${S.width||340}px</span></h3><input type="range" id="sW" min="280" max="520" step="10" value="${S.width||340}" style="width:100%"></div>
<div class="sec" id="syncSec"><h3>구글 드라이브 동기화</h3>${syncSection()}</div>
<div class="sec" id="notifSec"><h3>알림</h3>${notifSection()}</div>
<div class="sec"><h3>설정 코드로 옮기기</h3><p>드라이브를 쓰지 않을 때의 수동 방법입니다. 아래 코드를 복사해 다른 PC의 <b>가져오기</b>에 붙여넣으세요. 코드에는 토큰이 들어 있으니 남에게 보이지 마세요.</p>
<div class="mb" style="justify-content:flex-start"><button class="btn ghost" id="sExp">설정 코드 복사</button></div>
<textarea class="code" id="sImp" placeholder="여기에 다른 PC의 설정 코드를 붙여넣기" spellcheck="false"></textarea>
<div class="mb" style="justify-content:flex-start"><button class="btn ghost" id="sImpB">가져오기 (지금 설정을 덮어씀)</button></div></div>
<div class="sec"><h3>정보</h3><p><a href="about.html" target="_blank" rel="noopener">마스토덱 소개 · 개인정보 안내 ↗</a><br><span style="color:var(--dim)">버전 ${BUILD} · 서버 없이 이 브라우저에서만 동작합니다</span></p></div>
<div class="mb"><button class="btn" data-close>닫기</button></div>`);
  b.querySelectorAll('[data-col]').forEach(inp=>inp.oninput=()=>{const a=accById(inp.dataset.col);a.color=inp.value;save();renderRail();S.columns.forEach(c=>R[c.id]&&colEl(c))});
  b.querySelectorAll('[data-del]').forEach(btn=>btn.onclick=()=>{
    const a=accById(btn.dataset.del);
    if(!confirm(`${handle(a)} 계정과 그 계정의 컬럼을 이 덱에서 뺄까요?`))return;
    if(D.push[a.id])pushOff(a);
    delete DT[a.id];saveDT();
    S.accounts=S.accounts.filter(x=>x!==a);S.columns=S.columns.filter(c=>c.acc!==a.id);
    disconnect(a.id);save();renderRail();
    S.columns.filter(c=>c.acc==='*').forEach(c=>{const r=R[c.id];if(r){r.el.remove();delete R[c.id]}});
    renderDeck();settingsModal();
  });
  b.querySelector('#sAdd').onclick=addAccountModal;
  b.querySelectorAll('[data-retok]').forEach(btn=>btn.onclick=()=>tokenModal(accById(btn.dataset.retok)));
  const reSync=()=>{const s=b.querySelector('#syncSec');s.innerHTML='<h3>구글 드라이브 동기화</h3>'+syncSection();bindSync(s,reSync)};
  bindSync(b.querySelector('#syncSec'),reSync);
  const reN=()=>{const s=b.querySelector('#notifSec');if(!s)return;s.innerHTML='<h3>알림</h3>'+notifSection();if(canPush())bindNotif(s,reN)};
  if(canPush()){bindNotif(b.querySelector('#notifSec'),reN);Promise.all(S.accounts.filter(a=>D.push[a.id]).map(pushCheck)).then(reN)}
  b.querySelector('#sW').oninput=e=>{S.width=+e.target.value;b.querySelector('#sWv').textContent=S.width+'px';$('#deck').style.setProperty('--w',S.width+'px');save()};
  b.querySelector('#sExp').onclick=()=>{
    const code=b64e(JSON.stringify({v:1,accounts:S.accounts,columns:S.columns,width:S.width,done:S.done}));
    navigator.clipboard.writeText(code).then(()=>toast('설정 코드를 복사했습니다'),()=>{b.querySelector('#sImp').value=code;toast('복사가 막혀서 아래 칸에 넣었습니다. 직접 복사하세요')});
  };
  b.querySelector('#sImpB').onclick=()=>importCode(b.querySelector('#sImp').value);
}
function importCode(code){
  try{
    const d=JSON.parse(b64d(code));
    if(!Array.isArray(d.accounts)||!Array.isArray(d.columns))throw 0;
    if(S.accounts.length&&!confirm('지금 이 브라우저의 설정을 가져온 설정으로 바꿀까요?'))return;
    S={accounts:d.accounts,columns:d.columns,width:d.width||340,done:d.done||{},sync:S.sync,gclient:S.gclient};save();location.reload();
  }catch{toast('설정 코드가 올바르지 않습니다')}
}
function importModal(){
  const b=modal(`<h2>다른 PC 설정 가져오기</h2><p style="color:var(--dim);margin:0 0 8px">이미 쓰던 PC에서 설정 → <b>설정 코드 복사</b>를 누르고, 여기에 붙여넣으세요.</p><textarea class="code" id="iCode" spellcheck="false"></textarea><div class="mb"><button class="btn ghost" data-close>취소</button><button class="btn" id="iOk">가져오기</button></div>`);
  b.querySelector('#iCode').focus();
  b.querySelector('#iOk').onclick=()=>importCode(b.querySelector('#iCode').value);
}

/* ---------- 구글 드라이브 동기화 ----------
   설정은 사용자의 드라이브 '앱 전용 숨김 폴더'(appDataFolder)에 mastodeck.json 하나로 저장된다.
   계정·컬럼 설정은 더 최근에 바뀐 쪽이 이기고, 답장 처리 기록은 양쪽을 합친다. */
const BUILD=document.querySelector('meta[name="build"]')?.content||'dev';
// 휴대폰 브라우저가 옛 버전을 붙들고 있지 않도록, 열 때마다 최신 버전 번호를 확인하고 다르면 새로 받는다
// 새 버전 확인: 열 때, 그리고 휴대폰에서 다른 앱·탭에 갔다가 돌아올 때(페이지가 새로 열리지 않으므로)
let updAt=0;
async function checkUpdate(){try{
  if(!/^https?:/.test(location.protocol)||/[?&](code|error)=/.test(location.search))return; // 로그인에서 돌아오는 중에는 건드리지 않음
  if(Date.now()-updAt<60e3)return;updAt=Date.now();
  const t=await (await fetch(location.pathname+'?nocache='+Date.now(),{cache:'no-store'})).text();
  const v=t.match(/<meta name="build" content="(\w+)"/)?.[1];
  if(!v||v===BUILD||sessionStorage.getItem('mdUpd')===v)return;
  // 글을 쓰는 중이면 날리지 않도록 다음 기회로 미룬다
  const c=document.getElementById('compose');if(c&&!c.hidden&&c.querySelector('textarea')?.value.trim()){updAt=0;return}
  sessionStorage.setItem('mdUpd',v);location.replace(location.pathname+'?v='+v);
}catch{}}
checkUpdate();
// iPhone: 글쓰기 키보드가 올라오면 iOS가 페이지 전체를 위로 밀고, 키보드가 내려가도 되돌리지 않아 위쪽이 잘린 채로 남는다.
// 화면은 컬럼 안에서만 스크롤되므로, 페이지 자체가 밀려 있으면 맨 위로 되돌린다.
const unshift=()=>{const a=document.activeElement;if(a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName))return;if(scrollY||document.documentElement.scrollTop)scrollTo(0,0)};
document.addEventListener('focusout',()=>setTimeout(unshift,300));
addEventListener('scroll',()=>setTimeout(unshift,100),{passive:true});
window.visualViewport?.addEventListener('resize',()=>setTimeout(unshift,300));
// iPhone은 앱을 잠깐만 내려도 실시간 연결(WebSocket)을 끊거나, 끊긴 줄 모르는 채로 둔다.
// 1분 넘게 가려져 있다 돌아오면 연결을 새로 하고 그 사이 글을 채운다.
let hidAt=0;
document.addEventListener('visibilitychange',()=>{
  if(document.visibilityState!=='visible'){hidAt=Date.now();return}
  checkUpdate();
  if(hidAt&&Date.now()-hidAt>60000){
    for(const a of S.accounts){disconnect(a.id);connect(a)}
    for(const c of S.columns)if(R[c.id]?.items?.length)load(c,'newer');
  }
  hidAt=0;
});
addEventListener('pageshow',e=>{if(e.persisted){updAt=0;checkUpdate()}});
const GCLIENT_DEFAULT='1033634495808-8ugatm9njddjk79kc3mtd04htotvivs3.apps.googleusercontent.com';
const G={token:null,exp:0,fileId:null,busy:false,again:false,timer:null,state:'off',last:0};
// 구글 로그인은 한 시간 동안 유효하므로, 새로고침할 때마다 다시 누르지 않도록 그동안 기억해 둔다
const GTK='mastodeck.gtok',GSY='mastodeck.gsync';
try{const g=JSON.parse(localStorage.getItem(GTK));if(g&&g.exp>Date.now()+60000){G.token=g.t;G.exp=g.exp}}catch{}
const gForget=()=>{G.token=null;localStorage.removeItem(GTK)};
// 이 기기에서 바꾼 설정이 아직 드라이브에 안 올라갔는지
const syncDirty=()=>(S.tcfg||0)>+(localStorage.getItem(GSY)||0);
const syncWarn=()=>!!S?.sync&&(G.state==='err'||(G.state==='need'&&syncDirty()));
const gid=()=>(S.gclient||GCLIENT_DEFAULT).trim();
function loadGIS(){
  if(window.google?.accounts?.oauth2)return Promise.resolve();
  return new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://accounts.google.com/gsi/client';s.onload=ok;s.onerror=()=>no(new Error('구글 로그인 스크립트를 불러오지 못했습니다'));document.head.appendChild(s)});
}
// 휴대폰 브라우저는 '누른 그 순간'에 연 팝업만 허용한다. 그래서 로그인 스크립트를 미리 불러 두고,
// 이미 불러온 상태면 기다리지 않고 바로 로그인 창을 연다.
function getToken(interactive){
  if(G.token&&Date.now()<G.exp-60000)return Promise.resolve(G.token);
  if(!interactive)return Promise.reject(new Error('auth'));
  const ask=()=>new Promise((ok0,no0)=>{
    let done=false;
    const t=setTimeout(()=>{if(!done)wNote('구글 로그인 창이 보이지 않으면 팝업 차단을 풀거나, 카카오톡·마스토돈 앱 안 브라우저가 아닌 Chrome/Safari로 열어 주세요.')},6000);
    const ok=x=>{done=true;clearTimeout(t);ok0(x)},no=x=>{done=true;clearTimeout(t);no0(x)};
    const tc=google.accounts.oauth2.initTokenClient({client_id:gid(),scope:'https://www.googleapis.com/auth/drive.appdata openid email',
      callback:r=>{if(r.error)return no(new Error(r.error));G.token=r.access_token;G.exp=Date.now()+(+r.expires_in||3600)*1000;localStorage.setItem(GTK,JSON.stringify({t:G.token,exp:G.exp}));ok(G.token)},
      error_callback:e=>no(new Error(e?.type==='popup_failed_to_open'?'popup_blocked':e?.type||'popup'))});
    tc.requestAccessToken({prompt:G.pick?'select_account':''});G.pick=false;
  });
  return window.google?.accounts?.oauth2?ask():loadGIS().then(ask);
}
// 어떤 구글 계정으로 로그인했는지(화면에 보여 주기만 함)
async function gWho(){try{const j=await (await gfetch('https://www.googleapis.com/oauth2/v3/userinfo')).json();G.email=j.email||'';setSync(G.state)}catch{}}
// 첫 화면(계정 없음)에서 진행 상황을 바로 보여 주는 줄
function wNote(msg){const n=document.getElementById('wNote');if(n){n.hidden=!msg;n.textContent=msg||''}}
async function gfetch(url,o={}){
  const t=await getToken(false);
  const r=await fetch(url,{...o,headers:{...(o.headers||{}),Authorization:'Bearer '+t}});
  if(r.status===401){gForget();throw new Error('auth')}
  if(!r.ok){let m='';try{const j=await r.json();m=j.error?.message||j.error_description||''}catch{}throw new Error(`Drive ${r.status}${m?': '+m:''}`)}
  return r;
}
async function findFile(){
  if(G.fileId)return G.fileId;
  const q=encodeURIComponent("name='mastodeck.json'");
  const j=await(await gfetch(`https://www.googleapis.com/drive/v3/files?spaces=appDataFolder&q=${q}&fields=files(id)`)).json();
  return G.fileId=j.files?.[0]?.id||null;
}
async function readRemote(){const id=await findFile();return id?(await gfetch(`https://www.googleapis.com/drive/v3/files/${id}?alt=media`)).json():null}
async function writeRemote(){
  const body=JSON.stringify({v:1,tcfg:S.tcfg||0,accounts:S.accounts,columns:S.columns,width:S.width,done:S.done});
  const id=await findFile();
  if(id)return gfetch(`https://www.googleapis.com/upload/drive/v3/files/${id}?uploadType=media`,{method:'PATCH',headers:{'Content-Type':'application/json'},body});
  const fd=new FormData();
  fd.append('metadata',new Blob([JSON.stringify({name:'mastodeck.json',parents:['appDataFolder']})],{type:'application/json'}));
  fd.append('file',new Blob([body],{type:'application/json'}));
  const j=await(await gfetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id',{method:'POST',body:fd})).json();
  G.fileId=j.id;
}
function applyRemote(rem){
  if(!(rem.accounts||[]).length&&S.accounts.length)return; // 빈 설정으로 덮어쓰지 않기
  const key=l=>(l||[]).map(a=>a.id+'|'+a.token).sort().join();
  const reload=key(S.accounts)!==key(rem.accounts);
  S.accounts=rem.accounts||[];S.columns=rem.columns||[];S.width=rem.width||340;S.tcfg=rem.tcfg||0;
  S.accounts=fixAccs(S.accounts);
  saveRaw();
  if(reload){location.reload();return}
  renderRail();renderDeck();S.accounts.forEach(a=>syncStreams(a));
  toast('다른 PC에서 바꾼 설정을 받아왔습니다');
}
async function syncNow(interactive){
  if(!S.sync||!gid())return;
  if(G.busy){G.again=true;return}
  G.busy=true;setSync('busy');
  try{
    if(interactive){await getToken(true);await gWho()}
    const rem=await readRemote();
    let push=!rem;
    if(rem){
      let more=false;
      for(const[k,v]of Object.entries(rem.done||{})){
        const set=new Set(S.done[k]||[]),n=set.size;v.forEach(x=>set.add(x));
        if(set.size!==n){S.done[k]=[...set].slice(-800);more=true}
      }
      if(more)saveRaw();
      const lt=S.tcfg||0,rt=rem.tcfg||0;
      const la=S.accounts.length,ra=(rem.accounts||[]).length;
      // 계정이 없는 기기는 시간과 상관없이 드라이브 설정을 받는다.
      // 계정이 있는 기기는 비어 있는 드라이브 설정을 받지 않고 오히려 자기 설정으로 되살린다.
      if(!la&&ra)applyRemote(rem);
      else if(la&&!ra)push=true;
      else if(rt>lt)applyRemote(rem);
      else if(lt>rt)push=true;
      if(!push)push=Object.entries(S.done).some(([k,v])=>{const rs=new Set(rem.done?.[k]||[]);return v.some(x=>!rs.has(x))});
    }
    // 계정이 하나도 없는 빈 설정은 절대 드라이브에 쓰지 않는다
    if(push&&S.accounts.length)await writeRemote();
    G.last=Date.now();localStorage.setItem(GSY,String(S.tcfg||0));setSync('on');
    if(!S.accounts.length)wNote(rem?`고른 구글 계정${G.email?' ('+G.email+')':''}의 드라이브에 저장된 설정이 비어 있습니다. PC에서 마스토덱을 새로고침한 뒤 ☁ 버튼을 눌러 PC 설정을 다시 올리고, 여기서 다시 눌러 주세요.`:`고른 구글 계정${G.email?' ('+G.email+')':''}의 드라이브에는 저장된 마스토덱 설정이 없습니다. PC에서 동기화를 켤 때 쓴 것과 같은 구글 계정을 골라 다시 눌러 주세요.`);
    else wNote('');
  }catch(e){
    wNote(/popup_blocked/.test(e.message)?'구글 로그인 창이 차단됐습니다. 브라우저의 팝업 차단을 풀고 다시 눌러 주세요. (카카오톡 등 앱 안 브라우저에서는 구글 로그인이 막힙니다. Chrome이나 Safari로 열어 주세요.)':/popup_closed|access_denied/.test(e.message)?'구글 로그인을 마치지 않았습니다. 다시 눌러 주세요.':'불러오지 못했습니다: '+e.message);
    if(/auth|popup|interaction|access_denied|consent/i.test(e.message))setSync('need');
    else{G.err=String(e.message||e);setSync('err');console.warn('drive sync',e)}
    if(interactive)toast('드라이브 동기화 실패: '+e.message);
  }finally{
    G.busy=false;
    if(G.again){G.again=false;setTimeout(()=>syncNow(false),400)}
  }
}
function schedulePush(){
  if(!S.sync)return;
  clearTimeout(G.timer);G.timer=setTimeout(()=>syncNow(false),2500);
}
const SYNC_TXT={off:'',busy:'동기화 중…',on:'드라이브와 동기화됨',need:'눌러서 구글 드라이브 다시 연결',err:'동기화 오류 · 눌러서 다시 시도'};
function setSync(s){
  G.state=s;
  const b=document.getElementById('bSet');if(b){b.classList.toggle('warn',syncWarn());b.title=(syncWarn()?'드라이브에 아직 안 올라간 변경이 있습니다 · ':'')+'설정 · 계정'}
  const t=document.getElementById('syncState');if(t)t.textContent=syncLabel();
}
function syncLabel(){
  if(!S.sync)return'꺼짐';
  if(G.state==='need')return syncDirty()?'이 기기에서 바꾼 설정이 아직 드라이브에 없습니다. 지금 동기화를 눌러 주세요.':'대기 중 · 다른 기기에서 바꾼 설정을 받으려면 지금 동기화를 눌러 주세요';
  if(G.state==='err'){
    const e=G.err||'';
    if(/Drive 403/.test(e)&&/has not been used|disabled|not enabled/i.test(e))return'Google Drive API가 꺼져 있습니다. 클라우드 콘솔에서 Google Drive API를 "사용"으로 켜 주세요. ('+e.slice(0,160)+')';
    if(/Failed to fetch|NetworkError/i.test(e))return'드라이브에 연결하지 못했습니다(네트워크 또는 차단 확장 프로그램). ('+e+')';
    return'오류: '+e.slice(0,240);
  }
  if(G.state==='busy')return'동기화 중…';
  return(G.email?G.email+' · ':'')+(G.last?'켜짐 · 마지막 동기화 '+rel(new Date(G.last).toISOString())+(rel(new Date(G.last).toISOString())==='방금'?'':' 전'):'켜짐');
}
function syncSection(){
  if(!gid())return`<p>구글 드라이브에 설정을 저장해서 여러 PC가 자동으로 같은 설정을 쓰게 합니다. 먼저 구글 OAuth <b>클라이언트 ID</b>가 하나 필요합니다(처음 한 번만).</p>
<label>클라이언트 ID<input class="field" id="gId" placeholder="xxxxxxxx.apps.googleusercontent.com" autocomplete="off" spellcheck="false"></label>
<div class="mb" style="justify-content:flex-start"><button class="btn ghost" id="gIdSave">저장</button></div>`;
  return`<p>상태: <b id="syncState">${esc(syncLabel())}</b></p><p>설정이 드라이브의 앱 전용 숨김 공간에 저장됩니다. 계정 토큰도 함께 저장되니 내 구글 계정에서만 쓰세요.</p>
<div class="mb" style="justify-content:flex-start">${S.sync?'<button class="btn" id="gNow">지금 동기화</button><button class="btn ghost" id="gOff">동기화 끄기</button>':'<button class="btn" id="gOn">구글 드라이브 연결</button>'}<button class="btn ghost" id="gReset">클라이언트 ID 바꾸기</button></div>`;
}
function bindSync(b,re){
  b.querySelector('#gIdSave')?.addEventListener('click',()=>{const v=b.querySelector('#gId').value.trim();if(!/\.apps\.googleusercontent\.com$/.test(v))return toast('클라이언트 ID 형식이 아닙니다');S.gclient=v;saveRaw();re()});
  b.querySelector('#gOn')?.addEventListener('click',()=>{S.sync=true;saveRaw();renderRail();syncNow(true).then(re)});
  b.querySelector('#gNow')?.addEventListener('click',()=>syncNow(G.state==='need'||!G.token).then(re));
  b.querySelector('#gOff')?.addEventListener('click',()=>{S.sync=false;saveRaw();try{G.token&&google.accounts.oauth2.revoke(G.token)}catch{}gForget();setSync('off');renderRail();re()});
  b.querySelector('#gReset')?.addEventListener('click',()=>{if(!confirm('클라이언트 ID를 지우고 동기화를 끌까요?'))return;S.gclient='';S.sync=false;gForget();G.fileId=null;saveRaw();setSync('off');renderRail();re()});
}
setInterval(()=>{if(S.sync&&G.token&&!G.busy)syncNow(false)},120000);
addEventListener('focus',()=>{if(S.sync&&G.token&&Date.now()-G.last>30000)syncNow(false)});

/* ---------- 알림 (푸시 + 열려 있을 때) ---------- */
// 기기마다 다른 설정이라 드라이브로 동기화하지 않고 따로 저장한다
const DKEY='mastodeck.device';
let D={};try{D=JSON.parse(localStorage.getItem(DKEY))||{}}catch{}
D.push=D.push||{};D.types=D.types||{mention:true,follow:true,follow_request:true,favourite:false,reblog:false,poll:false,status:false};
if(D.live===undefined)D.live=true;
const saveD=()=>{try{localStorage.setItem(DKEY,JSON.stringify(D))}catch{}};
const NTYPES=[['mention','멘션·답글·DM'],['follow','팔로우'],['follow_request','팔로우 요청'],['favourite','좋아요'],['reblog','부스트'],['poll','투표 종료'],['status','알림 켠 사람의 새 글']];
const canPush=()=>'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window&&isSecureContext;
const PST={}; // 계정별 푸시 상태 글
const b64u=s=>{const p='='.repeat((4-s.length%4)%4);const r=atob((s+p).replace(/-/g,'+').replace(/_/g,'/'));return Uint8Array.from(r,c=>c.charCodeAt(0))};
const sha=async t=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t)))].map(b=>b.toString(16).padStart(2,'0')).join('');
async function waitActive(reg){
  if(reg.active)return reg;
  const w=reg.installing||reg.waiting;
  await new Promise(ok=>{if(!w)return ok();w.addEventListener('statechange',()=>{if(w.state==='activated')ok()});setTimeout(ok,8000)});
  return reg;
}
// 서버(호스트)마다 푸시 키가 달라서 서비스 워커 등록도 호스트마다 따로 둔다
const pushReg=host=>navigator.serviceWorker.register('sw.js',{scope:'./push/'+host+'/'}).then(waitActive);
const mainReg=()=>navigator.serviceWorker.register('sw.js',{scope:'./'}).then(waitActive);
async function writeAccMap(){
  // 알림이 어느 계정 것인지 서비스 워커가 알 수 있도록 '토큰 해시 → 계정' 표를 남긴다(토큰 자체는 저장하지 않음)
  try{const m={};for(const a of S.accounts)m[await sha(tok(a))]={id:a.id,acct:a.me.acct+'@'+a.host};
    await (await caches.open('mastodeck')).put('acc-map',new Response(JSON.stringify(m),{headers:{'Content-Type':'application/json'}}))}catch{}
}
async function pushOn(a){
  PST[a.id]='켜는 중…';
  try{
    const inst=await api(a,'/api/v2/instance');
    const key=inst.configuration?.vapid?.public_key;
    if(!key)throw new Error('이 서버는 웹 푸시를 지원하지 않습니다');
    const reg=await pushReg(a.host);
    let sub=await reg.pushManager.getSubscription();
    if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64u(key)});
    const j=sub.toJSON();
    const alerts={};NTYPES.forEach(([k])=>alerts[k]=!!D.types[k]);
    await api(a,'/api/v1/push/subscription',{method:'POST',json:{subscription:{endpoint:j.endpoint,keys:j.keys,standard:true},data:{alerts,policy:'all'}}});
    // standard:true = 표준 암호화(aes128gcm). iPhone(Apple 푸시)은 이 방식만 받는다. 마스토돈 4.4 이상에서 지원, 그 전 서버는 무시.
    D.push[a.id]=j.endpoint;saveD();writeAccMap();
    PST[a.id]='켜짐';
  }catch(e){
    PST[a.id]=/outside the authorized scopes/i.test(e.message)?'scope':'실패: '+e.message;
    delete D.push[a.id];saveD();
  }
}
async function pushOff(a){
  try{await api(a,'/api/v1/push/subscription',{method:'DELETE'})}catch{}
  delete D.push[a.id];saveD();PST[a.id]='꺼짐';
  // 같은 서버의 다른 계정이 이 기기에서 더 이상 안 쓰면 브라우저 구독도 정리
  if(!S.accounts.some(x=>x.host===a.host&&D.push[x.id])){try{const reg=await navigator.serviceWorker.getRegistration('./push/'+a.host+'/');const s=await reg?.pushManager.getSubscription();await s?.unsubscribe()}catch{}}
}
// 같은 토큰을 다른 기기에서 켜면 이 기기 구독이 밀려난다 → 상태 확인
// 이 기기 브라우저가 실제로 갖고 있는 푸시 구독(없으면 null)
async function browserSub(host){try{const reg=await navigator.serviceWorker.getRegistration('./push/'+host+'/');return await reg?.pushManager.getSubscription()||null}catch{return null}}
// 상태 확인 + 저절로 고치기. 예전에는 '서버 기록 = 저장해 둔 주소'만 봐서, 아래 경우를 놓쳤다:
//  ① 다시 로그인·토큰 교체로 서버 기록이 사라짐(404) → '다른 기기로 옮겨 감'으로 잘못 표시되고 알림이 영영 안 옴
//  ② 브라우저 쪽 구독이 만료·초기화됨 → 서버는 죽은 주소로 보내는데 화면엔 '켜짐'
//  ③ 예전 암호화 방식(iPhone은 못 받음)
async function pushCheck(a){
  if(!D.push[a.id])return PST[a.id]='꺼짐';
  let s=null;
  try{s=await api(a,'/api/v1/push/subscription')}
  catch(e){if(!/404|not found/i.test(e.message))return PST[a.id]='확인 실패: '+e.message}
  if(s&&s.endpoint!==D.push[a.id])return PST[a.id]='other'; // 같은 로그인으로 다른 기기가 가져감 → 건드리지 않음
  const b=await browserSub(a.host);
  if(s&&b&&b.endpoint===s.endpoint&&s.standard!==false)return PST[a.id]='켜짐';
  if(!canPush()||Notification.permission!=='granted')return PST[a.id]='perm';
  const prev=D.push[a.id];
  await pushOn(a);
  if(PST[a.id]==='켜짐')PST[a.id]='켜짐 (끊겨 있던 것을 다시 연결함)';
  else if(!D.push[a.id]){D.push[a.id]=prev;saveD()} // 고치기에 실패해도 꺼 버리지 않고 다음에 다시 시도
  return PST[a.id];
}
const PERM_HELP=`<b>허용 창이 뜨지 않았습니다.</b> 브라우저가 창을 숨긴 것 같아요. 아래 방법 중 하나로 허용해 주세요.
<br><br><b>방법 1 (가장 쉬움)</b><br>① 홈 화면 앱이 아니라 <b>브라우저 앱</b>을 열고 이 주소로 들어갑니다: <b>${esc(location.host+location.pathname)}</b><br>② ⚙ 설정 → 알림 → <b>모든 계정 켜기</b><br>③ 허용 창이나 <b>주소창 옆 종 모양 아이콘</b>이 보이면 눌러서 <b>허용</b><br>④ 홈 화면 앱으로 돌아와 '알림 진단'으로 확인 (권한은 브라우저와 홈 화면 앱이 함께 씁니다)
<br><br><b>방법 2</b><br>삼성 인터넷: 메뉴(≡) → 설정 → 사이트 및 다운로드 → <b>사이트 알림</b>이 켜져 있는지, 차단 목록에 이 사이트가 없는지 확인<br>Chrome: 메뉴(⋮) → 설정 → 사이트 설정 → 알림에서 허용
<br><br>그래도 안 되면 휴대폰 설정 → 애플리케이션 → (브라우저) → <b>알림</b>이 켜져 있는지 확인해 주세요.
<br><br><b>삼성 인터넷에서 끝내 안 되면</b> Chrome으로 이 주소를 열어 홈 화면에 추가해 쓰세요. Chrome은 허용 창이 확실히 뜹니다(Chrome에서는 계정 로그인을 한 번 다시 해야 합니다).`;
// 알림이 안 올 때 원인을 찾는 진단(토큰·주소 전체는 표시하지 않음)
async function pushDiag(){
  const ua=navigator.userAgent,L=[];
  const br=/SamsungBrowser/.test(ua)?'삼성 인터넷':/CriOS|Chrome/.test(ua)?'Chrome':/iPhone|iPad/.test(ua)?'Safari(iOS)':'기타';
  const sa=matchMedia('(display-mode: standalone)').matches||navigator.standalone;
  L.push(`브라우저: ${br}${sa?' · 홈 화면 앱':' · 브라우저 탭'}`);
  L.push(`알림 지원: ${canPush()?'예':'아니오'} · 권한: ${'Notification' in window?{granted:'허용',denied:'차단',default:'아직 안 물어봄'}[Notification.permission]:'-'}`);
  if(/iPhone|iPad/.test(ua)&&!sa)L.push('⚠ iPhone은 홈 화면에 추가한 앱으로 열어야만 알림이 옵니다');
  if(!canPush())return L.join('\n');
  for(const a of S.accounts){
    L.push('','■ '+handle(a));
    L.push(`  이 기기 전용 로그인: ${DT[a.id]?'있음':'없음 (다른 기기와 같은 로그인 공유 → 알림은 한 기기로만)'}`);
    L.push(`  이 기기에서 켬: ${D.push[a.id]?'예':'아니오'}`);
    const b=await browserSub(a.host);
    L.push(`  브라우저 구독: ${b?'있음 ('+new URL(b.endpoint).host+')':'없음'}`);
    try{const s=await api(a,'/api/v1/push/subscription');
      const mine=b&&s.endpoint===b.endpoint;
      L.push(`  서버 등록: ${mine?'이 기기':'다른 기기 또는 끊긴 주소 ('+new URL(s.endpoint).host+')'} · 암호화: ${s.standard===true?'표준':s.standard===false?'예전 방식':'-'}`);
      L.push(`  받는 종류: ${NTYPES.filter(([k])=>s.alerts?.[k]).map(x=>x[1]).join(', ')||'없음'}`);
    }catch(e){L.push(`  서버 등록: ${/404|not found/i.test(e.message)?'없음 (알림이 어디로도 가지 않음)':'확인 실패: '+e.message}`)}
  }
  if(/Android/.test(ua))L.push('','참고(안드로이드): 알림이 늦게 몰려 오면 휴대폰 설정 → 배터리 → 이 브라우저를 "제한 없음"(절전 예외)으로 두세요.');
  return L.join('\n');
}
function pushLabel(a){
  const s=PST[a.id]||(D.push[a.id]?'켜짐':'꺼짐');
  if(s==='scope')return'이 토큰에 push 권한이 없습니다. 오른쪽 \'토큰 바꾸기\'를 눌러 주세요.';
  if(s==='other')return'다른 기기로 옮겨 갔습니다. 이 기기에서 \'다시 로그인\'하면 두 기기 모두 받을 수 있어요';
  if(s==='perm')return'이 기기의 알림 권한이 꺼져 있습니다. 휴대폰 설정 → 앱 → (브라우저) → 알림, 그리고 브라우저의 사이트 설정에서 허용해 주세요';
  return s;
}
// 앱이 열려 있을 때 들어온 알림 (다른 탭을 보거나 화면이 가려져 있을 때만)
async function liveNotify(a,n){
  if(!D.live||!canPush()||Notification.permission!=='granted')return;
  if(D.push[a.id]&&PST[a.id]!=='other')return; // 푸시가 이미 이 기기로 오므로 중복 방지
  if(!D.types[n.type]||(document.visibilityState==='visible'&&document.hasFocus()))return;
  const who=n.account?.display_name||n.account?.username||'';
  const T={mention:'님이 멘션했습니다',follow:'님이 팔로우했습니다',follow_request:'님이 팔로우를 요청했습니다',favourite:'님이 좋아합니다',reblog:'님이 부스트했습니다',poll:'참여한 투표가 끝났습니다',status:'님이 새 글을 올렸습니다'};
  const body=(n.status?(n.status.spoiler_text||plainText(n.status.content)).slice(0,140):'')+'\n→ '+handle(a);
  try{const reg=await mainReg();reg.showNotification((n.type==='poll'?'':who)+(T[n.type]||n.type),{body,icon:n.account?.avatar||'icon-192.png',tag:'md-'+a.id+'-'+n.id,data:{acc:a.id,type:n.type}})}catch{}
}
// 알림을 눌러 들어왔을 때 해당 계정의 알림/답장 컬럼으로
function openFromNotif(acc,type){
  if(!acc)return;
  const order=type==='mention'?['unreplied','mentions','notifications','dm','home']:['notifications','mentions','unreplied','home'];
  for(const t of order){const c=S.columns.find(c=>c.acc===acc&&c.type===t);if(c)return jumpCol(c.id)}
  accJump(acc);
}
function notifSection(){
  if(!canPush())return`<p>이 브라우저에서는 알림을 쓸 수 없습니다. iPhone·iPad는 Safari에서 <b>홈 화면에 추가</b>한 앱으로 열어야 알림이 됩니다.</p>`;
  const perm=Notification.permission;
  return`<p>앱을 닫아 두어도 휴대폰·PC에 알림이 옵니다(마스토돈 웹 푸시). 계정마다 켜세요.</p>
${perm==='denied'?'<p class="err">브라우저에서 이 사이트 알림이 차단돼 있습니다. 주소창의 자물쇠(사이트 설정) → 알림을 허용으로 바꿔 주세요.</p>':''}
<div class="ntypes">${NTYPES.map(([k,l])=>`<label class="nchk"><input type="checkbox" data-nt="${k}"${D.types[k]?' checked':''}> ${l}</label>`).join('')}</div>
${S.accounts.map(a=>{const on=!!D.push[a.id]&&PST[a.id]!=='other';const sc=PST[a.id]==='scope';return`<div class="arow"><img src="${esc(a.me.avatar)}" alt=""><div><b>${dn(a.me)}</b><small>${esc(handle(a))}${DT[a.id]?'':' · <b>이 기기 로그인 없음</b>'} · <span data-pst="${a.id}">${esc(pushLabel(a))}</span></small></div>${sc?`<button class="btn ghost sm" data-tok="${a.id}">토큰 바꾸기</button>`:''}<button class="btn${on?' ghost':''} sm" data-push="${a.id}">${on?'끄기':'켜기'}</button></div>`}).join('')}
<div class="mb" style="justify-content:flex-start"><button class="btn" id="nAll">모든 계정 켜기</button><button class="btn ghost" id="nTest">시험 알림</button><button class="btn ghost" id="nDiag">알림 진단</button></div>
<div id="nHelp" class="diag" style="white-space:normal;font:13.5px/1.6 inherit" hidden></div>
<pre id="nDiagOut" class="diag" hidden></pre>
<label class="nchk" style="margin-top:12px"><input type="checkbox" id="nLive"${D.live?' checked':''}> 마스토덱이 열려 있지만 다른 창을 보고 있을 때도 알림 (푸시를 켜지 않은 계정)</label>
<p class="hint">푸시는 <b>로그인 하나당 기기 하나</b>로만 갑니다. 휴대폰과 PC 모두 받으려면 각 기기에서 설정 → 계정 → <b>다시 로그인</b>을 한 번씩 해 주세요. 이 기기 로그인이 없는 계정은 이름 옆에 표시됩니다.</p>`;
}
function bindNotif(sec,re){
  // 권한 요청. 삼성 인터넷·Chrome은 허용 창 대신 주소창에 작은 종 아이콘만 띄우기도 하는데,
  // 홈 화면 앱에는 주소창이 없어서 아무것도 안 보이고 요청이 끝나지 않는다 → 몇 초 지나면 다른 방법을 안내한다.
  const ask=async()=>{
    if(Notification.permission==='default'){
      const help=sec.querySelector('#nHelp');help.hidden=false;help.innerHTML='<b>알림 허용 창을 띄우는 중…</b> 창이 뜨면 <b>허용</b>을 눌러 주세요.';
      const req=new Promise(ok=>{try{const p=Notification.requestPermission(ok);p?.then?.(ok)}catch{ok()}});
      // 요청의 답이 오지 않아도 권한이 바뀌면 바로 알아차린다
      const poll=new Promise(ok=>{const t=setInterval(()=>{if(Notification.permission!=='default'){clearInterval(t);ok()}},400);setTimeout(()=>clearInterval(t),16000)});
      // 일부 브라우저(삼성 인터넷 등)는 위 요청을 무시하고 푸시 구독 요청에만 허용 창을 띄운다 → 그 경로로도 한 번 요청
      (async()=>{try{const a=S.accounts[0];if(!a)return;const inst=await api(a,'/api/v2/instance');const key=inst.configuration?.vapid?.public_key;if(!key||Notification.permission!=='default')return;
        const reg=await pushReg(a.host);await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64u(key)})}catch{}})();
      const r=await Promise.race([req,poll,sleep(15000).then(()=>'timeout')]);
      if(r==='timeout'&&Notification.permission==='default'){help.innerHTML=PERM_HELP;return false}
      help.hidden=true;
    }
    if(Notification.permission!=='granted'){toast('알림 권한이 허용되지 않았습니다');re();return false}
    return true;
  };
  sec.querySelectorAll('[data-nt]').forEach(c=>c.onchange=async()=>{D.types[c.dataset.nt]=c.checked;saveD();for(const a of S.accounts)if(D.push[a.id])await pushOn(a);re()});
  sec.querySelectorAll('[data-push]').forEach(b=>b.onclick=async()=>{
    const a=accById(b.dataset.push);b.disabled=true;
    if(D.push[a.id]&&PST[a.id]!=='other')await pushOff(a);else{if(!await ask())return;await pushOn(a)}
    re();
  });
  sec.querySelectorAll('[data-tok]').forEach(b=>b.onclick=()=>tokenModal(accById(b.dataset.tok)));
  sec.querySelector('#nAll').onclick=async e=>{if(!await ask())return;e.target.disabled=true;for(const a of S.accounts)await pushOn(a);re()};
  sec.querySelector('#nTest').onclick=async()=>{if(!await ask())return;try{(await mainReg()).showNotification('마스토덱 시험 알림',{body:'알림이 잘 옵니다.',icon:'icon-192.png',tag:'md-test'})}catch(e){toast('알림을 띄우지 못했습니다: '+e.message)}};
  sec.querySelector('#nDiag').onclick=async e=>{
    const out=sec.querySelector('#nDiagOut');e.target.disabled=true;out.hidden=false;out.textContent='확인하는 중…';
    out.textContent=await pushDiag();e.target.disabled=false;
  };
  sec.querySelector('#nLive').onchange=e=>{D.live=e.target.checked;saveD();if(D.live)ask()};
}
// 토큰만 새것으로 바꾸기 (push 권한을 추가했을 때 등)
function tokenModal(a){
  const b=modal(`<h2>다시 로그인</h2><p class="lead">${esc(handle(a))} 계정에 <b>이 기기</b>로 다시 로그인합니다. 컬럼과 설정은 그대로이고, 알림(push) 권한도 함께 받습니다. 기기마다 로그인해 두면 휴대폰과 PC 모두 푸시 알림을 받을 수 있어요.</p>
<p class="err" id="tErr"></p><div class="mb" style="justify-content:flex-start"><button class="btn" id="tLogin">${esc(a.host)}에 로그인</button>${DT[a.id]?'<span class="hint" style="margin:0">이 기기로 로그인돼 있음</span>':''}</div>
<details class="manual"><summary>토큰을 직접 바꾸기 (고급)</summary>
<ol><li>아래 버튼으로 마스토돈 <b>개발</b> 설정을 엽니다.</li><li>마스토덱용으로 만든 앱을 눌러 권한에서 <b>push</b>를 체크하고 저장합니다.</li><li>같은 화면의 <b>액세스 토큰 재생성</b>을 누른 뒤 새 토큰을 복사해 아래에 붙여넣습니다.</li></ol>
<div class="mb" style="justify-content:flex-start"><a class="btn ghost" href="${hrefOf(a.base+'/settings/applications')}" target="_blank" rel="noopener">개발 설정 열기 ↗</a></div>
<label>새 액세스 토큰<input class="field" id="tTok" type="password" autocomplete="off" spellcheck="false"></label>
<div class="mb" style="justify-content:flex-start"><button class="btn ghost" id="tOk">토큰 바꾸기</button></div></details>
<div class="mb"><button class="btn ghost" data-close>닫기</button></div>`);
  b.querySelector('#tLogin').onclick=async e=>{e.target.disabled=true;b.querySelector('#tErr').textContent='로그인 화면으로 이동하는 중…';try{await login(a.base,a)}catch(x){b.querySelector('#tErr').textContent=netMsg(x);e.target.disabled=false}};
  b.querySelector('#tOk').onclick=async()=>{
    const token=b.querySelector('#tTok').value.trim(),err=b.querySelector('#tErr');if(!token)return;
    err.textContent='확인 중…';
    try{
      const me=await api({base:a.base,token},'/api/v1/accounts/verify_credentials');
      if(me.id!==a.me.id)throw new Error(`이 토큰은 @${me.acct} 계정 것입니다`);
      a.token=token;delete DT[a.id];saveDT();save();disconnect(a.id);connect(a);writeAccMap();
      delete PST[a.id];closeModal();toast('토큰을 바꿨습니다');settingsModal();
    }catch(e){err.textContent='실패: '+e.message}
  };
}
if('serviceWorker' in navigator){
  navigator.serviceWorker.addEventListener('message',e=>{if(e.data?.md==='open')openFromNotif(e.data.acc,e.data.type)});
  // 푸시용 서비스 워커(./push/서버/)는 그 주소의 페이지가 없어서 저절로 새 버전을 받지 않는다 → 앱을 열 때마다 갱신 확인
  navigator.serviceWorker.getRegistrations?.().then(rs=>rs.forEach(r=>r.update().catch(()=>{}))).catch(()=>{});
}

/* ---------- 이벤트 ---------- */
document.addEventListener('click',e=>{
  const t=e.target;
  if(!$('#menu').hidden&&!t.closest('#menu')&&!t.closest('[data-act=more],[data-cact=menu]'))$('#menu').hidden=true;
  if(t===$('#modal')||t.closest('[data-close]')){
    // 사진 보기 창을 닫을 때는 보던 프로필·스레드로 돌아가기
    if($('#modal .box').classList.contains('lb')&&VIEW.length)return VIEW[VIEW.length-1]();
    return closeModal();
  }
  if(t.closest('[data-back]'))return backView();
  const id=t.closest('button')?.id;
  if(id==='bCompose')return $('#compose').hidden?openCompose():closeCompose();
  if(id==='bAdd'||id==='wCol')return addColumnModal();
  if(id==='bSet')return settingsModal();
  if(id==='wAdd')return addAccountModal();
  if(id==='wImp')return importModal();
  if(id==='wDrive'){
    // 휴대폰은 '누른 순간'에만 팝업을 허용하므로, 스크립트가 아직 없으면 먼저 받고 한 번 더 누르게 한다
    if(!window.google?.accounts?.oauth2){const wb=t.closest('button');wb.disabled=true;wNote('구글 로그인을 준비하는 중…');loadGIS().then(()=>wNote('준비됐습니다. 버튼을 한 번 더 눌러 주세요.'),e=>wNote(e.message)).finally(()=>wb.disabled=false);return}
    S.sync=true;saveRaw();renderRail();G.token=null;G.fileId=null;G.pick=true;wNote('구글 로그인 창을 여는 중…');return syncNow(true);
  }
  if(id==='bSync')return syncNow(true);
  if(id==='cClose')return closeCompose();
  if(id==='cRx'){C.reply=null;C.rexp=false;return renderCompose()}
  if(id==='cRexp'){C.rexp=!C.rexp;return renderCompose()}
  if(id==='cCwB'){C.cw=!C.cw;renderCompose();if(C.cw)$('#cCw').focus();return}
  if(id==='cPost')return post();
  const ca=t.closest('[data-ca]');
  if(ca){const k=ca.dataset.ca;C.sel.has(k)?C.sel.delete(k):C.sel.add(k);return renderCompose()}
  const cf=t.closest('[data-cf]');
  if(cf){const f=C.files.splice(+cf.dataset.cf,1)[0];f?._u&&URL.revokeObjectURL(f._u);return renderCompose()}
  const ra=t.closest('[data-ra]');
  if(ra){if(Date.now()-(window._lp||0)<600)return;
    // 휴대폰: 누르면 그 계정 홈으로(길게 누르면 프로필) · PC: 누르면 프로필
    if(isPhone())return accJump(ra.dataset.ra);const a=accById(ra.dataset.ra);return a&&openProfile(a.id,a.me.id)}
  const ctb=t.closest('[data-ct]');
  if(ctb)return jumpCol(ctb.dataset.ct);
  const pe=t.closest('[data-pid]');
  if(pe){
    let acc;const pst=pe.closest('.st');
    if(pst){const ph=pst.closest('[data-c]');acc=R[ph?.dataset.c]?.map.get(pst.dataset.k)?.acc}
    acc=acc||pe.closest('[data-acc]')?.dataset.acc;
    if(acc){e.preventDefault();return openProfile(acc,pe.dataset.pid)}
  }
  const men=t.closest('.st .ct a.mention');
  if(men){
    const mst=men.closest('.st'),mh=mst.closest('[data-c]'),mit=R[mh?.dataset.c]?.map.get(mst.dataset.k);
    const ms0=mit&&statusOf(mit),ms=ms0&&(ms0.reblog||ms0);
    const m=ms?.mentions?.find(x=>x.url===men.href);
    if(m){e.preventDefault();return openProfile(mit.acc,m.id)}
  }
  const rl=t.closest('[data-relog]');
  if(rl){const a=S.accounts.find(x=>x.id===rl.dataset.relog);if(a){rl.disabled=true;login(a.base,a).catch(e=>{rl.disabled=false;toast('로그인을 시작하지 못했습니다: '+e.message)})}return}
  const cact=t.closest('[data-cact]');
  if(cact){const col=cact.closest('[data-c]');if(col)colAction(col.dataset.c,cact.dataset.cact,cact);return}
  const art=t.closest('.st');if(!art)return;
  const host=art.closest('[data-c]');const r=host&&R[host.dataset.c];const it=r?.map.get(art.dataset.k);if(!it)return;
  const b=t.closest('[data-act]');
  if(b){e.preventDefault();e.stopPropagation();return itemAction(it,b.dataset.act,b,host.dataset.c)}
  if(t.closest('a,button,input,textarea,.media'))return;
  if(String(getSelection()))return;
  if(statusOf(it))thread(it);
});
$('#cText').addEventListener('input',()=>{count();mnTrigger()});
$('#cText').addEventListener('click',mnTrigger);
$('#cText').addEventListener('keyup',e=>{if(/^(ArrowLeft|ArrowRight|Home|End)$/.test(e.key))mnTrigger()});
$('#cText').addEventListener('blur',()=>setTimeout(()=>{if(document.activeElement!==$('#cText'))hideMention()},150));
$('#cText').addEventListener('keydown',e=>{
  if(!MN.on||e.isComposing)return;
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){if(!MN.items.length)return;e.preventDefault();mnMove(e.key==='ArrowDown'?1:-1)}
  else if((e.key==='Enter'&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey)||e.key==='Tab'){if(!MN.items.length)return;e.preventDefault();mnPick(MN.i)}
  else if(e.key==='Escape'){e.preventDefault();e.stopPropagation();hideMention()}
});
$('#cMention').addEventListener('pointerdown',e=>e.preventDefault()); // 누를 때 입력창 포커스(키보드)를 유지
$('#cMention').addEventListener('click',e=>{const b=e.target.closest('[data-mi]');if(b)mnPick(+b.dataset.mi)});
$('#cCw').addEventListener('input',count);
$('#cFile').addEventListener('change',e=>{
  C.files=C.files.concat([...e.target.files]).slice(0,4);e.target.value='';renderCompose();
});
$('#cText').addEventListener('paste',e=>{
  const fs=[...(e.clipboardData?.files||[])];if(!fs.length)return;
  e.preventDefault();C.files=C.files.concat(fs).slice(0,4);renderCompose();
});
document.addEventListener('keydown',e=>{
  const typing=e.target.closest?.('input,textarea,select');
  if(e.key==='Escape'){
    if(!$('#menu').hidden)return $('#menu').hidden=true;
    if(!$('#modal').hidden)return closeModal();
    if(!$('#compose').hidden)return closeCompose();
  }
  if(e.key==='Enter'&&e.target.matches?.('.ar')){e.preventDefault();return e.target.click()}
  if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)&&e.target.id==='cText'){e.preventDefault();return post()}
  if(!typing&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&(e.key==='n'||e.key==='ㅜ')&&$('#modal').hidden){e.preventDefault();openCompose()}
});
addEventListener('resize',()=>$('#menu').hidden=true);
$('#deck').addEventListener('scroll',()=>$('#menu').hidden=true,{passive:true});

/* ---------- 시작 ---------- */
$('#cClose').innerHTML=ic('x',20);
$('#cFileL').insertAdjacentHTML('afterbegin',ic('image',20));
renderRail();renderDeck();
// 알림을 눌러 앱이 새로 열린 경우: 그 계정의 알림 컬럼으로
{const q=new URLSearchParams(location.search);if(q.get('code')||q.get('error'))finishLogin(q);else if(q.get('acc')){setTimeout(()=>openFromNotif(q.get('acc'),q.get('nt')||''),300);history.replaceState(null,'',location.pathname)}}
if(Object.keys(D.push).length)writeAccMap();
S.accounts.forEach(connect);
// 앱을 열 때마다 켜 둔 푸시가 실제로 살아 있는지 확인하고, 끊겨 있으면 다시 연결한다(다른 기기로 옮겨 간 것은 그대로 둠)
if(canPush())setTimeout(async()=>{for(const a of S.accounts)if(D.push[a.id])await pushCheck(a).catch(()=>{})},4000);
// 로그인 스크립트를 미리 불러 둔다(첫 화면이거나 동기화를 켜 둔 경우)
// 드라이브 동기화를 켠 사람에게만 미리 불러 둔다(다른 방문자의 접속이 구글로 가지 않도록)
if(gid()&&S.sync)loadGIS().catch(()=>{});
if(S.sync&&gid()){if(G.token)syncNow(false);else setSync('need')}
// 프로필 사진·이름이 바뀌었을 수 있으니 시작할 때 한 번 갱신
S.accounts.forEach(async a=>{try{const me=await api(a,'/api/v1/accounts/verify_credentials');Object.assign(a.me,{acct:me.acct,display_name:me.display_name,avatar:me.avatar,url:me.url,emojis:me.emojis});save('quiet');renderRail()}catch{}});
}
