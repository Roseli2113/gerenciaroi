import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validBudget, ownedAccount, publicWebhookUrl, privateIp } from '../../supabase/functions/tesla-api/rules';
import { financials, targets } from '../../supabase/functions/tesla-api/reporting';
import { dashboardPeriodWithinLimit, dashboardSummary, nextRevenueGoal } from '../../supabase/functions/tesla-api/dashboard';
test('Tesla accepts exactly R$5 through R$2000 daily', () => { assert.equal(validBudget(5),true); assert.equal(validBudget(2000),true); assert.equal(validBudget(205.05),true); assert.equal(validBudget(4.99),false); assert.equal(validBudget(2000.01),false); assert.equal(validBudget('20'),false); assert.equal(validBudget(20.001),false); });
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
test('Tesla dashboard uses the exact app profit formula and includes unattributed sales', () => {
  const sales=[
    {created_at:'2026-12-05T12:00:00.000Z',amount:100,status:'approved',platform:'AdsROI',campaign_id:null,raw_data:{product:{type:'principal'}}},
    {created_at:'2026-12-05T12:01:00.000Z',amount:20,status:'paid',platform:'AdsROI',raw_data:{product:{type:'bump',price:20}}},
    {created_at:'2026-12-05T12:02:00.000Z',amount:30,status:'approved',platform:'AdsROI',raw_data:{product:{type:'upsell'}}},
    {created_at:'2026-12-05T12:03:00.000Z',amount:10,status:'pending',platform:'AdsROI'},
    {created_at:'2026-12-05T12:04:00.000Z',amount:5,status:'refunded',platform:'AdsROI'},
    {created_at:'2026-12-05T12:05:00.000Z',amount:0,status:'approved',platform:'AdsROI'},
    {created_at:'2026-12-04T12:00:00.000Z',amount:50,status:'approved',platform:'AdsROI',raw_data:{product:{type:'principal'}}},
  ];
  const result=dashboardSummary(sales,[{platform:'adsroi',fee_per_sale:1,fee_per_orderbump:0.5}],100,0.12,'2026-12-05','2026-12-05','2026-12-05T03:00:00.000Z','2026-12-06T02:59:59.999Z');
  assert.equal(result.faturamento,147.5);assert.equal(result.gastos,112);assert.equal(result.lucro,35.5);
  assert.ok(Math.abs((result.roi ?? 0)-147.5/112)<1e-12);assert.ok(Math.abs(result.cpa_medio-112/3)<1e-12);assert.ok(Math.abs(result.ticket_medio-147.5/3)<1e-12);
  assert.ok(Math.abs(result.margem-(147.5-112)/147.5*100)<1e-12);assert.equal(result.taxa_aprovacao,60);
  assert.equal(result.vendas,3);assert.equal(result.vendas_front,1);assert.equal(result.vendas_order_bump,1);assert.equal(result.vendas_upsell,1);
  assert.equal(result.receita_order_bump_upsell,48.5);assert.equal(result.vendas_pendentes,10);assert.equal(result.reembolsos,5);
  assert.equal(result.faturado_acumulado,196.5);assert.equal(result.meta_acumulado,1000);assert.deepEqual(result.periodo,{since:'2026-12-05',until:'2026-12-05'});assert.equal(result.currency,'BRL');
});
test('Tesla dashboard returns empty-state values without inventing revenue or ROI', () => {
  const result=dashboardSummary([],[],0,0.12,'2026-12-05','2026-12-05','2026-12-05T03:00:00.000Z','2026-12-06T02:59:59.999Z');
  assert.equal(result.faturamento,0);assert.equal(result.gastos,0);assert.equal(result.lucro,0);assert.equal(result.roi,null);assert.equal(result.cpa_medio,0);assert.equal(result.margem,0);assert.equal(result.taxa_aprovacao,0);assert.equal(result.meta_acumulado,1000);
});
test('Tesla dashboard accepts 93 inclusive days and rejects 94', () => {
  assert.equal(dashboardPeriodWithinLimit('2026-01-01','2026-04-03'),true);assert.equal(dashboardPeriodWithinLimit('2026-01-01','2026-04-04'),false);
});
test('Tesla dashboard keeps the same infinite revenue goal sequence', () => {
  assert.equal(nextRevenueGoal(999.99),1000);assert.equal(nextRevenueGoal(1000),10000);assert.equal(nextRevenueGoal(10000000),50000000);
});
