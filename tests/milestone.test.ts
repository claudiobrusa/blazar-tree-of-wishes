import test from 'node:test';
import assert from 'node:assert/strict';
import { crossedMilestone, previewMilestone } from '../src/milestone.ts';
test('festeggia solo quando si supera un multiplo di 100',()=>{
  assert.equal(crossedMilestone(99,100),100);
  assert.equal(crossedMilestone(198,203),200);
  assert.equal(crossedMilestone(100,101),0);
  assert.equal(crossedMilestone(150,150),0);
  assert.equal(crossedMilestone(299,402),400);
  assert.equal(crossedMilestone(0,5),0);
});
test('anteprima solo con multipli di 100',()=>{
  assert.equal(previewMilestone('?nome=Claudio&festa=100'),100);
  assert.equal(previewMilestone('?festa=300'),300);
  assert.equal(previewMilestone('?festa=150'),0);
  assert.equal(previewMilestone('?festa=<b>'),0);
  assert.equal(previewMilestone('?nome=Claudio'),0);
});
import { previewSparks, SPARK } from '../src/milestone.ts';
test('fuochi ogni 10 auguri',()=>{
  assert.equal(crossedMilestone(19,20,SPARK),20);
  assert.equal(crossedMilestone(20,21,SPARK),0);
  assert.equal(previewSparks('?fuochi=30'),30);
  assert.equal(previewSparks('?fuochi=100'),0);
  assert.equal(previewSparks('?fuochi=15'),0);
});
