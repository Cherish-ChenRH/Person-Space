import {esc} from './icons.js';

// The four examples share the numbers used in the sponsored search lessons.
const channels = {
  text: ['关键词', 'ADEG'],
  meaning: ['语义', 'ABDF'],
  place: ['地理位置', 'ABC']
};
const eligible = 'ABCG';

export function retrieve(selected) {
  const hits = selected.flatMap(key => [...channels[key][1]]);
  const unique = [...new Set(hits)].sort();
  const kept = unique.filter(id => eligible.includes(id));
  const missing = [...eligible].filter(id => !kept.includes(id));
  return {hits: hits.length, unique, kept, missing};
}

// Compare integer bid (fen) * reference CTR (percent). The display price is
// the continuous threshold, ignoring currency rounding and tie-breaking fees.
export function runAuction(bidFen, ctrPercent) {
  const floor = 1200; // 120 yuan per thousand reference impressions
  const rows = [['A',400,5], ['B',bidFen,ctrPercent], ['C',350,4]]
    .map(([id,bid,ctr]) => ({id,bid,ctr,score:bid*ctr}))
    .sort((a,b) => b.score-a.score || a.id.localeCompare(b.id));
  return rows.map((row,i) => {
    const passes = row.score >= floor;
    const threshold = Math.max(floor,rows[i+1]?.score ?? 0);
    const price = passes && i<2 ? threshold/(100*row.ctr) : null;
    return {...row,passes,price};
  });
}

// Independent, equally sized groups. Binary user outcomes, two-sided alpha
// 0.05, power 0.80, fixed horizon. Rates here are proportions, not percents.
export function groupSize(p,delta) {
  const q = p+delta, pooled = (p+q)/2;
  return Math.ceil(((1.96*Math.sqrt(2*pooled*(1-pooled))+
    0.84*Math.sqrt(p*(1-p)+q*(1-q)))/delta)**2);
}

// Integrate the two normal tails directly, avoiding cancellation near p=0.
// Composite Simpson integration; the interface displays at most four digits.
function twoSided(z) {
  const start = Math.abs(z);
  if(start===0) return 1;
  if(start>=12) return 0;
  const steps = 512, h = (12-start)/steps;
  let sum = 0;
  for(let i=0;i<=steps;i++){
    const x = start+h*i, weight = i===0||i===steps ? 1 : i%2 ? 4 : 2;
    sum += weight*Math.exp(-x*x/2);
  }
  return Math.min(1, 2*h*sum/(3*Math.sqrt(2*Math.PI)));
}

export function compareUsers(nA,xA,nB,xB) {
  const pA = xA/nA, pB = xB/nB;
  const diff = pB-pA, se = Math.sqrt(pA*(1-pA)/nA+pB*(1-pB)/nB);
  const chi = (nA-nB)**2/(nA+nB);
  const pooled = (xA+xB)/(nA+nB);
  const seNull = Math.sqrt(pooled*(1-pooled)*(1/nA+1/nB));
  const z = seNull ? diff/seNull : 0;
  return {pA,pB,diff,chi,z,pValue:twoSided(z),low:diff-1.96*se,high:diff+1.96*se,
    mismatch:chi>10.827566, sparse:Math.min(xA,xB,nA-xA,nB-xB)<10};
}

const decimal = (x,places=2) => x!==0 && Math.abs(x)<10**(-places) ? x.toPrecision(2) : Number(x.toFixed(places)).toString();
const signed = x => (x>0?'+':'')+decimal(100*x,3);
const list = a => a.length ? a.join('、') : '无';
const field = (key,label,value,min,max,step=1,type='number') =>
  '<label><span>'+esc(label)+'</span><input type="'+type+'" name="'+key+
  '" value="'+value+'" min="'+min+'" max="'+max+'" step="'+step+'"></label>';
const line = (name,result,detail) => '<div class="trial-line"><b>'+esc(name)+
  '</b><strong>'+esc(result)+'</strong><small>'+esc(detail)+'</small></div>';
const note = msg => '<div class="trial-note">'+esc(msg)+'</div>';

