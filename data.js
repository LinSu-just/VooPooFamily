'use strict';
/* Common adapter for the old published spreadsheet and the future VPF API. */
window.VPFData = (() => {
  const cfg=window.VPF_CONFIG;
  const months=['Январь','Февраль','Март','Апрель','Май','Июнь','Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь'];
  const fmt=new Intl.NumberFormat('ru-RU');
  const numeric=v=>{if(v===null||v===undefined||String(v).trim()==='')return null;const s=String(v).replace(/[\s\u00a0\u202f]/g,'').replace(',','.');return /^-?\d+(\.\d+)?$/.test(s)&&Number.isFinite(Number(s))?Number(s):null;};
  const display=v=>v===null||v===undefined||v===''?'—':numeric(v)!==null?fmt.format(numeric(v)):String(v);
  const season=(date=new Date())=>{const p=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Moscow',year:'numeric',month:'2-digit'}).formatToParts(date);return `${p.find(x=>x.type==='year').value}-${p.find(x=>x.type==='month').value}`;};
  const name=id=>{if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(id))return '';return `${months[Number(id.slice(5))-1]} ${id.slice(0,4)}`;};
  function parseCSV(text){const rows=[];let row=[],cell='',quoted=false;for(let i=0;i<text.length;i++){const c=text[i],n=text[i+1];if(c==='"'&&quoted&&n==='"'){cell+='"';i++;}else if(c==='"'){quoted=!quoted;}else if(c===','&&!quoted){row.push(cell);cell='';}else if((c==='\n'||c==='\r')&&!quoted){if(c==='\r'&&n==='\n')i++;row.push(cell);if(row.some(Boolean))rows.push(row);row=[];cell='';}else cell+=c;}if(cell||row.length){row.push(cell);rows.push(row);}const headers=(rows.shift()||[]).map(h=>h.replace(/^\ufeff/,'').trim());return rows.map(r=>Object.fromEntries(headers.map((h,i)=>[h,r[i]??''])));}
  const pair=(n,v)=>String(n??'').trim()&&numeric(v)!==null?[String(n).trim(),numeric(v)]:null;
  const pairs=(rows,n,v,limit=100)=>rows.map(r=>pair(r[n],r[v])).filter(Boolean).slice(0,limit);
  const sidFromDate=value=>{const m=String(value||'').match(/(?:^|\D)(\d{1,2})\.(\d{1,2})\.(\d{4})(?:\D|$)/);if(m)return `${m[3]}-${m[2].padStart(2,'0')}`;const iso=String(value||'').match(/^(\d{4}-\d{2})-\d{2}/);return iso?.[1]||null;};
  const clubNo=n=>Number(String(n??'').match(/#\s*(\d+)/)?.[1]||0);
  const cacheKey='vpf-public-snapshot-v3';
  function fromSheet(rows,extraTime=''){
    const f=rows[0]||{}, plus=numeric(f.plus_kubki),total=numeric(f.obchie_kubki);
    if(!rows.length||plus===null||total===null||total<0)throw Error('Нет полного снимка статистики');
    const period=sidFromDate(f.obnova);if(!period)throw Error('В таблице отсутствует подтверждённая дата обновления');
    const timeValue=String(extraTime||rows[1]?.obnova||'').trim();
    const t=/^\d{1,2}:\d{2}(:\d{2})?$/.test(timeValue)?timeValue:'';
    const updated=[f.obnova,t].filter(Boolean).join(' · ');
    const publishedTop=pairs(rows,'top_club','top_club77',10);
    const clubTotals=pairs(rows,'club_efect','club_efect_cubki',11).filter(([n])=>clubNo(n)>=1&&clubNo(n)<=cfg.clubCount);
    const ids=new Set(clubTotals.map(([n])=>clubNo(n)));
    // The efficiency table contains the same club push totals. Expand the top only when both published aggregates agree.
    const verified=clubTotals.length===cfg.clubCount&&ids.size===cfg.clubCount&&clubTotals.reduce((s,r)=>s+r[1],0)===plus&&publishedTop.every(([n,v])=>clubTotals.some(([m,w])=>clubNo(n)===clubNo(m)&&v===w));
    const topClubs=verified?clubTotals.slice().sort((a,b)=>b[1]-a[1]||clubNo(a[0])-clubNo(b[0])):publishedTop;
    const clubPushersByClub={};
    for(let i=1;i<=cfg.clubCount;i++){clubPushersByClub[i]=pairs(rows,'top_push'+i,'top_push_k'+i,3);}
    const members=pairs(rows,'top_club_playrs','top_club_playrs77',11).filter(([n,v])=>clubNo(n)>=1&&clubNo(n)<=cfg.clubCount&&Number.isInteger(v)&&v>=0&&v<=30);
    const brawlers=rows.filter(r=>String(r.top_pers??'').trim()&&numeric(r.top_pers_77)!==null).slice(0,10).map(r=>[r.top_pers,r.top_pers_00,numeric(r.top_pers_77)]);
    return {season:period,updated,source:'Публичная таблица VPF',plus,total,topClubs,clubTotals:verified?topClubs:publishedTop,members,effective:rows.filter(r=>clubNo(r.club_efect)>=1&&clubNo(r.club_efect)<=cfg.clubCount&&numeric(r.club_efect_cubki)!==null&&numeric(r.club_efect77)!==null).slice(0,11).map(r=>[r.club_efect,display(r.club_efect_cubki)+' / '+display(r.club_efect77)+' ⚡']),pushers:pairs(rows,'top_push','top_push77',10),clubPushersByClub,clubPushers:Object.entries(clubPushersByClub).filter(([,a])=>a.length).map(([i,a])=>[i,...a[0]]),x3:pairs(rows,'top_3x3','top_3x3_77',10),solo:pairs(rows,'top_solo','top_solo_77',10),shd:pairs(rows,'top_shd','top_shd_77',10),wins:pairs(rows,'top_win','top_win_77',10),brawlers,top10:pairs(rows,'top10','top1010',10),tournament:[],players:[],antiClub:pair(f.antitop_club,f.antitop_club77),anti3:pair(f.antitop_3x3,f.antitop_3x3_77),antiWins:pair(f.antitop_win,f.antitop_win_77),antiPusher:pair(f.antitop_push,f.antitop_push77),antiBrawler:f.antitop_pers&&numeric(f.antitop_pers_77)!==null?[f.antitop_pers,f.antitop_pers_00,numeric(f.antitop_pers_77)]:null};
  }
  function readCached(){if(cfg.apiBase)return null;try{const d=JSON.parse(localStorage.getItem(cacheKey)||'null');return d&&d.season===season()&&d.source==='Публичная таблица VPF'&&numeric(d.plus)!==null&&numeric(d.total)!==null&&Array.isArray(d.topClubs)?d:null;}catch{return null;}}
  function saveCached(d){if(cfg.apiBase)return;try{localStorage.setItem(cacheKey,JSON.stringify(d));}catch{}}
  async function request(url,options={}){const controller=new AbortController();const id=setTimeout(()=>controller.abort(),12000);try{const r=await fetch(url,{cache:'no-store',...options,signal:controller.signal});if(!r.ok)throw Error(`HTTP ${r.status}`);return r;}finally{clearTimeout(id);}}
  async function json(url,options){return (await request(url,options)).json();}
  async function live(){
    
    if(!cfg.sheetEnabled)throw Error('Источник статистики отключён');
    const base='https://docs.google.com/spreadsheets/d/'+encodeURIComponent(cfg.sheetId)+'/gviz/tq?tqx=out:csv&gid='+encodeURIComponent(cfg.sheetGid??0);
    const url=base+'&headers=1&range=A1:BF11&_='+Date.now();
    const rows=parseCSV(await (await request(url)).text());
    let time=String(rows[1]?.obnova||'').trim();
    if(!/^\d{1,2}:\d{2}(:\d{2})?$/.test(time)){
      time='';try{const raw=await (await request(base+'&range=BF3:BF3&headers=0&_='+Date.now())).text();time=raw.trim().split(/\r?\n/).pop().replace(/^"|"$/g,'').trim();}catch{}
    }
    const d=fromSheet(rows,time);if(d.season!==season())throw Error('Таблица пока содержит данные предыдущего месяца');
    d.checkedAt=new Date().toISOString();saveCached(d);
    if(cfg.apiBase){try{const more=await json(cfg.apiBase+'/api/public');if(more.season!==d.season)throw Error('Несовпадение сезона');for(const key of ['players','tournaments','elo','clubActivity'])if(Array.isArray(more[key]))d[key]=more[key];d.detailUpdated=more.updated||null;d.detailStatus=more.status||{};}catch{d.detailError='Дополнительная статистика бота временно недоступна';}}
    return d;
  }
  async function archives(){const local=await json('data/archives.json').catch(()=>({}));let remote=[];if(cfg.apiBase){try{remote=await json(`${cfg.apiBase}/api/archives`);}catch{}}return {local,remote:Array.isArray(remote)?remote:[]};}
  async function archive(id,local){if(local[id])return local[id];if(cfg.apiBase){try{const d=await json(`${cfg.apiBase}/api/archives/${encodeURIComponent(id)}`);if(d.season===id)return d;}catch{}}return null;}
  async function publishedSnapshot(){const d=await json('data/latest-public.json');if(d.season!==season()||d.source!=='Публичная таблица VPF'||numeric(d.plus)===null||numeric(d.total)===null)throw Error('Нет сохранённого снимка текущего месяца');return {...d,stale:true};}
  return {months,season,name,display,numeric,parseCSV,fromSheet,readCached,live,archives,archive,publishedSnapshot,json};
})();
