// WPN-006 공통 5선. 길이/굵기/탄성은 테스트 값.
const WPNVIS={
  lines:{1:5,2:5,4:5,7:5}, segments:36, ringSegments:72,
  width:{1:.12,2:.12,4:.12,7:.15}, minSpan:.8, ringSpan:1.2,
  ratio:[2,4,6,4,2], keepOrder:[2,1,3,0,4], extraPx:1,
  maxGapRatio:.86, tipLight:.45, starTip:.20,
  // WPN-007: 시각 전용. 바깥 폭은 기존 경로 반폭 .65 이내, 마지막 중앙 칼날은 넓게 남긴다.
  bladeProfile:{halfSpan:.60,gap:.10,maxCenterWidth:.92},
  contact:.55, bendMax:2.5, bendIn:30, bendOut:12, earthGap:.12
};
