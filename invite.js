(() => {
 'use strict';
 const params=new URLSearchParams(location.hash.slice(1));
 const tidy=text=>text.replace(/[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/g,'').trim().replace(/\s+/g,' ');
 function address(names,custom,extra){
   if(custom)return custom;
   const first=names.map(n=>n.split(' ')[0]);
   const text=first.join(' & ');
   if(!first.length)return 'euch';
   if(extra) return first.length===1 && extra===1 && text.length<=18 ? text+' & Begleitung':'euch';
   return text.length<=32 && names.length<=3 ? text:'euch';
 }
 const maker=document.querySelector('.maker');
 if(!maker){
   // Keep the invitation on this history entry when navigating to #antwort etc.
   const initial=params.has('gast')||params.has('einladung');
   const data=initial?location.hash.slice(1):history.state?.wedding||'';
   const info=new URLSearchParams(data);
   const names=info.getAll('gast').slice(0,20).map(n=>tidy(n).slice(0,80)).filter(Boolean);
   const extra=names.length?Math.min(3,Math.max(0,parseInt(info.get('plus'),10)||0)):0;
   const label=address(names,tidy(info.get('an')||'').slice(0,36),extra);
   window.invitation={names,extra,phone:info.get('einladung'),single:names.length+extra===1};
   function keep(){
     const next=new URLSearchParams(location.hash.slice(1));
     if((next.has('gast')||next.has('einladung')) && location.hash.slice(1)!==data){
       location.reload();return;
     }
     if(data)history.replaceState({...history.state,wedding:data},'');
   }
   keep();addEventListener('hashchange',keep);
   if(!names.length)return;
   const front=document.querySelector('.front');
   front.querySelector('small').textContent='Für '+label;
   front.querySelector('small').classList.add('dedication');
   front.dataset.label='Einladung für '+label+' öffnen';
   front.setAttribute('aria-label',front.dataset.label);
   if(label.length>20)front.querySelector('small').classList.add('long');
   const letter=document.querySelector('.letter');
   letter.classList.add('addressed');
   letter.querySelector('small').textContent=window.invitation.single?'Für dich':'Für euch';
   const title=letter.querySelector('h1');
   title.textContent=label==='euch'?'Ihr Lieben,':'Hallo '+label+',';
   if(title.textContent.length>17)title.classList.add('long');
   const [first,second]=letter.querySelectorAll('p');
   const solo=window.invitation.single;
   first.textContent=solo?'wenn wir an unsere Hochzeit denken, sehen wir dich schon mit uns an der langen Tafel sitzen. Wie schön, wenn du dabei bist!':'wenn wir an unsere Hochzeit denken, sehen wir euch schon mit uns an der langen Tafel sitzen. Wie schön, wenn ihr dabei seid!';
   second.textContent='Am 24. Juli 2027 sagen wir in Kemnat Ja und feiern danach im MILO.';
   document.querySelector('#antwort h2').textContent=solo?'Bist du dabei?':'Seid ihr dabei?';
   document.querySelector('#antwort .note').textContent=solo?'Wir freuen uns auf deine Antwort.':'Eine Antwort pro Einladung genügt. Ihr könnt für jede Person einzeln angeben, wann sie dabei ist.';
   return;
 }
 const get=id=>document.getElementById(id);
 const form=maker.querySelector('form');
 const phone=params.get('einladung')||'';
 const direct=/^[1-9]\d{6,14}$/.test(phone);
 get('destination').textContent=direct?'WhatsApp-Direktlink · Rufnummer endet auf '+phone.slice(-4):'Ohne Direktlink wählen Gäste den WhatsApp-Chat selbst.';
 const read=()=>get('names').value.split(/\r?\n/).map(tidy).filter(Boolean);
 function update(){
   get('result').hidden=true;
   const names=read();
   get('names').setCustomValidity(!names.length?'Bitte mindestens einen Namen eintragen.':names.length>20||names.some(n=>n.length>80)?'Bis zu 20 Gäste mit je 80 Zeichen pro Link.':'');
   get('greet').textContent='Für '+address(names,tidy(get('salutation').value),Number(get('extra').value));
 }
 form.oninput=update;
 form.onchange=update;
 form.onsubmit=e=>{
   e.preventDefault();update();
   if(!form.reportValidity())return;
   const url=new URL('./?v=13.3',location.href);
   const frag=new URLSearchParams();
   if(direct)frag.set('einladung',phone);
   for(const name of read())frag.append('gast',name);
   if(tidy(get('salutation').value))frag.set('an',tidy(get('salutation').value));
   if(Number(get('extra').value))frag.set('plus',get('extra').value);
   url.hash=frag.toString();
   get('preview').href=url.href;
   get('url').value=url.href;
   get('result').hidden=false;
   get('status').textContent='';
   get('preview').focus({preventScroll:true});
   get('result').scrollIntoView({block:'nearest'});
 };
 get('copyLink').onclick=async()=>{
   try{await navigator.clipboard.writeText(get('url').value);get('status').textContent='Link kopiert.'}
   catch{get('url').select();get('status').textContent='Bitte den markierten Link kopieren.'}
 };
 if(navigator.share){
   get('shareLink').hidden=false;
   get('shareLink').onclick=async()=>{
    try{await navigator.share({title:'Sophie & Dominik · 24. Juli 2027',url:get('url').value})}
    catch(e){if(e.name!=='AbortError')get('status').textContent='Bitte den Link kopieren.'}
   };
 }
 get('reset').onclick=()=>{form.reset();update();get('url').value='';get('preview').removeAttribute('href');get('names').focus()};
 update();
})();
