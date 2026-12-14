// AI 카드 선택 규칙. 모든 전략은 실제 카드 세 장과 열린 부착 칸만 사용한다.
const BOT_MODES=['복합 조합','팔방 배치','정면 집중','한 탄 주입'];

function botChoose(t,gains,mode,offer,maxAtt){
  const attached=gains.filter(g=>g.mode==='attach');
  const slots={};
  for(const g of attached) slots[g.slot]=g.id;
  const open=[];
  if(attached.length<maxAtt){
    for(let s=0;s<32;s++) if(slots[s]===undefined && hexOpen(s,slots)) open.push(s);
  }
  const own={id:t,mode:'inject'};
  if(mode===3) return own;

  if(mode===0){
    const others=offer.filter(id=>id!==t);
    if(others.length){
      const counts=new Array(8).fill(0);
      for(const g of gains) if(g.mode==='merge') counts[g.id]++;
      others.sort((a,b)=>counts[a]-counts[b] || a-b);
      return {id:others[0],mode:'merge'};
    }
    return own;
  }

  if(!open.length) return own;
  const candidates=offer.filter(id=>id!==t);
  if(!candidates.length) return own;
  if(mode===1){
    open.sort((a,b)=>{
      const count=s=>attached.filter(g=>Math.floor(g.slot/4)===Math.floor(s/4)).length;
      return count(a)-count(b) || a-b;
    });
    const used=new Array(8).fill(0);
    for(const g of attached) used[g.id]++;
    candidates.sort((a,b)=>used[a]-used[b] || a-b);
    return {id:candidates[0],mode:'attach',slot:open[0]};
  }
  const front=open.filter(s=>Math.floor(s/4)===0);
  if(!front.length) return own;
  const used=new Array(8).fill(0);
  for(const g of attached) if(Math.floor(g.slot/4)===0) used[g.id]++;
  candidates.sort((a,b)=>used[b]-used[a] || a-b);
  return {id:candidates[0],mode:'attach',slot:front[0]};
}
