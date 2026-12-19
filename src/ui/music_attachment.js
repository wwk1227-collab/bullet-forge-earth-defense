// MUS-003 시험: 네 번째 음의 음정 클래스는 유지하면서 너무 높은 음만 한 옥타브 내린다.
// 기존 1~3층 / 타악기 및 원래 음량 보정은 그대로 사용한다.
function attachmentPitch(type,m,layer){
  const C=MUSIC_MIX;
  if(layer!==3||type===5||type===7) return m;
  return m+C.octave[type]>C.fourthPitchTop?m-12:m;
}
function attachmentTail(g,level,t,type,layer){
  if(layer!==3||type===5||type===7) return;
  const C=MUSIC_MIX;
  g.gain.setValueAtTime(level,t);
  g.gain.setValueAtTime(level,t+C.fourthTailHold);
  g.gain.linearRampToValueAtTime(0,t+C.fourthTailHold+C.fourthTailFade);
}
