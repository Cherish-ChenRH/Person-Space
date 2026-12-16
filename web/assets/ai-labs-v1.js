// Loaded only when a note asks for a supported exercise. No model or blog requests.
import {digits,labels,logit,multi,painting} from './ai-examples-v1.js';

const defs = Object.create(null);
const fmt = (x,n=2) => Number(x.toFixed(n)).toString();
const pc = (p,n=1) => (p*100).toFixed(n)+'%';
const sum = arr => arr.reduce((s,x)=>s+x,0);
const seq = length => Array.from({length},(_,i)=>i);
const range = (key,name,min,max,step,init) => ({key,name,min,max,step,init});
const options = (key,name,names,init=0) => ({key,name,names,init});
const result = (view,note) => ({view,note});
const caption = (title,content) => `<div class="ai-pair"><span>${title}</span><b>${content}</b></div>`;
const pair = (a,b) => `<div class="ai-side">${a}${b}</div>`;
const figure = (view,title) => `<div class="ai-tile">${view}<small>${title}</small></div>`;
const svg = (w,h,title,parts) => `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${title}" preserveAspectRatio="xMidYMid meet">${parts}</svg>`;
const tone = 'var(--chart-strong)', warm = 'var(--ai-rust)', ink = 'var(--ink)', gray = 'var(--muted)';
const text = (x,y,label,c=gray,align='middle') => `<text x="${x}" y="${y}" text-anchor="${align}" fill="${c}">${label}</text>`;
const stroke = (x,y,u,v,c='var(--line)',w=1,dash='none') => `<path d="M${x} ${y}L${u} ${v}" stroke="${c}" stroke-width="${w}" stroke-dasharray="${dash}" fill="none"/>`;
const circle = (x,y,c,r=5,edge='var(--card)') => `<circle cx="${x}" cy="${y}" r="${r}" stroke="${edge}" stroke-width="1.8" fill="${c}"/>`;
const bar = (label,p,value,active=false) => `<div class="ai-meter${active?' chosen':''}"><b>${label}</b><span><i style="width:${pc(Math.min(1,Math.max(p,0)),4)}"></i></span><span>${value}</span></div>`;

