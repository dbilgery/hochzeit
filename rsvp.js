(() => {
 'use strict';
 const $ = (selector, root=document) => root.querySelector(selector);
 const form = $('#rsvp'), fields = $('#fields'), party = $('#party');
 const review = $('#review'), draft = $('#draft'), feedback = $('#feedback');
 const guests = () => [...party.querySelectorAll('.guest')];
 const yes = () => form.elements.decision.value === 'yes';
 const attends = row => yes() && $('.part',row).selectedIndex !== 3;
 const dinner = row => attends(row) && $('.part',row).selectedIndex !== 1;
 const value = (selector, root) => $(selector,root).value.trim();
 const setHidden = (node,hidden) => {
   node.hidden = hidden;
   node.querySelectorAll('input,select').forEach(el => {el.disabled=hidden});
 };

 // Only use the designated recipient. Never trust an arbitrary link parameter.
 // The number travels in the invitation fragment, not in requests to GitHub.
 const fingerprint = 'd66a2a241293b13bc52ff0e62ecf2ea51459a0e4f10661839b9d54e50fa3d0f9';
 let recipient = '';
 const storageKey = 'sd-invitation-20270724';
 async function resolveRecipient() {
   const hash = location.hash.slice(1);
   const fromLink = hash.startsWith('einladung=');
   let candidate = fromLink ? hash.slice(10) : '';
   try {
     if (!fromLink) candidate = sessionStorage.getItem(storageKey) || '';
     else sessionStorage.removeItem(storageKey);
   } catch {}
   if (!candidate && !fromLink) return;
   if (/^[1-9][0-9]{6,14}$/.test(candidate) && window.crypto?.subtle) {
     const binary = await crypto.subtle.digest('SHA-256',new TextEncoder().encode(candidate));
     const actual = [...new Uint8Array(binary)].map(n=>n.toString(16).padStart(2,'0')).join('');
     if (actual === fingerprint) {
       recipient = candidate;
       try {sessionStorage.setItem(storageKey,candidate)} catch {}
       $('#recipient').textContent='WhatsApp öffnet den vorbereiteten Chat mit uns (… '+candidate.slice(-4)+'). Bitte prüft den Empfänger und tippt dort auf „Senden“.';
       return;
     }
   }
   $('#recipient').textContent='Der Direktlink konnte nicht bestätigt werden. Wählt in WhatsApp selbst den Chat mit Sophie oder Dominik und tippt auf „Senden“.';
 }
 resolveRecipient().catch(()=>{recipient=''});

 function refresh(){
   const list=guests();
   list.forEach((row,i)=>{
     $('legend span',row).textContent=String(i+1).padStart(2,'0');
     $('.remove',row).hidden=list.length===1;
     $('.remove',row).setAttribute('aria-label','Person '+(i+1)+' entfernen');
     setHidden($('.attending',row),!yes());
     const custom=dinner(row) && $('.meal',row).selectedIndex===4;
     setHidden($('.catering',row),!dinner(row));
     setHidden($('.other',row),!custom);
     $('.other input',row).required=custom;
     $('.part',row).setCustomValidity('');
   });
   setHidden($('#songLabel'),!list.some(dinner));
 }
 function addPerson(){
   const row = $('#person').content.firstElementChild.cloneNode(true);
   $('.remove',row).onclick=()=>{
     row.remove();
     refresh();
     $('#add').focus();
   };
   party.appendChild(row);
   refresh();
   return row;
 }
 form.onchange=event=>{
   if(!event.target.matches('input[type=radio],select')) return;
   fields.hidden=false;
   if (!party.childElementCount) addPerson();
   refresh();
 };
 $('#add').onclick=()=>$('.fullname',addPerson()).focus();
 form.oninput=event=>event.target.setCustomValidity('');
 function compose(){
   const rows=guests(), coming=rows.filter(attends);
   const lines=['Liebe Sophie, lieber Dominik,',''];
   if(coming.length){
     lines.push(coming.length===1?'ich bin am 24. Juli 2027 gerne dabei!':'wir sind am 24. Juli 2027 gerne dabei!');
     lines.push('', 'Zusage · '+coming.length+(coming.length===1?' Person':' Personen'));
     for(const row of coming){
       lines.push('',value('.fullname',row)+' – '+value('.part',row));
       if(dinner(row)){
         const meal = $('.meal',row).selectedIndex===4?value('.other input',row):value('.meal',row);
         if(meal) lines.push('Essen: '+meal);
         const allergies=value('.allergies',row);
         if(allergies) lines.push('Allergien / Unverträglichkeiten: '+allergies);
       }
     }
   } else {
     lines.push(rows.length===1?'ich kann am 24. Juli 2027 leider nicht dabei sein.':'wir können am 24. Juli 2027 leider nicht dabei sein.');
   }
   const absent=rows.filter(row=>!attends(row));
   if(absent.length) lines.push('', 'Absage: '+absent.map(row=>value('.fullname',row)).join(', '));
   if(rows.some(dinner) && value('#song')) lines.push('','Musikwunsch: '+value('#song'));
   if(value('#greeting')) lines.push('',value('#greeting'));
   return lines.join('\n');
 }
 form.onsubmit=event=>{
   event.preventDefault();
   const blank=Array.from(form.querySelectorAll('input[required]:enabled')).find(input=>!input.value.trim());
   if(blank){
     blank.setCustomValidity('Bitte füllt dieses Feld aus.');
     blank.reportValidity();return;
   }
   if(yes()&&!guests().some(attends)){
     const part=$('.part',party);
     part.setCustomValidity('Bitte wählt oben „Leider nein“, wenn niemand teilnimmt.');
     part.reportValidity();return;
   }
   draft.textContent=compose();
   feedback.textContent='';
   form.hidden=true;review.hidden=false;
   $('#review h3').focus({preventScroll:true});
   review.scrollIntoView({block:'start'});
 };
 $('.change',review).onclick=()=>{
   review.hidden=true;form.hidden=false;
   $('input:checked',form).focus({preventScroll:true});
   form.scrollIntoView({block:'start'});
 };
 $('#whatsapp').onclick=()=>{
   const url='https://wa.me/'+recipient+'?text='+encodeURIComponent(draft.textContent);
   const link=document.createElement('a');
   link.href=url;link.target='_blank';link.rel='noopener noreferrer';
   link.click();
   feedback.textContent='Falls WhatsApp nicht öffnet oder Text fehlt, kopiert die Nachricht und fügt sie im Chat ein.';
 };
 $('#copy').onclick=async()=>{
   try {
     await navigator.clipboard.writeText(draft.textContent);
     feedback.textContent='Kopiert. Ihr könnt die Nachricht jetzt in euren Chat einfügen.';
   } catch {
     const range=document.createRange();
     range.selectNodeContents(draft);
     const selection=window.getSelection();
     selection.removeAllRanges();selection.addRange(range);
     feedback.textContent='Kopiert den markierten Text über das Menü eures Geräts.';
   }
 };
 if(navigator.share){
   $('#share').hidden=false;
   $('#share').onclick=async()=>{
     try{await navigator.share({text:draft.textContent})}
     catch(error){if(error.name!=='AbortError')feedback.textContent='Bitte nutzt „Text kopieren“.'}
   };
 }
})();
