const T={
en:{dir:'ltr',lang:'العربية'},ar:{dir:'rtl',lang:'English'}};
let cur=localStorage.getItem('dx-lang')||'en';
function apply(l){cur=l;localStorage.setItem('dx-lang',l);document.documentElement.lang=l;document.documentElement.dir=T[l].dir;
document.querySelectorAll('[data-en]').forEach(e=>{e.textContent=e.dataset[l]});
document.querySelectorAll('[data-ph-en]').forEach(e=>{e.placeholder=e.dataset['ph'+(l==='ar'?'Ar':'En')]});
const b=document.getElementById('langBtn');if(b)b.textContent=T[l].lang;
document.title=l==='ar'?'DREXONYX | تصميم مواقع وبناء أنظمة أعمال في دبي':'DREXONYX | Website Design & Business Systems in Dubai';}
document.addEventListener('DOMContentLoaded',()=>{apply(cur);
document.getElementById('langBtn')?.addEventListener('click',()=>apply(cur==='en'?'ar':'en'));
document.getElementById('leadForm')?.addEventListener('submit',e=>{e.preventDefault();const f=new FormData(e.target);
const msg=cur==='ar'?`مرحبًا DREXONYX، أنا ${f.get('name')}. أحتاج: ${f.get('service')}. ${f.get('details')||''}`:`Hello DREXONYX, I am ${f.get('name')}. I need: ${f.get('service')}. ${f.get('details')||''}`;
window.open('https://wa.me/971521770988?text='+encodeURIComponent(msg),'_blank');});});
document.addEventListener('DOMContentLoaded',()=>{const els=document.querySelectorAll('section .card,section h2,.hero-visual,.trust-strip div');els.forEach(e=>e.classList.add('reveal'));const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:.12});els.forEach(e=>io.observe(e));});