const softmax = scores => {
  const max=Math.max(...scores), a=scores.map(x=>Math.exp(x-max));
  return a.map(x=>x/sum(a));
};
function series(points,color=tone,width=2.8) {
  return `<polyline points="${points.map(([x,y])=>fmt(x)+','+fmt(y)).join(' ')}" fill="none" stroke="${color}" stroke-linejoin="round" stroke-linecap="round" stroke-width="${width}"/>`;
}
function plot({x0,x1,y0,y1,xs,ys,unit='',xunit='',draw}) {
  const x=a=>50+(a-x0)*346/(x1-x0), y=b=>196-(b-y0)*168/(y1-y0);
  const grid=ys.map(v=>text(41,y(v)+5,fmt(v),gray,'end')+stroke(50,y(v),396,y(v))).join('');
  const ticks=xs.map(v=>text(x(v),218,fmt(v))).join('');
  return svg(420,228,unit+'随'+xunit+'的变化',
    grid+ticks+text(10,15,unit,ink,'start')+text(405,15,xunit,gray,'end')+draw(x,y));
}
defs.drafts = {
  fields:[options('scene','模拟操作',['打开清单','发布 B','查询失败','重新查询'])],
  calc({scene}){
    const moved=scene>0, fresh=scene===3;
    const list=(headline,status)=>`<div class="ai-paper"><strong>${headline}</strong>${['A　相册','B　修车','C　薄荷'].map((name,i)=>caption(name,i===0||(i===1&&status)?'已发布':'草稿')).join('')}</div>`;
    return result(pair(list('博客里的状态',moved),list('助手手里的清单',fresh)),[
      '双方都知道 B、C 是草稿。这里使用三篇虚构的笔记。',
      '博客只剩 C。助手仍拿着上一次的两条草稿记录，下一步试试查询。',
      '工具没拿到清单。上次看见两篇，当前有几篇还不能确认。',
      '这次读到了最新清单。还剩 1 篇草稿，《阳台上的薄荷》。'
    ][scene]);
  }
};
defs.tokens = {
  fields:[range('hit','缓存命中的输入 token',0,1200,100,900)],
  calc({hit}){
    const ordinary=(1200-hit)*2, cached=hit*.2, output=200*8;
    const pay=(ordinary+cached+output)/1e6;
    return result([['普通输入',1200-hit,ordinary],['缓存读取',hit,cached],['生成输出',200,output]].map(([n,t,x])=>bar(n,x/2400,t+' 个 · '+(x/1e6).toFixed(5)+' 元')).join(''),
      `本轮共 ${pay.toFixed(5)} 元，按示例单价节省 ${pc(1-pay/.004)}。命中的 ${hit} 个已算进 1200 个输入。`);
  }
};
defs.tea = {
  fields:[range('temp','温度',.1,2.5,.1,1),range('u','抽到的数',0,.99,.01,.8)],
  calc({temp,u}){
    const p=softmax([3,2,0].map(z=>z/temp)), words=['烫','凉','甜'];
    const hit=u<p[0]?0:u<p[0]+p[1]?1:2;
    const strip=`<div class="ai-length">${p.map(q=>'<span style="width:'+pc(q,5)+'"></span>').join('')}<i style="left:${pc(u,2)}"></i></div>`;
    return result(strip+words.map((w,i)=>bar(w,p[i],pc(p[i],2),i===hit)).join(''),
      `薄荷茶太${words[hit]}。${u.toFixed(2)} 落在第 ${hit+1} 段，最高分仍然属于「烫」。`);
  }
};
const actual=[4,5,10,9,12];
const error = pred => sum(actual.map((t,i)=>(pred(i+1)-t)**2))/5;
function tickets(pred,up=18,last=5,showNew=false) {
  const x100=last===6;
  return plot({x0:0,x1:10*last+1.5,y0:0,y1:up,xs:seq(last+1).map(i=>10*i),ys:seq(4).map(i=>up*i/3),unit:'等候分钟',xunit:'总页数',
    draw:(scale,y)=>{
      const x=v=>scale(10*v), path=seq(121).map(i=>{const a=(x100?1:0)+(last-(x100?1:0))*i/120;return [x(a),y(Math.max(0,pred(a)))]});
      return actual.map((t,i)=>stroke(x(i+1),y(t),x(i+1),y(pred(i+1)),warm,2.4,'4 2')).join('')
        +series(path)+actual.map((t,i)=>circle(x(i+1),y(t),ink)).join('')
        +(showNew?circle(x(6),y(pred(6)),warm,6)+text(x(6)-10,y(pred(6))+6,fmt(pred(6))+' 分',warm,'end'):'');
    }});
}
defs.line = {
  fields:[range('w','每十页几分钟',0,3,.1,2),range('b','准备时间（分钟）',0,8,.1,0)],
  calc({w,b}){
    const f=x=>w*x+b;
    return result(tickets(f,24),`黑点代表实际用时，虚线是估计偏差。30 页预计 ${fmt(f(3))} 分钟，五笔的均方误差为 ${fmt(error(f),3)}。`);
  }
};
defs.center = {
  fields:[range('w','绕平均点转动，斜率',.5,2.6,.1,1.2)],
  calc({w}){
    const b=8-3*w, f=x=>w*x+b;
    return result(tickets(f),`始终穿过 30 页、8 分钟。截距 ${fmt(b)}，均方误差 ${fmt(error(f),3)}。试试把斜率转到 2。`);
  }
};
defs.descent = {
  fields:[options('speed','学习率',['0.001','0.05','0.1'],1),range('steps','更新次数',0,10,1,1)],
  calc({speed,steps}){
    const lr=[.001,.05,.1][speed];
    let w=1,b=2;
    const f=x=>w*x+b, losses=[error(f)];
    for(let j=0;j<10;j++){
      const e=actual.map((y,i)=>f(i+1)-y);
      w-=lr*.4*sum(e.map((d,i)=>d*(i+1)));
      b-=lr*.4*sum(e);
      losses.push(error(f));
    }
    const top=Math.max(...losses), max=Math.ceil(top/3)*3;
    const chart=plot({x0:0,x1:10,y0:0,y1:max,xs:[0,2,4,6,8,10],ys:[0,max/3,2*max/3,max],unit:'均方误差',xunit:'更新次数',draw:(x,y)=>{
      const xy=losses.map((l,i)=>[x(i),y(l)]);
      return series(xy,'var(--line)')+series(xy.slice(0,steps+1))+circle(...xy[steps],warm,6);
    }});
    return result(chart,`第 ${steps} 步，误差 ${losses[steps].toFixed(4)}。${speed===2?'每次跨过低处，反而越走越远。':'浅色部分显示接下来几步。'}`);
  }
};
defs.hills = {
  fields:[options('start','出发位置',['−0.001','0','0.001'],0),range('n','走几步',0,150,1,50)],
  calc({start,n}){
    let z=[-.001,0,.001][start];
    const f=t=>3*t**4-4*t**3-12*t*t+32;
    for(let i=0;i<n;i++)z-=.005*12*z*(z+1)*(z-2);
    const view=plot({x0:-1.7,x1:2.7,y0:0,y1:45,xs:[-1,0,1,2],ys:[0,15,30,45],unit:'损失',xunit:'参数 z',draw:(x,y)=>
      series(seq(141).map(i=>{const t=-1.7+i*4.4/140;return [x(t),y(f(t))]}))+
      circle(x(z),y(f(z)),warm,6)});
    return result(view,`走了 ${n} 步，z = ${fmt(z,5)}，损失 ${fmt(f(z),5)}。${start===1?'顶点的斜率恰好是零。':'试试从零的另一侧出发。'}`);
  }
};
defs.curve = {
  fields:[options('degree','预测办法',['总报八分钟','直线','四次曲线'],2)],
  calc({degree}){
    const f=x=>{const t=(x-3)/2;return [8,2*x+2,10+4*t-46*t*t/3+40*t**4/3][degree]};
    return result(tickets(f,54,6,true),`训练误差 ${fmt(error(f))}。60 页报 ${fmt(f(6))} 分钟，新单实际等了 13 分钟。`);
  }
};

