/* Design reference only. All counts and textile illustrations are sample data. */
const $ = id => document.getElementById(id);
const chapters = [
  ["flow", "流程總覽", "從首頁進入，到分享與返回。", "入口、故事與輸出狀態的關係，供開發時對照。"],
  ["prompt", "首頁提示", "年度回顧提示", "首頁唯一的年度回顧對話框，依日期與年度資料決定是否出現。"],
  ["cover", "回顧封面", "回顧封面", "年度數字、館藏來源與最常用標籤集中在同一頁。"],
  ["wall", "收藏牆", "單視窗收藏牆", "使用已存縮圖呈現 2026 年度子集，支援鍵盤與觸控檢視。"],
  ["share", "分享預覽", "分享預覽與選取", "按鈕僅示範彈窗位置與樣式，不會下載檔案或寫入剪貼簿。"],
  ["states", "匯出與回饋", "匯出與回饋狀態", "進度固定在 45% 供檢視。正式版產生完畢會自動下載並關閉彈窗。"],
  ["templates", "輸出模板", "社群輸出模板", "9:16 與 1:1 成品保留品牌安全區，收藏內容不被遮擋。"],
  ["system", "設計規範", "元件與響應式規範", "沿用現有學院風設計系統與頁面操作習慣。"]
];

const states = {
  prompt:[["show","提示"],["footer","日期後入口"],["zero","無年度資料"]],
  cover:[["normal","一般館藏"],["notags","無標籤"],["noyear","無年度標籤"],["long","長標籤"]],
  wall:[["normal","全部混排"],["group","按標籤分區"],["notags","無標籤"],["missing","部分缺圖"],["loading","載入中"]],
  share:[["normal","一般預覽"],["partial","部分缺圖"],["none","無可用縮圖"],["clear","純統計"]],
  states:[["generating","產生影片"],["png","產生圖片"],["unsupported","不支援影片"],["videoerr","影片失敗"],["pngerr","圖片失敗"],["copyok","複製成功"],["copyerr","複製遭拒"],["qrerr","QR 載入失敗"]],
  templates:[["both","雙比例"],["portrait","9:16"],["square","1:1"],["stats","純統計"]]
};
const model={chapter:"cover",scene:"normal",size:"desktop",theme:"light",ratio:"portrait",
  stats:[true,true,true],thumbs:Array(18).fill(true),unavailable:[],grouping:false};

