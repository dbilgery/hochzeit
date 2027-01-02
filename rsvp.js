(() => {
 'use strict';
 const $ = (selector, root=document) => root.querySelector(selector);
 const form = $('#rsvp'), fields = $('#fields'), party = $('#party');
 const review = $('#review'), draft = $('#draft'), feedback = $('#feedback');
 const guests = () => [...party.querySelectorAll('.guest')];
 const yes = () => form.elements.decision.value === 'yes';
 const attends = row => yes() && $('.part',row).selectedIndex !== 3;
 const dinner = row => attends(row) && $('.part',row).selectedIndex !== 1;
 const customMeal = row => {
   const select=$('.meal',row);
   return select.hasAttribute('data-menu-choice')?select.selectedOptions[0]?.hasAttribute('data-custom'):select.selectedIndex===4;
 };
 const value = (selector, root) => $(selector,root).value.trim();
 const setHidden = (node,hidden) => {
   node.hidden = hidden;
   node.querySelectorAll('input,select').forEach(el => {el.disabled=hidden});
 };

 // Only use the designated recipient. Never trust an arbitrary link parameter.
 // The number travels in the invitation fragment, not in requests to GitHub.
 const fingerprint = 'd66a2a241293b13bc52ff0e62ecf2ea51459a0e4f10661839b9d54e50fa3d0f9';
 let recipient = '';
 const {names,extra,phone,single}=window.invitation;
 const invited=names.length>0;
 async function resolveRecipient() {
   const candidate=phone;
   if(!candidate)return;
   if (/^[1-9][0-9]{6,14}$/.test(candidate) && window.crypto?.subtle) {
     const binary = await crypto.subtle.digest('SHA-256',new TextEncoder().encode(candidate));
     const actual = [...new Uint8Array(binary)].map(n=>n.toString(16).padStart(2,'0')).join('');
     if (actual === fingerprint) {
       recipient = candidate;

       $('#recipient').textContent='In WhatsApp öffnet sich unser Chat (… '+candidate.slice(-4)+'). Bitte dort den Empfänger prüfen und auf „Senden“ tippen.';
       return;
     }
   }
   $('#recipient').textContent='Der Direktlink konnte nicht bestätigt werden. Wählt in WhatsApp selbst den Chat mit Sophie oder Dominik und tippt auf „Senden“.';
 }
 resolveRecipient().catch(()=>{recipient=''});

 const prompt=$('#prompt');
 const next=$('#next');
 const prev=$('.backstep',form);
 const decision=$('.decision');
 const personal=$('.personal',form);
 const nextPage=()=>page===0&&meals()?1:page<2&&personal?2:null;
 let page=0;
 const meals=()=>guests().some(dinner);
 function focusStep(node){
   node.focus({preventScroll:true});
   $('.response').scrollIntoView({block:'start'});
 }
 function showPage(n){
   page=n;
   fields.hidden=false;
   decision.hidden=page!==0;
   party.hidden=page===2;
   const menuNote=$('#menu-choice-note');
   if(menuNote)menuNote.hidden=page!==1;
   if(personal)personal.hidden=page!==2;
   $('#add').hidden=page!==0||invited;
   prev.hidden=page===0;
   const step=$('#step');
   const withMeal=meals();
   const count=1+Number(withMeal)+Number(!!personal);
   step.hidden=count===1;
   step.textContent='Schritt '+(page===2&&!withMeal?2:page+1)+' von '+count;
   prompt.hidden=false;
   prompt.textContent=[
    single?'Deine Antwort':'Wer ist dabei?',
    single?'Was dürfen wir dir servieren?':'Was dürfen wir euch servieren?',
    single?'Deine persönlichen Zeilen':'Eure persönlichen Zeilen'
   ][page];
   if(!yes() && !page)prompt.textContent=single?'Deine Absage':'Wer sagt ab?';
   if(page===0 && single && yes())prompt.textContent='Wann bist du dabei?';
   next.textContent=nextPage()===null?'Antwort prüfen':'Weiter';
   refresh();
 }
 prev.onclick=()=>{showPage(page===2&&meals()?1:0);focusStep(prompt)};
 if(single){
   $('.decision legend').textContent='Deine Antwort';
   $('#recipient').textContent='Wähle in WhatsApp den Chat mit Sophie oder Dominik und tippe dort auf „Senden“.';
   $('#review h3').textContent='Dein Antwortbrief';
   $('.privacy').textContent='Diese Seite speichert deine Antwort nicht. In WhatsApp musst du die Nachricht noch senden.';
 }
 

 function refresh(){
   const list=guests();
   list.forEach((row,i)=>{
     const optional=invited&&i>=names.length;
     row.hidden=(page===1&&!dinner(row))||(optional&&!yes());
     if(optional && !row.dataset.optional){
       row.dataset.optional="true";
       $('.part option:last-child',row).textContent='Keine Begleitung';
       row.insertBefore($('.attending',row),$('.fullname',row).parentElement);
     }
     $('legend',row).textContent=page===1?value('.fullname',row):optional?'Begleitung '+(i-names.length+1):single?'Name':'Person '+String(i+1).padStart(2,'0');
     $('.fullname',row).parentElement.hidden=page!==0||(optional&&!attends(row));
     $('.fullname',row).required=!optional||attends(row);
     $('.fullname',row).placeholder=optional&&!attends(row)?'Nicht benötigt':'Vor- und Nachname';
     $('.remove',row).hidden=invited||list.length===1||page!==0;
     $('.remove',row).setAttribute('aria-label','Person '+(i+1)+' entfernen');
     $('.attending',row).hidden=!yes()||page!==0;
     const custom=dinner(row) && customMeal(row);
     setHidden($('.catering',row),page!==1||!dinner(row));
     setHidden($('.other',row),page!==1||!custom);
     $('.other input',row).required=custom;
     $('.meal',row).required=page===1&&dinner(row)&&$('.meal',row).hasAttribute('data-menu-choice');
     $('.part',row).setCustomValidity('');
   });
   if(personal)setHidden($('#songLabel'),!list.some(dinner));
 }
 function addPerson(){
   const row = $('#person').content.firstElementChild.cloneNode(true);
   $('.remove',row).onclick=()=>{
     row.remove();
     showPage(page);
     $('#add').focus();
   };
   party.appendChild(row);
   refresh();
   return row;
 }
 form.onchange=event=>{
   if(!event.target.matches('input[type=radio],select')) return;
   if(!party.childElementCount){
     if(invited){
       names.forEach(name=>{$('.fullname',addPerson()).value=name});
       for(let i=0;i<extra;i++)$('.part',addPerson()).selectedIndex=3;
     }else addPerson();
   }
   showPage(page);
 };
 $('#add').onclick=()=>{const row=addPerson();showPage(page);$('.fullname',row).focus()};
 form.oninput=event=>event.target.setCustomValidity('');
 function compose(){
   const rows=guests().filter((row,i)=>!invited||i<names.length||attends(row)), coming=rows.filter(attends);
   const lines=['Liebe Sophie, lieber Dominik,',''];
   if(coming.length){
     if(coming.length<rows.length)lines.push('hier ist unsere Rückmeldung für den 24. Juli 2027.');
     else lines.push(coming.length===1?'ich bin am 24. Juli 2027 gerne dabei!':'wir sind am 24. Juli 2027 gerne dabei!');
     lines.push('', 'Zusage · '+coming.length+(coming.length===1?' Person':' Personen'));
     for(const row of coming){
       lines.push('',value('.fullname',row)+' – '+value('.part',row));
       if(dinner(row)){
         const meal = customMeal(row)?value('.other input',row):value('.meal',row);
         if(meal) lines.push('Essen: '+meal);
         const allergies=value('.allergies',row);
         if(allergies) lines.push('Allergien / Unverträglichkeiten: '+allergies);
       }
     }
   } else {
     lines.push(rows.filter(row=>value('.fullname',row)).length===1?'ich kann am 24. Juli 2027 leider nicht dabei sein.':'wir können am 24. Juli 2027 leider nicht dabei sein.');
   }
   const absent=rows.filter(row=>!attends(row)&&value('.fullname',row));
   if(absent.length) lines.push('', 'Absage: '+absent.map(row=>value('.fullname',row)).join(', '));
   if(personal && rows.some(dinner) && value('#song')) lines.push('','Musikwunsch: '+value('#song'));
   if(personal && value('#greeting')) lines.push('',value('#greeting'));
   lines.push('', 'Liebe Grüße', rows.map(row=>value('.fullname',row).split(' ')[0]).filter(Boolean).join(' & '));
   return lines.join('\n');
 }
 form.onsubmit=event=>{
   event.preventDefault();
   if(!form.elements.decision.value){form.reportValidity();return}
   const blank=Array.from(form.querySelectorAll('input[type=text][required]:enabled')).find(input=>!input.value.trim()&&input.getClientRects().length);
   if(blank){
     blank.setCustomValidity('Bitte dieses Feld ausfüllen.');
     blank.reportValidity();return;
   }
   if(yes()&&!guests().some(attends)){
     const part=$('.part',party);
     part.setCustomValidity('Bitte wählt oben „Leider nein“, wenn niemand teilnimmt.');
     part.reportValidity();return;
   }
   if(page===1){
     const choice=guests().filter(dinner).map(row=>$('.meal',row)).find(select=>select.required&&!select.value);
     if(choice){choice.reportValidity();return}
   }
   const target=nextPage();
   if(target!==null){
     showPage(target);
     focusStep(prompt);return;
   }
   draft.textContent=compose();
   feedback.textContent='';
   form.hidden=true;review.hidden=false;
   $('#paper').hidden=false;$('#delivery').hidden=true;
   focusStep($('#review h3'));
 };
 $('.change',review).onclick=()=>{
   review.hidden=true;form.hidden=false;
   showPage(0);focusStep(prompt);
 };
 $('#seal').onclick=()=>{
   $('#paper').hidden=true;$('#delivery').hidden=false;
   $('#review h3').textContent='Für Sophie & Dominik';
   focusStep($('#review h3'));
 };
 $('#unseal').onclick=()=>{
   $('#delivery').hidden=true;$('#paper').hidden=false;
   $('#review h3').textContent=single?'Dein Antwortbrief':'Unser Antwortbrief';
   focusStep($('#review h3'));
 };
 $('#whatsapp').onclick=()=>{
   const url='https://wa.me/'+recipient+'?text='+encodeURIComponent(draft.textContent);
   const link=document.createElement('a');
   link.href=url;link.target='_blank';link.rel='noopener noreferrer';
   link.click();
   feedback.textContent='Falls WhatsApp nicht öffnet oder Text fehlt, bitte die Nachricht kopieren und im Chat einfügen.';
 };
 $('#copy').onclick=async()=>{
   try {
     await navigator.clipboard.writeText(draft.textContent);
     feedback.textContent='Text kopiert. Jetzt im Chat einfügen und senden.';
   } catch {
     $('#unseal').click();
     const range=document.createRange();
     range.selectNodeContents(draft);
     const selection=window.getSelection();
     selection.removeAllRanges();selection.addRange(range);
     $('#review h3').textContent='Markierten Text kopieren';
   }
 };
 if(navigator.share){
   $('#share').hidden=false;
   $('#share').onclick=async()=>{
     try{await navigator.share({text:draft.textContent})}
     catch(error){if(error.name!=='AbortError')feedback.textContent='Bitte „Text kopieren“ auswählen.'}
   };
 }
})();
