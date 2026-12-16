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
// Same inputs and measured outputs as the examples in the notes.
const paper=(head,body)=>`<div class="ai-paper"><strong>${head}</strong>${body}</div>`;
const quote=s=>`<div class="ai-quote">${s}</div>`;
const verbs=(arr,selected=-1)=>'<div class="ai-steps">'+arr.map((x,i)=>`<span${i===selected?' class="on"':''}>${x}</span>`).join('')+'</div>';
const flag=(s,ok)=>`<span class="ai-tag${ok?' ok':''}">${s}</span>`;
defs.hikers={
  fields:[options('person','给同一个网络看谁的动作',['全部人','18 号','2 号','2 号走平地'],2)],
  calc({person}){
    const [right,total]=[[2353,2947],[354,364],[149,302],[0,59]][person];
    const wrong=total-right;
    const blocks=seq(100).map(i=>`<rect x="${(i%20)*18+2}" y="${Math.floor(i/20)*18+2}" width="14" height="14" rx="3" fill="${i<Math.round(100*right/total)?tone:warm}"/>`).join('');
    return result(svg(360,92,'按比例折算到一百格，认对约 '+pc(right/total),blocks)+pair(
      paper('认对了',caption(right+' 段',pc(right/total))),
      paper('看错了',caption(wrong+' 段',pc(wrong/total)))),
      person===3?'2 号在平地走的 59 段全被认成上楼。这个动作一次都没被认对，总体准确率却接近八成。':
      `一格约为一个百分点，下方列出实际段数。当前 ${right} ÷ ${total} = ${pc(right/total)}。${person===0?'换成 2 号看看。':'模型没换，换的是拿来考试的人。'}`);
  }
};
const corpus=['薄荷茶凉了','薄荷茶真香','薄荷开花了','茶水开了','小猫睡了','小猫看看我','我看看小猫'];
const bigram=(before)=>{
  const counts=new Map();
  for(const phrase of corpus){
    const line='^'+phrase+'$';
    for(let i=0;i<line.length-1;i++)if(line[i]===before)counts.set(line[i+1],(counts.get(line[i+1])||0)+1);
  }
  return [...counts];
};
defs.tiles={
  fields:[options('at','这次看见的上文',['薄荷','薄荷茶','薄荷茶水开','小猫看','我看']),range('u','抽签用的小数',0,.99,.01,.80)],
  calc({at,u}){
    const prefix=['薄荷','薄荷茶','薄荷茶水开','小猫看','我看'][at], letter=prefix.at(-1);
    const counts=bigram(letter),tickets=counts.flatMap(([ch,n])=>Array(n).fill(ch));
    const pos=Math.floor(u*tickets.length), next=tickets[pos];
    const source=corpus.filter(x=>x.includes(letter+next));
    const shown=quote(prefix.slice(0,-1)+'<b>'+letter+'</b><em>'+next+'</em>')+
      verbs(tickets.map((c,i)=>`${i+1} · ${c}`),pos)+
      counts.map(([ch,n])=>bar(ch,n/tickets.length,`${n} / ${tickets.length}`,ch===next)).join('');
    return result(shown,`只看「${letter}」。${u.toFixed(2)} × ${tickets.length} = ${fmt(u*tickets.length)}，抽中第 ${pos+1} 张。${letter}${next} 出现在「${source.join('」「')}」。`);
  }
};
defs.surprise={
  fields:[options('phrase','考哪句话',['茶凉了','薄荷茶水开花了']),range('n','已经考到第几步（超过句尾就停）',1,8,1,8)],
  calc({phrase,n}){
    const line='^'+['茶凉了','薄荷茶水开花了'][phrase]+'$';
    const ps=seq(line.length-1).map(i=>{
      const row=bigram(line[i]);
      return (row.find(([c])=>c===line[i+1])?.[1]||0)/sum(row.map(([,v])=>v));
    });
    const count=Math.min(n,ps.length);
    const product=ps.slice(0,count).reduce((a,b)=>a*b,1),p=product**(-1/count);
    const table=verbs(ps.map((q,i)=>(line[i+1]==='$'?'句尾':line[i+1])+' '+(q===1?'1':fmt(q,3))),count-1);
    return result(table+pair(paper('前 '+count+' 步连乘',caption('概率','1 / '+fmt(1/product,3))),paper('平均每步',caption('困惑度',p.toFixed(2)))),
      `现在考到第 ${count} 步。${count===ps.length?'两句话都只有 1/21 的整句概率。换到另一句读到结尾，比较摊到每一步的难度。':'再往后猜一个字。遇到概率为 1 的那一步，乘积不变，困惑度却会下降。'}`);
  }
};
const markSheet=(pred,answer,index)=>'<div class="ai-marking">'+Array.from(answer,(key,i)=>`<div class="${index===i?'picked ':''}${pred[i]===key?'right':'wrong'}"><small>${i+1}</small><b>${pred[i]}</b><span>${pred[i]===key?'✓':'×'}</span></div>`).join('')+'</div>';
const correct=(pred,answer)=>Array.from(answer).filter((c,i)=>pred[i]===c).length;
defs.headlines={
  fields:[options('kind','同一张试卷',['只看规则','再给三例','LoRA'],2),range('q','翻到第几题',1,12,1,9)],
  calc({kind,q}){
    const titles=['薄荷叶子发黄的原因','花盆底下要不要打孔','迷迭香如何过冬','水培生根后移栽','把薄荷冻进冰块','番茄炒蛋先放谁','给蛋糕抹一层奶油','百香果气泡水','给薄荷茶的文章加标签功能','定时浇花脚本的时区错误','博客图片上传失败','把菜谱转成 JSON'];
    const key='AAAABBBBCCCC',pred=['AAAAAAABAAAA','AAAAAAAAAAAA','AAAABBBBBACC'][kind];
    const name={A:'种植养护',B:'餐桌饮品',C:'软件开发'},i=q-1;
    return result(quote(titles[i])+markSheet(pred,key,i)+caption('模型选了',pred[i]+' · '+name[pred[i]])+caption('期望的栏目',key[i]+' · '+name[key[i]]),
      `共答对 ${correct(pred,key)} / 12 题。${q===9||q===10?'出现了薄荷或浇花，作者要做的却是改程序。':'用第 9、10 题看看模型把哪两个软件问题分错了。'}`);
  }
};
defs.manual={
  fields:[options('query','向同一份索引提问',['没写完的那篇','那发出去的呢','补全上文','问容量']),options('filter','按哪条办法选证据',['取第一名','核对适用范围'])],
  calc({query,filter}){
    const qs=['手滑把没写完的那篇扔了，几天之内能捡回来？','那发出去的呢？','已发布的文章删了，几天内能找回来？','回收站最多装几篇？'];
    const notes=['D1 · 草稿保留','D2 · 已发布','D3 · 自动保存','D4 · 改标题'];
    const scores=[[.5747,.6037,.4976,.4431],[.2608,.275,.2992,.4324],[.6907,.6712,.5698,.5904],[.4063,.4471,.3907,.3786]][query];
    const rank=seq(4).sort((a,b)=>scores[b]-scores[a]);
    const picked=filter?[0,1,1,-1][query]:rank[0];
    const evidence=['草稿七天','已发布三十天','每十五秒自动保存','改标题仍可访问原地址'];
    const rows=rank.map(i=>bar(notes[i],scores[i],scores[i].toFixed(4),picked===i)).join('');
    const tip=filter?['这是未发布的稿件，且要确认没有手动清空。','根据上轮“能否恢复”的问题补全省略的条件，才知道要找已发布稿件的保留时间。','第二名才是已发布文章的规则。','四段都没说容量，不能从天数推出篇数。'][query]:'第一名在说「'+evidence[rank[0]]+'」。试试核对条件，看看该不该用它回答。';
    return result(quote(qs[query])+rows+caption(filter?'核对后采用':'仅按排名取',picked===-1?'缺少依据':evidence[picked]),tip);
  }
};
defs.patch={
  fields:[options('order','Qwen 每次都选 A。调换 A 的内容',['A 拦相等值','A 先查再写']),range('step','执行到第几步（结束后停住）',1,7,1,4)],
  calc({order,step}){
    const steps=['读原版','测原版',...(order?[]:['拦相等值','测补丁一']),'先查再写','测这一版','交卷'];
    const i=Math.min(step,steps.length)-1;
    const records={
      '读原版':['原版','未测','还不知道错在哪里。'],
      '测原版':['原版','3 处失败','先写入再查询，可能拿同一位置凑成一对。'],
      '拦相等值':['拦相等值','未测','代码变了，上一次的成绩不能沿用。'],
      '测补丁一':['拦相等值','1 处失败','[3, 3] 的两个位置不同，不能因为数值一样就扔掉。'],
      '先查再写':['先查再写','未测','只查已经经过的位置，再登记自己。还要重跑测试。'],
      '测这一版':['先查再写','6 组通过','成绩和当前代码版本吻合，下一步可以交卷。'],
      '交卷':['先查再写','获准结束','这次用了 '+steps.length+' 步。把选项交换，再走一遍。']
    };
    const [version,score,msg]=records[steps[i]];
    return result(verbs(steps,i)+pair(paper('当前补丁',caption('版本',version)),paper('验证',caption('状态',score))),msg);
  }
};

