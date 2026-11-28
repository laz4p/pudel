(() => {
 'use strict';
 const $ = (s, root=document) => root.querySelector(s);
 const $$ = (s, root=document) => [...root.querySelectorAll(s)];
 const esc = (value='') => String(value).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const data=window.PUDEL_DATA;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const paths={left:'m14 6-6 6 6 6',right:'m10 6 6 6-6 6',expand:'M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5',play:'m9 5 11 7-11 7Z'};
 const icon=name=>`<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name]}"></path></svg>`;
 const idle=callback=>'requestIdleCallback' in window?requestIdleCallback(callback,{timeout:1200}):setTimeout(callback,150);
 document.body.classList.add('has-js');
 const header=$('.site-header');
 new ResizeObserver(()=>document.documentElement.style.setProperty('--header-height',`${Math.ceil(header.getBoundingClientRect().height)}px`)).observe(header);

 // Native anchor links work without JS. JS adds the moving indicator and scroll state.
 const nav=$('#rubber-nav');
 const links=$$('a',nav);
 const marker=document.createElement('span');marker.className='nav-marker';marker.setAttribute('aria-hidden','true');nav.prepend(marker);
 let chosen=links[0],navFrame=0;
 const selectNav=link=>{
  chosen=link;
  for(const item of links){item.classList.toggle('active',item===link);if(item===link)item.setAttribute('aria-current','location');else item.removeAttribute('aria-current');}
  marker.style.width=`${link.offsetWidth}px`;marker.style.transform=`translateX(${link.offsetLeft}px)`;
 };
 const sections=links.map(link=>document.getElementById(link.hash.slice(1)));
 function syncNav(){navFrame=0;let index=0;const line=header.getBoundingClientRect().height+Math.min(innerHeight*.2,150);for(let i=0;i<sections.length;i++)if(sections[i].getBoundingClientRect().top<=line)index=i;if(scrollY+innerHeight>=document.documentElement.scrollHeight-3)index=links.length-1;selectNav(links[index]);}
 addEventListener('scroll',()=>{if(!navFrame)navFrame=requestAnimationFrame(syncNav);},{passive:true});
 links.forEach(link=>link.addEventListener('click',()=>selectNav(link)));
 new ResizeObserver(()=>selectNav(chosen)).observe(nav);
 document.fonts.ready.then(()=>selectNav(chosen));selectNav(chosen);

 // Lightweight rotating text; pause it off screen, in a background tab or for reduced motion.
 const titles=[
  'Выберите того,<br>с кем захочется<br><em>делить каждый день.</em>',
  'Маленькие лапы.<br><em>Большое место</em><br>в вашей жизни.',
  'Той и карликовые<br>пудели.<br><em>Ваш маленький друг.</em>',
  'Знакомьтесь ближе.<br><em>Ваш щенок</em><br>ждёт встречи.'
 ];
 const heading=$('#rotating-headline h1'),pause=$('.headline-pause'),dots=$$('[data-headline]');
 let titleIndex=0,paused=false,titleVisible=true,titleTimer=0;
 function setTitle(index){titleIndex=index;heading.getAnimations().forEach(animation=>animation.cancel());heading.innerHTML=titles[index];dots.forEach((dot,i)=>dot.setAttribute('aria-pressed',String(i===index)));if(!reduced.matches)heading.animate([{opacity:.35,transform:'translateY(8px)'},{opacity:1,transform:'translateY(0)'}],{duration:350,easing:'ease-out'});}
 function syncTitleTimer(){clearInterval(titleTimer);if(!paused&&!reduced.matches&&titleVisible&&!document.hidden)titleTimer=setInterval(()=>setTitle((titleIndex+1)%titles.length),5500);}
 function setPaused(value){paused=value;pause.textContent=paused?'Продолжить':'Пауза';pause.setAttribute('aria-label',paused?'Продолжить смену текста':'Приостановить смену текста');syncTitleTimer();}
 dots.forEach((dot,index)=>dot.onclick=()=>{setPaused(true);setTitle(index);});pause.onclick=()=>setPaused(!paused);
 new IntersectionObserver(entries=>{titleVisible=entries[0].isIntersecting;syncTitleTimer();}).observe($('#rotating-headline'));
 document.addEventListener('visibilitychange',syncTitleTimer);reduced.addEventListener('change',syncTitleTimer);

 const warmed=new Set();
 function imageSource(item,full=false){return !full&&innerWidth<=600&&item.small?item.small:item.src;}
 function warm(item){if(item?.type!=='image'||navigator.connection?.saveData)return;const src=imageSource(item);if(warmed.has(src))return;warmed.add(src);const image=new Image();image.decoding='async';image.src=src;}
 async function presentMedia(container,item,isCurrent,full=false){
  container.setAttribute('aria-busy','true');
  const previous=[...container.children];
  let next;
  try{
   if(item.type==='image'){
    next=new Image();next.alt=item.alt;next.className='ready-photo';next.draggable=false;next.decoding='async';next.width=item.width;next.height=item.height;next.loading=full?'eager':'lazy';
    next.style.opacity='0';
    await new Promise((resolve,reject)=>{next.onload=resolve;next.onerror=reject;next.src=imageSource(item,full);container.append(next);});
    if(next.decode)await next.decode();
   }else{
    next=document.createElement('video');next.className='gallery-video';next.controls=true;next.muted=true;next.defaultMuted=true;next.playsInline=true;next.preload='none';next.poster=item.poster;next.src=item.src;next.setAttribute('aria-label',item.alt);
    next.addEventListener('play',()=>$$('video').forEach(video=>{if(video!==next)video.pause();}));
   }
   if(!isCurrent()){next.remove();return;}
   previous.forEach(node=>{if(node.tagName==='VIDEO')node.pause();});
   container.replaceChildren(next);
   next.style.opacity='';
   if(!reduced.matches)next.animate([{opacity:.5},{opacity:1}],{duration:160,easing:'ease-out'});
  }catch{
   if(!isCurrent())return;
   const retry=document.createElement('button');retry.className='media-error';retry.textContent='Не удалось загрузить. Повторить';retry.onclick=event=>{event.stopPropagation();presentMedia(container,item,isCurrent,full);};container.replaceChildren(retry);
  }finally{if(isCurrent())container.setAttribute('aria-busy','false');}
 }
 function attachSwipe(surface,moving,step,canSwipe){
  let gesture=null,ignoreClickUntil=0;
  surface.addEventListener('dragstart',event=>event.preventDefault());
  surface.addEventListener('pointerdown',event=>{if(event.button!==0||event.target.closest('button,video')||!canSwipe())return;gesture={id:event.pointerId,x:event.clientX,y:event.clientY,live:false};});
  surface.addEventListener('pointermove',event=>{
   if(!gesture||gesture.id!==event.pointerId)return;
   const dx=event.clientX-gesture.x,dy=event.clientY-gesture.y;
   if(!gesture.live&&Math.abs(dy)>Math.abs(dx)&&Math.abs(dy)>10){gesture=null;return;}
   if(Math.abs(dx)>12){if(!gesture.live){gesture.live=true;surface.setPointerCapture(event.pointerId);}moving.style.transform=`translateX(${Math.max(-100,Math.min(100,dx*.5))}px)`;}
  });
  function finish(event,cancelled=false){if(!gesture||gesture.id!==event.pointerId)return;const current=gesture;gesture=null;if(current.live){ignoreClickUntil=performance.now()+400;moving.style.transform='';if(!cancelled&&Math.abs(event.clientX-current.x)>45)step(event.clientX<current.x?1:-1);}if(surface.hasPointerCapture(event.pointerId))surface.releasePointerCapture(event.pointerId);}
  surface.addEventListener('pointerup',event=>finish(event));surface.addEventListener('pointercancel',event=>finish(event,true));
  surface.addEventListener('click',event=>{if(performance.now()<ignoreClickUntil){event.preventDefault();event.stopImmediatePropagation();}},true);
 }
 const lightbox=$('#lightbox'),maxDialog=$('#max-contact');
 let activeGallery=null,lightboxVersion=0;
 const syncScrollLock=()=>document.body.classList.toggle('modal-open',!!document.querySelector('dialog[open]'));
 class Gallery{
  constructor(root,items,label){this.root=root;this.all=items;this.items=items;this.label=label;this.index=0;this.version=0;this.ready=false;}
  init(){
   if(this.ready)return;this.ready=true;
   const fallback=$('.gallery-fallback img',this.root)?.cloneNode();
   this.root.innerHTML=`<div class="gallery" role="region" aria-label="${esc(this.label)}" tabindex="0"><div class="gallery-stage"><div class="gallery-media"></div><button type="button" class="gallery-expand icon-btn" aria-label="Открыть на весь экран">${icon('expand')}</button><div class="gallery-nav"><button type="button" class="gallery-prev icon-btn" aria-label="Предыдущий материал">${icon('left')}</button><span class="gallery-counter" aria-live="polite"></span><button type="button" class="gallery-next icon-btn" aria-label="Следующий материал">${icon('right')}</button></div></div><div class="gallery-thumbs" aria-label="Выберите фотографию или видео"></div></div>`;
   this.media=$('.gallery-media',this.root);if(fallback)this.media.append(fallback);
   $('.gallery-prev',this.root).onclick=()=>this.show(this.index-1);$('.gallery-next',this.root).onclick=()=>this.show(this.index+1);$('.gallery-expand',this.root).onclick=()=>this.open();
   $('.gallery',this.root).addEventListener('keydown',event=>{if(event.target.closest('video')||event.altKey||event.ctrlKey||event.metaKey)return;if(event.key==='ArrowRight'||event.key==='ArrowLeft'){event.preventDefault();this.show(this.index+(event.key==='ArrowRight'?1:-1));}});
   this.media.addEventListener('click',event=>{if(event.target.tagName==='IMG')this.open();});
   attachSwipe($('.gallery-stage',this.root),this.media,delta=>this.show(this.index+delta),()=>this.items.length>1);
   this.show(0);
  }
  filter(type){this.init();this.items=this.all.filter(item=>type==='all'||item.type===type);this.show(0);}
  show(index){
   this.index=(index+this.items.length)%this.items.length;
   const version=++this.version;
   presentMedia(this.media,this.items[this.index],()=>this.version===version);
   $('.gallery-counter',this.root).textContent=`${String(this.index+1).padStart(2,'0')} / ${String(this.items.length).padStart(2,'0')}`;
   if(this.thumbsFor!==this.items){
    this.thumbsFor=this.items;
    const sheet=data.thumbSheet;
    $('.gallery-thumbs',this.root).innerHTML=this.items.map((item,i)=>{
     const col=item.thumbIndex%sheet.columns,row=Math.floor(item.thumbIndex/sheet.columns);
     return `<button type="button" class="gallery-thumb" aria-label="${esc((item.type==='video'?'Видео: ':'')+item.alt)}" aria-pressed="false" data-index="${i}"><span class="gallery-thumb-picture" aria-hidden="true" style="background-image:url('${sheet.src}');background-size:${sheet.columns*100}% ${sheet.rows*100}%;background-position:${col/(sheet.columns-1)*100}% ${row/(sheet.rows-1)*100}%"></span>${item.type==='video'?`<span class="thumb-play">${icon('play')}</span>`:''}</button>`;
    }).join('');
    $$('.gallery-thumb',this.root).forEach(button=>button.onclick=()=>this.show(Number(button.dataset.index)));
   }
   $$('.gallery-thumb',this.root).forEach((button,i)=>{button.classList.toggle('selected',i===this.index);button.setAttribute('aria-pressed',String(i===this.index));});
   const selected=$('.gallery-thumb.selected',this.root),rail=selected.parentElement;
   rail.scrollTo({left:selected.offsetLeft-rail.offsetLeft-rail.clientWidth/2+selected.clientWidth/2,behavior:'instant'});
   const current=this.index;idle(()=>{if(current!==this.index||innerWidth<=600||navigator.connection?.saveData)return;warm(this.items[(current+1)%this.items.length]);});
  }
  open(){activeGallery=this;$('#lightbox-title').textContent=this.label;$('video',this.root)?.pause();lightbox.showModal();syncScrollLock();paintLightbox();}
 }
 const puppyGallery=new Gallery($('#puppy-gallery'),data.puppies,'Фото и видео щенков');
 const parentGallery=new Gallery($('#parents-gallery'),data.parents,'Родители щенков');
 const galleryObserver=new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting){(entry.target===puppyGallery.root?puppyGallery:parentGallery).init();galleryObserver.unobserve(entry.target);}},{rootMargin:'250px'});
 [puppyGallery,parentGallery].forEach(gallery=>galleryObserver.observe(gallery.root));
 function paintLightbox(){const version=++lightboxVersion;presentMedia($('.lightbox-content'),activeGallery.items[activeGallery.index],()=>version===lightboxVersion&&lightbox.open,true);$('.lightbox-counter').textContent=`${activeGallery.index+1} / ${activeGallery.items.length}`;}
 function stepLightbox(delta){activeGallery.show(activeGallery.index+delta);paintLightbox();}
 $('.lightbox-prev').onclick=()=>stepLightbox(-1);$('.lightbox-next').onclick=()=>stepLightbox(1);$('.lightbox-close').onclick=()=>lightbox.close();
 attachSwipe($('.lightbox-content'),$('.lightbox-content'),stepLightbox,()=>!!activeGallery);
 lightbox.addEventListener('keydown',event=>{if(event.target.closest('video'))return;if(event.key==='ArrowRight'||event.key==='ArrowLeft'){event.preventDefault();stepLightbox(event.key==='ArrowRight'?1:-1);}});
 lightbox.addEventListener('close',()=>{++lightboxVersion;$('video',lightbox)?.pause();$('.lightbox-content').replaceChildren();syncScrollLock();});
 $$('.filter').forEach(button=>button.onclick=()=>{$$('.filter').forEach(item=>{item.classList.toggle('active',item===button);item.setAttribute('aria-pressed',String(item===button));});puppyGallery.filter(button.dataset.filter);});
 $$('[data-open-max]').forEach(button=>button.onclick=()=>{maxDialog.showModal();syncScrollLock();});$('.max-close').onclick=()=>maxDialog.close();
 for(const dialog of [lightbox,maxDialog])dialog.addEventListener('click',event=>{if(event.target!==dialog)return;const rect=dialog.getBoundingClientRect();if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)dialog.close();});
 maxDialog.addEventListener('close',()=>{$('.max-copy-status').textContent='';syncScrollLock();});
 $('[data-copy-max]').onclick=async()=>{try{await navigator.clipboard.writeText(data.phone);$('.max-copy-status').textContent='Номер скопирован';}catch{$('#max-phone').focus();$('#max-phone').select();$('.max-copy-status').textContent='Номер выделен. Скопируйте его и добавьте в контакты.';}};
 document.addEventListener('visibilitychange',()=>{if(document.hidden)$$('video').forEach(video=>video.pause());});
})();