const esc = s => String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const icon = (name) => {
  const paths = {
    sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l2 2m10 10 2 2M19 5l-2 2M7 17l-2 2"/>',
    moon:'<path d="M20 15A8.5 8.5 0 0 1 9 4a8.5 8.5 0 1 0 11 11Z"/>',
    back:'<path d="m11 5-7 7 7 7M4 12h16"/>', next:'<path d="m13 5 7 7-7 7M4 12h16"/>',
    close:'<path d="m6 6 12 12M18 6 6 18"/>', play:'<path d="m8 5 12 7-12 7Z"/>',
    pause:'<path d="M8 5v14m8-14v14"/>', download:'<path d="M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4"/>',
    copy:'<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h2"/>'
  };
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+paths[name]+'</svg>';
};
const palettes = [
  ["#d8c2a2","#a77953","#74503b"],["#c9d1c2","#718b78","#405d51"],
  ["#ddc1b3","#b37667","#794a41"],["#c4cdd0","#768c99","#485d69"],
  ["#e1d1a5","#b99b5b","#806333"],["#d0c5d0","#8d798f","#5f4c65"]
];
const forms = [
  "M55 45 Q65 54 80 55 Q95 54 105 45 L126 54 148 91 130 103 113 82 111 155 Q80 163 49 155 L47 82 30 103 12 91 34 54Z",
  "M37 113 Q35 82 48 58 Q60 40 81 40 Q105 40 116 61 Q128 86 123 113 L126 130 Q80 142 34 130Z",
  "M56 29 Q80 35 106 29 L110 108 Q114 120 133 126 Q145 131 142 144 Q139 157 120 158 L65 147 Q49 143 50 125Z",
  "M49 35 Q72 27 94 39 L104 145 82 157 74 90 70 149 45 155 51 91Z",
  "M55 42 Q80 61 105 42 L122 55 113 80 109 157 Q80 163 51 157 L47 80 38 55Z",
  "M37 46 Q78 38 120 50 L123 146 Q83 154 41 144Z"
];
let artId = 0;
function art(i, attrs="") {
  const id = "knit"+(++artId), p=palettes[(i+Math.floor(i/6)*2)%palettes.length], shape=forms[i%forms.length];
  const dims = [[160,200],[200,150],[160,200],[170,170],[160,200],[200,150]][i%6];
  return '<svg '+attrs+' viewBox="0 0 '+dims[0]+' '+dims[1]+'" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" preserveAspectRatio="xMidYMid meet">'+
    '<defs><pattern id="'+id+'p" width="8" height="10" patternUnits="userSpaceOnUse">'+
    '<path d="M1 0 Q0 5 4 9 Q8 5 7 0 M4 1v7" fill="none" stroke="'+p[2]+'" stroke-opacity=".53" stroke-width="1.15"/>'+
    '<path d="M2 1 Q2 5 4 7 M6 1 Q6 4 5 5" fill="none" stroke="#fff8e9" stroke-opacity=".45" stroke-width=".9"/></pattern>'+
    '<linearGradient id="'+id+'g" x2="1" y2="1"><stop stop-color="'+p[0]+'"/><stop offset="1" stop-color="'+p[1]+'"/></linearGradient></defs>'+
    '<rect width="100%" height="100%" fill="'+p[0]+'"/>'+
    '<path d="M0 25 200 0 M0 50 200 25 M0 75 200 50 M0 100 200 75 M0 125 200 100 M0 150 200 125 M0 175 200 150 M0 200 200 175" stroke="'+p[2]+'" stroke-opacity=".10" stroke-width="1"/>'+
    '<svg x="8%" y="4%" width="84%" height="92%" viewBox="0 0 160 200" preserveAspectRatio="xMidYMid meet">'+
    '<path d="'+shape+'" transform="translate(2 4)" fill="'+p[2]+'" opacity=".24"/>'+
    '<path d="'+shape+'" fill="'+p[1]+'" stroke="'+p[2]+'" stroke-width="1.5"/>'+
    '<path d="'+shape+'" fill="url(#'+id+'p)"/>'+
    '<path d="'+shape+'" fill="none" stroke="#f8ebd6" stroke-opacity=".4" stroke-width="2"/>'+
    (i%6===0?'<path d="M55 45 Q80 77 105 45 M50 149 Q80 157 110 149 M35 55 47 80 M125 55 113 80" stroke="'+p[2]+'" fill="none" stroke-width="2" opacity=".7"/>':'')+
    '</svg></svg>';
}
const button = (text, action, cls="", symbol="", disabled=false) => '<button type="button" class="btn '+cls+'" data-action="'+action+'" '+(disabled?"disabled":"")+'>'+(symbol?icon(symbol):"")+text+'</button>';
const appBar = (right="") => '<div class="app-bar"><div class="app-wordmark"><img src="../../favicon.png" alt=""><span>Year in Yarn · 2026</span></div>'+right+'</div>';
const ornament = '<div class="ornament" aria-hidden="true">❧</div>';
const sectionTitle = (title,sub) => '<div class="section-title"><h2>'+title+'</h2><p>'+sub+'</p></div>';
const tag = (name,manual=false) => '<span class="tag '+(manual?"manual":"")+'">#'+esc(name)+'</span>';
const topTag = () => model.scene==="long" ? "溫柔日常寬版交錯麻花棒針編織設計" : "棒針";
const go = (chapter, text, primary=false) => button(text,chapter,primary?"primary":"",primary?"":"back");
function flow() {
  const nodes = [
    ["01","載入完成","建立唯讀快照。沒有 2026 項目時隱藏全部入口。","prompt","查看入口"],
    ["02","首頁提示／頁尾入口","2027-01-10（含）前提示；之後改由頁尾進入。教學結束後才顯示提示。","prompt","查看提示"],
    ["03","回顧故事","封面含館藏概況與標籤 → 收藏牆 → 分享預覽。","cover","查看封面"],
    ["04","分享預覽","確認縮圖、排列與統計，選擇比例。所有輸出使用同一份選取。","share","查看預覽"],
    ["05","下載／複製","下載 → 產生中彈窗 → 自動下載。複製文案另行操作。","states","查看狀態"]
  ];
  return appBar()+ '<div class="app-content">'+sectionTitle("流程總覽","路由為 #year-review；首頁只承載年度提示對話框。")+
    '<div class="flow-list">'+nodes.map(n=>'<div class="flow-node"><span class="num">'+n[0]+'</span><div><h3>'+n[1]+'</h3><p>'+n[2]+'</p></div>'+button(n[4],n[3])+'</div>').join("")+'</div>'+
    '<div class="notice"><h3>返回與例外</h3><p>瀏覽器返回鍵先回上一段。關閉回顧清除路由並回首頁；產生中退出時先停止錄製。資料為零時直接回首頁。</p></div></div>';
}
function promptScene() {
  const home = '<div class="mock-home" aria-hidden="true"><div class="home-header"><span>織圖圖書館</span><span class="eyebrow">Library</span></div><div class="home-cards">'+[0,1,2,3,4].map(i=>art(i)).join("")+'</div></div>';
  if(model.scene==="show" && !model.dismissed) return '<div class="modal-scene">'+home+'<div class="modal-shade"></div>'+
    '<div class="dialog" role="dialog" aria-modal="true" aria-labelledby="prompt-title"><span class="eyebrow">Year in Yarn</span>'+
    '<button class="close" data-action="prompt-later" aria-label="關閉提示">×</button><h2 id="prompt-title">2026 · 你的織圖圖書館</h2>'+
    '<p>2026 年，有 128 筆收藏納入回顧。</p><p class="muted">一起看看你的織圖圖書館留下哪些靈感。</p>'+
    '<div class="app-actions">'+go("cover","開始年度回顧",true)+button("稍後","prompt-later")+'</div></div></div>';

  return '<div class="app-content"><div class="app-wordmark"><img src="../../favicon.png" alt=""><h2>織圖圖書館</h2></div><div class="home-cards">'+
    [0,1,2,3,4].map(i=>art(i)).join("")+'</div><div class="app-actions"><span class="eyebrow">Contact</span><span>Threads · Plurk</span>'+
    (model.scene==="footer"?button("年度回顧","cover"):"")+'</div></div>';
}
function cover(){
  const no=model.scene==="notags", absent=no || model.scene==="noyear";
  const tags=no?[]:[topTag(),"毛衣","襪子","圍巾","鉤針","背心","披肩","童裝","帽子","手套","包包","蕾絲","麻花","提花","配色","條紋","圓肩","插肩","短袖","開襟","羊毛","棉線","春夏","秋冬"];
  return appBar(button("回首頁","home","","back"))+`
  <div class="app-content"><div class="hero"><div class="hero-copy"><div class="eyebrow">2026 · 我的織圖圖書館</div>
  <h2>整整一年的<br><em>收藏與整理。</em></h2></div>
  <div class="cover-slot" aria-label="封面插圖預留位置"><!-- 置入插圖 img，保留原始比例 --></div></div>
  <div class="stat-grid">
    <button class="stat source" data-flip aria-pressed="false" aria-label="年度項目 128，翻面查看來源">
      <span class="front"><span class="small-label">年度項目</span><strong>128</strong><small>查看來源 ↻</small></span>
      <span class="back">PDF　72 筆<br>圖片　38 筆<br>網址　18 筆<small>目前總館藏 386 筆</small></span>
    </button>
    <button class="stat" data-tags aria-controls="tag-list" aria-expanded="false" ${no?'disabled':''}>
      <span class="small-label">手動標籤</span><strong>${no?'—':tags.length}</strong><small>${no?'尚未建立':'展開全部 ⌄'}</small>
    </button>
    <div class="stat"><span class="small-label">最常用標籤</span><strong class="tag-value">${absent?'—':topTag()}</strong><small>${absent?'年度項目尚無標籤':'共使用 36 次'}</small></div>
    <div id="tag-list" class="tag-row panel ${tags.length>10?'wide':''}" hidden>${tags.map(t=>tag(t,true)).join('')}</div>
  </div>
  <div class="app-actions"><span class="muted">快照生成於 2026 年 12 月 29 日</span>${go("wall","去看看收藏牆",true)}</div></div>`;
}
function setTheme(theme, save=false) {
  model.theme=theme;
  document.documentElement.dataset.theme=theme;
  $("theme").innerHTML=icon(theme==="dark"?"sun":"moon");
  $("theme").setAttribute("aria-label",theme==="dark"?"切換為亮色模式":"切換為暗色模式");
  if(save) try { localStorage.setItem("year-review-guide-theme",theme); } catch {}
}
const tileTags = [
  ["毛衣","棒針"],["配件","棒針"],["配件","襪子"],["圍巾","棒針"],["毛衣","棒針"],[],
  ["毛衣"],["配件"],["襪子"],["圍巾"],["毛衣","棒針"],["配件","棒針"],
  ["棒針"],["配件"],["襪子","棒針"],["圍巾"],["毛衣"],[]
];