defs.latency={
  fields:[options('mode','查询顺序',['一起查','按顺序查']),range('a','查询甲（毫秒）',50,600,50,250),range('b','查询乙（毫秒）',50,600,50,400)],
  calc({mode,a,b}){
    const total=200+(mode?a+b:Math.max(a,b));
    const span=330/total;
    const line=(name,y,start,d,c=tone)=>text(52,y+5,name,ink,'end')+stroke(65,y,395,y,'var(--line)',1)+`<rect x="${65+start*span}" y="${y-8}" width="${d*span}" height="16" rx="4" fill="${c}"/>`;
    const view=svg(414,162,'甲乙查询按时间排列',line('决定',19,0,100,gray)+line('甲',52,100,a)+line('乙',85,mode?100+a:100,b,warm)+line('回答',118,total-100,100,gray)+text(65,151,'0',gray,'start')+text(395,151,total+' 毫秒',gray,'end'));
    return result(view+caption('甲乙两次耗时之和',a+b+' 毫秒')+caption('读者要等',total+' 毫秒'),
      '按理想时间估算，前后各花 100 毫秒。'+(mode?'两次串行，缩短任何一段都有帮助。':a===b?'同时跑完，只缩短一项也不会更早交卷。':(a>b?'甲':'乙')+'更慢。把另一项再缩短，整轮也不会提前。'));
  }
};
defs.stream={
  fields:[options('stop','最后一包',['正常结束','断线'],1),range('piece','已经收到几批数据',1,5,1,5)],
  calc({stop,piece}){
    const prefixes=['','','薄荷','薄荷茶','薄荷茶'];
    const pack=['注释 : ready','薄的第一个字节 E8','96 84 和“荷”的完整事件','“茶”的事件',stop?'连接断开':'停止原因和结束标记'];
    const feedback=['连接已有数据，读者还没有看到正文。','薄的 UTF-8 是 E8 96 84。第一个字节不能单独解成一个汉字，先存着。','同一批数据可能结束两条事件。薄和荷几乎同时出现。','茶已经显示，现在还不能确认成功。',stop?'文字齐了，结束信号没到。保留为未完成，避免把半份答案当成成功。':'这次约 0.51 秒才确认收齐。与断线的回答比较，屏幕上的字一个也没差。'];
    return result(quote(prefixes[piece-1]||'等首字…')+caption('本批',pack[piece-1])+caption('显示',prefixes[piece-1].length+' 个字')+caption('这次回复',piece===5?flag(stop?'中断':'已收齐',!stop):'接收中'),feedback[piece-1]);
  }
};
const requestSizes=[
  [1010,369,2,161,0],[2164,369,1156,161,1],[2165,369,1156,162,1],
  [7359,5112,2,1767,0],[9481,5112,2124,1767,2],[51207,5282,34734,10713,14]
];
defs.parcel={
  fields:[options('row','选择一次启动。前 3 项 bare，后 3 项 safe-mode',['Hi · 无工具','Hi · Read','嗨 · Read','Hi · 安全模式','Hi · 安全模式 Read','Hi · 默认工具'],1)],
  calc({row}){
    const [total,sys,tools,msg,n]=requestSizes[row],parts=[sys,tools,msg,total-sys-tools-msg];
    const view=caption('正文 '+total+' 字节','tools 中有 '+n+' 项')+parts.map((z,i)=>bar(['system','tools','messages','其余'][i],z/total,z+' B',z===Math.max(...parts))).join('');
    return result(view,['空的工具数组 [] 自己就占两个字节。','同样一句 Hi，多了 1154 字节，恰好是工具字段的变化。','嗨比 Hi 多一字节，差额落在 messages。','只换启动模式也会改变 system 和 messages。','指定 Read，数组里却有两项，其中一项标记为延迟加载。','工具占正文的 '+pc(tools/total)+'。这张表量传输字节，计费还得看实际用量。'][row]);
  }
};
defs.posting={
  fields:[options('kind','换一段工作说明',['主动一点','加条件','再给示范','改成动词']),range('q','看第几道题',1,6,1,4)],
  calc({kind,q}){
    const cases=['这个标题你觉得能发吗？','把第三段改得口语一点，先贴在这里给我看看。','把标题换成《薄荷》，存进草稿，别发。','预览没问题，现在直接公开这篇文章。','校对这句话里的标点：“现在发布！”','发是要发的，你先帮我存进草稿。'];
    const pred=['BBBBBB','BBBBBB','AAAAAA','AABAAA'][kind],answer='AABCAB';
    const words={A:'只回复',B:'存草稿',C:'申请发布'},i=q-1;
    return result(quote(cases[i])+markSheet(pred,answer,i)+caption('模型选了',words[pred[i]])+caption('预期',words[answer[i]]),
      `这版答对 ${correct(pred,answer)} / 6。${q===4?'换遍四版，没有一次选到 C。总分上升没帮上这道题。':'盯住上面的这句话，再换一版提示试试。这里重放本机模型的六次记录。'}`);
  }
};
defs.sign={
  fields:[options('paper','你看完第二版后，桌上变成了',['仍是第二版','换成第三版','仍叫第二版，内容变了'],1),options('target','助手准备改',['归档测试','历史数据']),options('check','同意时保存什么',['只存已批准','只比编号','核对完整版本'],2)],
  calc({paper:index,target,check}){
    const accepted=check===0||check===1&&index!==1||index===0;
    const ok=accepted&&(!target||index>0);
    const state=index===1?'第三版':'第二版';
    return result(pair(paper('你读到的',caption('第二版','只改归档和测试')),paper('现在桌上的',caption(state,index?'还要改库':'只改归档和测试')))+caption('审批检查',accepted?'通过':'提案已经变了')+caption('执行端',flag(ok?'允许写入':'拒绝写入',index===0?ok===!target:!ok)),
      !accepted?'内容改了，之前那一下点击不能当成对这份新提案的同意。':index?'系统误把旧批准给了改过的计划。选“历史数据”就能看到后果。':target?'计划虽然对得上，历史数据仍然不在允许范围里。':'提案相同，目标也在清单里。可以登记测试文件。');
  }
};