const labs = {
  recall: {
    title:'关掉一路召回，观察谁会消失',
    controls:Object.entries(channels).map(([k,[name,ids]]) =>
      '<label><input type="checkbox" name="'+k+'" checked><span>'+name+' · '+[...ids].join(' ')+'</span></label>').join(''),
    show: data => {
      const {hits,unique,kept,missing} = retrieve(Object.keys(channels).filter(k => data[k]));
      return line('原始命中',hits+' 条','重复命中 '+(hits-unique.length)+' 条')+
        line('按房型去重',unique.length+' 个',list(unique))+
        line('资格复核',kept.length+' 个',list(kept))+
        note('可售且符合条件的 4 个房型中，找回 '+kept.length+' 个，召回率 '+(kept.length*25)+'%。'+
          (missing.length?'漏掉 '+list(missing)+'。':'全部覆盖。'));
    }
  },
  auction: {
    title:'三家酒店竞拍两个位置',
    controls:field('bid','B 出价（元 / 点击）',3,0.5,6,0.1)+
      field('ctr','B 参考点击率（%）',8,1,15,0.5),
    show: ({bid,ctr}) => {
      const ranks = runAuction(Math.round(bid*100),ctr);
      const tie = ranks.some((r,i)=>r.score===ranks[i+1]?.score);
      return ranks.map(({id,bid,ctr,score,passes,price},i) =>
        line(id+' · '+(price!==null?'第 '+(i+1)+' 位':passes?'落选':'低于底价'),
          price===null?'不计费':'临界价 '+decimal(price,4)+' 元',
          '出价 '+bid/100+' 元 × '+ctr+'% × 1000 = '+score/10+' 元')).join('')+
        note('底价为每千次参考展示 120 元。临界价按连续出价计算，最多显示四位小数。'+
          (tie?'同分按字母顺序排，若平局不占优，需要略高于临界价。':'改变自己的出价而名次不变时，再看一次自己的临界价。'));
    }
  },
  size: {
    title:'这次实验至少需要多少人',
    controls:field('base','基线转化率（%）',4,0.1,99,0.01)+
      field('delta','想检测的提升（百分点）',0.4,0.01,99,0.01)+
      field('daily','两组合计每日新增入组人数',5000,1,100000000),
    show: ({base,delta,daily}) => {
      if(Math.round((base+delta)*100)>=10000) return note('基线加提升必须小于 100%。');
      const n = groupSize(base/100,delta/100), days = Math.ceil(2*n/daily);
      if(n*Math.min(base,100-base-delta)/100<10) return note('预计某一组下单或未下单人数不足 10，正态近似不够可靠。请改用精确方法或仿真规划样本量。');
      return line('每组至少',n.toLocaleString('zh-CN')+' 人','双侧 5% 显著性水平，80% 把握度，1∶1 分组')+
        line('预计招募',days.toLocaleString('zh-CN')+' 天','目标从 '+base+'% 升至 '+decimal(base+delta)+'%，绝对提升 '+delta+' 个百分点。')+
        note('按每天新增的独立用户估算。招募结束后还要等最后一组用户的转化窗口走完。');
    }
  },
  result: {
    title:'用两组用户数复算实验结果',
    controls:field('nA','A 组入组人数',50000,1,1000000000)+field('xA','A 组下单人数',2000,0,1000000000)+
      field('nB','B 组入组人数',50000,1,1000000000)+field('xB','B 组下单人数',2200,0,1000000000),
    show: ({nA,xA,nB,xB}) => {
      if(xA>nA || xB>nB) return note('下单人数不能超过同组入组人数。每人最多记一次。');
      if(nA+nB<10) return note('人数过少，不能用这里的卡方近似。');
      const {pA,pB,diff,low,high,chi,z,pValue,sparse,mismatch} = compareUsers(nA,xA,nB,xB);
      const check = line('1∶1 分流检查','χ² = '+decimal(chi,3),'分流比例异常的预警阈值为 10.828（自由度 1，显著性水平 0.001）。');
      if(mismatch) return check+note('实际分流与计划比例明显不符。先核查分桶、触发条件和日志缺失，暂停解读效果。');
      if(sparse) return check+note('至少一组的下单或未下单人数少于 10。这里不展示大样本近似区间。');
      return check+line('用户下单率','A '+decimal(100*pA,4)+'% · B '+decimal(100*pB,4)+'%',
        '相对变化 '+signed(diff/pA)+'%，绝对变化 '+signed(diff)+' 个百分点。')+
        line('95% 置信区间','['+signed(low)+', '+signed(high)+'] 个百分点',
          '假设按用户独立随机分组，观察期固定，转化已回齐。')+
        line('零差异检验','双侧 p '+(pValue<0.0001?'＜ 0.0001':'≈ '+decimal(pValue,4)),
          '合并两组估计基线，z ≈ '+decimal(z,3)+'。检验目标是差值为零，业务门槛要另看。')+
        note((low>0?'区间整体高于零。':high<0?'区间整体低于零。':'区间包含零，目前不能排除没有变化。')+
          '还要检查业务门槛、延迟和预算干扰，才能决定是否上线。');
    }
  }
};

export function labFigure(source) {
  const tag = /^@lab (recall|auction|size|result)$/.exec(source.trim())?.[1];
  if(!tag)return '';
  const lab = labs[tag];
  return '<figure class="gofig trial" data-trial="'+tag+'"><figcaption><strong>'+
    lab.title+'</strong><button type="button">重置</button></figcaption>'+
    '<div class="trial-fields">'+lab.controls+'</div><div class="trial-results" role="status" aria-live="polite"></div></figure>\n';
}

export function bindTrials(area) {
  for(const fig of area.querySelectorAll('figure[data-trial]')){
    const controls = [...fig.querySelectorAll('input')];
    const results = fig.querySelector('.trial-results');
    const refresh = () => {
      const data = {};
      for(const el of controls) {
        if(el.type==='checkbox')data[el.name] = el.checked;
        else if(!Number.isFinite(el.valueAsNumber) || !el.validity.valid) {
          results.innerHTML = note('请检查「'+el.previousElementSibling.textContent+'」，填写 '+el.min+' 到 '+el.max+' 之间的'+(el.step==='1'?'整数。':'数，步长为 '+el.step+'。'));
          return;
        } else data[el.name] = el.valueAsNumber;
      }
      results.innerHTML = labs[fig.dataset.trial].show(data);
    };
    fig.oninput = e => { e.stopPropagation();refresh() };
    fig.querySelector('button').onclick = () => {
      for(const el of controls) {
        if(el.type==='checkbox')el.checked = el.defaultChecked;
        else el.value = el.defaultValue;
      }
      refresh();
    };
    refresh();
  }
}
