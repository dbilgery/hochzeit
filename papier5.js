(()=>{
 // Warm the first album print after the invitation has loaded.
 if(!navigator.connection?.saveData){
   window.addEventListener('load',()=>{
     const preview=new Image();
     preview.fetchPriority='low';
     preview.src='momente.webp';
   },{once:true});
 }
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 for(const signature of document.querySelectorAll('.autograph')){
   const ink=document.createElement('span');
   ink.setAttribute('aria-hidden','true');
   const name=signature.textContent;
   signature.setAttribute('aria-label',name);
   signature.setAttribute('role','img');
   let n=0;
   for(const letter of name){
     if(letter===' '){ink.append(' ');continue}
     const glyph=document.createElement('span');
     glyph.className='ink-letter';
     glyph.style.setProperty('--n',n++);
     glyph.textContent=letter;
     ink.append(glyph);
   }
   signature.replaceChildren(ink);
 }

 // End of 2 March in Germany. Keep late replies possible via the original chat.
 const due=Date.parse('2027-03-03T00:00:00+01:00');
 const deadline=document.querySelector('.reply-deadline');
 const original=deadline.innerHTML;
 let rollover;
 function syncDeadline(){
   clearTimeout(rollover);
   const remaining=due-Date.now();
   const late=remaining<=0;
   if(!late)rollover=setTimeout(syncDeadline,Math.min(remaining,86400000));
   deadline.classList.toggle('late-note',late);
   if(late)deadline.textContent=window.invitation?.single?
    'Die Rückmeldefrist ist vorbei. Bitte melde dich bei Änderungen direkt bei uns.':
    'Die Rückmeldefrist ist vorbei. Bitte meldet euch bei Änderungen direkt bei uns.';
   else if(!deadline.querySelector('time'))deadline.innerHTML=original;
 }
 syncDeadline();
 addEventListener('pageshow',syncDeadline);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)syncDeadline()});

 // Measure only at open and close. A gallery always returns to its original opener.
 for(const dialog of document.querySelectorAll('#viewer,#tour-view')){
   const album=dialog.id==='viewer';
   const image=dialog.querySelector(album?'.zoomPhoto':'.photo-stage img');
   const button=dialog.querySelector(album?'.dismiss':'.photo-close');
   let source,closing=false,flight;
   function light(){
     if(album){
       const style=getComputedStyle(image);
       dialog.style.setProperty('--ambient',style.backgroundImage);
       dialog.style.setProperty('--focus',style.backgroundPosition);
       dialog.style.setProperty('--crop',style.backgroundSize);
     }else if(image.src){
       dialog.style.setProperty('--ambient','url("'+image.src+'")');
     }
   }
   function travel(back){
     if(reduced.matches||!source||!image.animate)return;
     const a=source.getBoundingClientRect(),b=image.getBoundingClientRect();
     if(!a.width||!b.width||a.bottom<0||a.top>innerHeight)return;
     const dx=a.left+a.width/2-b.left-b.width/2,dy=a.top+a.height/2-b.top-b.height/2;
     const small={translate:dx+'px '+dy+'px',scale:String(Math.min(a.width/b.width,a.height/b.height)),opacity:.4};
     const full={translate:'0px 0px',scale:'1',opacity:1};
     return image.animate(back?[full,small]:[small,full],{
       duration:back?290:460,easing:back?'cubic-bezier(.45,0,.7,.54)':'cubic-bezier(.18,.76,.22,1)'
     });
   }
   function enter(){
     if(!dialog.open||closing||dialog.dataset.present)return;
     light();
     dialog.dataset.present='yes';
     flight=travel(false);
   }
   new MutationObserver(()=>{
     if(!dialog.open){
       delete dialog.dataset.present;
       flight?.cancel();closing=false;return;
     }
     light();
     if(dialog.dataset.present||closing)return;
     if(album||image.complete)enter();
     else image.onload=enter;
   }).observe(dialog,{attributes:true,subtree:true,attributeFilter:['open','src','data-index']});
   document.addEventListener('click',event=>{
     const target=event.target.closest(album?'#album':'.photo-open');
     if(target&&!dialog.open)source=album?target:target.closest('figure').querySelector('img');
   },true);
   dialog.addEventListener('click',event=>{
     if(!button.contains(event.target)&&!(album&&event.target===dialog))return;
     if(reduced.matches||dialog.classList.contains('large'))return;
     event.stopImmediatePropagation();
     if(closing)return;
     flight?.cancel();
     closing=true;
     flight=travel(true);
     if(flight)dialog.animate([{opacity:1},{opacity:0}],{duration:290,easing:'ease-in',fill:'none'});
     if(!flight){dialog.close();return}
     flight.onfinish=()=>{if(dialog.open)dialog.close()};
   },true);
 }
})();
