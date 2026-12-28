import './style.css'

const tg = window.Telegram?.WebApp
if (tg) {
  try {
    tg.ready()
    tg.expand()
    tg.setHeaderColor('#100d18')
    tg.setBackgroundColor('#100d18')
    tg.setBottomBarColor?.('#17111f')
    tg.disableVerticalSwipes?.()
  } catch (error) {
    console.warn('Telegram Mini App setup:', error)
  }
}

const state = { tab: 'discover', selected: new Set(), liked: new Set(), profile: { name: '', age: '', city: '', about: '', instagram: '', telegram: '', tiktok: '', todayStatus: '' } }
const goals = ['❤️ Отношения','🥂 Свидание','🔥 Без обязательств','🍸 Компания','💬 Общение','🤝 Друзья','🏡 Я здесь новенький','⚡ Свободен сегодня']
const todayStatuses = ['🚶 Просто погулять','🎬 Сходить в кино','☕ Выпить кофе','🍽️ Поужинать','🌆 Посмотреть город','🎶 Сходить на мероприятие','💬 Познакомиться и пообщаться','🏔️ Съездить куда-нибудь']
const people = [
 {name:'Sofia',age:25,city:'Zürich, Switzerland',distance:'18 km',about:'Люблю путешествия, уютные вечера и новые знакомства.',languages:'Украинский · Немецкий · Английский',interests:'✈️ Путешествия　☕ Кофе　🏔️ Горы',todayStatus:'🚶 Просто погулять'},
 {name:'Emma',age:27,city:'Baden, Switzerland',distance:'12 km',about:'Открытая, позитивная. Люблю природу, музыку и спонтанные поездки.',languages:'Немецкий · Английский · Французский',interests:'🎵 Музыка　🌿 Природа　🎨 Искусство',todayStatus:'🎬 Сходить в кино'},
 {name:'Maria',age:26,city:'Basel, Switzerland',distance:'55 km',about:'Ищу интересных людей, с которыми можно смеяться и открывать мир.',languages:'Испанский · Английский · Немецкий',interests:'🌍 Культура　🥾 Походы　🎬 Кино',todayStatus:'☕ Выпить кофе'}
]
let personIndex = 0
let matchVisible = false
let nightEnabled = false
let messages = [{from:'them',text:'Привет! Как прошёл твой день? 😊'}]
let draft = ''
let chatVibe = ''
let dailyHeartsLeft = 20
let superLikesBalance = 0
let superLikeShopOpen = false
let aiLoverOpen = false
let myReceivedHearts = 5
let partnerReceivedHearts = 10
let sharedChemistry = 15
const vibeOptions = [
 {id:'hit',emoji:'🎯',title:'Попал(а) в точку',hint:'Вот это мой вайб'},
 {id:'spark',emoji:'✨',title:'Интерес подогрет',hint:'Хочу узнать тебя ближе'},
 {id:'more',emoji:'💞',title:'Хочу продолжения',hint:'Кажется, между нами что-то есть'},
 {id:'slow',emoji:'🌿',title:'Давай без спешки',hint:'Мне интересно, но постепенно'},
 {id:'miss',emoji:'🫧',title:'Пока не поймал(а) волну',hint:'Можно ещё попробовать'}
]

const app = document.querySelector('#app')
const escapeHtml = (s='') => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
function toast(text) { if (tg?.showAlert) tg.showAlert(text); else window.alert(text) }

