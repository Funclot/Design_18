import './styles/main.scss';
import {request} from './api/client';
import type {Stock,LoadState} from './types/item';

const root=document.querySelector<HTMLElement>('#content')!;
const storageKey='kontur-favorites';
function readSaved():string[]{try {const saved:unknown=JSON.parse(localStorage.getItem(storageKey)??'[]');return Array.isArray(saved)?saved.filter((x):x is string=>typeof x==='string'):[]}catch{return[]}}
const saved=new Set(readSaved());
let state:LoadState={kind:'loading'};
let query='';
const dollar=(n:number)=>new Intl.NumberFormat('ru-RU',{style:'currency',currency:'USD'}).format(n);
function escape(value:string){return value.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!))}
const last=(stock:Stock)=>stock.prices[stock.prices.length-1];
function toggle(stock:string){if(saved.has(stock))saved.delete(stock);else saved.add(stock);try{localStorage.setItem(storageKey,JSON.stringify([...saved]));return true}catch{return false}}
function card(s:Stock){const ticker=encodeURIComponent(s.symbol);return '<article class="card"><span class="badge">'+escape(s.sector)+'</span><h2>'+escape(s.symbol)+' · '+escape(s.name)+'</h2><p>'+dollar(last(s))+'</p><a class="button button--secondary" href="#stock/'+ticker+'">Подробнее<span class="sr"> о '+escape(s.name)+'</span></a></article>'}
function cards(stocks:Stock[]){return stocks.length?'<div class="grid">'+stocks.map(card).join('')+'</div>':'<p class="notice">Ничего не найдено.</p>'}
function chart(s:Stock){const min=Math.min(...s.prices)-1,max=Math.max(...s.prices)+1;const pts=s.prices.map((v,i)=>[40+i*320/(s.prices.length-1),140-(v-min)*110/(max-min)]);return '<figure class="chart"><svg viewBox="0 0 400 170" role="img" aria-label="Динамика за семь дней. От '+dollar(s.prices[0])+' до '+dollar(last(s))+'"><path class="chart__grid" d="M40 30V140H360 M40 85H360"/><polyline class="chart__line" points="'+pts.map(p=>p.join(',')).join(' ')+'"/><text x="40" y="160">День 1</text><text x="317" y="160">День 7</text></svg><figcaption>Динамика (7 учебных значений): '+s.prices.map(dollar).join(' · ')+'</figcaption></figure>'}
function loadView(){
 if(state.kind==='loading'){root.innerHTML='<h1>Акции</h1><p class="notice" role="status">Загрузка данных…</p>';return;}
 if(state.kind==='error'){root.innerHTML='<h1>Акции</h1><p class="notice" role="alert">Не удалось загрузить данные.</p><button class="button" type="button" id="retry">Повторить</button>';document.querySelector('#retry')?.addEventListener('click',load);return;}
}
function route(){
 const screen=location.hash.slice(1)||'home'; if(screen==='content'){root.focus();return;}document.title='Контур — '+(screen==='home'?'главная':screen==='saved'?'избранное':'акции');
 if(screen==='home'){root.innerHTML='<section class="hero"><p class="badge">Учебный проект</p><h1>Финансовый трекер</h1><p>Просматривайте акции и их динамику. Сохраняйте интересующие бумаги в избранное.</p><a class="button" href="#catalog">Открыть каталог</a></section>';return;}
 if(state.kind!=='success'){loadView();return;}
 const stocks=state.stocks;
 if(screen==='catalog'){
  root.innerHTML='<h1>Акции</h1><div class="filter"><label for="query">Поиск по названию или тикеру</label><input id="query" type="search" value="'+escape(query)+'" placeholder="Например, AAPL"></div><p id="count" role="status"></p><section id="items" aria-label="Найденные акции"></section>';
  const input=document.querySelector<HTMLInputElement>('#query')!,items=document.querySelector('#items')!,count=document.querySelector('#count')!;
  function update(){query=input.value;const term=query.trim().toLowerCase();const found=stocks.filter(s=>(s.symbol+' '+s.name).toLowerCase().includes(term));count.textContent='Найдено: '+found.length;items.innerHTML=cards(found)}
  input.addEventListener('input',update);update();return;
 }
 if(screen==='saved'){
  const selection=stocks.filter(s=>saved.has(s.symbol));root.innerHTML='<h1>Избранное</h1>'+(selection.length?cards(selection):'<p class="notice">Избранное пока пусто.</p><a class="button" href="#catalog">Выбрать акции</a>');return;
 }
 const stock=stocks.find(s=>'stock/'+encodeURIComponent(s.symbol)===screen);
 if(!stock){root.innerHTML='<h1>Страница не найдена</h1><a class="button" href="#catalog">К акциям</a>';return;}
 const favorite=saved.has(stock.symbol);
 root.innerHTML='<a href="#catalog">← Все акции</a><section class="hero"><span class="badge">'+escape(stock.sector)+'</span><h1>'+escape(stock.symbol)+' · '+escape(stock.name)+'</h1><p>'+escape(stock.description)+'</p><p><strong>'+dollar(last(stock))+'</strong></p><button type="button" class="button" id="star" aria-pressed="'+favorite+'">В избранном</button><p role="status" id="result">'+(favorite?'Акция сохранена.':'Акция не сохранена.')+'</p></section>'+chart(stock);
 document.querySelector('#star')?.addEventListener('click',event=>{const btn=event.currentTarget as HTMLButtonElement;const persisted=toggle(stock.symbol);btn.setAttribute('aria-pressed',String(saved.has(stock.symbol)));document.querySelector('#result')!.textContent=persisted?(saved.has(stock.symbol)?'Акция сохранена.':'Акция удалена из избранного.'):'Не удалось сохранить выбор между сеансами.';});
}
async function load(){state={kind:'loading'};route();try{state={kind:'success',stocks:await request<Stock[]>(import.meta.env.BASE_URL+'data/stocks.json')}}catch{state={kind:'error'}}route()}
window.addEventListener('hashchange',()=>{route();if(location.hash!=='#content')root.focus();window.scrollTo(0,0)});
void load();
