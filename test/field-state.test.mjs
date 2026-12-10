import test from 'node:test';
import assert from 'node:assert/strict';
import fieldState from '../field-state.js';

const { stationProgress, comparisonRounds, reportLanguage } = fieldState;

test('a station is complete with one location proof, nine Ookla samples and all results', () => {
  const record = {photos:['a'], ookla:{'5G':['a','b','c'],'4G':['a','b','c'],'3G':['a','b','c']},results:{'5G':{VoL:'Pass',VoNR:'Pass',VoLTE:'Pass',CSFB:'Pass'},'4G':{VoL:'Pass',VoNR:'Pass',VoLTE:'Pass',CSFB:'Pass'},'3G':{VoL:'Pass',VoNR:'Pass',VoLTE:'Pass',CSFB:'Pass'}}};
  assert.deepEqual(stationProgress(record), {locationPhotos:1,ooklaPhotos:9,resultCount:12,complete:true});
});

test('comparison defaults use first and latest distinct round', () => {
  assert.deepEqual(comparisonRounds([{id:'r1'},{id:'r2'},{id:'r3'}]), {baseId:'r1',followUpId:'r3'});
});

test('report language is English', () => {
  assert.equal(reportLanguage(), 'en-US');
});
