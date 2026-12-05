import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validBudget, ownedAccount, publicWebhookUrl, privateIp } from '../../supabase/functions/tesla-api/rules';
import { financials, targets } from '../../supabase/functions/tesla-api/reporting';
test('Tesla accepts exactly R$5 through R$200 daily', () => { assert.equal(validBudget(5),true); assert.equal(validBudget(200),true); assert.equal(validBudget(4.99),false); assert.equal(validBudget(200.01),false); assert.equal(validBudget('20'),false); assert.equal(validBudget(20.001),false); });
test('Tesla cannot act on an account belonging to someone else', () => { assert.equal(ownedAccount('123', [{account_id:'act_456'}]),undefined); assert.equal(ownedAccount('123', [{account_id:'act_123'}])?.account_id,'act_123'); });
test('Outbound notifications reject private addresses and non-HTTPS', () => { assert.throws(() => publicWebhookUrl('http://example.com')); assert.throws(() => publicWebhookUrl('https://127.0.0.1')); assert.equal(privateIp('10.0.0.1'),true); assert.equal(privateIp('169.254.169.254'),true); assert.equal(privateIp('8.8.8.8'),false); });
test('Tesla ROI below 1 uses real sales and 12% tax, not pixel sales', () => {
  const row = financials({id:'123',name:'Test',status:'ACTIVE'},100,{tax:0.12,sales:[{id:'sale',date:'2026-12-05',value:90,net:90,status:'approved',campaign_id:'456',adset_id:'123',campaign_name:null,adset_name:null,ad_id:null,ad_name:null}]},'adset');
  assert.equal(row.spent,112); assert.equal(row.revenue,90); assert.equal(row.sales,1); assert.equal(row.roi,90/112); assert.equal(Number(row.roi)<1,true);
});
test('Tesla manual assignment replaces automatic campaign, adset and ad', () => {
  assert.deepEqual(targets({campaign_id:'old',raw_data:{tracking:{utm_medium:'Old|123456789'}}},{campaign_id:'new',adset_id:'987654321',ad_id:'123456789012'},null),{campaign_id:'new',adset_id:'987654321',ad_id:'123456789012',campaign_name:null,adset_name:null,ad_name:null});
});
test('Tesla ad metrics use webhook sales attributed by utm_content', () => {
  const attr={tax:0.12,sales:[{id:'sale-ad',date:'2026-12-05',value:90,net:90,status:'approved',...targets({raw_data:{tracking:{utm_campaign:'Campanha|123456789',utm_medium:'Conjunto|123456789',utm_content:'Criativo|123456789012'}}},null,null)}]};
  const row=financials({id:'123456789012',name:'Criativo',status:'ACTIVE',adset_id:'123456789',campaign_id:'123456789'},100,attr,'ad');
  assert.equal(row.id,'123456789012');assert.equal(row.adset_id,'123456789');assert.equal(row.campaign_id,'123456789');assert.equal(row.spent,112);assert.equal(row.sales,1);assert.equal(row.revenue,90);assert.equal(row.profit,-22);assert.equal(row.cpa,112);assert.equal(row.roi,90/112);assert.equal('daily_budget' in row,false);
});
test('Tesla ad metrics keep sales on their own ad only', () => {
  const attr={tax:0.12,sales:[{id:'other-sale',date:'2026-12-05',value:90,net:90,status:'approved',campaign_id:'123456789',adset_id:'123456789',ad_id:'999999999999',campaign_name:'campanha',adset_name:'conjunto',ad_name:'outro criativo'}]};
  const row=financials({id:'123456789012',name:'Criativo',status:'PAUSED',adset_id:'123456789',campaign_id:'123456789'},100,attr,'ad');
  assert.equal(row.sales,0);assert.equal(row.revenue,0);assert.equal(row.profit,-112);assert.equal(row.cpa,null);
});