defs.alert = {
  fields:[range('cut','来不及的概率达到多少就提醒（%）',0,100,1,50)],
  calc({cut}){
    const p=seq(5).map(i=>1/(1+Math.exp(-1.0904249566*(i-2)+.6226889655)));
    const warn=p.map(q=>q>=cut/100);
    const ids=seq(5).filter(i=>warn[i]).map(i=>'ABCDE'[i]);
    const misses=sum(actual.map((v,i)=>Number(v>=10&&!warn[i]))), extra=sum(actual.map((v,i)=>Number(v<10&&warn[i])));
    return result(p.map((q,i)=>bar('ABCDE'[i]+' · '+(i+1)*10+' 页',q,pc(q)+'　'+(warn[i]?'提醒':'不提醒'),warn[i])).join(''),
      `提醒 ${ids.join('、')||'0 人'}。漏掉 ${misses} 人，误报 ${extra} 人。C 等了 10 分钟，D 只等了 9 分钟。`);
  }
};
const pixels=id=>Array.from(digits[id],v=>parseInt(v,17));
function grid8(data,title,rows=8,focus=-1,signed=false) {
  const fill='<rect width="160" height="160" rx="4" fill="'+(signed?'#f4f5f7':'#f5f2ea')+'"/>';
  const squares=data.slice(0,8*rows).map((v,i)=>{
    const x=i%8*20, y=Math.floor(i/8)*20;
    const color=signed?(v>=0?'#145bb4':'#be4c16'):'#152544';
    const opacity=Math.min(1,Math.abs(v)/(signed?2:16));
    const frame=i===focus?`<rect x="${x+1}" y="${y+1}" width="18" height="18" fill="none" stroke="#f34d31" stroke-width="3"/>`:'';
    return `<rect x="${x+.45}" y="${y+.45}" width="19.1" height="19.1" rx="1.2" fill="${color}" opacity="${fmt(opacity,4)}"/>`+frame;
  }).join('');
  const cover=rows===8?'':`<path d="M0 ${rows*20}h160V160H0Z" fill="#dcc99c"/><path d="M0 ${rows*20}h160" stroke="#936f36" stroke-width="2"/>`;
  return figure(svg(160,160,title,fill+squares+cover),title);
}
defs.ink = {
  fields:[options('pic','手写图',['甲 1690','乙 1765','143','1581']),range('drop','第 4 行第 3 列，擦去几个墨点',0,16,1,0)],
  calc({pic,drop}){
    const id=[1690,1765,143,1581][pic], a=pixels(id), n=26;
    const old=a[n]; a[n]=Math.max(0,old-drop);
    const z=logit.b+sum(a.map((v,i)=>v*logit.w[i]/16)), p=1/(1+Math.exp(-z));
    return result(pair(grid8(a,'手写图 · '+id,8,n),grid8(logit.w,'蓝色偏向 8，橙色偏向 3',8,n,true))+
      bar('判 8',p,pc(p,2),p>=.5),
      `${a[n]===old?'这一格有 '+old+' 个墨点':'这一格由 '+old+' 个墨点变成 '+a[n]+' 个'}，给总分贡献 ${fmt(logit.w[n]*a[n]/16,4)}。总分 ${fmt(z,4)}，最后判 ${p>=.5?8:3}。`);
  }
};
defs.review = {
  fields:[range('cut','最低入选分数（百分制）',0,100,1,55),options('tie','E 的分数',['36 分','与 D 同为 55 分'])],
  calc({cut,tie}){
    const points=[95,89,78,55,tie?55:36,20,10], digits=[8,3,8,8,3,8,3];
    const yes=points.map(p=>p>=cut);
    const count=yes.filter(Boolean).length,tp=digits.filter((x,i)=>x===8&&yes[i]).length;
    const fp=count-tp,fn=4-tp;
    const cells=points.map((p,i)=>`<div class="${yes[i]?'in':''}"><small>${'ABCDEFG'[i]}</small><strong>${digits[i]}</strong><small>${p}</small></div>`).join('');
    return result('<div class="ai-audit">'+cells+'</div><small>蓝框表示入选，大字是实写数字，底下是分数。</small>'+
      pair(caption('精确率',count?tp+'/'+count+' · '+pc(tp/count):'无入选样本'),caption('召回率',tp+'/4 · '+pc(tp/4)))+
      pair(caption('F1',fmt(2*tp/(4+count),3)),caption('额外时间',(20*fn+fp)+' 分钟')),
      `收到 ${count} 张，误报 ${fp} 张，漏掉 ${fn} 张。${count>4?'超过四个复查名额。':count===4?'恰好用完四个名额。':'还剩 '+(4-count)+' 个名额。'}`);
  }
};
defs.reveal = {
  fields:[options('pic','编号',['131','1690','541']),range('rows','从上往下揭开几行',0,8,1,4)],
  calc({pic,rows}){
    const id=[131,1690,541][pic], a=pixels(id);
    const zs=multi.b.map((b,j)=>b+sum(a.slice(0,rows*8).map((v,i)=>v/16*multi.w[i][j])));
    const p=softmax(zs), top=Math.max(...p), names=[1,3,5,8,9];
    const bars=p.map((v,i)=>bar(names[i],v,v<.001?'＜0.1%':pc(v),v===top)).join('');
    return result(pair(grid8(a,'编号 '+id,rows),'<div class="ai-scores">'+bars+'</div>'),
      `模型选 ${names[p.indexOf(top)]}，分到 ${pc(top)}。${rows===8?'全图的真实标签是 '+labels[id]+'。':rows===0?'没有墨迹，偏置还在。':'剩下 '+(8-rows)+' 行还压在纸下。'}`);
  }
};
const ticketsXY=[[10,0],[20,0],[30,8],[40,0],[50,2]];
defs.vote = {
  fields:[options('bill','新单（总页数，彩页数）',['40，8','29，0','45，1']),options('scale','量距离',['按页数','按标准差']),range('k','找几位邻居',1,5,1,3)],
  calc({bill,scale,k}){
    const [u,v]=[[40,8],[29,0],[45,1]][bill];
    const order=ticketsXY.map(([x,y],i)=>({i,d:(x-u)**2/(scale?200:1)+(y-v)**2/(scale?9.6:1)})).sort((a,b)=>a.d-b.d||a.i-b.i);
    const votes=order.slice(0,k).map(({i})=>i);
    const slow=votes.filter(i=>actual[i]>=10).length;
    const chart=plot({x0:5,x1:55,y0:-1,y1:9,xs:[10,20,30,40,50],ys:[0,4,8],unit:'彩页数',xunit:'总页数',draw:(x,y)=>{
      const joins=votes.map(i=>stroke(x(u),y(v),x(ticketsXY[i][0]),y(ticketsXY[i][1]),tone,2,'5 3')).join('');
      return joins+ticketsXY.map(([a,b],i)=>circle(x(a),y(b),actual[i]>=10?warm:tone,votes.includes(i)?7:4)+text(x(a),y(b)-11,'ABCDE'[i],ink)).join('')+circle(x(u),y(v),ink,7)+text(x(u),y(v)+(bill===2?25:-12),'Q',ink);
    }});
    return result(chart+caption('按距离投票',votes.map(i=>'ABCDE'[i]+' '+(actual[i]>=10?'慢':'快')).join('　')),
      `${slow} 慢，${k-slow} 快。${slow*2===k?'平票，按约定提醒。':slow*2>k?'提醒顾客。':'预计不用十分钟。'}图上位置仍按页数画，连线指出入选者。`);
  }
};
defs.tail = {
  fields:[options('mode','比较范围',['看完整图','给考卷涂白','两边都裁掉'])],
  calc({mode}){
    const q=pixels(547);
    if(mode===1)q.fill(0,48);
    const keep=mode===2?48:64;
    const scores=[352,384,383,1633,325,329,361,1720,419].map(id=>({id,d:sum(pixels(id).slice(0,keep).map((v,i)=>(q[i]-v)**2))})).sort((a,b)=>a.d-b.d);
    const chosen=scores.slice(0,3);
    const tiles=grid8(q,'547 · 考卷',keep/8)+chosen.map(({id,d})=>grid8(pixels(id),id+' · '+labels[id]+' / '+d,keep/8)).join('');
    return result('<div class="ai-four">'+tiles+'</div><small>依次为编号、真实标签和距离平方。棕色区域不计入距离。</small>',
      ['最近三张是 8、9、8，判成 8。整套考卷答对 446 张。','近邻换成三个 9。这张答对，却只剩 364 张答对。','完整邻居库里，前三张的标签全是 9。整套答对 443 张。'][mode]);
  }
};

