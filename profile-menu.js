const profileButton=document.querySelector('#cabinet-profile'),profileFooter=profileButton.parentElement;
profileFooter.insertAdjacentHTML('beforeend','<div class="profile-menu" id="profile-menu" hidden><form id="email-login"><label for="login-email">Вход по email<input id="login-email" type="email" placeholder="you@example.com" required></label><button class="email-submit" type="submit">Продолжить</button><p class="email-note">Введите email, чтобы войти в личный кабинет.</p></form></div>');
const profileMenu=document.querySelector('#profile-menu'),loginForm=document.querySelector('#email-login'),loginEmail=document.querySelector('#login-email');
function closeProfileMenu(){profileButton.setAttribute('aria-expanded','false');profileMenu.hidden=true}
function showEmail(email){let info=profileButton.querySelector('.profile-email');if(!info){info=document.createElement('small');info.className='profile-email';profileButton.querySelector('span:last-child').append(info)}info.textContent=email}
const savedEmail=localStorage.getItem('reftrack-email');if(savedEmail)showEmail(savedEmail);
profileButton.setAttribute('aria-expanded','false');
profileButton.onclick=e=>{e.stopPropagation();const opened=profileButton.getAttribute('aria-expanded')==='true';profileButton.setAttribute('aria-expanded',String(!opened));profileMenu.hidden=opened};
loginForm.onsubmit=e=>{e.preventDefault();const email=loginEmail.value.trim();localStorage.setItem('reftrack-email',email);showEmail(email);closeProfileMenu()};
document.addEventListener('click',e=>{if(!profileFooter.contains(e.target))closeProfileMenu()});
