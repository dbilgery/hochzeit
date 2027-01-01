(() => {
 const spread=document.querySelector('#wir .spread'), album=spread.querySelector('#album');
 const prints=[...album.querySelectorAll('.print')], viewer=document.getElementById('viewer');
 const large=viewer.querySelector('.zoomPhoto'), caption=spread.querySelector('#caption');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const rail=spread.querySelector('.storyRail'), trace=rail.querySelector('path');
 trace.after(trace.cloneNode());
 const number=i=>String(i+1).padStart(2,'0');
 prints.forEach((print,i)=>{
   print.setAttribute('aria-hidden','true');
   const note=document.createElement('span');
   note.textContent=print.dataset.note;
   print.append(note);
   const dot=document.createElement('button');
   dot.type='button';
   dot.dataset.slide=i;
   dot.setAttribute('aria-label','Kapitel '+(i+1)+' · '+print.dataset.title);
   dot.textContent=number(i);
   rail.append(dot);
 });
 const controls=spread.querySelector('.controls').cloneNode(true);
 controls.querySelectorAll('button').forEach(button=>button.removeAttribute('aria-controls'));
 viewer.append(controls);
 let index=0, drag, suppress=false;
 function animate(node,frames,duration){
   if(reduced.matches||!node.animate)return;
   return node.animate(frames,{duration,easing:'cubic-bezier(.22,.74,.22,1)'});
 }
 function render(){
   const item=prints[index].dataset, label=number(index)+' / '+number(prints.length-1);
   prints.forEach((print,i)=>{
     print.classList.toggle('current',i===index);
     print.classList.toggle('under',i===(index+1)%prints.length);
     print.classList.toggle('base',i===(index+2)%prints.length);
     print.style.transform='';
   });
   caption.textContent=item.title;
   spread.querySelector('.memory').textContent=item.copy;
   spread.querySelector('#number').textContent='Kapitel '+label;
   spread.querySelector('.toDay').hidden=index!==prints.length-1;
   album.setAttribute('aria-label',item.alt+' · Foto vergrößern');
   for(const node of [spread,viewer]){
     node.style.setProperty('--remaining',1-index/(prints.length-1));
     node.querySelectorAll('[data-slide]').forEach((btn,i)=>{
       if(i===index)btn.setAttribute('aria-current','step');
       else btn.removeAttribute('aria-current');
     });
   }
   large.dataset.index=index;
   large.setAttribute('aria-label',item.alt);
   large.style.transform='';
   viewer.querySelector('.zoomTitle').textContent=number(index)+' / '+item.title;
   viewer.querySelector('.zoomMemory').textContent=item.copy;
 }
 function turn(direction,dx=0,destination=(index+direction+prints.length)%prints.length){
   if(destination===index)return;
   album.classList.add('handled');
   const old=prints[index], incoming=prints[destination];
   for(const node of [...prints,large,caption.parentElement])node.getAnimations().forEach(a=>a.cancel());
   const start=getComputedStyle(incoming).transform;
   index=destination;
   render();
   if(viewer.open){
     animate(large,[{opacity:.36,transform:'translateX('+direction*10+'%)'},{opacity:1,transform:'none'}],390);
   }else{
     const side=-direction;
     const lift='translateX('+side*76+'%) translateY(-8%) rotate('+side*13+'deg) rotateY('+side*26+'deg)';
     animate(old,[
       {transform:pose(dx),opacity:1,zIndex:6,easing:'cubic-bezier(.26,.65,.31,1)'},
       {transform:lift,opacity:1,zIndex:6,offset:.49},
       {transform:lift,opacity:1,zIndex:0,offset:.5},
       {transform:'translateX('+side*14+'%) rotate('+side*6+'deg) scale(.93)',opacity:.78,zIndex:0,offset:.85},
       {transform:'scale(.91)',opacity:0,zIndex:0}
     ],790);
     animate(incoming,[{transform:start==='none'?'scale(.93) rotate(5deg)':start},{transform:'rotate(-.8deg) scale(1.012)',offset:.75},{transform:'none'}],630);
     animate(caption.parentElement,[{opacity:.12,transform:'translateY(10px)'},{opacity:1,transform:'none'}],520);
   }
 }
 function pose(x){return 'translateX('+x+'px) rotate('+x/23+'deg) rotateY('+x/10+'deg)'}
 for(const container of [spread,viewer]){
   const controls=container.querySelector('.controls');
   controls.querySelectorAll(':scope > button').forEach((b,i)=>b.onclick=()=>turn(i?1:-1));
   controls.querySelectorAll('[data-slide]').forEach((b,i)=>b.onclick=()=>turn(Math.sign(i-index),0,i));
   container.onkeydown=e=>{
     if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
       e.preventDefault();turn(e.key==='ArrowRight'?1:-1);
       if(e.target.hasAttribute('data-slide'))controls.querySelector('[aria-current]').focus({preventScroll:true});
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
   const from=album.getBoundingClientRect();
   viewer.showModal();
   const to=large.getBoundingClientRect();
   const x=from.left+from.width/2-to.left-to.width/2,y=from.top+from.height/2-to.top-to.height/2;
   animate(large,[{transform:'translate('+x+'px,'+y+'px) scale('+from.width/to.width+') rotate(-3deg)'},{transform:'none'}],490);
 };
 viewer.querySelector('.dismiss').onclick=()=>viewer.close();
 viewer.onclick=e=>{if(e.target===viewer)viewer.close()};
 render();
})();
