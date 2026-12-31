// ===== the cast: split-pin paper puppets =====
const WH='#FFFDF8',INK='#1B1512';
function pen(){let u='',t='';const o={
 P(d,f,x=''){u+=`<path d="${d}" fill="${WH}" stroke="${WH}" stroke-width="20" stroke-linejoin="round"/>`;t+=`<path d="${d}" fill="${f}" ${x}/>`},
 S(d,c,w){u+=`<path d="${d}" fill="none" stroke="${WH}" stroke-width="${w+20}" stroke-linecap="round" stroke-linejoin="round"/>`;t+=`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`},
 C(x,y,r,f){u+=`<circle cx="${x}" cy="${y}" r="${r+10}" fill="${WH}"/>`;t+=`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`},
 E(x,y,a,b,f,r=0){u+=`<ellipse cx="${x}" cy="${y}" rx="${a+10}" ry="${b+10}" fill="${WH}" transform="rotate(${r} ${x} ${y})"/>`;t+=`<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}" transform="rotate(${r} ${x} ${y})"/>`},
 I(s){t+=s},open(tr){u+=`<g transform="${tr}">`;t+=`<g transform="${tr}">`},close(){u+='</g>';t+='</g>'},out:()=>u+t};return o}
const D2=Math.PI/180;
// a jointed limb: from x,y, first bone angle a (0 = hanging down, 90 = out to the right), then b
function limb(k,x,y,l1,a,l2,b,c,w){const ex=x+Math.sin(a*D2)*l1,ey=y+Math.cos(a*D2)*l1,hx=ex+Math.sin(b*D2)*l2,hy=ey+Math.cos(b*D2)*l2;k.S(`M${x} ${y}L${ex.toFixed(1)} ${ey.toFixed(1)}L${hx.toFixed(1)} ${hy.toFixed(1)}`,c,w);return[hx,hy]}
function face(k,y,o,sk,e=15,sp=22,mw=26){const bl=o.blink||o.mood=='pray',lx=(o.look||0)*5;
 for(const s of[-1,1]){if(bl)k.I(`<path d="M${s*sp-e*.8} ${y}q${e*.8} ${e*.9} ${e*1.6} 0" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`);else k.I(`<circle cx="${s*sp}" cy="${y}" r="${e}" fill="#fff"/><circle cx="${s*sp+lx}" cy="${y+(o.lookY||0)*4}" r="${e*.55}" fill="${INK}"/><circle cx="${s*sp+lx+3}" cy="${y-4+(o.lookY||0)*4}" r="${e*.18}" fill="#fff"/>`)}
 const m=y+e*2,op=o.mood=='pray'?0:(o.sing||0);k.I(op>.15?`<path d="M${-mw/2} ${m}q${mw/2} ${-4} ${mw} 0q${-mw*.05} ${10+op*20} ${-mw/2} ${10+op*20}q${-mw*.45} 0 ${-mw/2} ${-10-op*20}z" fill="#5A1410"/><path d="M${-mw*.36} ${m+1}h${mw*.72}v5h${-mw*.72}z" fill="#fff"/>`:`<path d="M${-mw/2} ${m}q${mw/2} ${mw*.55} ${mw} 0" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`);
 k.I(`<circle cx="${-sp-15}" cy="${y+e*1.5}" r="8" fill="#E8572E" opacity=".35"/><circle cx="${sp+15}" cy="${y+e*1.5}" r="8" fill="#E8572E" opacity=".35"/>`)}
const crown=(k,y,w)=>k.P(`M${-w} ${y}l${-6} ${-46}l${w*.55} 22l${w*.45+6} ${-36}l${w*.45+6} 36l${w*.55} ${-22}l-6 46z`,'#F0B73A');
// arm and leg angles for the move of the moment
function pose(o){const th=Math.PI*(o.i+o.p),s=Math.sin(th),a=arc(o.p),h=hit(o.p),mv=o.mood=='dance'?(Math.floor(o.i/8)+(o.v||0))%4:-1;let L,R,ll=[-6-s*10,2+Math.max(0,s)*34],rl=[6-s*10,-2-Math.max(0,-s)*34];
 if(mv==0){L=[-50-s*34,-120-s*30];R=[50-s*34,120-s*30]}               // swing side to side
 else if(mv==1){L=[-140+s*16,-170+s*26];R=[140+s*16,170+s*26]}          // hands up, sway
 else if(mv==2){const c=1-h;L=[-38-c*34,60-c*150];R=[38+c*34,-60+c*150]}   // clap on the beat
 else if(mv==3){L=[-70,s>0?-175:-20];R=[70,s>0?20:175]}                // one up, one down
 else if(o.mood=='pray'){L=[-22,128];R=[22,-128]}
 else if(o.mood=='wave'){L=[-30,-15];R=[140,170+Math.sin(th*2)*26]}
 else if(o.mood=='swim'){L=[-110+s*30,-150+s*50];R=[110+s*30,150+s*50]}
 else{L=[-24,-10];R=[24,10]}
 return{s,a,h,L,R,ll,rl}}
