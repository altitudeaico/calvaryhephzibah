// Calvary Connect launch look: the real app on phones, clean light background. No characters, no paper.
const RED='#A8321A',INK='#0B0B0E',SC={home:{b:'#fff',n:1,H:2000},word:{b:'#fff',n:1,H:2000},sermon:{b:'#fff',H:800},meetings:{b:'#fff',n:1,H:1239},media:{b:'#101114',H:800,dark:1},me:{b:'#fff',n:1,H:1570}};
const css=document.createElement('style');css.textContent=`html,body{background:#F6F3EE}html.clear,html.clear body{background:transparent}
.bgl{inset:0;background:radial-gradient(900px 760px at 74% 52%,rgba(208,68,28,.20),transparent 70%),radial-gradient(1000px 800px at 8% 100%,rgba(240,183,58,.14),transparent 70%),linear-gradient(#FBF9F6,#F1EDE6)}
.ph{width:418px;height:872px;border-radius:66px;background:linear-gradient(135deg,#3a3a40,#0b0b0e 22%,#0b0b0e 78%,#33333a);box-shadow:0 60px 90px -20px rgba(40,18,8,.38),0 18px 34px rgba(40,18,8,.20),inset 0 0 0 2px #55555c;will-change:transform}
.ph .scr{left:14px;top:14px;width:390px;height:844px;border-radius:53px;overflow:hidden;background:#fff}
.ph .v{left:0;top:0;width:390px;height:844px;background:#F1F2F6;overflow:hidden}.ph .v img{left:0;width:390px}.ph .bar{left:0;top:0;width:390px;height:44px;z-index:4;font-weight:700;font-size:16px}
.ph .isl{left:145px;top:11px;width:100px;height:28px;border-radius:20px;background:#0b0b0e;z-index:9}
.hd{font-weight:850;letter-spacing:-.045em;line-height:1;color:${INK};white-space:nowrap}.sb{font-weight:600;letter-spacing:-.015em;color:${RED};white-space:nowrap}
.icon{width:300px;height:300px;border-radius:68px;background:linear-gradient(#fff,#F3EEE6);box-shadow:0 40px 70px -16px rgba(40,18,8,.4),0 0 0 1px rgba(0,0,0,.05)}`;document.head.appendChild(css);
const N=t=>new Promise(r=>setTimeout(r,t));
function bg(){return mk('<div class=bgl></div>','z-index:0')}
function phone(list,z=5){const e=mk(`<div class=ph><div class=scr><div class=isl></div></div></div>`,`left:-209px;top:-436px;z-index:${z}`),s=e.querySelector('.scr');e.v={};
 for(const n of list){const c=SC[n],col=c.dark?'#fff':INK,D=A+'connect/app/'+n;const v=mk(`<div class=v style="${c.dark?'background:#101114':''}"><img class=pg src="${D}.webp" alt="" style="top:44px"><img src="${D}-top.webp" alt="" style="top:44px;z-index:3"><div class=bar style="background:${c.b};color:${col}"><div style="left:36px;top:15px">9:30</div><svg width=66 height=16 style="left:294px;top:17px" fill="${col}"><rect x=0 y=9 width=3 height=5 rx=1 /><rect x=5 y=6 width=3 height=8 rx=1 /><rect x=10 y=3 width=3 height=11 rx=1 /><rect x=15 y=0 width=3 height=14 rx=1 /><rect x=30 y=1 width=26 height=12 rx=4 fill=none stroke="${col}" stroke-width=1.5 /><rect x=32.5 y=3.5 width=19 height=7 rx=2 /><rect x=58 y=5 width=2 height=4 rx=1 /></svg></div>${c.n?`<img src="${D}-nav.webp" alt="" style="bottom:0;z-index:3">`:''}</div>`,'display:none',s);v.pg=v.querySelector('.pg');e.v[n]=v}
 e.sp=mk('<div class=v style="background:#fff;z-index:7"></div>','display:none',s);
 // show screen a, sliding to b by k (0..1); y = how far each has scrolled
 e.show=(a,ya,b,yb,k=0)=>{for(const n in e.v){const v=e.v[n],on=n==a||(n==b&&k>0);v.style.display=on?'block':'none';if(!on)continue;const x=n==a?-k*120:(1-k)*390;v.style.transform=`translateX(${x.toFixed(2)}px)`;v.style.zIndex=n==a?1:2;v.pg.style.transform=`translateY(${(-(n==a?ya:yb)).toFixed(2)}px)`}};
 e.put=(x,y,s,ry=0,rz=0)=>e.style.transform=`translate(${x.toFixed(2)}px,${y.toFixed(2)}px) perspective(2400px) rotateY(${ry.toFixed(3)}deg) rotateZ(${rz.toFixed(3)}deg) scale(${s})`;return e}
// logo on the left, used by the opener's last shot and by the live screen
const LX=100,LF=172;
function lock(sub){const l=connectLogo(LF,LX,350,8);const g=l.at();l.put(g.x,g.y);l.o.style.zIndex=9;const h=mk(`<div class=hd style="font-size:74px;color:${INK}">${sub.split('|').map(esc).join('<br>')}</div>`,`left:${LX+4}px;top:664px;z-index:8`);return{l,h,g}}
const FAN=[[1170,610,.86,16,-3],[1690,610,.86,-16,3],[1430,556,1.06,0,0]];