const categories=["棒針","毛衣","配件","襪子","圍巾","未分類"];
const allIds=tileTags.map((_,i)=>i);
function groupsFor(ids){
  return categories.map((name,k)=>({name,k,ids:ids.filter(i=>k===5?!tileTags[i].length:tileTags[i].includes(name))}))
    .filter(g=>g.ids.length).sort((a,b)=>b.ids.length-a.ids.length);
}
// Allocate space by item count, then pack each group into staggered columns.
function divide(groups,x,y,w,h){
  if(groups.length===1) return [{...groups[0],x,y,w,h}];
  const weight=g=>g.ids.length+.6, total=groups.reduce((n,g)=>n+weight(g),0);
  let sum=weight(groups[0]),cut=1;
  while(cut<groups.length-1 && sum+weight(groups[cut])/2<total/2) sum+=weight(groups[cut++]);
  const a=groups.slice(0,cut), b=groups.slice(cut),f=sum/total;
  return w>h ? [...divide(a,x,y,w*f,h),...divide(b,x+w*f,y,w*(1-f),h)] :
    [...divide(a,x,y,w,h*f),...divide(b,x,y+h*f,w,h*(1-f))];
}
function pack(box){
  const items=[...box.children], W=box.clientWidth,H=box.clientHeight;
  if(!items.length || !W || !H) return;
  let best=0,plan=[];
  for(let n=1;n<=items.length;n++){
    const widths=Array.from({length:n},(_,j)=>[1,.84,1.12,.93,1.06][j%5]);
    const heights=widths.map(()=>0), offsets=widths.map((_,j)=>widths.slice(0,j).reduce((s,v)=>s+v,0));
    const slots=items.map(el=>{
      const j=heights.indexOf(Math.min(...heights)),w=widths[j],h=w/Number(el.dataset.aspect);
      const slot={x:offsets[j],y:heights[j],w,h,j};
      heights[j]+=h; return slot;
    });
    const width=offsets.at(-1)+widths.at(-1),scale=Math.min(W/width,H/Math.max(...heights));
    const score=slots.reduce((a,t)=>a+t.w*t.h,0)*scale*scale;
    if(score<=best) continue;
    best=score;
    plan=slots.map(t=>[(W-width*scale)/2+t.x*scale,(H-heights[t.j]*scale)*[.4,.65,.28,.55][t.j%4]+t.y*scale,t.w*scale,t.h*scale]);
  }
  plan.forEach(([x,y,w,h],i)=>{
    const gap=Math.min(4,w*.07,h*.07),s=Math.min((w-gap*2)/w,(h-gap*2)/h);
    const turn=[-1.2,1.6,-.5,1,-1.7,.4][i%6];
    items[i].style.setProperty('--turn',turn*Math.min(1,45*gap/Math.max(w,h))+'deg');
    Object.assign(items[i].style,{left:x+w*(1-s)/2+'px',top:y+h*(1-s)/2+'px',width:w*s+'px',height:h*s+'px'});
  });
}
const observer=new ResizeObserver(entries=>entries.forEach(({target})=>{
  if(!target.isConnected) return;
  const blocks=[...target.children];
  const rects=divide(blocks.map(b=>({ids:b.lastElementChild.children})),0,0,target.clientWidth,target.clientHeight);
  blocks.forEach((b,i)=>{
    const {x,y,w,h}=rects[i];
    Object.assign(b.style,{left:x+'px',top:y+'px',width:w+'px',height:h+'px'});
    pack(b.lastElementChild);
  });
  const active=target.querySelector('.expanded-tile');
  if(active) placeZoom(active);
}));
// Keep the enlarged card near its original center, inside the wall even at group edges.
function placeZoom(card){
  const wall=card.closest('.live'),pile=card.parentElement;
  const bounds=wall.getBoundingClientRect(),origin=pile.getBoundingClientRect();
  const width=Math.min(bounds.width-8,Math.max(224,parseFloat(card.style.width)*1.8));
  const height=Math.min(bounds.height-8,Math.max(250,parseFloat(card.style.height)*1.8+54));
  function position(offset,center,size,limit){
    return Math.max(4,Math.min(limit-size-4,offset+center-size/2))-offset;
  }
  const x=position(origin.left-bounds.left,parseFloat(card.style.left)+parseFloat(card.style.width)/2,width,bounds.width);
  const y=position(origin.top-bounds.top,parseFloat(card.style.top)+parseFloat(card.style.height)/2,height,bounds.height);
  Object.assign(card.querySelector('.tile-card').style,{
    left:x-parseFloat(card.style.left)+'px',top:y-parseFloat(card.style.top)+'px',width:width+'px',height:height+'px'
  });
}
// Measure the stationary button, never the tilted image inside it.
const canTilt=matchMedia('(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)');
document.addEventListener('pointermove',event=>{
  if(event.pointerType!=='mouse'||!canTilt.matches)return;
  const tile=event.target.closest('[data-tile][aria-expanded="false"]');
  if(!tile)return;
  const rect=tile.getBoundingClientRect();
  const clamp=value=>Math.max(0,Math.min(1,value));
  const x=clamp((event.clientX-rect.left)/rect.width);
  const y=clamp((event.clientY-rect.top)/rect.height);
  tile.style.setProperty('--pitch',((.5-y)*44)+'deg');
  tile.style.setProperty('--yaw',((x-.5)*56)+'deg');
});
function toggleTile(card){
  const current=document.querySelector('.expanded-tile');
  if(current){
    current.classList.remove('expanded-tile');
    current.querySelector('.tile-card').removeAttribute('style');
    current.querySelector('[data-tile]').setAttribute('aria-expanded','false');
  }
  if(!card)return;
  const trigger=card.querySelector('[data-tile]');
  if(current!==card){
    card.classList.add('expanded-tile');
    placeZoom(card);
    trigger.setAttribute('aria-expanded','true');
  }
  trigger.focus({preventScroll:true});
}
function mosaic(ids,grouped,interactive=false){
  const groups=grouped?groupsFor(ids):[{ids,k:-1}];
  return '<div class="mosaic '+(interactive?'live ':'')+(grouped?'grouped':'')+'">'+groups.map(g=>{
    const tiles=g.ids.map(i=>{
      const missing=interactive && model.scene==='missing' && i%5===0;
      const key=g.k<0?i:100*(g.k+1)+i;
      const phase=g.k>=0?g.k:Math.max(0,categories.indexOf(tileTags[i][0]||"未分類"));
      const aspect=[.8,4/3,.8,1,.8,4/3][i%6];
      if(!interactive)return `<div class="piece" data-aspect="${aspect}">${art(i)}</div>`;
      const labels=model.scene==='notags'||!tileTags[i].length?['尚無標籤']:tileTags[i];
      const face=missing?'<span class="missing">◇</span>':art(i);
      return `<div class="piece" data-aspect="${aspect}" style="--phase:${phase}">
        <div class="tile-card">
          <button data-tile="${key}" aria-label="縮圖 ${i+1}${missing?'，無法載入':''}，${labels.join("、")}" aria-expanded="false" aria-controls="summary-${key}"><span class="tile-face">${face}</span></button>
          <div class="tile-summary" id="summary-${key}">
            <div class="tag-row">${labels[0]==='尚無標籤'?'尚無標籤':labels.map(t=>tag(t,t!=='配件')).join('')}</div>
            <button class="btn" data-collapse>收合</button>
          </div>
        </div>
      </div>`;
    }).join('');
    return '<div class="cluster">'+(grouped?'<b>'+g.name+(interactive?' · '+g.ids.length:'')+'</b>':'')+'<div class="pile">'+tiles+'</div></div>';
  }).join('')+'</div>';
}
function wall(){
  const s=model.scene;
  return appBar(button('回首頁','home','','back'))+`<div class="app-content">
    ${sectionTitle("每一格，都是下一件作品的起點。","2026 年度收藏牆")}
    ${s==="notags"||s==="loading"?"":'<div class="control-row">'+button('全部混排','wall-normal',s!=='group'?'chosen':'')+button('按標籤分區','wall-group',s==='group'?'chosen':'')+'</div>'}
    ${s==="loading"?'<div class="wall-message">正在讀取已存縮圖…</div>':mosaic(allIds,s==="group",true)}
    ${s==="missing"?'<div class="notice">部分縮圖無法載入，已以空格標示。</div>':''}
    <div class="app-actions">${go('cover','返回封面')}${go('share','製作分享素材',true)}</div></div>`;
}

