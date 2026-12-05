import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { KeyRound, Plus, Trash2, Copy, Save, BookOpen, RefreshCw } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { getViewAs } from '@/lib/viewAs';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { toast } from 'sonner';
export function TeslaIntegration(){
  const {user}=useAuth();
  const [keys,setKeys]=useState<{id:string;nome:string;ativa:boolean;criada_em:string}[]>([]);
  const [name,setName]=useState('Tesla'),[secret,setSecret]=useState<string|null>(null),[busy,setBusy]=useState(false),[loading,setLoading]=useState(true);
  const [url,setUrl]=useState(''),[enabled,setEnabled]=useState(false);
  const [deliveries,setDeliveries]=useState<{id:string;created_at:string;resultado:string}[]>([]);
  const readOnly=Boolean(getViewAs());
  const load=useCallback(async()=>{if(!user)return;setLoading(true);try{
    const [k,w,d]=await Promise.all([supabase.from('api_keys').select('id,nome,ativa,criada_em').eq('user_id',user.id).order('criada_em',{ascending:false}),supabase.from('agent_webhooks').select('url,ativa').eq('user_id',user.id).maybeSingle(),supabase.from('agent_webhook_deliveries').select('id,created_at,resultado').eq('user_id',user.id).order('created_at',{ascending:false}).limit(10)]);
    if(k.error||w.error||d.error)throw new Error();setKeys(k.data ?? []);setUrl(w.data?.url ?? '');setEnabled(w.data?.ativa ?? false);setDeliveries(d.data ?? []);
  }catch{toast.error('Não foi possível carregar a integração Tesla.');}finally{setLoading(false);}},[user]);
  useEffect(()=>{void load();},[load]);
  const create=async()=>{if(readOnly||!name.trim())return;setBusy(true);try{
    const bytes=crypto.getRandomValues(new Uint8Array(32));const value='tesla_'+Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
    const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value));
    const key_hash=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
    const {error}=await supabase.functions.invoke('tesla-api/manage',{body:{action:'create-key',nome:name.trim(),key_hash}});
    if(error)throw error;setSecret(value);await load();toast.success('Chave criada');
  }catch{toast.error('Não foi possível criar a chave.');}finally{setBusy(false);}};
  const revoke=async(id:string)=>{if(readOnly||!user)return;setBusy(true);try{const {error}=await supabase.from('api_keys').update({ativa:false}).eq('id',id).eq('user_id',user.id);if(error)throw error;await load();toast.success('Chave revogada');}catch{toast.error('Não foi possível revogar a chave.');}finally{setBusy(false);}};
  const save=async()=>{if(readOnly)return;try{const u=new URL(url);if(u.protocol!=='https:')throw new Error();}catch{toast.error('Informe uma URL HTTPS pública.');return;}setBusy(true);try{const {error}=await supabase.functions.invoke('tesla-api/manage',{body:{action:'save-webhook',url,ativa:enabled}});if(error)throw error;toast.success('Webhook salvo');await load();}catch{toast.error('Não foi possível salvar. Use um endereço HTTPS público.');}finally{setBusy(false);}};
  return <div className="space-y-6">
    <div className="flex flex-wrap justify-between gap-3"><h2 className="text-xl font-semibold flex items-center gap-2"><KeyRound className="h-5 w-5 text-primary"/>API Tesla</h2><Button variant="outline" asChild><Link to="/integracao"><BookOpen className="mr-2 h-4 w-4"/>Documentação</Link></Button></div>
    <section className="space-y-4 border-b border-border pb-6"><h3 className="font-semibold">Chaves de acesso</h3><div className="flex flex-wrap items-end gap-3"><div className="space-y-2 flex-1 min-w-48"><Label htmlFor="tesla-key-name">Nome da chave</Label><Input id="tesla-key-name" maxLength={80} value={name} onChange={e=>setName(e.target.value)}/></div><Button disabled={busy||loading||readOnly||!name.trim()} onClick={create}><Plus className="mr-2 h-4 w-4"/>Gerar chave</Button></div>
      {loading?<p className="text-muted-foreground">Carregando...</p>:keys.length===0?<p className="text-muted-foreground">Nenhuma chave cadastrada.</p>:<div className="divide-y divide-border">{keys.map(k=><div key={k.id} className="flex items-center justify-between gap-3 py-3"><div className="min-w-0"><p className="font-medium break-words">{k.nome}</p><p className="text-sm text-muted-foreground">{new Date(k.criada_em).toLocaleString('pt-BR')}</p></div><div className="flex items-center gap-2"><Badge variant="outline" className={k.ativa?'text-success':'text-muted-foreground'}>{k.ativa?'Ativa':'Revogada'}</Badge><Button title="Revogar chave" aria-label={`Revogar ${k.nome}`} size="icon" variant="ghost" disabled={!k.ativa||busy||readOnly} onClick={()=>revoke(k.id)}><Trash2 className="h-4 w-4 text-destructive"/></Button></div></div>)}</div>}
    </section>
    <section className="space-y-4"><h3 className="font-semibold">Webhook de saída</h3><div className="space-y-2"><Label htmlFor="tesla-webhook">URL do Tesla</Label><Input id="tesla-webhook" type="url" placeholder="https://seu-assistente.com/eventos" value={url} onChange={e=>setUrl(e.target.value)} disabled={readOnly} maxLength={2048}/></div><div className="flex justify-between gap-3"><div className="flex items-center gap-2"><Switch id="tesla-webhook-enabled" checked={enabled} onCheckedChange={setEnabled} disabled={readOnly}/><Label htmlFor="tesla-webhook-enabled">Notificações ativadas</Label></div><Button onClick={save} disabled={busy||readOnly||loading||!url}><Save className="mr-2 h-4 w-4"/>Salvar webhook</Button></div></section>
    <section className="space-y-3"><div className="flex justify-between items-center"><h3 className="font-semibold">Últimas entregas</h3><Button size="icon" variant="ghost" aria-label="Atualizar entregas" onClick={load}><RefreshCw className="h-4 w-4"/></Button></div>{deliveries.length?deliveries.map(d=><div key={d.id} className="flex justify-between gap-3 text-sm border-b border-border py-2"><span>{new Date(d.created_at).toLocaleString('pt-BR')}</span><span className={d.resultado==='sent'?'text-success':'text-destructive'}>{d.resultado==='sent'?'Enviado':d.resultado==='pending'?'Pendente':'Falha na entrega'}</span></div>):<p className="text-sm text-muted-foreground">Nenhuma entrega registrada.</p>}</section>
    <Dialog open={secret!==null} onOpenChange={open=>{if(!open)setSecret(null);}}><DialogContent><DialogHeader><DialogTitle>Chave criada</DialogTitle><DialogDescription>Copie agora para o Tesla. Esta chave não poderá ser consultada novamente. Guarde-a como variável de ambiente, nunca no código.</DialogDescription></DialogHeader><Input aria-label="Nova chave Tesla" type="password" value={secret ?? ''} readOnly autoComplete="off"/><Button onClick={async()=>{if(!secret)return;try{await navigator.clipboard.writeText(secret);toast.success('Chave copiada');}catch{toast.error('Não foi possível copiar.');}}}><Copy className="mr-2 h-4 w-4"/>Copiar chave</Button><Button variant="outline" onClick={()=>setSecret(null)}>Já guardei a chave</Button></DialogContent></Dialog>
  </div>;
}