const CAST={
 auntie(o){const k=pen(),q=pose(o),sk='#7B4A2D',x=q.s*10;
  limb(k,-26,-92,44,q.ll[0]*.6,40,q.ll[1]*.4,sk,22);limb(k,26,-92,44,q.rl[0]*.6,40,q.rl[1]*.4,sk,22);k.E(-34,-4,20,10,'#B3331A');k.E(34,-4,20,10,'#B3331A');
  k.open(`rotate(${q.s*3.5}) translate(${x} 0)`);const la=limb(k,-50,-226,46,q.L[0],46,q.L[1],sk,24),ra=limb(k,50,-226,46,q.R[0],46,q.R[1],sk,24);
  k.P('M-46 -250Q0 -266 46 -250Q60 -200 56 -168L104 -72Q50 -52 0 -56Q-50 -52 -104 -72L-56 -168Q-60 -200 -46 -250Z','#D0441C');
  k.I('<path d="M-104 -72Q-50 -52 0 -56Q50 -52 104 -72L96 -90Q48 -72 0 -75Q-48 -72 -96 -90Z" fill="#F0B73A"/><path d="M-57 -172Q0 -158 57 -172L55 -154Q0 -140 -55 -154Z" fill="#F0B73A"/>'+[[-60,-108],[-22,-122],[20,-108],[58,-118],[-30,-200],[4,-214],[34,-196],[-2,-92]].map(([a,b])=>`<path d="M${a} ${b-9}l7 9l-7 9l-7 -9z" fill="#FBE3B4"/>`).join(''));
  k.S('M-40 -232L-52 -204','#D0441C',34);k.S('M40 -232L52 -204','#D0441C',34);
  k.S('M0 -262L0 -250',sk,30);k.open(`translate(0 ${-q.a*5}) rotate(${q.s*5} 0 -280)`);k.E(0,-304,46,50,sk);
  k.P('M-52 -318Q-92 -372 -44 -392Q-6 -430 40 -398Q96 -384 54 -318Q0 -346 -52 -318Z','#F0B73A');k.I('<path d="M-46 -326Q-10 -384 44 -392M-36 -332Q18 -360 62 -352M-20 -338Q-46 -366 -40 -388" fill="none" stroke="#C98A16" stroke-width="5" stroke-linecap="round"/>');
  face(k,-304,o,sk,13,19,30);k.I('<circle cx="-19" cy="-304" r="17" fill="none" stroke="#2A1B12" stroke-width="4"/><circle cx="19" cy="-304" r="17" fill="none" stroke="#2A1B12" stroke-width="4"/><path d="M-3 -305h6" stroke="#2A1B12" stroke-width="4"/><circle cx="-47" cy="-284" r="7" fill="#F0B73A"/><circle cx="47" cy="-284" r="7" fill="#F0B73A"/>');if(o.crown)crown(k,-402,34);k.close();
  k.C(la[0],la[1],13,sk);k.C(ra[0],ra[1],13,sk);
  if(o.mood!='pray'&&o.mood!='peek'){k.open(`translate(${ra[0]} ${ra[1]-6}) rotate(${q.h*26-10})`);k.C(0,-22,30,'#C98A16');k.I('<circle cx="0" cy="-22" r="21" fill="#FBF3E2"/>'+[0,60,120,180,240,300].map(a=>`<circle cx="${Math.cos(a*D2)*26}" cy="${-22+Math.sin(a*D2)*26}" r="5.5" fill="#fff"/>`).join(''));k.close()}
  k.close();return k.out()},
 man(o){const k=pen(),q=pose(o),sk='#54301D',tr='#23303D';
  const lf=limb(k,-22,-170,76,q.ll[0],78,q.ll[1]*.8,tr,32),rf=limb(k,22,-170,76,q.rl[0],78,q.rl[1]*.8,tr,32);k.E(lf[0]-8,lf[1]+8,27,13,'#F0B73A');k.E(rf[0]+8,rf[1]+8,27,13,'#F0B73A');
  k.open(`rotate(${q.s*4} 0 -170) translate(${q.s*8} 0)`);const la=limb(k,-44,-290,52,q.L[0],50,q.L[1],'#F4EFE6',26),ra=limb(k,44,-290,52,q.R[0],50,q.R[1],'#F4EFE6',26);
  k.P('M-46 -314Q0 -328 46 -314L44 -160Q0 -150 -44 -160Z','#F4EFE6');k.P('M-46 -314L-16 -320L-20 -158Q-34 -156 -44 -160Z','#E0A02A');k.P('M46 -314L16 -320L20 -158Q34 -156 44 -160Z','#E0A02A');
  k.S('M0 -330L0 -318',sk,28);k.open(`translate(0 ${-q.a*6}) rotate(${q.s*-6} 0 -340)`);k.P('M-43 -376Q-52 -414 -36 -426Q-26 -440 -10 -436Q4 -446 18 -437Q38 -438 42 -420Q52 -406 43 -376Z','#1B1512');k.E(0,-366,42,48,sk);k.C(-43,-362,8,sk);k.C(43,-362,8,sk);k.I('<path d="M-43 -374Q-52 -414 -36 -426Q-26 -440 -10 -436Q4 -446 18 -437Q38 -438 42 -420Q52 -406 43 -374Q34 -396 0 -396Q-34 -396 -43 -374Z" fill="#1B1512"/><path d="M-28 -414q5 -7 10 0M-6 -422q5 -7 10 0M16 -414q5 -7 10 0" fill="none" stroke="#4A3A30" stroke-width="3.5" stroke-linecap="round"/>');
  face(k,-364,o,sk,13,18,30);k.I('<path d="M-32 -388q12 -9 24 -2M32 -388q-12 -9 -24 -2" fill="none" stroke="#1B1512" stroke-width="6" stroke-linecap="round"/>');if(o.crown)crown(k,-428,34);k.close();
  k.I('<path d="M0 -310l-24 -13v26zM0 -310l24 -13v26z" fill="#D0441C"/><circle cx="0" cy="-310" r="6" fill="#A83216"/>');
  k.C(la[0],la[1],14,sk);k.C(ra[0],ra[1],14,sk);k.close();return k.out()},
 girl(o){const k=pen(),q=pose(o),sk='#8D5B3B',y=o.mood=='dance'?-q.a*20:0;k.open(`translate(0 ${y})`);
  const lf=limb(k,-18,-86,34,q.ll[0]-4,34,q.ll[1],sk,20),rf=limb(k,18,-86,34,q.rl[0]+4,34,q.rl[1],sk,20);
  for(const[f,s]of[[lf,-1],[rf,1]])k.P(`M${f[0]-13} ${f[1]-28}h26v24q${s>0?18:0} 4 ${s>0?16:0} 16h${-42}q${s>0?0:-4} -12 ${s>0?0:16} -16z`,'#D0441C');
  k.open(`rotate(${q.s*5} 0 -100)`);const la=limb(k,-32,-158,32,q.L[0],32,q.L[1],sk,19),ra=limb(k,32,-158,32,q.R[0],32,q.R[1],sk,19);
  k.P('M-32 -178Q0 -188 32 -178L38 -132L70 -72Q0 -52 -70 -72L-38 -132Z','#2C72A5');k.I('<path d="M-38 -134Q0 -122 38 -134L41 -122Q0 -110 -41 -122Z" fill="#F4EFE6"/><path d="M-26 -181v44M26 -181v44" stroke="#F4EFE6" stroke-width="7"/>'+[[-40,-90],[-14,-98],[12,-86],[38,-94],[-4,-76]].map(([a,b])=>`<circle cx="${a}" cy="${b}" r="6" fill="#F0B73A"/>`).join(''));
  k.S('M0 -188L0 -180',sk,22);const sg=-q.s*16-(o.p-.5)*6;k.open(`rotate(${-q.s*7} 0 -200)`);
  for(const e of[-1,1])for(const j of[0,1]){const x=e*(40-j*9),n=4-j,A=(sg+e*(12-j*5))*D2;let px=x,py=-226,d='';for(let i=1;i<=n;i++){const nx=x+Math.sin(A*i*.55)*15*i,ny=-226+15*i;d+=`M${px} ${py}L${nx} ${ny}`;px=nx;py=ny}k.S(d,'#1B1512',12);k.C(px,py+9,7,j?'#F0B73A':'#D0441C');k.C(px+Math.sin(A)*8,py+22,7,j?'#D0441C':'#FFFDF8')}
  k.E(0,-230,47,46,'#1B1512');k.E(0,-221,41,41,sk);k.I('<path d="M-41 -224Q-40 -268 0 -268Q40 -268 41 -224Q24 -252 0 -250Q-24 -252 -41 -224Z" fill="#1B1512"/><path d="M0 -274v23M-20 -270Q-24 -258 -28 -244M20 -270Q24 -258 28 -244" stroke="#8D5B3B" stroke-width="3" fill="none"/>');
  k.P('M-40 -262Q0 -288 40 -262L43 -250Q0 -276 -43 -250Z','#F0B73A');face(k,-218,o,sk,14,18,26);if(o.crown)crown(k,-264,28);k.close();
  k.C(la[0],la[1],11,sk);k.C(ra[0],ra[1],11,sk);k.close();k.close();return k.out()},
 anchor(o){const k=pen(),q=pose(o),r='#D0441C',d='#A83216';
  const lf=limb(k,-24,-62,26,q.ll[0],26,q.ll[1]*.7,INK,13),rf=limb(k,24,-62,26,q.rl[0],26,q.rl[1]*.7,INK,13);k.E(lf[0]-8,lf[1]+5,20,11,'#F4EFE6');k.E(rf[0]+8,rf[1]+5,20,11,'#F4EFE6');
  k.open(`translate(${q.s*6} ${-q.a*(o.mood=='dance'?10:3)}) rotate(${q.s*7} 0 -60)`);
  const la=limb(k,-58,-236,38,q.L[0],38,q.L[1],INK,13),ra=limb(k,58,-236,38,q.R[0],38,q.R[1],INK,13);
  k.P('M-118 -168L-150 -108L-124 -112Q-88 -48 0 -44Q88 -48 124 -112L150 -108L118 -168L74 -128L96 -124Q64 -88 34 -84L34 -218L70 -218Q78 -218 78 -228L78 -244Q78 -254 70 -254L40 -254Q52 -282 40 -330Q0 -356 -40 -330Q-52 -282 -40 -254L-70 -254Q-78 -254 -78 -244L-78 -228Q-78 -218 -70 -218L-34 -218L-34 -84Q-64 -88 -96 -124L-74 -128Z',r);
  k.I(`<path d="M-34 -100Q0 -92 34 -100L34 -84Q80 -92 96 -124L124 -112Q88 -48 0 -44Q-88 -48 -124 -112L-96 -124Q-80 -92 -34 -84Z" fill="${d}" opacity=".55"/>`);
  k.S('M-20 -352A22 22 0 1 1 20 -352',d,15);k.S('M-50 -206Q0 -186 50 -206','#F0B73A',14);k.S('M22 -198L36 -164','#F0B73A',12);k.I('<path d="M-46 -210l10 12M-28 -203l10 12M-8 -199l10 12M14 -200l10 11M32 -206l9 10" stroke="#C98A16" stroke-width="4"/>');
  face(k,-296,o,r,17,20,30);if(o.crown)crown(k,-346,32);k.C(la[0],la[1],13,'#F4EFE6');k.C(ra[0],ra[1],13,'#F4EFE6');k.close();return k.out()},
 eagle(o){const k=pen(),q=pose(o),fl=o.mood=='fly',b='#33251C',b2='#4B382B',w=fl?Math.sin(2*Math.PI*(o.i+o.p))*38-8:0;
  const wing=(s)=>{const A=fl?-w:o.mood=='dance'?(s<0?q.L[0]:-q.R[0])*.62+52:o.mood=='wave'&&s>0?-70+q.s*16:o.mood=='pray'?70:56;k.open(`translate(${s*50} -218) scale(${s} 1) rotate(${fl?A:s<0?-(-A):A})`);
    k.P('M-10 -18Q60 -52 128 -40L196 -58Q186 -34 176 -28L200 -20Q184 0 168 2L186 14Q164 30 146 28L158 42Q120 56 92 44Q40 50 -10 26Z',b);k.I(`<path d="M0 -8Q58 -36 118 -26Q74 -2 60 34Q30 34 0 18Z" fill="${b2}"/><path d="M168 -34L118 -22M168 -6L112 4M150 24L100 24" stroke="${b2}" stroke-width="6" stroke-linecap="round"/>`);k.close()};
  if(!fl){k.P('M-34 -70L-52 -14L-18 -30L0 -8L18 -30L52 -14L34 -70Z',b)}else k.P('M-34 -110L-56 -40L-18 -62L0 -34L18 -62L56 -40L34 -110Z',b);
  const lf=limb(k,-26,-84,fl?26:34,q.ll[0],fl?16:30,q.ll[1]*.6,'#E8952A',14),rf=limb(k,26,-84,fl?26:34,q.rl[0],fl?16:30,q.rl[1]*.6,'#E8952A',14);for(const f of[lf,rf])k.S(`M${f[0]-18} ${f[1]+8}L${f[0]} ${f[1]}L${f[0]+18} ${f[1]+8}M${f[0]} ${f[1]}L${f[0]} ${f[1]+11}`,'#E8952A',9);
  k.open(`translate(${q.s*7} ${-q.a*8}) rotate(${q.s*5} 0 -90)`);wing(-1);wing(1);
  k.P('M0 -262Q70 -250 72 -160Q66 -72 0 -66Q-66 -72 -72 -160Q-70 -250 0 -262Z',b);k.I(`<path d="M-40 -178q13 18 26 0q14 18 28 0q13 18 26 0M-34 -146q12 18 23 0q11 18 22 0q12 18 23 0M-24 -114q12 16 24 0q12 16 24 0" fill="none" stroke="${b2}" stroke-width="8" stroke-linecap="round"/>`);
  k.open(`translate(0 ${-q.a*4}) rotate(${-q.s*6} 0 -270)`);k.P('M-58 -248L-46 -226L-30 -240L-14 -218L0 -236L14 -218L30 -240L46 -226L58 -248Q74 -330 26 -356L10 -384L-2 -360L-20 -376L-26 -354Q-74 -330 -58 -248Z','#F7F2E8');
  const bl=o.blink||o.mood=='pray',lx=(o.look||0)*5;for(const s of[-1,1])k.I(bl?`<path d="M${s*26-14} -304q14 13 28 0" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`:`<circle cx="${s*26}" cy="-304" r="18" fill="#fff" stroke="#D8CDBB" stroke-width="3"/><circle cx="${s*26+lx}" cy="${-304+(o.lookY||0)*4}" r="10" fill="${INK}"/><circle cx="${s*26+lx+4}" cy="-308" r="3.4" fill="#fff"/><path d="M${s*10} -331Q${s*26} -344 ${s*44} -330" fill="none" stroke="#B9AB96" stroke-width="7" stroke-linecap="round"/>`);
  const op=(o.sing||0)*16;if(op>2)k.I(`<path d="M-16 -274Q0 ${-262+op} 16 -274Z" fill="#B9641A"/>`);k.I('<path d="M-22 -286Q0 -302 22 -286Q20 -264 2 -252Q-2 -248 -5 -254Q-20 -266 -22 -286Z" fill="#F0A22E"/><path d="M-22 -286Q0 -276 22 -286" fill="none" stroke="#C0741A" stroke-width="4"/>');if(o.crown)crown(k,-352,34);k.close();k.P('M-56 -246Q0 -214 56 -246L60 -226Q0 -192 -60 -226Z','#D0441C');k.P(`M30 -222L${58+q.s*10} ${-168+q.a*-8}L${30+q.s*10} ${-160+q.a*-8}L12 -216Z`,'#D0441C');k.close();return k.out()}};
class Pup{constructor(ch,parent,before,css=''){this.ch=ch;this.e=document.createElementNS('http://www.w3.org/2000/svg','svg');this.e.setAttribute('viewBox','0 0 10 10');this.e.setAttribute('width',10);this.e.setAttribute('height',10);this.e.style.cssText='position:absolute;left:0;top:0;overflow:visible;transform-origin:0 0;filter:drop-shadow(0 9px 9px rgba(0,0,0,.32));'+css;before?parent.insertBefore(this.e,before):parent.appendChild(this.e);this.g=document.createElementNS('http://www.w3.org/2000/svg','g');this.e.appendChild(this.g);this.hide()}
 hide(){this.e.style.display='none'}
 put(x,y,s,r,o){this.e.style.display='block';this.e.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px) rotate(${r.toFixed(2)}deg) scale(${s})`;this.g.innerHTML=CAST[this.ch](o)}}
