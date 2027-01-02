(()=>{
 'use strict';
 const get=id=>document.getElementById(id);
 const guide=get('heute'), clock=get('clock'), help=get('install-help'), trigger=get('install-app');
 const preview=new URLSearchParams(location.search).get('vorschau')==='tag';
 // The countdown ends at midnight in Kemnat, independently of the visitor's time zone.
 const start=Date.parse('2027-07-24T00:00:00+02:00');
 const sunday=Date.parse('2027-07-25T00:00:00+02:00');
 const berlin=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Berlin'});
 const standalone=matchMedia('(display-mode: standalone)');
 let installed=standalone.matches||navigator.standalone===true;
 let phase,refresh;
 const homeLinks=document.querySelectorAll('a[href="#start"]');
 const label=document.querySelector('.front .dedication')?.textContent.replace(/^Für /,'');
 const single=window.invitation?.single;
 const greetingText=label&&label!=='euch'?'Willkommen, '+label+'!':single?'Schön, dass du da bist!':'Schön, dass ihr da seid!';
 for(const link of guide.querySelectorAll('[data-route]')){
  link.href=document.querySelector(link.dataset.route).href;
  link.target='_blank';
  link.rel='noreferrer';
 }
 if(/Android/i.test(navigator.userAgent))get('apple-help').hidden=true;
 if(/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1))get('android-help').hidden=true;
 function syncInstall(){
  get('install-area').hidden=installed||phase==='after';
  get('saved-app').hidden=!installed||phase!=='before';
  trigger.hidden=installed||!installOffer;
 }
 addEventListener('appinstalled',()=>{installed=true;installOffer=null;syncInstall()});
 trigger.onclick=async()=>{
  const offer=installOffer;
  if(!offer){help.open=true;return}
  installOffer=null;
  trigger.hidden=true;
  try{
   await offer.prompt();
   if((await offer.userChoice).outcome!=='accepted')help.open=true;
  }catch{help.open=true}
 };
 function setPhase(next){
  const live=next==='day'||next==='night';
  const after=next==='after';
  const wasBefore=phase==='before';
  phase=next;
  guide.hidden=!live;
  document.body.classList.toggle('day-mode',live);
  homeLinks.forEach(link=>link.hash=live?'heute':'start');
  clock.hidden=next!=='before';
  get('today-link').hidden=!live;
  get('exit-preview').hidden=!preview;
  if(live){
   get('today-date').textContent=(preview?'Vorschau · ':'')+(next==='day'?'Samstag · 24. Juli 2027':'Sonntag · 25. Juli 2027');
   if(next==='night')get('today-title').textContent='Bis zum letzten Tanz!';
   get('welcome-guest').textContent=next==='night'?(single?'Komm gut nach Hause!':'Kommt gut nach Hause!'):greetingText;
   get('pocket-title').textContent=single?'Dein Begleiter für heute':'Euer Begleiter für heute';
   get('promise').textContent='Alle Wege, der Ablauf und die Heimfahrt auf einen Blick.';
   get('days').textContent=next==='day'?'Heute heiraten wir':'Unser Hochzeitswochenende';
  }else if(after){
   get('days').textContent='Samstag · 24. Juli 2027';
   get('unterwegs').hidden=true;
  }
  syncInstall();
  configureIntro();
  update();
  if(wasBefore&&live&&scrollY<innerHeight)guide.scrollIntoView({behavior:'instant'});
 }
 function tick(){
  clearTimeout(refresh);
  const now=preview?start:Date.now();
  const next=now<start?'before':now<sunday?'day':now<sunday+3*3600000?'night':'after';
  if(next!==phase)setPhase(next);
  if(next==='before'){
   const minutes=Math.ceil((start-now)/60000);
   const nums=[Math.floor(minutes/1440),Math.floor(minutes/60)%24,minutes%60];
   const units=['Tag','Stunde','Minute'];
   [...clock.children].forEach((item,i)=>{
    item.firstElementChild.textContent=String(nums[i]).padStart(2,'0');
    item.lastChild.textContent=units[i]+(nums[i]===1?'':i===0?'e':'n');
   });
   const days=(Date.UTC(2027,6,24)-Date.parse(berlin.format(now)))/86400000;
   get('days').textContent=days===1?'Morgen heiraten wir':'Noch '+days+' Tage';
  }
  if(!preview&&next!=='after')refresh=setTimeout(tick,60000-now%60000+40);
 }
 tick();
 addEventListener('pageshow',tick);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)tick()});
})();
