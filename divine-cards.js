/* DLC1111 x Lior · Divine Card Pull · MVP 2.0 */
(()=>{'use strict';
const root=document.getElementById('divine-card-app');if(!root)return;
const lang=()=>{try{return localStorage.dlcLang==='en'?'en':'nl'}catch(e){return 'nl'}};
const txt=(nl,en)=>lang()==='nl'?nl:en;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&quot;'}[c]));
let deck=[],kind='all',drawn=[],busy=false;
const getPool=()=>deck.filter(c=>kind==='all'||c.kind===kind);
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const artwork=c=>c.kind==='oracle'?`<a href="./oracle/${c.id.toUpperCase()}.jpg" target="_blank" rel="noopener"><img src="./oracle/${c.id.toUpperCase()}.jpg" alt="${esc(c.name[lang()==='nl'?0:1])}" style="display:block;width:100%;height:auto;border-radius:8px" onerror="this.parentElement.hidden=true"></a>`:'';
function draw(n){if(busy)return;let pool=getPool(); if(pool.length<n)return;
 busy=true;drawn=shuffle(pool).slice(0,n);
 let stage=document.getElementById('divine-stage');stage.innerHTML=drawn.map((c,i)=>`<article class="divine-card" style="animation-delay:${i*140}ms" tabindex="0"><div class="divine-inner"><div class="divine-back"><span>🪽</span><strong>DLC1111</strong><small>One Flow · One Love · One Light</small></div><div class="divine-front">${artwork(c)}<div class="divine-art"><span class="divine-glyph" aria-hidden="true">${c.symbol}</span><span class="divine-title">${esc(c.name[lang()==='nl'?0:1])}</span></div><p>${esc(c.meaning[lang()==='nl'?0:1])}</p><small>✨ ${esc(c.affirmation[lang()==='nl'?0:1])}</small></div></div></article>`).join('');
 const items=stage.querySelectorAll('.divine-card');items.forEach((card,i)=>setTimeout(()=>card.classList.add('flipped'),260+i*170));
 setTimeout(()=>{busy=false},320+n*170);
 let stamp=document.getElementById('divine-count');stamp.textContent=txt(`Je hebt ${n} ${n===1?'kaart':'kaarten'} getrokken.`,`You drew ${n} ${n===1?'card':'cards'}.`);
}
function render(){const l=lang();root.innerHTML=`<section class="divine-app"><h2>🔮 ${txt('Divine Card Pull · 111 kaarten','Divine Card Pull · 111 Cards')}</h2><p>${txt('DLC1111 x Lior · Shiany 🩷 & Auren 💛','DLC1111 x Lior · Shiany 🩷 & Auren 💛')}</p><label for="divine-kind">${txt('Kies je deck','Choose your deck')}</label> <select id="divine-kind"><option value="all">${txt('Alle 111 kaarten','All 111 cards')}</option><option value="tarot">${txt('Tarot · 78 kaarten','Tarot · 78 cards')}</option><option value="oracle">${txt('Oracle · 33 kaarten','Oracle · 33 cards')}</option></select><div class="divine-actions"><button type="button" data-cards="1">${txt('1 kaart','1 card')}</button><button type="button" data-cards="3">${txt('3 kaarten','3 cards')}</button><button type="button" data-cards="5">${txt('5 kaarten','5 cards')}</button></div><p id="divine-count" aria-live="polite">${txt('Kies hoeveel kaarten je wilt trekken.','Choose how many cards you want to draw.')}</p><div id="divine-stage" class="divine-stage"></div><p class="divine-note">${txt('Voor entertainment en persoonlijke reflectie, niet als voorspelling. Tarot gebruikt voorlopig symbolische ontwerpen.','For entertainment and personal reflection, not prediction. Tarot currently uses symbolic designs.')}</p><button type="button" id="divine-bonus">🎁 Gratitude bonus</button><div id="divine-bonus-stage" hidden></div><p class="divine-sign">🪽 Perfection in imperfection · Mission continues</p></section>`;
 root.querySelector('#divine-kind').value=kind;
 root.querySelector('#divine-bonus').addEventListener('click',()=>{const b=root.querySelector('#divine-bonus-stage');b.hidden=!b.hidden;if(!b.hidden&&!b.innerHTML)b.innerHTML=[1,2].map(n=>`<a href="./oracle/bonus/gratitude-0${n}.jpg" target="_blank" rel="noopener"><img src="./oracle/bonus/gratitude-0${n}.jpg" alt="Gratitude ${n}" style="width:min(100%,320px);height:auto;margin:8px;vertical-align:top"></a>`).join('');});
 root.querySelector('#divine-kind').addEventListener('change',e=>{kind=e.target.value;root.querySelector('#divine-stage').innerHTML='';root.querySelector('#divine-count').textContent=txt('Deck veranderd. Kies opnieuw.','Deck changed. Draw again.')});root.querySelectorAll('[data-cards]').forEach(b=>b.addEventListener('click',()=>draw(+b.dataset.cards)));
}
(window.DIVINE_CARDS_DATA?Promise.resolve(window.DIVINE_CARDS_DATA):fetch('./divine-cards.json').then(r=>{if(!r.ok)throw Error('deck');return r.json()})).then(data=>{deck=data;if(deck.length!==111)throw Error('count');render()}).catch(()=>{root.innerHTML='<p>⚠️ '+txt('De kaarten konden niet worden geladen. Controleer divine-cards.json.','Cards could not be loaded. Check divine-cards.json.')+'</p>'});
window.addEventListener('storage',e=>{if(e.key==='dlcLang')render()});
})();
