(()=>{if(document.querySelector('.safa-wa-float'))return;
const css=document.createElement('style');css.textContent=`
.safa-wa-float{position:fixed;right:6px;bottom:6px;width:50px;height:50px;border-radius:50%;background:#25d366;display:grid;place-items:center;box-shadow:0 8px 24px rgba(0,0,0,.28);z-index:90;text-decoration:none}
.safa-wa-float svg{width:32px;height:32px;fill:#fff}
.safa-wa-float:active{transform:scale(.96)}
body:has(#overlay.open,#cartDrawer.open,#modal.open) .safa-wa-float{display:none}
`;document.head.appendChild(css);
const a=document.createElement('a');a.className='safa-wa-float';a.href='https://wa.me/923041527064';a.target='_blank';a.rel='noreferrer';a.setAttribute('aria-label','WhatsApp Safa Studio');
a.innerHTML='<svg viewBox="0 0 32 32"><path d="M16 3C8.8 3 3 8.8 3 16c0 2.3.6 4.5 1.7 6.5L3 29l6.7-1.7c1.9 1 4 1.6 6.3 1.6 7.2 0 13-5.8 13-13S23.2 3 16 3Zm0 23.7c-2 0-3.9-.5-5.6-1.5l-.4-.2-4.2 1.1 1.1-4.1-.3-.4C5.6 20 5 18 5 16 5 9.9 9.9 5 16 5s11 4.9 11 11-4.9 10.7-11 10.7Zm6-8c-.3-.2-1.9-1-2.2-1.1-.3-.1-.5-.2-.7.2-.2.3-.8 1-.9 1.2-.2.2-.3.2-.6.1-.3-.2-1.4-.5-2.6-1.6-1-.9-1.6-1.9-1.8-2.2-.2-.3 0-.5.1-.6l.5-.6c.1-.2.2-.3.3-.5.1-.2 0-.4 0-.5l-1-2.4c-.3-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.5s1.1 2.9 1.2 3.1c.1.2 2.1 3.3 5.2 4.6.7.3 1.3.5 1.7.6.7.2 1.4.2 1.9.1.6-.1 1.9-.8 2.1-1.5.3-.8.3-1.4.2-1.5-.1-.2-.3-.3-.6-.4Z"/></svg>';
document.body.appendChild(a);})();