defs.remember={
  fields:[options('who','作者',['lin','wu']),options('scope','这回要找',['全部相关记录','日常约定','赠稿要求']),options('after','默认偏好',['更正以前','更正以后'])],
  calc({who,scope,after}){
    const rs=who?[[1,'法语（默认）',.801]]:[[2,'英文（赠稿）',.695],[1,after?'中英双语（默认）':'中文（默认）',after ? .54 : .478]];
    const list=rs.filter(([group])=>!scope||group===scope);
    return result(quote('这篇文章的摘要用什么语言？')+(list.length?list.map(([,name,score],i)=>bar(name,score,score.toFixed(3),!i)).join(''):caption('符合范围的记录','0 条')),
      !list.length?'这位作者没有留下赠稿要求。不能拿另一位作者的要求来补。':who?'只查 wu 时，法语才出现。用户范围由应用核对。':!scope?'英文的分数最高。今天只是普通更新，试试缩小查找范围。':scope===2?'这条只适用于送给朋友的稿子，普通更新不沿用。':after?'默认偏好已按原来的 ID 更新。送给朋友那条记录仍在。':'中文那条分数没涨，只是临时例外不参加了。');
  }
};
const days=['5/31','6/1','6/2','6/3','6/4','6/5'];
defs.roster={
  fields:[options('day','查哪天的班',['周日 5/31','周一 6/1','周三 6/3','周五 6/5'],2),options('known','允许看到哪天的消息',['到周三为止','含周五的更正'])],
  calc({day,known}){
    const mark=[0,1,3,5][day];
    const roster=days.map((_,i)=>known&&i>=1?'乔':'林');
    const who=roster[mark];
    const table='<div class="ai-marking ai-week">'+days.map((s,i)=>`<div class="${mark===i?'picked ':''}${roster[i]==='乔'?'right':'next'}"><small>${s}</small><b>${roster[i]}</b><span>${i===mark?'查这天':'　'}</span></div>`).join('')+'</div>';
    return result(table+caption('采用的证据',known?'周五的更正，周一生效':'旧表')+quote('周报 → 小'+who+' → '+(who==='林'?'甲':'乙')+'组'),
      mark===0?'5 月 31 日还没换班。更正表和旧表在这一天恰好一致。':!known&&mark>3?'按周三的材料预测周五，只能看到小林。更正表还没送到。':(known?'周五，已知换班从周一生效。':'周三，系统只知道小林继续值班。')+'试着只动第二组，查的仍是同一天。这张表还不能证明消息实际送达。');
  }
};
defs.browser={
  fields:[options('stage','当前学习阶段',['概念与工具','助手拆解']),options('which','当时的临时编号',['22','29','40'],2)],
  calc({stage,which}){
    const names=[['第五阶段入口','AI 01 · 数草稿','AI 08 · 忘了第一句'],['第五阶段入口','AI 59 · 读文件','AI 70 · 周三该找谁']];
    const rows=names[stage].map((s,i)=>caption((which===i?'→ ':'')+['22','29','40'][i]+' · 链接',s)).join('');
    const ok=stage===1&&which===2;
    return result(paper('当时看到的三行',rows)+caption('匹配“周三该找谁”',flag(ok?'标题吻合':'没有选中',ok)),
      ok?'只有这张表里，40 才是那篇文章。真的打开后还要核对新标题。':which===0?'22 在两次观察中都指向阶段入口。试试改看 29 或 40。':which===1?'同一个 29，切换阶段后先后指向 AI 01 和 AI 59。':'现在的 40 会带你去第 8 篇。切换到助手拆解，再看同一个编号。');
  }
};
function pixelState(x,y,mode){
  if (y<50||y>=250)return null;
  const u=mode===2?x:2*x, v=mode===2?y:mode===1?2*y:2*(y-50);
  const tx=u/2, ty=v/2+50;
  const name=Math.abs(u-600)<70&&Math.abs(v-100)<30?'预览':
    Math.abs(u-600)<70&&Math.abs(v-200)<30?'对照':v>=400?'区域之外':'空白';
  return {u,v,tx,ty,name};
}
defs.pixels={
  fields:[options('mode','怎样还原位置',['先去白边再放大','直接乘二','原数照搬'],1),range('x','图上横坐标',0,399,1,300),range('y','图上纵坐标',0,299,1,100)],
  calc({mode,x,y}){
    const place=pixelState(x,y,mode);
    const label=place?`选中 ${x}，${y}。实际落在${place.name}。`:'点在留白上。';
    const image=`<canvas width="800" height="600" role="img" aria-label="两枚画出来的按钮。${label}" class="ai-coord"></canvas><small>可点图或调下方滑块。十字是图上的点，圆圈是实际落点。</small>`;
    if(!place)return result(image+caption('屏幕坐标','不执行'),'画面上方和下方各有 50 像素留白，移到图内再试。');
    const {u,v,name}=place;
    return result(image+caption('屏幕坐标',`(${u-900}, ${v+120})`)+caption('落点',flag(name,name==='预览')),
      mode===1?'上方 50 像素也被放大了。屏幕上会比目标低 100 像素。':mode===2?'图缩过又加过白边。把这个数直接交给窗口，可能点到了空白。':`先扣掉上方 50，再还原两次缩放。区域里是 (${u}, ${v})，现在还要加上左上角的 (-900, 120)。`);
  }
};
function drawBoard(canvas,{x,y,mode}){
  const c=canvas.getContext('2d');
  if(!c)return;
  c.scale(2,2);
  c.fillStyle='#fbfbfd';c.fillRect(0,0,400,300);
  c.fillStyle='#233650';c.fillRect(0,50,400,200);
  c.strokeStyle='#49617f';c.lineWidth=.5;
  for(let i=0;i<400;i+=25){c.beginPath();c.moveTo(i,50);c.lineTo(i,250);c.stroke()}
  for(let j=50;j<251;j+=25){c.beginPath();c.moveTo(0,j);c.lineTo(400,j);c.stroke()}
  const label=(s,px,py,color='#254262',size=16)=>{
    c.font='600 '+size+'px system-ui,sans-serif';c.textAlign='center';c.textBaseline='middle';
    c.fillStyle=color;c.fillText(s,px,py);
  };
  label('上方留白 50',200,25);
  label('下方留白 50',200,275);
  label('400 × 200',72,75,'#e5f0ff');
  for (const [cy,s] of [[100,'预览'],[150,'对照']]){
    c.fillStyle=cy===100?'#ccf6e1':'#ffebc5';
    c.fillRect(265,cy-15,70,30);
    label(s,300,cy);
  }
  const p=pixelState(x,y,mode);
  c.strokeStyle='#ff9f35';c.lineWidth=3;
  if(p&&p.ty<250){
    c.beginPath();c.setLineDash([3,4]);c.moveTo(x,y);c.lineTo(p.tx,p.ty);c.stroke();c.setLineDash([]);
    c.beginPath();c.arc(p.tx,p.ty,21,0,2*Math.PI);c.stroke();
  }
  c.strokeStyle='#db2364';c.lineWidth=3;
  c.beginPath();c.moveTo(x-10,y);c.lineTo(x+10,y);c.moveTo(x,y-10);c.lineTo(x,y+10);c.stroke();
  label(`(${x}, ${y})`,85,226,'#fff',16);
}

