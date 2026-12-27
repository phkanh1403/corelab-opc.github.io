import { backend } from '../lib/supabase.js';
import { plain } from '../lib/plain.js';
const root = document.getElementById('cl-public-board');
if (root) {
  const el = (id) => document.getElementById('cl-live-' + id);
  const fmt = new Intl.NumberFormat('vi-VN');
  const money = n => fmt.format(Number(n)) + ' ₫';
  const date = new Intl.DateTimeFormat('vi-VN', {dateStyle:'short',timeStyle:'short',timeZone:'Asia/Ho_Chi_Minh'});
  let period = 'month', recent = [], generation = 0, loaded = false;
  const esc = (tag, text, cls) => { const node = document.createElement(tag); node.textContent = text; if(cls) node.className=cls; return node; };
  function renderRecent() {
    const query = plain(el('search').value.trim());
    const rows = recent.filter(x => plain(x.name).includes(query));
    el('rows').replaceChildren(...rows.map(item => {
      const tr = document.createElement('tr'); tr.append(esc('td',item.name),esc('td',date.format(new Date(item.confirmed_at))),esc('td',money(item.amount))); return tr;
    }));
    el('empty').hidden = rows.length > 0;
    el('empty').textContent = query ? 'Không tìm thấy tên phù hợp.' : 'Chưa có khoản đóng góp nào được xác nhận.';
  }
  async function update() {
    const request = ++generation, selected = period;
    el('refresh').disabled = true;
    try {
      const {supabase} = await backend();
      const {data,error} = await supabase.rpc('corelab_public_board',{p_period:selected});
      if(request!==generation) return;
      if(error || !data || !Array.isArray(data.recent) || !Array.isArray(data.top)) throw error || Error('Invalid response');
      loaded = true; recent = data.recent;
      el('total').textContent = money(data.total); el('count').textContent = fmt.format(data.count);
      renderRecent();
      el('rank').replaceChildren(...data.top.map((item,i)=>{
        const li=document.createElement('li'); li.append(esc('span',String(i+1).padStart(2,'0'),'cl-rank-index'),esc('b',item.name),esc('strong',money(item.amount))); return li;
      }));
      const empty = document.getElementById('cl-rank-empty'); empty.hidden = !!data.top.length; empty.textContent='Chưa có khoản đóng góp trong khoảng thời gian này.';
      root.dataset.connected='true';
      el('status').textContent='Trực tiếp · '+new Date().toLocaleTimeString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'});
    } catch {
      if(request!==generation) return;
      root.dataset.connected='false';
      el('status').textContent=loaded?'Mất kết nối · dữ liệu gần nhất':'Chưa kết nối được sổ quỹ';
      if(!loaded){el('empty').textContent='Không tải được danh sách. Hãy bấm Làm mới.'; document.getElementById('cl-rank-empty').textContent='Chưa tải được xếp hạng.';}
    } finally { if(request===generation) el('refresh').disabled=false; }
  }
  root.querySelectorAll('[data-cl-period]').forEach(button=>button.addEventListener('click',()=>{
    period=button.dataset.clPeriod; root.querySelectorAll('[data-cl-period]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
    el('rank').replaceChildren(); const empty=document.getElementById('cl-rank-empty'); empty.hidden=false;empty.textContent='Đang tải xếp hạng…'; update();
  }));
  el('search').addEventListener('input',renderRecent);
  el('refresh').addEventListener('click',update);
  const full=el('full');
  const isPresenting=()=>document.fullscreenElement===root||root.classList.contains('cl-presenting');
  function syncPresentation(){
    const active=isPresenting();
    full.textContent=active?'Thoát toàn màn hình':'Toàn màn hình';
    full.setAttribute('aria-pressed',String(active));
    document.documentElement.classList.toggle('cl-presentation-open',active);
    if(active){
      el('search').value='';
      renderRecent();
      root.scrollTop=0;
    }
  }
  async function togglePresentation(){
    if(document.fullscreenElement===root){
      await document.exitFullscreen();
    } else if(root.classList.contains('cl-presenting')){
      root.classList.remove('cl-presenting');
    } else if(document.fullscreenEnabled&&root.requestFullscreen){
      try{await root.requestFullscreen();}
      catch{root.classList.add('cl-presenting');}
    } else {
      root.classList.add('cl-presenting');
    }
    syncPresentation();
  }
  full.setAttribute('aria-pressed','false');
  full.addEventListener('click',()=>togglePresentation().catch(syncPresentation));
  document.addEventListener('fullscreenchange',syncPresentation);
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&root.classList.contains('cl-presenting')){
      root.classList.remove('cl-presenting');syncPresentation();full.focus();
    }
  });
  update(); setInterval(()=>{if(!document.hidden)update()},15000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)update()});
}
