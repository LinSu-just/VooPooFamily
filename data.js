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
  const pair=(n,v)=>n?[String(n),numeric(v)??String(v??'')]:null;
  const pairs=(rows,n,v,limit=100)=>rows.map(r=>pair(r[n],r[v])).filter(Boolean).slice(0,limit);
  const sidFromDate=value=>{const m=String(value||'').match(/(?:^|\D)(\d{1,2})\.(\d{1,2})\.(\d{4})(?:\D|$)/);if(m)return `${m[3]}-${m[2].padStart(2,'0')}`;const iso=String(value||'').match(/^(\d{4}-\d{2})-\d{2}/);return iso?.[1]||null;};
  function fromSheet(rows,extraTime=''){
    const f=rows[0]||{};if(!rows.length||(!('plus_kubki' in f)&&!('obchie_kubki' in f)))throw Error('Неверная структура таблицы');
    const period=sidFromDate(f.obnova);if(!period)throw Error('В таблице отсутствует подтверждённая дата обновления');
    const t=extraTime||rows[1]?.obnova||'';const updated=[f.obnova,/^\d{1,2}:\d{2}(:\d{2})?$/.test(String(t))?t:''].filter(Boolean).join(' · ');
    return {season:period,updated,source:'Google Таблица',plus:numeric(f.plus_kubki),total:numeric(f.obchie_kubki),topClubs:pairs(rows,'top_club','top_club77',10),members:pairs(rows,'top_club_playrs','top_club_playrs77',11).filter(([n,v])=>!/нет клуба/i.test(n)&&typeof v==='number'&&v>=0&&v<=30),effective:rows.filter(r=>r.club_efect).slice(0,11).map(r=>[r.club_efect,`${display(r.club_efect_cubki)} / ${display(r.club_efect77)} ⚡`]),pushers:pairs(rows,'top_push','top_push77',10),clubPushers:Array.from({length:11},(_,i)=>[`${i+1}`,f[`top_push${i+1}`],numeric(f[`top_push_k${i+1}`])]).filter(x=>x[1]),x3:pairs(rows,'top_3x3','top_3x3_77',10),solo:pairs(rows,'top_solo','top_solo_77',10),shd:pairs(rows,'top_shd','top_shd_77',10),wins:pairs(rows,'top_win','top_win_77',10),brawlers:rows.filter(r=>r.top_pers).slice(0,10).map(r=>[r.top_pers,r.top_pers_00,numeric(r.top_pers_77)]),top10:pairs(rows,'top10','top1010',10),tournament:[],players:[],antiClub:pair(f.antitop_club,f.antitop_club77),anti3:pair(f.antitop_3x3,f.antitop_3x3_77),antiWins:pair(f.antitop_win,f.antitop_win_77),antiPusher:pair(f.antitop_push,f.antitop_push77),antiBrawler:f.antitop_pers?[f.antitop_pers,f.antitop_pers_00,numeric(f.antitop_pers_77)]:null};
  }
  async function request(url,options={}){const controller=new AbortController();const id=setTimeout(()=>controller.abort(),12000);try{const r=await fetch(url,{cache:'no-store',...options,signal:controller.signal});if(!r.ok)throw Error(`HTTP ${r.status}`);return r;}finally{clearTimeout(id);}}
  async function json(url,options){return (await request(url,options)).json();}
  async function live(){if(cfg.apiBase){const d=await json(`${cfg.apiBase}/api/live`);if(d.season!==season())throw Error('API ещё не открыл текущий сезон');return d;}if(!cfg.sheetEnabled)throw Error('Источник статистики отключён');const url=`https://docs.google.com/spreadsheets/d/${encodeURIComponent(cfg.sheetId)}/gviz/tq?tqx=out:csv`;const rows=parseCSV(await (await request(url)).text());let time='';try{time=(await (await request(`${url}&range=BF3:BF3`)).text()).trim().replace(/^"|"$/g,'');}catch{}const d=fromSheet(rows,time);if(d.season!==season())throw Error('Таблица пока содержит данные предыдущего месяца');return d;}
  async function archives(){const local=await json('data/archives.json').catch(()=>({}));let remote=[];if(cfg.apiBase){try{remote=await json(`${cfg.apiBase}/api/archives`);}catch{}}return {local,remote:Array.isArray(remote)?remote:[]};}
  async function archive(id,local){if(cfg.apiBase){try{return await json(`${cfg.apiBase}/api/archives/${encodeURIComponent(id)}`);}catch{}}return local[id]||null;}
  return {months,season,name,display,numeric,parseCSV,fromSheet,live,archives,archive,json};
})();