function normalizeSocialLink(platform, raw) {
 const value = (raw || '').trim()
 if (!value) return ''
 const candidate = /^https?:\/\//i.test(value) ? value : 'https://' + value.replace(/^@/, '')
 try {
  const url = new URL(candidate)
  const host = url.hostname.toLowerCase().replace(/^www\./,'')
  const allowed = {
   instagram: ['instagram.com'],
   telegram: ['t.me','telegram.me'],
   tiktok: ['tiktok.com']
  }[platform]
  if (!allowed.includes(host) || !url.pathname || url.pathname === '/') return null
  return url.href
 } catch { return null }
}
function renderSocialLinks(profile) {
 const items = [
  ['instagram','Instagram','◎'],
  ['telegram','Telegram','➤'],
  ['tiktok','TikTok','♪']
 ].map(([key,label,icon]) => {
  const url = profile[key] ? normalizeSocialLink(key,profile[key]) : ''
  return url ? `<a class="social-link" href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer"><span>${icon}</span>${label}<span class="social-open">↗</span></a>` : ''
 }).filter(Boolean)
 return items.length ? `<div class="social-preview-title">Ссылки в твоём профиле</div><div class="social-links">${items.join('')}</div>` : ''
}
function render() {
 const person = people[personIndex % people.length]
 app.innerHTML = `
 <header class="topbar"><div class="brand">LII</div><div class="brand-copy"><strong>LOVE IN IMMIGRATION</strong><small>YOUR WORLD. YOUR LOVE. YOUR PEOPLE.</small></div><span class="demo-tag">BETA</span></header>
 <main>
 <section class="screen ${state.tab==='discover'?'active':''}" id="discover">
 <div class="eyebrow">DISCOVER · PEOPLE AROUND YOU</div><h1>Люди рядом с тобой</h1>
 <article class="profile-card"><div class="portrait"><div class="portrait-glow">♡</div><span>Фото профиля появится после загрузки анкеты</span></div><div class="profile-info"><div class="name-row"><h2>${person.name}, ${person.age}</h2><span class="distance">${person.distance}</span></div><p class="city">⌖ ${person.city}</p>${person.todayStatus?`<div class="today-status"><span class="today-label">СЕГОДНЯ ХОЧЕТ</span><strong>${escapeHtml(person.todayStatus)}</strong></div>`:'<div class="today-status today-empty">Сегодня без конкретных планов</div>'}<p>${person.about}</p><p class="muted">${person.languages}</p><p class="interests">${person.interests}</p><div class="actions"><button class="btn btn-ghost" id="skip">Пропустить</button><button class="btn btn-primary" id="like">♡ Мне нравится</button></div></div></article>
 ${matchVisible?'<div class="match-box"><div class="match-heart">♥</div><h2>Это Match! ❤️</h2><p>Демо-взаимность с '+escapeHtml(person.name)+'. Пока это только прототип.</p><button class="btn btn-primary" id="open-chat">Открыть демо-чат</button></div>':''}
 <p class="footnote">Демонстрационные анкеты. Реальные пользователи пока не подключены.</p></section>
 <section class="screen ${state.tab==='wishes'?'active':''}" id="wishes"><div class="eyebrow">YOUR MOOD, YOUR CHOICE</div><h1>Чего хочется сегодня?</h1><p class="muted">Выбирай несколько вариантов. Ты можешь менять их когда угодно.</p><div class="goal-grid">${goals.map(g=>`<button class="goal ${state.selected.has(g)?'chosen':''}" data-goal="${escapeHtml(g)}">${g}<span>${state.selected.has(g)?'✓':'＋'}</span></button>`).join('')}</div><p class="selection-note">${state.selected.size?'Выбрано: '+[...state.selected].join(' · '):'Пока ничего не выбрано'}</p><p class="footnote">В рабочей версии временные статусы можно будет выключать в любой момент.</p></section>
 <section class="screen ${state.tab==='chat'?'active':''}" id="chat"><div class="chat-card chat-screen"><div class="chat-head"><button class="chat-back" aria-label="Назад">‹</button><div class="avatar">S</div><div class="chat-person"><strong>Sofia</strong><small><span class="online-dot"></span> Онлайн</small></div><span class="chat-head-actions">⋯</span></div><div class="chat-play-area"><div class="chat-conversation"><div class="messages">${messages.map((m,i)=>`<div class="bubble-wrap ${m.from==='me'?'outgoing':'incoming'}"><div class="bubble ${m.from==='me'?'mine':''}">${escapeHtml(m.text)}</div><small class="message-time">${m.from==='me'?'✓✓ ':''}${i===0?'00:41':'00:42'}</small></div>`).join('')}</div></div><aside class="love-rail"><div class="chemistry-ring"><div class="ring-heart">♡</div><strong>${sharedChemistry}</strong></div><div class="rail-track"><div class="rail-fill" style="height:${Math.min(100,sharedChemistry/1000*100)}%"></div></div><div class="rail-level">Искра<br><small>до 100</small></div><div class="rail-daily">❤️ ${dailyHeartsLeft}<small>сегодня</small></div><button class="rail-action" id="send-heart" aria-label="Лайк" ${dailyHeartsLeft<=0?'disabled':''}>♡</button><button class="rail-action super" id="send-super-heart" aria-label="Суперлайк">💎</button><small class="rail-note">Суперлайков: ${superLikesBalance}</small></aside></div>${superLikeShopOpen?'<div class="super-shop"><button class="shop-close" id="close-super-shop">✕</button><div class="vibe-kicker">💎 LII SUPERLIKES</div><h3>Особый знак внимания</h3><p>Суперлайки покупаются отдельно и не расходуют ежедневные бесплатные сердечки.</p><div class="shop-packs"><div class="shop-pack"><strong>5</strong><span>суперлайков</span></div><div class="shop-pack"><strong>15</strong><span>суперлайков</span></div><div class="shop-pack"><strong>30</strong><span>суперлайков</span></div></div><p class="meter-note">Покупка и платежи пока не подключены. Цены будут объявлены позже.</p></div>':''}<form id="message-form" class="composer chat-composer"><button type="button" class="composer-plus" aria-label="Дополнительно">＋</button><input id="message-input" autocomplete="off" placeholder="Написать сообщение…" value="${escapeHtml(draft)}"/><button type="submit" class="send">➤</button></form><div class="ai-section"><button class="ai-toggle" id="ai-toggle"><span>✦ LII AI LOVER</span><span class="ai-toggle-right">${aiLoverOpen?'⌃':'⌄'}</span></button>${aiLoverOpen?'<div class="ai-card"><p>Подскажет живой ответ, поможет поддержать разговор и добавить лёгкий флирт — в твоём стиле.</p><div class="chips"><button class="chip" data-suggestion="Слушай, у меня ощущение, что с тобой скучно не бывает 😄">Естественно</button><button class="chip" data-suggestion="Так, кажется, у тебя есть интересная история 😏">С флиртом</button><button class="chip" data-suggestion="Ахах, ладно, этот ответ я запомню 😂">С юмором</button></div></div>':''}</div><p class="footnote">Демонстрационный чат. Реальная отправка сообщений пока не подключена.</p></div></section>
 <section class="screen ${state.tab==='night'?'active':''}" id="night"><div class="night-hero">☾</div><div class="eyebrow">PRIVATE · VOLUNTARY · 18+</div><h1>LII NIGHT</h1><div class="panel"><span class="premium-tag">PREMIUM CONCEPT</span><p>Отдельный добровольный режим для совершеннолетних пользователей. Он скрыт от обычного поиска и доступен только участникам, которые сами его включили.</p><button class="btn ${nightEnabled?'btn-ghost':'btn-primary'} full" id="night-toggle">${nightEnabled?'Выключить демо-режим':'Включить демо-режим'}</button><p class="footnote">Подписка и проверка возраста пока не подключены.</p></div></section>
 <section class="screen ${state.tab==='profile'?'active':''}" id="profile"><div class="eyebrow">YOUR SPACE</div><h1>Создай свой профиль</h1><div class="panel"><div class="profile-avatar">＋</div><label>Имя<input id="p-name" placeholder="Как тебя зовут?" value="${escapeHtml(state.profile.name)}"></label><label>Возраст<input id="p-age" type="number" min="18" placeholder="18+" value="${escapeHtml(state.profile.age)}"></label><label>Город и страна<input id="p-city" placeholder="Например, Zürich, Switzerland" value="${escapeHtml(state.profile.city)}"></label><label>О себе<textarea id="p-about" rows="3" placeholder="Пара слов о себе…">${escapeHtml(state.profile.about)}</textarea></label><div class="today-editor"><div class="social-heading"><strong>Чего ты хочешь сегодня?</strong><small>Выбери один конкретный план. Он будет заметен в твоей анкете и поможет людям предложить встречу.</small></div><select id="p-today-status"><option value="">Пока без планов</option>${todayStatuses.map(v=>`<option value="${escapeHtml(v)}" ${state.profile.todayStatus===v?'selected':''}>${escapeHtml(v)}</option>`).join('')}</select><p class="footnote">Статус можно менять или отключать в любое время.</p></div><div class="social-heading"><strong>Твои социальные сети</strong><small>Добавь прямые ссылки — другие смогут открыть твои профили.</small></div><label>Instagram<input id="p-instagram" type="url" inputmode="url" placeholder="https://instagram.com/username" value="${escapeHtml(state.profile.instagram||'')}"></label><label>Telegram<input id="p-telegram" type="url" inputmode="url" placeholder="https://t.me/username" value="${escapeHtml(state.profile.telegram||'')}"></label><label>TikTok<input id="p-tiktok" type="url" inputmode="url" placeholder="https://www.tiktok.com/@username" value="${escapeHtml(state.profile.tiktok||'')}"></label><button class="btn btn-primary full" id="save-profile">Сохранить черновик</button><div id="social-preview" class="social-preview">${renderSocialLinks(state.profile)}</div><p class="footnote">Сейчас ссылки сохраняются только в этом сеансе. После подключения базы они будут частью твоей анкеты. Публикуй только те контакты, которыми готов делиться.</p></div></section>
 </main>
 <nav class="bottom-nav">${[['discover','⌕','Поиск'],['wishes','♡','Желания'],['chat','▤','Чат'],['night','☾','Night'],['profile','♙','Профиль']].map(([id,icon,label])=>`<button class="nav-item ${state.tab===id?'active':''}" data-tab="${id}"><span>${icon}</span><small>${label}</small></button>`).join('')}</nav>`
 bind()
}
function bind() {
 document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{state.tab=b.dataset.tab;render()})
 document.querySelectorAll('[data-goal]').forEach(b=>b.onclick=()=>{const g=b.dataset.goal;state.selected.has(g)?state.selected.delete(g):state.selected.add(g);render()})
 document.querySelector('#skip')?.addEventListener('click',()=>{personIndex=(personIndex+1)%people.length;matchVisible=false;render()})
 document.querySelector('#like')?.addEventListener('click',()=>{matchVisible=true;render()})
 document.querySelector('#open-chat')?.addEventListener('click',()=>{state.tab='chat';render()})
 document.querySelector('#night-toggle')?.addEventListener('click',()=>{nightEnabled=!nightEnabled;render()})
 document.querySelector('#send-heart')?.addEventListener('click',()=>{if(dailyHeartsLeft<=0)return;dailyHeartsLeft--;partnerReceivedHearts++;sharedChemistry++;render()})
 document.querySelector('#send-super-heart')?.addEventListener('click',()=>{superLikeShopOpen=true;render()})
 document.querySelector('#ai-toggle')?.addEventListener('click',()=>{aiLoverOpen=!aiLoverOpen;render()})
 document.querySelector('#close-super-shop')?.addEventListener('click',()=>{superLikeShopOpen=false;render()})
 document.querySelectorAll('[data-vibe]').forEach(b=>b.onclick=()=>{chatVibe=b.dataset.vibe;render()})
 document.querySelectorAll('[data-suggestion]').forEach(b=>b.onclick=()=>{draft=b.dataset.suggestion;render();document.querySelector('#message-input')?.focus()})
 document.querySelector('#message-input')?.addEventListener('input',e=>draft=e.target.value)
 document.querySelector('#message-form')?.addEventListener('submit',e=>{e.preventDefault();const input=document.querySelector('#message-input');if(input.value.trim()){messages.push({from:'me',text:input.value.trim()});draft='';render()}})
 ['name','age','city','about','instagram','telegram','tiktok'].forEach(key=>{const el=document.querySelector('#p-'+key);el?.addEventListener('input',e=>{state.profile[key]=e.target.value})})
 document.querySelector('#p-today-status')?.addEventListener('change',e=>{state.profile.todayStatus=e.target.value})
 document.querySelector('#save-profile')?.addEventListener('click',()=>{
  state.profile={name:document.querySelector('#p-name').value,age:document.querySelector('#p-age').value,city:document.querySelector('#p-city').value,about:document.querySelector('#p-about').value,instagram:document.querySelector('#p-instagram').value,telegram:document.querySelector('#p-telegram').value,tiktok:document.querySelector('#p-tiktok').value,todayStatus:document.querySelector('#p-today-status').value}
  if(state.profile.age && Number(state.profile.age)<18){toast('LII доступен только с 18 лет.');return}
  for (const key of ['instagram','telegram','tiktok']) if(state.profile[key] && normalizeSocialLink(key,state.profile[key])===null){toast('Проверь ссылку '+({instagram:'Instagram',telegram:'Telegram',tiktok:'TikTok'}[key])+'. Нужна прямая ссылка на профиль.');return}
  state.profile.instagram=normalizeSocialLink('instagram',state.profile.instagram)
  state.profile.telegram=normalizeSocialLink('telegram',state.profile.telegram)
  state.profile.tiktok=normalizeSocialLink('tiktok',state.profile.tiktok)
  const preview=document.querySelector('#social-preview');if(preview)preview.innerHTML=renderSocialLinks(state.profile)
  toast('Черновик профиля и ссылки сохранены в этом сеансе.')
 })
}
render()