const selected=()=>allIds.filter(i=>model.thumbs[i]);
const metrics=[["128","年度項目"],["386","目前總館藏"],["棒針","最常用標籤"]];
function poster(ratio,ids,stats,branded=false,grouped=false){
  return `<div class="poster ${ratio} ${ids.length?'':'numeric'}">
  <div class="poster-head">2026 · YEAR IN YARN<strong>我的織圖圖書館</strong></div>
  ${stats.some(Boolean)?'<div class="figures">'+metrics.map(([v,label],i)=>stats[i]?`<div class="${i===2?'favorite':''}"><b>${v}</b>${label}</div>`:'').join('')+'</div>':''}
  ${ids.length?mosaic(ids,grouped):''}
  <div class="poster-foot">${branded?'<div class="poster-brand"><strong>Yarn Patterns Library</strong>選擇自己的資料夾，建立私人的織圖圖書館<br>https://yarn-patterns-library.vercel.app/<br>追蹤創作者 · Threads @ytsyarn</div><div class="poster-qrs"><span><img src="./home-qr.svg" alt="首頁 QR code">網站首頁</span><span><img src="./threads-qr.svg" alt="創作者 Threads QR code">Threads</span></div>':''}</div></div>`;
}
function templates(){
  const s=model.scene,ids=s==='stats'?[]:allIds;
  return appBar()+'<div class="app-content">'+sectionTitle('輸出成品示意','有縮圖時統計縮為一行，純統計時放大數字。下方並列網站與創作者 QR Code。')+
  '<div class="template-pair">'+['portrait','square'].filter(r=>s==='both'||s==='stats'||s===r).map(r=>
    '<figure>'+poster(r,ids,[true,true,true],true)+'<figcaption>'+(r==='portrait'?'9:16 · 1080 × 1920':'1:1 · 1080 × 1080')+'</figcaption></figure>').join('')+
  '</div><div class="timeline">'+['0–1 秒｜收藏全景','1–4 秒｜依標籤點亮','4–5 秒｜光效淡出','5–7 秒｜品牌與入口'].map(t=>'<div class="time-cell">'+t+'</div>').join('')+'</div></div>';
}
function shareText(){
  return ['我的 2026 年度回顧有 128 筆項目。','目前總館藏為 386 筆。','2026 年最常用標籤是「棒針」，共使用 36 次。'].filter((_,i)=>model.stats[i]).join('')+
    '\n\nYarn Patterns Library，收藏與整理你的編織靈感。\nhttps://yarn-patterns-library.vercel.app/\n追蹤創作者：https://www.threads.com/@ytsyarn';
}
function sharePreview(){
  const ids=selected(),count=ids.length,available=18-model.unavailable.length;
  const empty=!count&&!model.stats.some(Boolean);
  const choices=allIds.map(i=>model.unavailable.includes(i)?'<label title="縮圖無法載入"><span class="tile-placeholder">◇</span><small>缺圖</small></label>':
    `<label>${art(i)}<input type="checkbox" aria-label="分享縮圖 ${i+1}" id="thumb-${i}" data-thumb="${i}" ${model.thumbs[i]?'checked':''}></label>`).join('');
  return appBar('<div class="bar-actions">'+button('返回收藏牆','wall','','back')+button('回首頁','home','','close')+'</div>')+`
  <div class="app-content">${sectionTitle('分享預覽','分享前請核對縮圖與統計，內容只在你的裝置上產生。')}
  <div class="split share-split"><div>
  ${poster(model.ratio,ids,model.stats,false,model.grouping)}
  ${empty?'<p class="notice">請至少選一項統計或一張縮圖再下載。</p>':""}
  <div class="downloads">${button("下載影片","video","primary","download",empty)}${button("下載 PNG","image","","download",empty)}${button("複製個人化分享文案","copy","","copy")}</div>
  </div><div class="panel settings"><h3>輸出設定</h3>
  <div class="control-row"><span>比例</span>${['portrait','square'].map((r,i)=>`<button class="state-btn" data-ratio="${r}" aria-pressed="${model.ratio===r}">${i?'1:1':'9:16'}</button>`).join('')}</div>
  <label><input id="grouping" type="checkbox" ${model.grouping?'checked':''} ${count?'':'disabled'}>按標籤排列</label>
  ${count&&model.grouping?'<p class="notice">素材會顯示各區標籤名稱，可能公開資料夾名稱。請先核對預覽。</p>':''}
  <h3>分享內容</h3><div class="check-list">${['年度項目數 · 128','目前總館藏 · 386','最常用標籤 · 棒針（共使用 36 次）'].map((t,i)=>`<label><input id="stat-${i}" type="checkbox" data-stat="${i}" ${model.stats[i]?'checked':''}>${t}</label>`).join('')}</div>
  ${available?`<div class="picker-head"><button data-action="expand" aria-expanded="${!!model.expanded}">${model.expanded?'▾':'▸'} 個別縮圖 · ${count} 張已選</button>
  <label><input type="checkbox" id="all" ${count===available?'checked':''}>全選</label></div>
  ${model.expanded?'<div class="thumb-choices">'+choices+'</div>':''}`:'<p class="muted">沒有可用縮圖，將以統計卡分享。</p>'}
  ${available&&model.unavailable.length?'<p class="notice">有 3 張縮圖無法載入，已略過。</p>':''}
  </div></div></div><dialog class="feedback" aria-labelledby="feedback-title"></dialog>`;
}
function systemScene() {
  const tokens=[["頁面底色","--bg1"],["卡片底色","--surface"],["文字","--ink"],["次要文字","--muted"],["互動色","--accent"],["網址來源","--sage"],["手動標籤","--tag"],["邊框","--line"]];
  return appBar()+'<div class="app-content">'+sectionTitle("語意色票","使用現有設計系統的亮色與暗色 token。右上角可切換主題。")+
    '<div class="tokens">'+tokens.map(t=>'<div class="token"><div class="swatch" style="background:var('+t[1]+')"></div><strong>'+t[0]+'</strong><br>'+t[1]+'</div>').join("")+'</div>'+
    '<div class="panel section-gap"><h3>操作元件</h3><div class="control-row">'+button("主要操作","cover","primary","next")+button("次要操作","flow")+button("返回","flow","","back")+'</div>'+
    '<div class="tag-row">'+tag("配件")+tag("棒針",true)+'</div></div>'+
    '<div class="panel section-gap"><h3>文字與裝飾</h3><p style="font:600 32px var(--head)">你的織圖圖書館</p><p style="font:italic 21px var(--body)">Year in Yarn · 2026</p>'+
    '<p class="eyebrow">Cinzel · display label</p>'+ornament+'<p class="muted">標題 Cormorant Garamond，內文 Crimson Pro，中文使用 Noto Serif TC。</p></div></div>';
}