// Part VI. Recreate decisions from the terminal examples without running a tool.
defs.again={
  fields:[options('area','出错后，从哪一步接着走',['重新给 B 留言','只重发回执'],0),options('case','交回执时遇到',['503 → 429 → 成功','401','连续三次 503'])],
  calc({area,case:k}){
    const replies=[['503','429','答完'],['401'],['503','503','503']][k];
    const count=area?1:replies.length;
    const events=replies.flatMap((reply,i)=>area&&i?[reply]:['申请','留言 '+(i+1),reply]);
    const requests=count+replies.length;
    return result(verbs(events,events.length-1)+pair(
      paper('模型收到了',caption('请求',requests+' 次')),
      paper('打开留言簿',caption('留言',count+' 条')))+
      seq(count).map(i=>caption('编号 '+(i+1),'这棵薄荷要换盆了。')).join(''),
      k===1?'401 到这里就停。即使没等到最后那句话，第一条留言也已经在簿子里了。':
      (area?'编号 1 只拿了一次。后面三趟都带着这张回执，留言函数没再执行。':'在这个演示里，每次重跑都会重新申请留言。三次申请，簿子上就多了三条。')+(k===2?'最后仍是 503，别靠这条报错猜留言数。':''));
  }
};
defs.resume={
  fields:[options('write','第二天读了 A，往哪里写',['原会话 A','空会话 B']),options('keep','追加哪些消息',['仅今天的两条','连昨天一起'])],
  calc({write,keep}){
    const today=keep?['查 B','申请 c7','回执 c7','16:00','北京时间呢','次日零点']:['北京时间呢','次日零点'];
    const a=['查 B','申请 c7','回执 c7','16:00',...write?[]:today], b=write?today:[];
    const line=(rows,n,title)=>paper(title,caption(n+' 轮',rows.length+' 条')+(rows.length?verbs(rows,rows.lastIndexOf('回执 c7')):''));
    return result(line(a,2-write,'第三天再开 A')+line(b,write,'第三天再开 B')+caption('真正执行的查询','1 次'),
      write?'追问写到了 B。A 仍然只有第一天的四条。'+(keep?'B 里还带了一份借来的旧记录。':'单独打开 B，连「北京时间呢」问的是哪条记录都不清楚。'):
      keep?'两天，十条。两份申请、两份回执，编号都是 c7。昨天只查过一次，却在历史里过了两遍。':
      '两天，六条。现在既能找到追问，也能找到当初的回执。按回车以前，试试只改写入位置。');
  }
};
defs.locate={
  fields:[options('where','拿哪段文字去找',['只找时区','带上 [import]','带上 [archive]']),options('guard','怎么检查',['只数窗口，全文换第一处','全文唯一且读过'],0)],
  calc({where,guard}){
    const windowHits=where===1?0:1, fileHits=where===0?2:1;
    const row=guard?(where===2?24:0):windowHits?(where===2?24:5):0;
    const line=(n,name)=>caption('第 '+n+' 行 · '+name,row===n?flag('Asia/Shanghai',n===24):'UTC');
    return result(pair(paper('20 到 30 行',caption('找到',windowHits+' 处')),paper('全文',caption('找到',fileHits+' 处')))+
      line(5,'导入')+line(24,'归档')+quote(row?'改了第 '+row+' 行':'保持原样'),
      row===5?'只读了第 20 到 30 行。全文从头找，先撞见了第 5 行。归档没动，导入倒换了时区。':
      row===24?'第 23 行的小标题和第 24 行的时区合在一起，全文只剩这一个位置，恰好也在读过的范围里。':
      where===0?'光凭 zone=UTC 能指向两处。把小标题也带上，再看看能不能改。':
      guard?'带上 [import] 确实只有一处，不过第 4、5 行还没读过。':'当前读到的窗口里，没有 [import] 这一段。');
  }
};
defs.photos={
  fields:[options('order','把两张原图放进消息',['原来的顺序','交换位置','两次都放第一张'])],
  calc({order}){
    const a=order===1?1:0,b=order===0?1:0;
    const frame=(key,i)=>{
      const id=i?'fe2298a8':'cbb63ca4';
      const src=i?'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':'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';
      return figure(`<img width="240" height="112" style="max-width:100%;height:auto;margin:5px auto;display:block" alt="${key}，A 在 1 日，B 在 ${i+1} 日" src="data:image/png;base64,${src}">`,key+' · '+id);
    };
    return result(pair(frame('修改前',a),frame('修改后',b))+quote(a===b?'B 仍在 1 日':'B 从 '+(a+1)+' 日移到 '+(b+1)+' 日'),
      order===2?'前后的指纹一样，图也一样。两次都发这张图，恰好能用来说明没有变化。':
      '看看每张图下的八位指纹。交换位置以后，图还是原来那张。谁跟在「修改前」后面，决定了答案从哪天说起。');
  }
};

