const profileButton=document.querySelector('#cabinet-profile'),profileFooter=profileButton.parentElement;
profileFooter.insertAdjacentHTML('beforeend','<div class="profile-menu" id="profile-menu" hidden><button type="button" data-profile-action="profile">Мой профиль</button><button type="button" data-profile-action="settings">Настройки</button></div>');
const profileMenu=document.querySelector('#profile-menu');
profileButton.setAttribute('aria-expanded','false');
profileButton.onclick=e=>{e.stopPropagation();const opened=profileButton.getAttribute('aria-expanded')==='true';profileButton.setAttribute('aria-expanded',String(!opened));profileMenu.hidden=opened};
profileMenu.onclick=e=>{const action=e.target.dataset.profileAction;if(!action)return;profileButton.setAttribute('aria-expanded','false');profileMenu.hidden=true;document.querySelector('#page-title').textContent=action==='profile'?'Личный кабинет':'Настройки'};
document.addEventListener('click',e=>{if(!profileFooter.contains(e.target)){profileButton.setAttribute('aria-expanded','false');profileMenu.hidden=true}});