const noteData={
 flow:[["入口","2027-01-10（含）前，每次完整進站至多提示一次。教學或燈箱結束後再顯示。之後由頁尾進入。"],["快照","僅納入 2026 年度收藏，館藏總量與手動標籤數取全庫，搜尋與篩選不影響統計。"]],
 prompt:[["顯示條件","初始資料載入完成且年度子集非空才顯示。無資料時首頁維持原樣，直接開啟回顧也返回首頁。"],["焦點","提示期間鎖定背景，Tab 在框內循環，關閉後還原焦點。"]],
 cover:[["統計","本機採修改日期，網址採加入日期。手動標籤數排除資料夾自動標籤，按 NFC 與小寫去重。"],["插圖","將插圖放入 .cover-slot，以 contain 保留 370 ∶ 300 比例。預覽寬度 ≤ 600 px 時，插圖靠右疊在標題後方，左緣漸淡。"],["標籤","長標籤自動換行，手動標籤藍灰實底，資料夾標籤綠框。同名時以手動樣式優先。"]],
 wall:[["縮圖排列","示意使用 18 張縮圖。按原比例放入目前最短的欄，再等比縮至單一視窗。圖片間留白，避免重疊。"],["標籤分區","按項目量分配區域。多標籤項目在各對應區出現，未分類單獨成區。年度無標籤時隱藏分區切換。"],["燈光","進場後依標籤順序自動點亮。偏好減少動態時使用靜態畫面。"]],
 share:[["選取","以年度安全縮圖為限，全選可一次勾選或清空。取消最後一張立即切換統計卡。全部留空時只停用下載。"],["隱私","僅輸出選取內容。縮圖可能含圖樣，請先檢查。檔名、完整路徑、收藏網址和檔案日期不輸出。分區標題可能包含資料夾名稱。"],["版面","桌面左側為預覽與三個操作，右側為設定。手機上下排列。有縮圖時統計縮為一行，成品另留雙 QR Code 區。"]],
 states:[["下載流程","按下下載 → 產生中彈窗 → 自動交給瀏覽器下載並關閉。取消立即停止處理並保留選取。"],["錯誤回復","同時只開一個彈窗。MP4 不可用時可改用 WebM，兩者皆不可用則保留 PNG 與文案。"],["文案","複製成功顯示回饋彈窗。遭拒時提供可選取文字供手動複製。"]],
 templates:[["輸出尺寸","直式 1080 × 1920 px，方形 1080 × 1080 px。左右安全距離 64 px，底部預留約 260 px。"],["品牌區","右下方約 950 × 194 px。網站與 Threads 各有獨立 QR、標籤與四模組白邊。每個 QR 建議約 140 px，品牌文字至少 32 px，手機預覽需檢查辨識度。"],["動效","7 秒無聲循環，依標籤點亮，末段保留 2 秒閱讀品牌與入口。"]],
 system:[["字型","標題 Cormorant Garamond、內文 Crimson Pro、小標與按鈕 Cinzel。中文由 Noto Serif TC 接手。"],["字級","封面 44 px，對話框 30 px，區段標題 24 px，正文 16 px，按鈕 11 px，欄位標籤 10.5 px。"],["響應式","600 px 以下採單欄，左右留白 16 px。對話框維持 4 px 圓角與對角花飾。"]]
};
const handoff={
 flow:[["路由","首頁 → #year-review → 封面 → 收藏牆 → 分享預覽。"],["返回","返回鍵回上一段，關閉回顧清除路由。"]],
 prompt:[["主操作","開始年度回顧。"],["關閉","稍後、× 或 Esc 直接回到首頁。"]],
 cover:[["主操作","點擊年度項目翻面查看來源。手動標籤可展開全部，超過 10 個時延伸至整列。"],["退出","回首頁或從封面返回。"]],
 wall:[["滑鼠","高光固定在卡片左上方，游標越靠近邊緣傾斜越明顯。上下最大 22°、左右最大 28°，移出後 240 毫秒歸位。"],["檢視","點擊、輕觸或以 Tab 聚焦後按 Enter 或空白鍵，在卡片內放大已存縮圖並顯示標籤。再次選取、按收合或 Esc 關閉。不開啟原始檔。"],["返回","返回封面或回首頁。"]],
 share:[["主操作","下載影片、下載 PNG、複製個人化文案。"],["返回","頁首返回收藏牆，保留設定。回首頁退出。"]],
 states:[["關閉","取消、× 或 Esc 回預覽。"],["恢復","依錯誤提供重試、替代格式或手動複製。"]],
 templates:[["比例","在分享預覽選擇 9:16 或 1:1。"],["備援","網站與 Threads QR 都需載入。載入失敗可重試，仍可複製文案。"]],
 system:[["焦點","鍵盤操作顯示主題色焦點環。"],["動效","使用 ease-out，遵循減少動態偏好。"]]
};