defs.tree = {
  fields:[range('pages','总页数',10,50,1,26),range('color','其中彩页数',0,8,1,8)],
  calc({pages:p,color:c}){
    const steps=p<=27.5?['总页 ≤ 27.5']:c>1?['总页 ＞ 27.5','彩页 ＞ 1']:['总页 ＞ 27.5','彩页 ≤ 1',p<=41?'总页 ≤ 41':'总页 ＞ 41'];
    const alternate=p>41?['总页 ＞ 41']:['总页 ≤ 41',c>2.5?'彩页 ＞ 2.5':'彩页 ≤ 2.5'];
    const q=p>27.5&&(c>1||p>41),r=p>41||c>2.5;
    const path=(title,parts,v)=>`<div class="ai-paper"><strong>${title}</strong>${parts.map((s,i)=>caption('第 '+(i+1)+' 问',s)).join('')}${caption('预测',v?'慢':'快')}</div>`;
    return result(pair(path('每轮优先分干净',steps,q),path('先从 41 页切开',alternate,r)),
      q===r?'两棵树这次给出同一判断。试试 26 页、8 页彩印。':'十张旧单上两棵树都能答对。这一张，它们意见不同。');
  }
};
const houses=[0,1,2,8,9,20];
export function clusters(start,step){
  let centers=[[0,1],[1,9],[9,20]][start];
  const pick=()=>houses.map(h=>Number(2*h>centers[0]+centers[1]));
  let ids=pick();
  for(let i=1;i<=step;i++){
    if(i%2)centers=centers.map((c,j)=>{
      const owned=houses.filter((_,k)=>ids[k]===j);
      return owned.length?sum(owned)/owned.length:c;
    });
    else ids=pick();
  }
  return {centers,ids,cost:sum(ids.map((a,i)=>(houses[i]-centers[a])**2))};
}
defs.houses = {
  fields:[options('start','两个柜子先放在',['0 和 1','1 和 9','9 和 20']),range('step','轮流挪柜与换组',0,4,1,1)],
  calc({start,step}){
    const {centers,ids,cost}=clusters(start,step);
    const x=a=>24+20*a, c=i=>i?warm:tone;
    const street=stroke(x(0),44,x(20),44)+houses.map((h,i)=>stroke(x(h),48,x(centers[ids[i]]),117,c(ids[i]),1.8)+circle(x(h),44,c(ids[i]),5)+text(x(h),27,h,ink)).join('');
    const lockers=centers.map((t,i)=>`<rect x="${x(t)-8}" y="110" width="16" height="16" fill="${c(i)}" rx="2"/>`+text(x(t),147,i?'乙':'甲',c(i))).join('');
    return result(svg(448,156,'门牌号、取件点和分组',street+lockers)+
      pair(...centers.map((v,i)=>caption((i?'乙':'甲')+'柜位置',fmt(v,2)))),
      ['刚分完组','第一次挪柜','重新选近处的柜子','第二次挪柜','再分组，没人想换了'][step]+'。这时的距离平方和是 '+fmt(cost)+'。');
  }
};
// The example is a finite RGB grid. Render runs, not one DOM element per pixel.
const codebook='0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ-_';
const original=Array.from(painting.codes,k=>codebook.indexOf(k));
const counts=painting.rgb.map((_,i)=>original.filter(k=>i===k).length);
const hue=row=>'rgb('+row.join(',')+')';
const colorsToDist=palette=>painting.rgb.map(row=>palette.map(c=>sum(c.map((v,i)=>(row[i]-v)**2))));
export function quantize(palette) {
  const rows=colorsToDist(palette);
  const diff=rows.map(list=>Math.min(...list));
  const colors=rows.map((list,i)=>palette[list.indexOf(diff[i])]);
  return {mse:sum(diff.map((v,i)=>v*counts[i]))/(original.length*3),colors,sail:colors[original[2832]]};
}
function paintingSvg(colors,title) {
  const {rows,columns}=painting;
  const runs=new Map();
  for(let y=0;y<rows;y++){
    let x=0;
    while(x<columns){
      const first=x, color=colors[original[y*columns+x]];
      do {x++} while(x<columns&&colors[original[y*columns+x]]===color);
      runs.set(color,(runs.get(color)||'')+'M'+first+' '+y+'h'+(x-first)+'v1H'+first+'Z');
    }
  }
  const paths=Array.from(runs,([color,d])=>`<path d="${d}" fill="${hue(color)}"/>`).join('');
  return `<div class="ai-paint">${svg(columns,rows,title,paths)}</div>`;
}
function strip(palette){
  return '<div class="ai-strip" role="img" aria-label="本次用到的 '+palette.length+' 种颜色">'+
    palette.map(rgb=>`<span title="RGB ${rgb.join(', ')}" style="background:${hue(rgb)}"></span>`).join('')+'</div>';
}
defs.sail = {
  fields:[options('test','色板与种子',['2 色','4 色','8 色 · 种子 7','8 色 · 种子 8','16 色'],3)],
  calc({test}){
    const key=['2-7','4-7','8-7','8-8','16-7'][test],palette=painting.palettes[key];
    const {mse,colors,sail}=quantize(palette);
    return result('<div class="ai-gallery">'+
      figure(paintingSvg(painting.rgb,'红帆、远山与日落'),'原图 · 56 色')+
      figure(paintingSvg(colors,'用色板重绘的船'),'减色后 · '+palette.length+' 色')+'</div>'+strip(palette),
      `${sail.join()==='230,42,62'?'红帆保住了原色 (230, 42, 62)':'红帆由 (230, 42, 62) 变成 ('+sail.join(', ')+')'}，均方误差 ${mse.toFixed(2)}。切换两套八色结果，看看帆和天空。`);
  }
};
const swaps=['0123','0137','0347','3457','0237','0137'];
const rgb8=painting.palettes['8-7'];
const paletteOf=ids=>Array.from(ids,i=>rgb8[Number(i)]);
const scores=swaps.map(ids=>quantize(paletteOf(ids)).mse);
defs.anneal = {
  fields:[range('step','走到第几轮',0,5,1,1)],
  calc({step}){
    const state=[0,1,2,2,2,5][step], kept=[0,0,2,2,2,2][step], before=[0,0,1,2,2,2][step];
    const palette=paletteOf(swaps[state]);
    const view=pair(figure(paintingSvg(quantize(palette).colors,'手里的四支笔'),'手里 '+swaps[state]+' · '+scores[state].toFixed(2)),
      figure(paintingSvg(quantize(paletteOf(swaps[kept])).colors,'历史最佳方案'),'留底 '+swaps[kept]+' · '+scores[kept].toFixed(2)));
    const d=scores[step]-scores[before],T=50*.95**Math.max(0,step-1),p=Math.min(1,Math.exp(-d/T));
    const val=[0,.743,.333,.784,.606,.665][step];
    return result(view+strip(palette),step===0?'起点四色相同。试着往后走到第 5 轮。':
      `候选 ${swaps[step]}，温度 ${fmt(T)}，接受概率 ${p.toFixed(3)}，抽到 ${val.toFixed(3)}。${p>val?'换笔。':'不换。'}${step===5?'又换回去了，所幸纸上还记着 0347。':''}`);
  }
};
export const labIds=Object.keys(defs);
export function getFields(key){
  return defs[key]?.fields;
}
export function simulate(key,given={}){
  if(!defs[key])return;
  const vals={};
  for(const field of defs[key].fields){
    const {key:name,names,init,min=0,max=names?.length-1,step=1}=field;
    const n=Number(given[name]);
    vals[name]=!Number.isFinite(n)?init:Number(Math.min(max,Math.max(min,Math.round((n-min)/step)*step+min)).toFixed(6));
  }
  return {...defs[key].calc(vals),vals};
}
function input(field,index) {
  const {names,name,min,max,step,init}=field;
  if(names)return `<div class="ai-select" role="group" aria-label="${name}"><small>${name}</small><div>${names.map((option,i)=>`<button type="button" data-ai-field="${index}" data-choice="${i}">${option}</button>`).join('')}</div></div>`;
  return `<label class="ai-range"><span>${name}<b></b></span><input aria-label="${name}" type="range" min="${min}" max="${max}" step="${step}" value="${init}" data-ai-field="${index}"></label>`;
}
export function mountAI(fig){
  const key=fig.dataset.aiLab,fields=getFields(key);
  if(!fields||fig.querySelector('.ai-panel'))return;
  const main=document.createElement('div');
  main.className='ai-panel';
  main.innerHTML='<div class="ai-preview"></div><div class="ai-inputs">'+fields.map(input).join('')+'</div><div class="ai-reading" role="status" aria-atomic="true"></div>';
  const state={}, controls=main.querySelectorAll('[data-ai-field]');
  const refresh=()=>{
    const {view,note,vals}=simulate(key,state);
    for(const el of controls){
      const field=fields[Number(el.dataset.aiField)],v=vals[field.key];
      if(el.tagName==='INPUT'){
        el.value=String(v);
        el.parentElement.querySelector('b').textContent=v;
      }else el.setAttribute('aria-pressed',String(Number(el.dataset.choice)===v));
    }
    main.querySelector('.ai-preview').innerHTML=view;
    main.querySelector('.ai-reading').textContent=note;
  };
  for(const el of controls){
    const field=fields[Number(el.dataset.aiField)];
    el.addEventListener(el.tagName==='INPUT'?'input':'click',e=>{
      e.stopPropagation();
      state[field.key]=el.tagName==='INPUT'?el.valueAsNumber:Number(el.dataset.choice);
      refresh();
    });
  }
  const reset=fig.querySelector('figcaption button');
  reset.onclick=e=>{
    e.stopPropagation();
    for(const f of fields)state[f.key]=f.init;
    refresh();
  };
  refresh();
  fig.querySelector('.ai-prompt').replaceWith(main);
  reset.hidden=false;
}
