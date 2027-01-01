(() => {
 const spread=document.querySelector('.spread'), album=document.querySelector('#album');
 const prints=[...album.querySelectorAll('.print')], viewer=document.querySelector('#viewer');
 const large=viewer.querySelector('.zoomPhoto'), caption=spread.querySelector('#caption');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const controls=spread.querySelector('.controls').cloneNode(true);
 controls.querySelectorAll('button').forEach(button=>button.removeAttribute('aria-controls'));
 viewer.append(controls);
 const heart='<svg viewBox="0 0 96 48" aria-hidden="true"><path pathLength="1" d="M1 34Q22 34 39 29C56 24 48 2 38 8S39 31 52 41C48 25 61 0 71 8S57 35 45 34Q61 31 95 26"/></svg>';
 prints.forEach(print=>{
   print.setAttribute('aria-hidden','true');
   const note=document.createElement('span');
   note.textContent=print.dataset.note;
   print.append(note);
   print.insertAdjacentHTML('beforeend',heart);
 });
 let index=0, drag, suppress=false;
 const animate=(node,frames,duration)=>{
   if(!reduced.matches && node.animate)node.animate(frames,{duration,easing:'cubic-bezier(.2,.72,.23,1)'});
 };
 function render(direction=0){
   const item=prints[index].dataset, number=String(index+1).padStart(2,'0');
   prints.forEach((print,i)=>{
     print.classList.toggle('current',i===index);
     print.classList.toggle('under',i===(index+1)%prints.length);
     print.style.transform='';
   });
   caption.textContent=item.title;
   spread.querySelector('.memory').textContent=item.copy;
   spread.querySelector('#number').textContent='Kapitel '+number+' / 0'+prints.length;
   spread.querySelector('.toDay').hidden=index!==prints.length-1;
   album.setAttribute('aria-label',item.alt+' · Foto vergrößern');
   for(const node of [spread,viewer])node.style.setProperty('--chapter',index);
   large.dataset.index=index;
   large.setAttribute('aria-label',item.alt);
   large.style.transform='';
   viewer.querySelector('.zoomTitle').textContent=number+' / '+item.title;
   if(!direction)return;
   if(viewer.open){
     animate(large,[{opacity:.35,transform:'translateX('+direction*12+'%)'},{opacity:1,transform:'none'}],410);
   }else{
     animate(prints[index],[{transform:'rotate(4deg) scale(.96)'},{transform:'none'}],560);
     animate(caption.parentElement,[{opacity:0,transform:'translateY(9px)'},{opacity:1,transform:'none'}],450);
   }
 }
 function turn(direction,dx=0){
   const old=prints[index];
   prints.forEach(print=>print.getAnimations().forEach(a=>a.cancel()));
   index=(index+direction+prints.length)%prints.length;
   render(direction);
   if(!viewer.open){
     const sign=-direction;
     animate(old,[
       {transform:pose(dx),opacity:1,zIndex:4},
       {transform:'translateX('+sign*67+'%) rotate('+sign*11+'deg) rotateY('+sign*28+'deg)',opacity:.95,zIndex:4,offset:.64},
       {transform:'translateX('+sign*91+'%) rotate('+sign*14+'deg) rotateY('+sign*55+'deg)',opacity:0,zIndex:4}
     ],510);
   }
 }
 function pose(x){return 'translateX('+x+'px) rotate('+x/23+'deg)'}
 for(const container of [spread,viewer]){
   container.querySelectorAll('.controls button').forEach((b,i)=>b.onclick=()=>turn(i?1:-1));
   container.onkeydown=e=>{
     if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
       e.preventDefault();turn(e.key==='ArrowRight'?1:-1);
     }
   };
 }
 for(const target of [album,large]){
   target.onpointerdown=e=>{
     if(!e.isPrimary||e.button!==0)return;
     suppress=false;
     target.setPointerCapture(e.pointerId);
     drag={id:e.pointerId,x:e.clientX,y:e.clientY,node:viewer.open?large:prints[index]};
   };
   target.onpointermove=e=>{
     if(drag?.id!==e.pointerId)return;
     const x=e.clientX-drag.x;
     if(!suppress && Math.abs(x)>8 && Math.abs(x)>Math.abs(e.clientY-drag.y))suppress=true;
     if(suppress&&!reduced.matches)drag.node.style.transform=pose(Math.min(180,Math.max(-180,x))*.65);
   };
   target.onpointerup=target.onpointercancel=target.onlostpointercapture=e=>{
     if(drag?.id!==e.pointerId)return;
     const x=e.clientX-drag.x,y=e.clientY-drag.y;
     const node=drag.node,previous=node.style.transform;
     drag=null;
     node.style.transform='';
     if(e.type==='pointerup' && Math.abs(x)>40 && Math.abs(x)>Math.abs(y)*1.3){
       suppress=true;turn(x<0?1:-1,Math.min(180,Math.max(-180,x))*.65);
     }else if(previous)animate(node,[{transform:previous},{transform:'none'}],260);
   };
 }
 album.onclick=e=>{
   if(suppress && e.detail)return;
   viewer.showModal();
   animate(large,[{opacity:0,transform:'scale(.93)'},{opacity:1,transform:'none'}],360);
 };
 viewer.querySelector('.dismiss').onclick=()=>viewer.close();
 viewer.onclick=e=>{if(e.target===viewer)viewer.close()};
 render();
})();
