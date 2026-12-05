import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validBudget, ownedAccount, publicWebhookUrl, privateIp } from '../../supabase/functions/tesla-api/rules';
import { financials, targets } from '../../supabase/functions/tesla-api/reporting';
test('Tesla accepts exactly R$5 through R$200 daily', () => { assert.equal(validBudget(5),true); assert.equal(validBudget(200),true); assert.equal(validBudget(4.99),false); assert.equal(validBudget(200.01),false); assert.equal(validBudget('20'),false); assert.equal(validBudget(20.001),false); });
test('Tesla cannot act on an account belonging to someone else', () => { assert.equal(ownedAccount('123', [{account_id:'act_456'}]),undefined); assert.equal(ownedAccount('123', [{account_id:'act_123'}])?.account_id,'act_123'); });
test('Outbound notifications reject private addresses and non-HTTPS', () => { assert.throws(() => publicWebhookUrl('http://example.com')); assert.throws(() => publicWebhookUrl('https://127.0.0.1')); assert.equal(privateIp('10.0.0.1'),true); assert.equal(privateIp('169.254.169.254'),true); assert.equal(privateIp('8.8.8.8'),false); });
test('Tesla ROI below 1 uses real sales and 12% tax, not pixel sales', () => {
  const row = financials({id:'123',name:'Test',status:'ACTIVE'},100,{tax:0.12,sales:[{id:'sale',date:'2026-12-05',value:90,net:90,status:'approved',campaign_id:'456',adset_id:'123',campaign_name:null,adset_name:null}]},'adset');
  assert.equal(row.spent,112); assert.equal(row.revenue,90); assert.equal(row.sales,1); assert.equal(row.roi,90/112); assert.equal(Number(row.roi)<1,true);
});
test('Tesla manual assignment replaces automatic campaign and adset', () => {
  assert.deepEqual(targets({campaign_id:'old',raw_data:{tracking:{utm_medium:'Old|123456789'}}},{campaign_id:'new',adset_id:'987654321'},null),{campaign_id:'new',adset_id:'987654321',campaign_name:null,adset_name:null});
});
