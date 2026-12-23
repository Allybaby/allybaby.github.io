const byId = id => document.getElementById(id);
const names = {home:'学习小站',learn:'数独练习场',school:'北京学区地图',english:'英语朗读角',jifen:'家庭积分簿'};
function node(tag, text) {
  const element = document.createElement(tag);
  element.textContent = text;
  return element;
}
function table(id, labels, rows) {
  const grid = document.createElement('table');
  const header = grid.createTHead().insertRow();
  for (const label of labels) header.append(node('th', label));
  const body = grid.createTBody();
  for (const values of rows) {
    const row = body.insertRow();
    for (const value of values) row.insertCell().textContent = value;
  }
  byId(id).replaceChildren(grid);
}
function duration(seconds) {
  return seconds == null ? '—' : Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2,'0');
}
function draw(data) {
  const today = data.daily[data.daily.length - 1];
  const cards = [['今日访客',today.uv],['今日浏览',today.pv],['今日开卷',today.starts],
    ['今日交卷',today.finishes],['累计访客',data.total]];
  byId('today').replaceChildren(...cards.map(([label,value]) => {
    const card = node('article',label);
    card.append(node('strong',value));
    return card;
  }));
  const views = data.daily.reduce((sum,d) => sum + d.pv,0);
  byId('summary').textContent = data.daily[0].day + ' 至 ' + today.day + ' · ' + data.unique + ' 位访客 · ' + views + ' 次浏览';
  const max = Math.max(1,...data.daily.map(d => d.uv));
  byId('chart').replaceChildren(...data.daily.map(d => {
    const col = node('div',d.uv);
    col.className = 'column';
    const bar = document.createElement('div');
    bar.className = 'bar';
    bar.style.height = 120 * d.uv / max + 'px';
    col.append(bar,node('small',d.day.slice(5)));
    return col;
  }));
  table('daily',['日期','访客','浏览','开卷','交卷'],data.daily.slice().reverse().map(d=>[d.day,d.uv,d.pv,d.starts,d.finishes]));
  table('pages',['页面','访客','浏览'],Object.entries(names).map(([id,name])=>{
    const p = data.pages.find(p=>p.page===id);
    return [name,p?.uv||0,p?.pv||0];
  }));
  table('exams',['组别','开卷','已交卷','完成率','平均分','平均用时'],
    data.groups.map(g=>[g.level,g.starts,g.finishes,g.starts ? (100*g.finishes/g.starts).toFixed(1)+'%' : '—',
      g.score ?? '—',duration(g.seconds)]));
}
function session() {
  for (const scope of ['sessionStorage','localStorage']) {
    try {
      const item = JSON.parse(window[scope].getItem('allybaby.jifen.session.v1'));
      if (item?.until > Date.now() && /^[0-9a-f]{64}$/.test(item.ticket)) return item;
    } catch {}
  }
}
let revision = 0;
function hide() {
  revision++;
  byId('report').hidden = true;
  byId('login').hidden = true;
  byId('status').textContent = '';
}
async function refresh() {
  hide();
  const current = revision;
  const user = session();
  if (!user) {
    byId('login').hidden = false;
    return;
  }
  byId('status').textContent = '正在读取统计…';
  try {
    const res = await window.loadStats(user.ticket, Number(byId('days').value));
    if (current !== revision) return;
    if (res.status === 401 || res.status === 403) {
      byId('login').hidden = false;
      byId('status').textContent = '请使用有效的管理员账号登录。';
      return;
    }
    if (!res.ok) throw Error();
    const data = await res.json();
    if (current !== revision || user.ticket !== session()?.ticket) return;
    draw(data);
    byId('report').hidden = false;
    byId('status').textContent = '按北京时间统计 · 更新于 ' + new Date().toLocaleTimeString('zh-CN',{timeZone:'Asia/Shanghai'});
  } catch {
    if (current === revision) byId('status').textContent = '读取失败，请检查网络后刷新数据。';
  }
}
byId('refresh').onclick = byId('days').onchange = refresh;
window.addEventListener('pageshow',refresh);
window.addEventListener('pagehide',hide);
window.addEventListener('storage',e=>{if(e.key==='allybaby.jifen.session.v1'||!e.key) refresh();});
document.addEventListener('visibilitychange',()=>document.hidden ? hide() : refresh());
setInterval(()=>{if (!byId('report').hidden && !session()) refresh();},1000);