const sceneMemory={};
const renders={flow,prompt:promptScene,cover,wall,share:sharePreview,states:sharePreview,templates,system:systemScene};
function renderNav() {
  $("navigation").innerHTML=chapters.map((c,i)=>'<button type="button" class="nav-item" data-chapter="'+c[0]+'" '+
    (model.chapter===c[0]?'aria-current="page"':"")+'><span class="num">'+String(i+1).padStart(2,"0")+'</span>'+c[1]+'</button>').join("");
}
function render(keepFocus=false) {
  const active=document.activeElement;
  const focusId=keepFocus && active && active.id ? active.id : "";
  const c=chapters.find(x=>x[0]===model.chapter);
  $("chapter-heading").innerHTML='<span class="eyebrow">Year in Yarn · Design reference / '+String(chapters.indexOf(c)+1).padStart(2,"0")+'</span>'+
    '<h1>'+c[2]+'</h1><p>'+c[3]+'</p>';
  const options=states[model.chapter] || [];
  $("scene-options").innerHTML=options.length?'<span class="small-label">狀態示意</span>'+options.map(s=>
    '<button type="button" class="state-btn" data-scene="'+s[0]+'" aria-pressed="'+(model.scene===s[0])+'">'+s[1]+'</button>').join(""):"";
  $("stage").className="stage "+(model.size==="mobile"?"mobile":"");
  observer.disconnect();
  $("stage").innerHTML=renders[model.chapter]();
  document.querySelectorAll(".mosaic").forEach(m=>observer.observe(m));
  if($('all')) $('all').indeterminate=selected().length>0 && selected().length<18-model.unavailable.length;
  $("viewport-label").textContent=model.size==="mobile"?"Mobile · 390px":"Desktop";
  $("notes").innerHTML='<h2>開發設計準則</h2><div class="note-grid">'+noteData[model.chapter].map(n=>
    '<div class="note"><h3>'+n[0]+'</h3><p>'+n[1]+'</p></div>').join("")+'</div>'+
    '<div class="handoff"><h3>操作與返回</h3><dl>'+handoff[model.chapter].map(n=>'<dt>'+n[0]+'</dt><dd>'+n[1]+'</dd>').join("")+'</dl></div>';
  renderNav();
  document.querySelectorAll("[data-size]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.size===model.size)));
  if(focusId && $(focusId)) $(focusId).focus({preventScroll:true});
}

function navigate(chapter,push=true){
  if(!Object.hasOwn(renders,chapter)) chapter="cover";
  sceneMemory[model.chapter]=model.scene;
  model.chapter=chapter;
  model.scene=sceneMemory[chapter] || states[chapter]?.[0][0] || "normal";
  model.dismissed=false;

  if(push && location.hash!=="#"+chapter) history.pushState(null,"","#"+chapter);
  render();
  window.scrollTo(0,0);
  if(chapter==="states") feedback(model.scene);
}
function setScene(scene){
  model.scene=scene;model.dismissed=false;
  if(model.chapter==="share"){
    model.unavailable=scene==='partial'?[0,5,10]:scene==='none'?[...allIds]:[];
    model.thumbs=allIds.map(i=>scene!=='clear'&&!model.unavailable.includes(i));
  }
  render();
  document.querySelector('[data-scene="'+scene+'"]')?.focus({preventScroll:true});
  if(model.chapter==='states') feedback(scene);
}
function feedback(kind){
  const modal=document.querySelector('.feedback');
  const progress=kind==='generating'||kind==='png';
  const [title,message]={
    generating:['正在產生影片','影片準備好後會自動下載。'],
    png:['正在產生 PNG','圖片準備好後會自動下載。'],
    videoerr:['影片沒有成功產生','已保留你的設定。可以重試、改用 WebM 或下載 PNG。'],
    pngerr:['圖片沒有成功產生','已保留你的設定。請重試或改用影片。'],
    qrerr:['品牌 QR code 無法載入','素材尚未產生。請重試，或先複製分享文案。'],
    unsupported:['此瀏覽器無法產生影片','仍可下載 PNG 或複製分享文案。'],
    copyok:['已複製分享文案','可以貼到你選擇的分享位置。'],
    copyerr:['瀏覽器未允許自動複製','請選取下方文字後手動複製。']
  }[kind];
  let actions=button(progress?'取消產生':'關閉','dismiss');
  if(kind==='videoerr') actions+=button('改用 WebM','video')+button('重試影片','video','primary');
  if(kind==='pngerr') actions+=button('下載影片','video')+button('重試圖片','image','primary');
  if(kind==='qrerr') actions+=button('重新載入','dismiss','primary');
  if(['unsupported','videoerr'].includes(kind)) actions+=button('下載 PNG','image');
  if(!progress && !kind.startsWith('copy')) actions+=button('複製文案','copy');
  modal.innerHTML=`<div class="dialog"><button class="close" aria-label="關閉" data-action="dismiss">×</button>
    <span class="eyebrow">Year in Yarn · 2026</span><h2 id="feedback-title">${title}</h2>
    <div class="scroll"><p>${message}</p>
    ${progress?'<div class="progress" role="progressbar" aria-label="產生進度" aria-valuenow="45"><span></span></div>45%':''}
    ${kind==='copyerr'?'<textarea rows="7" readonly aria-label="手動複製文案">'+esc(shareText().trim())+'</textarea>':''}
    <div class="app-actions">${actions}</div>
    ${!progress && kind!=='copyok'?'<div class="links"><a href="https://www.threads.com/@ytsyarn" target="_blank" rel="noopener noreferrer">追蹤創作者 · Threads</a>'+button('回首頁','home','quiet')+'</div>':''}
    </div></div>`;
  if(!modal.open) modal.showModal();
}
function action(name){
  if(Object.hasOwn(renders,name)) {navigate(name);return}
  if(name==='dismiss'){document.querySelector('.feedback').close();return}
  if(name==='home'||name==='prompt-later'){
    if(name==='home') navigate('prompt');
    model.dismissed=true;render();return;
  }
  if(name==='wall-normal'||name==='wall-group'){setScene(name==='wall-group'?'group':'normal');return}
  if(name==='expand'){model.expanded=!model.expanded;render();document.querySelector('[data-action="expand"]').focus({preventScroll:true});return}
  if(['video','image','copy'].includes(name)) feedback({video:'generating',image:'png',copy:'copyok'}[name]);
}
document.addEventListener('click',e=>{
  const b=e.target.closest('button');
  if(!b) return;
  const d=b.dataset;
  if(d.chapter) navigate(d.chapter);
  else if(d.size){model.size=d.size;render();if(model.chapter==='states')feedback(model.scene)}
  else if(b.id==='theme')setTheme(model.theme==='dark'?'light':'dark',true);
  else if(d.scene)setScene(d.scene);
  else if(d.ratio){model.ratio=d.ratio;render()}
  else if(d.tags!==undefined){
    const open=$('tag-list').hidden;
    $('tag-list').hidden=!open;
    b.setAttribute('aria-expanded',open);
    b.querySelector('small').textContent=open?'收合全部 ▲':'展開全部 ▼';
  } else if(d.flip!==undefined){
    const back=b.getAttribute('aria-pressed')==='false';
    b.setAttribute('aria-pressed',back);
    b.setAttribute('aria-label',back?'PDF 72 筆，圖片 38 筆，網址 18 筆，目前總館藏 386 筆，翻回正面':'年度項目 128，翻面查看來源');
  } else if(d.tile!==undefined || d.collapse!==undefined){
    toggleTile(b.closest('.piece'));
  } else if(d.action)action(d.action);
});
document.addEventListener('change',e=>{
  const el=e.target;
  if(el.id==='all') model.thumbs=allIds.map(i=>el.checked&&!model.unavailable.includes(i));
  else if(el.id==='grouping') model.grouping=el.checked;
  else if(el.dataset.thumb!==undefined)model.thumbs[+el.dataset.thumb]=el.checked;
  else if(el.dataset.stat!==undefined)model.stats[+el.dataset.stat]=el.checked;
  else return;
  if(model.chapter==='share' && !model.unavailable.length)model.scene=selected().length?'normal':'clear';
  render(true);
});
document.addEventListener('focusin',e=>{
  const current=document.querySelector('.expanded-tile');
  if(current&&!current.contains(e.target))toggleTile(null);
});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape' && e.target.closest('.expanded-tile'))toggleTile(e.target.closest('.expanded-tile'));
  if(e.key==='Escape' && model.chapter==='prompt' && model.scene==='show') action('prompt-later');
});
let savedTheme;
try { savedTheme=localStorage.getItem("year-review-guide-theme"); } catch {}
setTheme(savedTheme==="dark" || savedTheme==="light"?savedTheme:matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light");

const route=()=>navigate(location.hash.slice(1),false);
window.addEventListener("popstate",route);
route();
