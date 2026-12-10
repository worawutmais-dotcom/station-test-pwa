function count(values){return Object.values(values||{}).flat().filter(Boolean).length;}
function stationProgress(record={}){const resultCount=Object.values(record.results||{}).reduce((n,rat)=>n+Object.values(rat||{}).filter(Boolean).length,0);const locationPhotos=(record.photos||[]).filter(Boolean).length;const ooklaPhotos=count(record.ookla);return {locationPhotos,ooklaPhotos,resultCount,complete:locationPhotos>=1&&ooklaPhotos>=9&&resultCount>=12};}
function comparisonRounds(rounds=[]){return {baseId:rounds[0]?.id||'',followUpId:rounds.length>1?rounds[rounds.length-1].id:rounds[0]?.id||''};}
function reportLanguage(){return 'en-US';}
const fieldState={stationProgress,comparisonRounds,reportLanguage};
if(typeof module!=='undefined')module.exports=fieldState;
