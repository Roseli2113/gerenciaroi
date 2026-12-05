import { useEffect, useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { RefreshCw } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatBRL } from '@/lib/formatBRL';
import type { Tables } from '@/integrations/supabase/types';
export function TeslaActions(){
  const {user}=useAuth();const [rows,setRows]=useState<Tables<'agent_actions'>[]>([]),[loading,setLoading]=useState(false),[error,setError]=useState(false),[page,setPage]=useState(0);
  const load=useCallback(async()=>{if(!user)return;setLoading(true);const {data,error}=await supabase.from('agent_actions').select('*').eq('user_id',user.id).order('data',{ascending:false}).range(page*50,page*50+49);setError(Boolean(error));setRows(data ?? []);setLoading(false);},[user,page]);
  useEffect(()=>{void load();},[load]);
  const value=(r:Tables<'agent_actions'>,v:unknown)=>r.acao==='budget'&&typeof v==='number'?formatBRL(v):v==='ACTIVE'?'Ativo':v==='PAUSED'?'Pausado':String(v ?? '—');
  return <div className="space-y-4 p-4"><div className="flex justify-between items-center"><h2 className="font-semibold">Ações do Tesla</h2><Button variant="outline" size="sm" disabled={loading} onClick={load}><RefreshCw className="mr-2 h-4 w-4"/>Atualizar histórico</Button></div>{error?<p className="text-destructive">Não foi possível carregar o histórico.</p>:loading?<p className="text-muted-foreground">Carregando...</p>:!rows.length?<p className="text-muted-foreground">Nenhuma ação registrada.</p>:<div className="overflow-x-auto"><Table><TableHeader><TableRow>{['Data','Endpoint','Conjunto','Ação','Antes','Depois','Resultado'].map(h=><TableHead key={h}>{h}</TableHead>)}</TableRow></TableHeader><TableBody>{rows.map(r=><TableRow key={r.id}><TableCell className="whitespace-nowrap">{new Date(r.data).toLocaleString('pt-BR')}</TableCell><TableCell>{r.endpoint}</TableCell><TableCell>{r.adset_id ?? '—'}</TableCell><TableCell>{r.acao==='budget'?'Orçamento':r.acao==='pause'?'Pausar':'Retomar'}</TableCell><TableCell className="whitespace-nowrap">{value(r,r.valor_antigo)}</TableCell><TableCell className="whitespace-nowrap">{value(r,r.valor_novo)}</TableCell><TableCell className={r.resultado==='success'?'text-success':'text-destructive'}>{r.resultado==='success'?'Sucesso':r.resultado==='pending'?'Confirmação pendente':'Falha ou não confirmado'}</TableCell></TableRow>)}</TableBody></Table></div>}<div className="flex justify-end gap-2"><Button variant="outline" disabled={page===0||loading} onClick={()=>setPage(p=>p-1)}>Anterior</Button><Button variant="outline" disabled={rows.length<50||loading} onClick={()=>setPage(p=>p+1)}>Próxima</Button></div></div>;
}