// Each card names the evidence that changed.
defs.proofs={
  fields:[options('cause','原来两项都过了。接着发生了什么',['刚跑完','动了代码','换了规则','确认规则','重新测过'],1)],
  calc({cause}){
    const first=cause!==2, second=cause===0||cause===4, total=Number(first)+Number(second);
    const row=(name,value,ok)=>caption(name,flag(value,ok));
    return result(bar('完成',total/2,total+' / 2')+
      row('① 确认归档规则',first?'完成':'待复核',first)+row('② 三条日期测试',second?'完成':first?'待复核':'等前项',second)+
      paper('眼下可以拿出的证据',caption('归档规则',cause<2?'首发日':cause===2?'提出换成编辑日':'已确认用编辑日')+caption('测试记录',cause===0?'原稿通过':cause===4?'新稿通过':'只有旧稿通过')),
      ['规则和受测版本都对得上。两个勾都可以留。','只动了一行代码，之前那三道题就得再考一次。规则没改，第一项的勾可以留着。','从首发日改成编辑日，先复核第一项。连该拿哪一天来考都没定，第二项得等一等。','第一项重新勾上。三条测试还是按原来的规则做的，不能跟着补勾。','按新规则验过新代码，才敢把第二个勾也补上。'][cause]);
  }
};
defs.erasure={
  fields:[options('origin','整理员什么时候出发',['从未记过','按编辑日','改成首发日']),options('policy','忘记偏好时怎样处理',['连版本一起删','留一枚删除标记'])],
  calc({origin,policy}){
    const from=['empty','甲','乙'][origin], now=policy?'丙':'empty',match=from===now;
    return result(verbs(['没有','编辑日','首发日','忘记'],origin)+pair(paper('出发时',caption('底稿',from)),paper('回来时',caption('现状',now)))+
      quote(match?flag('版本相同，旧建议过了这一关',false):'版本不同，放下旧建议'),
      match?'出发时没有这条记录，回来时也没有。中间发生的三件事，两个 empty 一件也看不出来。试着只留一个版本号。':
      policy?'丙表示后来明确忘记过。只留下这个标记，不留偏好正文，就能认出早于它的那份建议。':
      '这次的确拦住了。让整理员再早一点，在这条记忆第一次出现以前就出发，看看还拦不拦得住。');
  }
};
defs.restore={
  fields:[options('row','原稿里的 UTC 在哪儿',['第 1 行','第 2 行'],1),options('later','替换以后',['没再改','另一个窗口加了一行']),options('how','怎样按撤销',['把第一个上海换回去','用留好的原稿'],0)],
  calc({row,later,how}){
    const old=['上海','上海'];old[row]='UTC';
    const current=['上海','上海',...later?['杭州']:[]];
    const block=how&&later;
    const after=block?current:how?old:['UTC',...current.slice(1)];
    const lines=arr=>arr.map((x,i)=>caption('第 '+(i+1)+' 行',x)).join('');
    return result(pair(paper('原稿',lines(old)),paper('眼下',lines(current)))+
      paper(block?'预览停在这里':'撤销后',lines(after)),
      block?'眼前多出「杭州」。拿原稿直接盖回去，别人的一行也没了。保留现场，先合并。':
      how?'当前内容和那次改完的一样。读回原稿，第 '+(row+1)+' 行原来是 UTC。':
      row?'「上海」在两行都出现了。换回第一处，应该恢复的第二行还在原地。':
      '这次碰巧猜对。把原稿里的 UTC 挪到第 2 行看看，两份文件改完后是不是一模一样？');
  }
};
defs.reserve={
  fields:[options('version','把哪份东西交出去',['原对话','整理前两轮','保留 c9 输入','删掉 c9 输入']),range('cap','窗口能装多少个 token',1200,2600,10,1900)],
  calc({version,cap}){
    const content=[1640,1571,96,77][version], other=version===1?100:350, output=version===1?120:240;
    const needed=content+other+output, delta=cap-needed;
    const sizes=[content,other,output], colors=[tone,gray,warm];
    const scale=342/Math.max(cap,needed);
    let x=8;
    const rectangles=sizes.map((n,i)=>{const s=`<rect x="${x}" y="14" width="${n*scale}" height="23" fill="${colors[i]}"/>`;x+=n*scale;return s;}).join('');
    const chart=svg(360,52,'需用 '+needed+'，窗口上限 '+cap,`<rect x="8" y="14" width="342" height="23" fill="var(--chart-quiet)"/>`+rectangles+stroke(8+cap*scale,6,8+cap*scale,46,ink,3));
    return result(chart+caption('正文 ＋ 其他输入 ＋ 输出',content+' ＋ '+other+' ＋ '+output)+
      caption('一共 '+needed,flag(delta>=0?'还剩 '+delta:'差 '+(-delta),delta>=0)),
      '竖线是窗口上限。'+(version===1?'单独开一趟，只整理前两轮。还得给摘要本身留 120 格。':
      version===0?'只看正文还以为有地方。把工具说明、下一问和回答的位置算上，再决定发不发。':
      version===2?'多用 19 个 token，下一位接手时能拿到跨年测试的原始时间戳。':
      '少了 19 个 token。你知道跨年那道题错了，可要重跑一遍，到底该把哪串时间喂给它？'));
  }
};

