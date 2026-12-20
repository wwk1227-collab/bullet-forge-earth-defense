// Check the rendered geometry itself, not combat hitboxes.
const assert=(condition,msg)=>{if(!condition)throw Error(msg)};
const near=(a,b,msg)=>assert(Math.abs(a-b)<1e-5,msg+' '+a+' != '+b);
const N=WPNVIS.segments, order=[2,1,3,0,4];
M.length=0;camera.position.set(30,50,30);camera.lookAt(30,0,0);
for(const t of [2,4,7]){
  const length=t===2?TRAIT.tri.L:t===4?TRAIT.star.L:TRAIT2.hamL;
  const path=weaponSample([[35,0],[35+length,0]],N);
  for(const span of [.8,1.4,3.7]){
    let lastWidth=0;
    for(let count=5;count>=1;count--){
      drawWeaponStrokes(t,path,count,span,1/60);
      const g=weaponStrokes[t].group;
      const active=g.children.map((mesh,i)=>mesh.visible?i:-1).filter(i=>i>=0);
      assert(active.join(',')===order.slice(0,count).sort((a,b)=>a-b).join(','),'outside first');
      const w=(l,j)=>{const a=g.children[l].geometry.attributes.position;return Math.hypot(a.getX(j*2)-a.getX(j*2+1),a.getZ(j*2)-a.getZ(j*2+1));};
      const mid=(l,j)=>{const a=g.children[l].geometry.attributes.position;return [(a.getX(j*2)+a.getX(j*2+1))/2,(a.getZ(j*2)+a.getZ(j*2+1))/2];};
      const root=w(2,0),tip=w(2,N),middle=w(2,N/2);
      assert(root>0&&root>=lastWidth-1e-5,'remaining blade width does not shrink');
      lastWidth=root;
      near(mid(2,0)[1],0,'central root remains on path');
      near(mid(2,N)[0],35+length,'same length');
      for(const l of active){
        near(w(l,0)/root,WPNVIS.ratio[l]/6,'visual ratio');
        if(t===2)near(w(l,N/2),w(l,0)*.5,'triangle narrows along whole length');
        if(t===4){near(w(l,N/2),w(l,0),'star parallel body');near(w(l,N-1),w(l,0)/N/WPNVIS.starTip,'star pointed tip');}
        if(t===7)near(w(l,N),w(l,0),'club blunt end');
      }
      if(t!==7)near(tip,0,'pointed end');
      else near(tip,root,'parallel blunt club');
      for(let j=0;j<=N;j++)for(let i=1;i<active.length;i++){
        const a=active[i-1],b=active[i];
        assert(Math.abs(mid(a,j)[1]-mid(b,j)[1])+1e-5>=(w(a,j)+w(b,j))/2,'no band overlap');
      }
      if(count===1){
        near(root,span*WPNVIS.bladeProfile.maxCenterWidth,'thick last blade');
        assert(root>=span*.9,'substantial final blade width');
        const a=g.children[2].geometry.attributes.color;
        assert(a.getX(N*2)>=a.getX(0)&&a.getY(N*2)>=a.getY(0)&&a.getZ(N*2)>=a.getZ(0),'bright tip');
      }
    }
  }
  drawWeaponStrokes(t,path,0,1.4,1/60);
  assert(!weaponStrokes[t].group.visible,'last blade disappears at zero');
  console.log('WPN-007 silhouette 5→1, tapered/flat profile, color, unchanged length pass',t);
}
