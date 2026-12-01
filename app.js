'use strict';
// Web v1.4: main-servant A buffs are split by card color (red/blue/green).
// Based on MATLAB v1.4 damage formulas, not restricted to NP first.
// Game mechanics/rounding remain as in MATLAB v1.4; verify against Mooncell before publication as authoritative.
const CLASS_OPTIONS=[['saber','Saber 剑'],['archer','Archer 弓'],['lancer','Lancer 枪'],['rider','Rider 骑'],['caster','Caster 术'],['assassin','Assassin 杀'],['berserker','Berserker 狂'],['ruler','Ruler 裁'],['avenger','Avenger 仇'],['mooncancer','MoonCancer 月癌'],['alterego','AlterEgo AE'],['foreigner','Foreigner 降'],['pretender','Pretender 伪'],['shielder','Shielder 盾']];
const COLORS={B:1,A:2,Q:3};
const OWNERS=[...Array(5).fill(0),...Array(5).fill(1),...Array(5).fill(2)];
const CARD_COLORS=[0,0,0,0,0,3,3,2,1,1,2,2,3,1,1];
const BASE_ATK={fox:{90:12616,100:13715,120:15925},himi:{90:13016,100:14153,120:16439}};
const $=id=>document.getElementById(id);
const num=id=>Number($(id).value);
const val=id=>$(id).value;
const checked=id=>$(id).checked;
const pct=n=>(100*n).toFixed(4)+'%';
const pairs=[];
for(let a=0;a<5;a++)for(let b=0;b<5;b++)if(a!==b)pairs.push([a,b]);
function noMainHands(){const out=[];for(let a=5;a<=10;a++)for(let b=a+1;b<=11;b++)for(let c=b+1;c<=12;c++)for(let d=c+1;d<=13;d++)for(let e=d+1;e<=14;e++)out.push([a,b,c,d,e]);return out;}
const HANDS=noMainHands();
if(HANDS.length!==252)throw Error('无主手发牌枚举数量异常');
function classMatch(att,def){
  if(att==='assassin')return ({rider:2,caster:.5,berserker:2,ruler:.5})[def]??1;
  if(att==='pretender')return ({saber:1.5,archer:1.5,lancer:1.5,rider:.5,caster:.5,assassin:.5,alterego:2,foreigner:.5,berserker:2})[def]??1;
  return 1;
}
function attributeMatch(att,def){if(att==='地')return def==='天'?.9:def==='人'?1.1:1;if(att==='兽'&&def==='星')return 1.1;return 1;}
function cardName(owner,c){return (owner===1?'光狐':'水卑')+({1:'红',2:'蓝',3:'绿'})[c];}
function mainBuff(cfg, owner, color, postNP){
  // A buffs are split by normal-card color: B (red), A (blue), Q (green).
  // Party and per-servant buffs sum within their own A/B/C categories.
  const target=owner===1?'Fox':'Himi';
  const aKey={1:'AB',2:'AA',3:'AQ'}[color];
  const before=cfg.mainBuff.pre, after=cfg.mainBuff.post;
  const output={A:before.Party[aKey]+before[target][aKey],
                B:before.Party.B+before[target].B,
                C:before.Party.C+before[target].C};
  if(postNP){
    output.A+=after.Party[aKey]+after[target][aKey];
    output.B+=after.Party.B+after[target].B;
    output.C+=after.Party.C+after[target].C;
  }
  return output;
}
function oneCard(owner,c,position,firstBonus,busterChain,cfg,postNP=false){
  const fox=owner===1;
  const s=fox?cfg.fox:cfg.himi;
  const classFactor=fox?.9:1;
  const classMultiplier=classMatch(fox?'assassin':'pretender',cfg.enemyClass);
  const attrMultiplier=attributeMatch(fox?'兽':'地',cfg.affinity);
  const baseA=fox?[.20,.30,.08]:[.20,.25,0];
  const fromMain=mainBuff(cfg,owner,c,postNP);
  const A=baseA[c-1]+(s.tree?.20:0)+fromMain.A;
  const target=fox?'archer':'saber';
  const B=.20+(s.p3&&cfg.enemyClass===target?.30:0)+fromMain.B;
  const C=(fox?.68:.55)+(s.p4?.30:0)+(s.tree?[.20,.40,.60][c-1]:0)+fromMain.C;
  const baseCards=[1.5,1,.8];
  const posScale=1+.2*(position-1);
  const cardMult=baseCards[c-1]*posScale;
  const raw=s.atk*.23*(cardMult*(1+A)+firstBonus)*classFactor*classMultiplier*attrMultiplier*(1+B)*2*(1+C)*cfg.random;
  return Math.floor(Math.max(raw,0))+(busterChain?Math.floor(.2*s.atk):0);
}
// Evaluate every pair of distinct support cards and every NP position.
// Each ordered support pair (a,b) yields three sequences:
// NP -> a -> b, a -> NP -> b, a -> b -> NP.
// 5*4*3 = 60 candidates per no-main hand.
function optimizeHand(hand, cfg) {
  let best=-Infinity, bestOrder=[], bestA=0, bestB=0;
  for(const [a,b] of pairs){
    const aId=hand[a], bId=hand[b];
    const ca=CARD_COLORS[aId], cb=CARD_COLORS[bId];
    const mighty=new Set([COLORS[cfg.npColor],ca,cb]).size===3;
    const busterChain=cfg.npColor==='B'&&ca===1&&cb===1;
    for(let npPosition=1;npPosition<=3;npPosition++){
      // 1st Buster (including an NP), or a full Mighty Chain,
      // grants +0.5 first-card damage modifier to both normal cards.
      const firstColor=npPosition===1?COLORS[cfg.npColor]:ca;
      const firstBonus=(firstColor===1||mighty)?0.5:0;
      const aPosition=npPosition===1?2:1;
      const bPosition=npPosition===3?2:3;
      const damage=oneCard(OWNERS[aId],ca,aPosition,firstBonus,busterChain,cfg,aPosition>npPosition)
                  +oneCard(OWNERS[bId],cb,bPosition,firstBonus,busterChain,cfg,bPosition>npPosition);
      if(damage>best){
        best=damage; bestA=a; bestB=b;
        const n='主手'+({B:'红',A:'蓝',Q:'绿'})[cfg.npColor]+'宝具';
        const cardA=cardName(OWNERS[aId],ca);
        const cardB=cardName(OWNERS[bId],cb);
        bestOrder=npPosition===1?[n,cardA,cardB]:npPosition===2?[cardA,n,cardB]:[cardA,cardB,n];
      }
    }
  }
  return {bestDamage:best,cardA:cardName(OWNERS[hand[bestA]],CARD_COLORS[hand[bestA]]),
    cardB:cardName(OWNERS[hand[bestB]],CARD_COLORS[hand[bestB]]),
    bestOrder:bestOrder.join(' → ')};
}
function evaluate(cfg){
  const results=[];let successCount=0;
  for(let i=0;i<HANDS.length;i++){
    const optimal=optimizeHand(HANDS[i],cfg);
    const pass=optimal.bestDamage>=cfg.hp;
    if(pass)successCount++;
    results.push({case:i+1,...optimal,success:pass});
  }
  return {total:(2751+successCount)/3003,conditional:successCount/252,successCount,results};
}
function readConfig(){
  const buffs={pre:{},post:{}};
  for(const phase of ['pre','post'])for(const who of ['Party','Fox','Himi']){
    buffs[phase][who]={};
    for(const k of ['AB','AA','AQ','B','C']){
      const id=phase+who+k, value=num(id);
      if(!Number.isFinite(value)||value<0||value>1000)throw Error('高级 Buff 请输入 0～1000 之间的百分数：'+id);
      buffs[phase][who][k]=value/100;
    }
  }
  const cfg={enemyClass:val('enemyClass'),affinity:val('affinity'),hp:num('hp'),npColor:val('npColor'),random:num('random'),fox:{atk:num('foxBase')+num('foxExtra'),tree:checked('foxTree'),p3:checked('foxP3'),p4:checked('foxP4')},himi:{atk:num('himiBase')+num('himiExtra'),tree:checked('himiTree'),p3:checked('himiP3'),p4:checked('himiP4')},mainBuff:buffs};
  if(!Number.isInteger(cfg.hp)||cfg.hp<0)throw Error('剩余 HP 需要是非负整数');
  if(cfg.random<.9||cfg.random>1.1||!Number.isFinite(cfg.random))throw Error('伤害倍率应在 0.900～1.100');
  for(const unit of ['fox','himi']){
    for(const id of [unit+'Base',unit+'Extra'])if(!Number.isInteger(num(id))||num(id)<0)throw Error('ATK 请输入非负整数');
  }
  return cfg;
}
function histData(damages){
  const min=Math.min(...damages),max=Math.max(...damages);
  const nBins=Math.min(25,Math.max(6,Math.ceil(Math.sqrt(damages.length))));
  const width=max===min?Math.max(1,Math.abs(min)*.015)*2:(max-min)/nBins;
  const x0=max===min?min-width/2:min;
  const counts=Array(max===min?1:nBins).fill(0);
  for(const x of damages){const j=Math.max(0,Math.min(counts.length-1,Math.floor((x-x0)/width)));counts[j]++;}
  return {min:x0,max:x0+counts.length*width,counts,width};
}
let last=null;
function drawChart(results,hp){
  const canvas=$('damageChart'),host=canvas.parentElement;
  const box=host.getBoundingClientRect(),scale=window.devicePixelRatio||1;
  const w=Math.max(320,box.width),h=Math.max(180,box.height);
  canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);
  const ctx=canvas.getContext('2d');ctx.setTransform(scale,0,0,scale,0,0);ctx.clearRect(0,0,w,h);
  const pad={left:65,right:18,top:18,bottom:45};const pw=w-pad.left-pad.right,ph=h-pad.top-pad.bottom;
  const ds=results.map(r=>r.bestDamage);const hist=histData(ds);const span=hist.max-hist.min;
  const xMin=Math.max(0,hist.min-span*.04),xMax=hist.max+span*.04;
  const peak=Math.max(1,...hist.counts),yMax=Math.ceil(peak*1.15);
  const xPos=x=>pad.left+(x-xMin)/(xMax-xMin)*pw;
  const yPos=y=>pad.top+ph-y/yMax*ph;
  ctx.font='11px system-ui, sans-serif';ctx.textBaseline='middle';ctx.strokeStyle='#e0e8e5';ctx.fillStyle='#5f736d';ctx.lineWidth=1;
  for(let i=0;i<=5;i++){
    const y=yPos(yMax*i/5);ctx.beginPath();ctx.moveTo(pad.left,y);ctx.lineTo(w-pad.right,y);ctx.stroke();
    ctx.textAlign='right';ctx.fillText(String(Math.round(yMax*i/5)),pad.left-7,y);
  }
  for(let i=0;i<=4;i++){
    const x=pad.left+pw*i/4;ctx.beginPath();ctx.moveTo(x,pad.top);ctx.lineTo(x,pad.top+ph);ctx.stroke();
    ctx.textAlign='center';ctx.fillText(Math.round(xMin+(xMax-xMin)*i/4).toLocaleString('zh-CN'),x,h-pad.bottom+17);
  }
  ctx.fillStyle='#3587bc';
  hist.counts.forEach((count,i)=>{
    const x1=xPos(hist.min+i*hist.width),x2=xPos(hist.min+(i+1)*hist.width),bw=x2-x1;
    ctx.fillRect(x1+Math.max(0,bw*.04),yPos(count),Math.max(1,bw*.92),pad.top+ph-yPos(count));
  });
  ctx.strokeStyle='#d84a48';ctx.lineWidth=2;ctx.setLineDash([6,5]);ctx.fillStyle='#b93837';ctx.textAlign='left';
  if(hp>=xMin&&hp<=xMax){const x=xPos(hp);ctx.beginPath();ctx.moveTo(x,pad.top);ctx.lineTo(x,pad.top+ph);ctx.stroke();ctx.setLineDash([]);ctx.fillText('剩余HP',Math.min(x+5,w-78),pad.top+11);}
  else{ctx.setLineDash([]);ctx.fillText(hp<xMin?'← 剩余HP在图外':'剩余HP在图外 →',pad.left+8,pad.top+12);}
  ctx.font='12px system-ui, sans-serif';ctx.fillStyle='#556b63';ctx.textAlign='center';ctx.fillText('两张指令卡合计伤害',pad.left+pw/2,h-9);
  $('chartInfo').textContent=`最小 ${Math.round(Math.min(...ds)).toLocaleString()} · 最大 ${Math.round(Math.max(...ds)).toLocaleString()} · 阈值 ${hp.toLocaleString()}；鼠标指向图表不会产生永久数据标尺。`;
}
function run(){try{
  const cfg=readConfig();last={cfg,...evaluate(cfg)};
  $('probability').textContent=pct(last.total);
  $('conditional').textContent=`${last.successCount} / 252 (${(100*last.conditional).toFixed(3)}%)`;
  $('exportBtn').disabled=false;
  drawChart(last.results,cfg.hp);
  $('message').textContent='计算完成。';
}catch(error){$('message').textContent='输入错误：'+error.message;}}
function exportCSV(){if(!last)return;
  const rows=[['Case','BestDamage','SupportCardA','SupportCardB','BestCardOrder','Success'],...last.results.map(r=>[r.case,r.bestDamage,r.cardA,r.cardB,r.bestOrder,r.success])];
  const csv='\ufeff'+rows.map(row=>row.join(',')).join('\r\n');
  const link=document.createElement('a');const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
  link.href=url;link.download='fgo_wave2_results.csv';document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
async function share(){const params=new URLSearchParams();
  for(const element of document.querySelectorAll('#calculator input, #calculator select')){
    params.set(element.id,element.type==='checkbox'?(element.checked?'1':'0'):element.value);
  }
  const url=location.origin+location.pathname+'?'+params.toString();
  try{await navigator.clipboard.writeText(url);$('message').textContent='已复制包含当前配置的网址。';}
  catch{prompt('请复制这个网址：',url);}
}
function restore(){const p=new URLSearchParams(location.search);
  // Legacy v1.3 share links used a single A input for all colors.
  // Restore those to all three color fields if the new fields are absent.
  for(const phase of ['pre','post'])for(const who of ['Party','Fox','Himi']){
    const old=phase+who+'A';
    if(p.has(old)&&!['AB','AA','AQ'].some(k=>p.has(phase+who+k))){
      for(const k of ['AB','AA','AQ'])p.set(phase+who+k,p.get(old));
    }
  }
  for(const element of document.querySelectorAll('#calculator input, #calculator select')){
    if(!p.has(element.id))continue;
    if(element.type==='checkbox')element.checked=p.get(element.id)==='1';
    else element.value=p.get(element.id);
  }
}
function init(){
  const classSelect=$('enemyClass');
  CLASS_OPTIONS.forEach(([key,label])=>classSelect.add(new Option(label,key)));
  classSelect.value='caster';
  for(const unit of ['fox','himi'])$(unit+'Level').addEventListener('change',()=>{
    const lv=val(unit+'Level');if(lv!=='custom')$(unit+'Base').value=BASE_ATK[unit][lv];
  });
  restore();
  $('calculator').addEventListener('submit',e=>{e.preventDefault();run();});
  $('exportBtn').addEventListener('click',exportCSV);
  $('shareBtn').addEventListener('click',share);
  let resizeDelay;window.addEventListener('resize',()=>{clearTimeout(resizeDelay);resizeDelay=setTimeout(()=>{if(last)drawChart(last.results,last.cfg.hp);},150);});
  run();
}
if(typeof document!=='undefined')document.addEventListener('DOMContentLoaded',init);
if(typeof module!=='undefined')module.exports={evaluate,optimizeHand,oneCard,mainBuff,classMatch,attributeMatch,noMainHands};