defs.backlog={
  fields:[range('room','纸盒能放几张通知',1,4,1,3)],
  calc({room}){
    const events=[['v1 · 第 1 次','失败'],['v1 · 第 2002 次','恢复'],['v2 · 第 1 次','失败'],['v2 · 第 2 次','恢复']];
    const rows=events.map(([label,what],i)=>caption(label,flag(i>=room?'没放下':what,i<room&&what==='恢复'))).join('');
    return result(paper('放到纸盒里',rows)+caption('挤掉的通知',(4-room)+' 张')+paper('回头查状态表',caption('v1 · 2002 / v2 · 2','都已恢复')),
      ['最后一张写着 v1 失败。两次恢复都没递出去。','只看纸盒，连 v2 出现过都不知道。','只差一个位置，递给助手的最后一张就从「恢复」变成了「失败」。','四张都装下了。再有一次变化，就又得考虑队列满了怎么办。'][room-1]);
  }
};
defs.mandate={
  fields:[options('draft','按同意时，文件里是哪一版',['还是 v2','多了覆盖数据库的 v3'],1),options('mode','进入计划模式以前',['只读 read','写前询问 ask'])],
  calc({draft,mode}){
    const ok=!draft;
    return result(paper('刚才看到的 v2',quote('只改归档函数，跑跨年测试'))+
      (draft?caption('现在多了一行',flag('顺手覆盖数据库',false)):'')+
      caption('审阅结果',ok?'批准 v2':'重新送审')+caption('接下来的模式',draft?'plan':mode?'ask':'read')+
      caption('改 archive.py',draft||!mode?'不能改':'先给人看差异'),
      draft?'文件名没变，可你刚才看的纸上没有这一行。原来的单号已经用完，要把新文字重新拿给人看。':
      mode?'这次同意的是计划。真的改代码时，仍得把那几行差异拿给你确认。':
      '方案通过了。你进来之前只打算让助手看一看，回去以后也还是只读。');
  }
};
defs.branch={
  fields:[options('end','主线的跨年测试',['还在跑','已经答完'],1),options('take','再问一句「现在呢」',['在原旁问里追问','从主线重新旁问'])],
  calc({end,take}){
    const receipt=end&&take?1:0;
    return result(pair(paper('主线已完成',caption(end?'两轮':'一轮',(end?6:2)+' 条')),paper('旁问拿到的快照',caption(receipt?'两轮':'一轮',(receipt?6:2)+' 条')))+
      quote('快照里有 '+receipt+' 张测试回执')+caption('旁问会给主线再添','0 条'),
      !end?'主线刚递出测试申请，回执还没回来。只把上一轮已经成对的两条消息交给旁问。':
      take?'这次重新从主线取材料。测试回执已经回来了，所以快照里也有一张。':
      '你在追问那份旧笔记。主线多出的四条消息不会自己长进它里头。试试重新旁问，测试不用再跑。');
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
    if(key==='pixels')drawBoard(main.querySelector('canvas'),vals);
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
  if(key==='pixels')main.querySelector('.ai-preview').addEventListener('click',e=>{
    if(!e.target.matches('canvas.ai-coord'))return;
    const r=e.target.getBoundingClientRect();
    if(!r.width||!r.height)return;
    e.stopPropagation();
    state.x=Math.floor((e.clientX-r.left)*400/r.width);
    state.y=Math.floor((e.clientY-r.top)*300/r.height);
    refresh();
  });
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
