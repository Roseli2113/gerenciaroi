import { useState, useEffect, useMemo } from 'react';
import { MainLayout } from '@/components/layout/MainLayout';
import { formatBRL } from '@/lib/formatBRL';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Switch } from '@/components/ui/switch';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { 
  RefreshCw, Building2, LayoutGrid, Layers, FileText, AlertCircle, Loader2, Pencil, Edit3, Settings, ArrowUp, ArrowDown, ChevronDown, ChevronUp, Maximize2, Minimize2, ShieldAlert, MoreVertical, BarChart3, Copy, Pin, Filter, Trash2, Power, PowerOff, CalendarIcon
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { format, startOfDay, endOfDay } from 'date-fns';
import { getDateRange, PeriodKey } from '@/hooks/useDashboardFilters';
import { ptBR } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { useMetaCampaigns, Campaign, AdSet, Ad } from '@/hooks/useMetaCampaigns';
import { Link } from 'react-router-dom';
import { useTrialGuard } from '@/hooks/useTrialGuard';
import { EditBudgetDialog } from '@/components/campaigns/EditBudgetDialog';
import { BulkBudgetDialog } from '@/components/campaigns/BulkBudgetDialog';
import { EditAdSetBudgetDialog } from '@/components/campaigns/EditAdSetBudgetDialog';
import { EditCampaignNameDialog } from '@/components/campaigns/EditCampaignNameDialog';
import { ColumnCustomizationDialog, ColumnConfig, ALL_COLUMNS, DEFAULT_VISIBLE } from '@/components/campaigns/ColumnCustomizationDialog';
import { MetricTooltip } from '@/components/campaigns/MetricTooltip';
import { DuplicateCampaignDialog } from '@/components/campaigns/DuplicateCampaignDialog';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useSales } from '@/hooks/useSales';
import { normalizeAttributionName, useSalesAttribution } from '@/hooks/useSalesAttribution';
import { campaignFinancials } from '@/lib/campaignFinancials';
import { AssignSaleDialog } from '@/components/campaigns/AssignSaleDialog';
import { TeslaActions } from '@/components/campaigns/TeslaActions';

type TabType = 'contas' | 'campanhas' | 'conjuntos' | 'anuncios' | 'tesla';

const COLUMNS_STORAGE_KEY = 'campaigns-columns-config';

interface ActiveAccount {
  id: string;
  name: string;
  account_id: string;
  is_active: boolean;
}

const Campaigns = () => {
  const { user } = useAuth();
  const { isTrialExpired, daysRemaining } = useTrialGuard();
  const [activeTab, setActiveTab] = useState<TabType>('campanhas');
  const [selectedItems, setSelectedItems] = useState<string[]>([]);
  const [filterPeriod, setFilterPeriod] = useState<string>('today');
  const [customDateFrom, setCustomDateFrom] = useState<Date | undefined>(undefined);
  const [customDateTo, setCustomDateTo] = useState<Date | undefined>(undefined);

  // Map Meta-style preset keys (used by API + UI) to internal PeriodKey of getDateRange
  const toPeriodKey = (p: string): PeriodKey => {
    switch (p) {
      case 'last_7d': return '7days';
      case 'last_30d': return '30days';
      case 'this_month': return 'thisMonth';
      case 'last_month': return 'lastMonth';
      default: return p as PeriodKey;
    }
  };

  const periodRange = useMemo(() => {
    if (filterPeriod === 'custom' && customDateFrom && customDateTo) {
      return { startDate: startOfDay(customDateFrom), endDate: endOfDay(customDateTo) };
    }
    return getDateRange(toPeriodKey(filterPeriod));
  }, [filterPeriod, customDateFrom, customDateTo]);

  const { sales, refreshSales } = useSales({
    startDate: periodRange.startDate,
    endDate: periodRange.endDate,
  });
  const { attribution, refreshAttribution } = useSalesAttribution(periodRange.startDate, periodRange.endDate);

  const customDateRange = useMemo(() => {
    if (filterPeriod === 'custom' && customDateFrom && customDateTo) {
      return {
        since: format(customDateFrom, 'yyyy-MM-dd'),
        until: format(customDateTo, 'yyyy-MM-dd'),
      };
    }
    return undefined;
  }, [filterPeriod, customDateFrom, customDateTo]);
  const [bulkEditingBudget, setBulkEditingBudget] = useState<{ ids: string[]; type: 'campaign' | 'adset' } | null>(null);
  const [togglingIds, setTogglingIds] = useState<Set<string>>(new Set());
  const [editingCampaign, setEditingCampaign] = useState<Campaign | null>(null);
  const [editingAdSet, setEditingAdSet] = useState<AdSet | null>(null);
  const [editingCampaignName, setEditingCampaignName] = useState<Campaign | null>(null);
  const [saleAssignment, setSaleAssignment] = useState<{ campaignId?: string } | null>(null);
  const [editingAdName, setEditingAdName] = useState<Ad | null>(null);
  const [editingAdSetName, setEditingAdSetName] = useState<AdSet | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [filterName, setFilterName] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('any');
  const [filterAccount, setFilterAccount] = useState<string>('any');
  const [showColumnDialog, setShowColumnDialog] = useState(false);
  const [activeAccounts, setActiveAccounts] = useState<ActiveAccount[]>([]);
  const [pinnedIds, setPinnedIds] = useState<Set<string>>(new Set());
  const [filterSelectedOnly, setFilterSelectedOnly] = useState(false);
  const [duplicatingItem, setDuplicatingItem] = useState<{ id: string; name: string; type: 'campaign' | 'adset' | 'ad' } | null>(null);
  const [deletingItem, setDeletingItem] = useState<{ id: string; name: string; type: 'campaign' | 'adset' | 'ad' } | null>(null);
  const [columnConfig, setColumnConfig] = useState<ColumnConfig[]>(() => {
    const saved = localStorage.getItem(COLUMNS_STORAGE_KEY);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return [];
      }
    }
    return ALL_COLUMNS.map(col => ({
      ...col,
      visible: DEFAULT_VISIBLE.includes(col.id)
    }));
  });
  
  const {
    campaigns, adSets, ads, isLoading, isLoadingAdSets, isLoadingAds, loadErrors,
    fetchCampaigns, fetchAdSets, fetchAds, refreshAll,
    toggleCampaignStatus, toggleAdSetStatus, toggleAdStatus,
    updateCampaignBudget, updateAdSetBudget, updateCampaignName, updateAdName, updateAdSetName,
    duplicateItem, deleteItem,
    getLastUpdatedText, hasActiveAccount,
    selectedCampaignIds, selectedAdSetIds, setSelectedCampaignIds, setSelectedAdSetIds
  } = useMetaCampaigns(filterPeriod === 'custom' ? 'today' : filterPeriod, customDateRange);

  // Load active accounts
  useEffect(() => {
    const loadActiveAccounts = async () => {
      if (!user) return;
      
      const { data } = await supabase
        .from('meta_ad_accounts')
        .select('id, name, account_id, is_active')
        .eq('user_id', user.id)
        .eq('is_active', true);

      if (data) {
        setActiveAccounts(data);
      }
    };

    loadActiveAccounts();
  }, [user]);

  // Untracked sales: approved/paid sales with no UTM source in raw_data, filtered by selected period
  const untrackedCount = useMemo(() => {
    const periodRange = (() => {
      if (filterPeriod === 'custom' && customDateFrom && customDateTo) {
        return { startDate: startOfDay(customDateFrom), endDate: endOfDay(customDateTo) };
      }
      return getDateRange(toPeriodKey(filterPeriod));
    })();

    return sales.filter(s => {
      if (s.status !== 'approved' && s.status !== 'paid') return false;
      // Ignore internal SaaS subscription payments (AdsROI) — not customer sales from Meta Ads
      if (String(s.platform || '').toLowerCase() === 'adsroi') return false;
      const saleDate = new Date(s.created_at);
      if (saleDate < periodRange.startDate || saleDate > periodRange.endDate) return false;
      // If sale already has a campaign_id, it's tracked
      if (s.campaign_id) return false;
      const raw = s.raw_data as Record<string, unknown> | null;
      if (!raw) return true;
      // Check top-level and nested tracking object for UTM data
      const tracking = (raw.tracking && typeof raw.tracking === 'object' ? raw.tracking : {}) as Record<string, unknown>;
      const src = raw.utm_source || raw.source || raw.fbclid || tracking.utm_source || tracking.fbclid;
      // If utm_campaign exists and is not 'organic', consider it tracked
      const camp = raw.utm_campaign || tracking.utm_campaign;
      if (camp && camp !== 'organic') return false;
      return !src;
    }).length;
  }, [sales, filterPeriod, customDateFrom, customDateTo]);

  // Clear selected items when switching tabs
  useEffect(() => {
    setSelectedItems([]);
  }, [activeTab]);

  // Keep the full hierarchy loaded because campaign totals depend on child adsets/ads rollups.
  useEffect(() => {
    if (hasActiveAccount) {
      fetchAdSets();
      fetchAds();
    }
  }, [hasActiveAccount, fetchAdSets, fetchAds]);

  const handleToggleStatus = async (id: string, currentStatus: boolean, type: 'campaign' | 'adset' | 'ad') => {
    setTogglingIds(prev => new Set(prev).add(id));
    if (type === 'campaign') await toggleCampaignStatus(id, !currentStatus);
    else if (type === 'adset') await toggleAdSetStatus(id, !currentStatus);
    else await toggleAdStatus(id, !currentStatus);
    setTogglingIds(prev => { const s = new Set(prev); s.delete(id); return s; });
  };

  const handleSelectCampaign = (campaignId: string) => {
    setSelectedCampaignIds(prev => 
      prev.includes(campaignId) ? prev.filter(id => id !== campaignId) : [...prev, campaignId]
    );
    setSelectedAdSetIds([]); // Reset adset selection when campaign selection changes
  };

  const handleSelectAdSet = (adsetId: string) => {
    setSelectedAdSetIds(prev =>
      prev.includes(adsetId) ? prev.filter(id => id !== adsetId) : [...prev, adsetId]
    );
  };

  const formatCurrency = formatBRL;
  const formatPercent = (v: number | null) => v === null ? 'N/A' : `${v.toFixed(2).replace('.', ',')}%`;
  const formatNumber = (v: number) => v.toLocaleString('pt-BR');

  const handleRefresh = async () => {
    await Promise.all([refreshAll(), refreshSales(), refreshAttribution()]);
  };

  const handleSaveColumns = (newColumns: ColumnConfig[]) => {
    setColumnConfig(newColumns);
    localStorage.setItem(COLUMNS_STORAGE_KEY, JSON.stringify(newColumns));
  };

  if (isTrialExpired) {
    return (
      <MainLayout title="Campanhas">
        <div className="flex flex-col items-center justify-center py-16 px-4">
          <ShieldAlert className="w-16 h-16 text-warning mb-4" />
          <h2 className="text-xl font-semibold text-foreground mb-2">Período de teste expirado</h2>
          <p className="text-muted-foreground text-center mb-6 max-w-md">
            Seu período de teste gratuito de 14 dias terminou. Para continuar usando as campanhas e todos os recursos do sistema, assine um dos nossos planos.
          </p>
          <Button asChild className="gradient-primary text-primary-foreground">
            <Link to="/subscription">Ver Planos e Assinar</Link>
          </Button>
        </div>
      </MainLayout>
    );
  }

  if (!hasActiveAccount) {
    return (
      <MainLayout title="Campanhas">
        <Tabs value={activeTab === 'tesla' ? 'tesla' : 'campanhas'} onValueChange={v => setActiveTab(v as TabType)}>
          <TabsList><TabsTrigger value="campanhas">Campanhas</TabsTrigger><TabsTrigger value="tesla">Ações do Tesla</TabsTrigger></TabsList>
        </Tabs>
        {activeTab === 'tesla' ? <TeslaActions /> :
        <div className="flex flex-col items-center justify-center py-16 px-4">
          <AlertCircle className="w-16 h-16 text-muted-foreground mb-4" />
          <h2 className="text-xl font-semibold text-foreground mb-2">Nenhuma conta de anúncios ativa</h2>
          <p className="text-muted-foreground text-center mb-6 max-w-md">
            Para visualizar suas campanhas, primeiro conecte e ative uma conta de anúncios do Meta Ads na página de Integrações.
          </p>
          <Button asChild><Link to="/integrations">Ir para Integrações</Link></Button>
        </div>}
      </MainLayout>
    );
  }

  const currentLoading = activeTab === 'campanhas' ? isLoading : activeTab === 'conjuntos' ? isLoadingAdSets : isLoadingAds;
  const currentData = activeTab === 'campanhas' ? campaigns : activeTab === 'conjuntos' ? adSets : ads;

  // Get filtered data based on selection
  const getFilteredAdSets = () => {
    let filtered = selectedCampaignIds.length > 0 
      ? adSets.filter(as => as.campaignId && selectedCampaignIds.includes(as.campaignId)) 
      : adSets;
    return filtered.filter(as => as.spent > 0);
  };

  const getFilteredAds = () => {
    let filtered = ads;
    
    if (selectedAdSetIds.length > 0) {
      // Filter by selected ad sets
      filtered = filtered.filter(ad => ad.adsetId && selectedAdSetIds.includes(ad.adsetId));
    } else if (selectedCampaignIds.length > 0) {
      // Filter by selected campaigns via their ad sets
      const adSetIdsFromCampaigns = adSets
        .filter(as => as.campaignId && selectedCampaignIds.includes(as.campaignId))
        .map(as => as.id);
      filtered = filtered.filter(ad => ad.adsetId && adSetIdsFromCampaigns.includes(ad.adsetId));
    }
    
    return filtered.filter(ad => ad.spent > 0);
  };

  // Merge webhook sales attribution with Meta Ads data.
  // Uses ID first and falls back to normalized UTM names when duplicated Meta entities changed IDs.
  // Rollup up: campaign totals = max(direct, sum of child adsets); adset = max(direct, sum of child ads).
  // Rollup down: when campaign has more direct sales than its adsets sum, distribute the leftover
  // to the adset with highest spend (and same for adset -> ads), so Campaign totals == sum(AdSets).
  const mergeAttribution = (items: (Campaign | AdSet | Ad)[], tab: TabType) => {
    const emptyAttr = () => ({ sales: 0, revenue: 0, refundedSales: 0, declinedSales: 0 });

    const sumAttr = (a: ReturnType<typeof emptyAttr>, b: ReturnType<typeof emptyAttr>) => ({
      sales: a.sales + b.sales,
      revenue: a.revenue + b.revenue,
      refundedSales: a.refundedSales + b.refundedSales,
      declinedSales: a.declinedSales + b.declinedSales,
    });

    const maxAttr = (a: ReturnType<typeof emptyAttr>, b: ReturnType<typeof emptyAttr>) => ({
      sales: Math.max(a.sales, b.sales),
      revenue: Math.max(a.revenue, b.revenue),
      refundedSales: Math.max(a.refundedSales, b.refundedSales),
      declinedSales: Math.max(a.declinedSales, b.declinedSales),
    });

    // Count how many entities share each normalized name. The name fallback can only be used
    // when the name is unique — otherwise the same sales get duplicated across every entity.
    const countNames = (names: (string | null)[]) => {
      const m = new Map<string, number>();
      for (const n of names) {
        if (!n) continue;
        m.set(n, (m.get(n) ?? 0) + 1);
      }
      return m;
    };
    const campaignNameCounts = countNames(campaigns.map(c => normalizeAttributionName(c.name)));
    const adSetNameCounts = countNames(adSets.map(a => normalizeAttributionName(a.name)));
    const adNameCounts = countNames(ads.map(a => normalizeAttributionName(a.name)));

    const isEmptyAttr = (a: ReturnType<typeof emptyAttr>) =>
      a.sales === 0 && a.revenue === 0 && a.refundedSales === 0 && a.declinedSales === 0;

    const getCampaignDirectAttr = (campaign: Campaign) => {
      const idAttr = attribution.byCampaignId.get(campaign.id) ?? emptyAttr();
      if (!isEmptyAttr(idAttr)) return idAttr;
      const nameKey = normalizeAttributionName(campaign.name);
      if (!nameKey || (campaignNameCounts.get(nameKey) ?? 0) !== 1) return idAttr;
      return attribution.byCampaignName.get(nameKey) ?? idAttr;
    };

    // Ad sets and ads are matched ONLY by Meta ID. Generic names (e.g. "ADS-01", "CONJUNTO-01")
    // repeat across campaigns, so a name fallback attributed sales from other campaigns.
    void adSetNameCounts; void adNameCounts;
    const getAdSetDirectAttr = (adSet: AdSet) =>
      attribution.byAdSetId.get(adSet.id) ?? emptyAttr();

    const getAdDirectAttr = (ad: Ad) =>
      attribution.byAdId.get(ad.id) ?? emptyAttr();


    // Build effective adset attribution: max(direct, sum of children ads) — rollup UP from ads
    const effectiveAdSetAttr = new Map<string, ReturnType<typeof emptyAttr>>();
    for (const as of adSets) {
      const direct = getAdSetDirectAttr(as);
      const childAds = ads.filter(ad => ad.adsetId === as.id);
      const adSum = childAds.reduce((acc, ad) => sumAttr(acc, getAdDirectAttr(ad)), emptyAttr());
      effectiveAdSetAttr.set(as.id, maxAttr(direct, adSum));
    }
    // Distribute campaign leftovers to top-spend adset
    const campaignIds = new Set(campaigns.map(c => c.id));
    for (const cid of campaignIds) {
      const campaign = campaigns.find(c => c.id === cid);
      if (!campaign) continue;
      const direct = getCampaignDirectAttr(campaign);
      const children = adSets.filter(as => as.campaignId === cid);
      if (children.length === 0) continue;
      const childSum = children.reduce((acc, as) => sumAttr(acc, effectiveAdSetAttr.get(as.id) ?? emptyAttr()), emptyAttr());
      const leftover = {
        sales: Math.max(0, direct.sales - childSum.sales),
        revenue: Math.max(0, direct.revenue - childSum.revenue),
        refundedSales: Math.max(0, direct.refundedSales - childSum.refundedSales),
        declinedSales: Math.max(0, direct.declinedSales - childSum.declinedSales),
      };
      if (leftover.sales === 0 && leftover.revenue === 0 && leftover.refundedSales === 0 && leftover.declinedSales === 0) continue;
      const target = [...children].sort((a, b) => b.spent - a.spent)[0];
      effectiveAdSetAttr.set(target.id, sumAttr(effectiveAdSetAttr.get(target.id) ?? emptyAttr(), leftover));
    }

    // Build effective ad attribution similarly (direct + leftover from parent adset)
    const effectiveAdAttr = new Map<string, ReturnType<typeof emptyAttr>>();
    for (const ad of ads) {
      effectiveAdAttr.set(ad.id, { ...getAdDirectAttr(ad) });
    }
    for (const as of adSets) {
      const direct = effectiveAdSetAttr.get(as.id);
      if (!direct) continue;
      const children = ads.filter(ad => ad.adsetId === as.id);
      if (children.length === 0) continue;
      const childSum = children.reduce((acc, ad) => sumAttr(acc, effectiveAdAttr.get(ad.id) ?? emptyAttr()), emptyAttr());
      const leftover = {
        sales: Math.max(0, direct.sales - childSum.sales),
        revenue: Math.max(0, direct.revenue - childSum.revenue),
        refundedSales: Math.max(0, direct.refundedSales - childSum.refundedSales),
        declinedSales: Math.max(0, direct.declinedSales - childSum.declinedSales),
      };
      if (leftover.sales === 0 && leftover.revenue === 0 && leftover.refundedSales === 0 && leftover.declinedSales === 0) continue;
      const target = [...children].sort((a, b) => b.spent - a.spent)[0];
      effectiveAdAttr.set(target.id, sumAttr(effectiveAdAttr.get(target.id) ?? emptyAttr(), leftover));
    }

    // Effective campaign attribution: sum of its (effective) adsets, or direct if no adsets
    const effectiveCampaignAttr = new Map<string, ReturnType<typeof emptyAttr>>();
    for (const c of campaigns) {
      const children = adSets.filter(as => as.campaignId === c.id);
      if (children.length === 0) {
        effectiveCampaignAttr.set(c.id, { ...getCampaignDirectAttr(c) });
      } else {
        const sum = children.reduce((acc, as) => sumAttr(acc, effectiveAdSetAttr.get(as.id) ?? emptyAttr()), emptyAttr());
        const direct = getCampaignDirectAttr(c);
        effectiveCampaignAttr.set(c.id, maxAttr(sum, direct));
      }
    }

    // Manual traffic assignments belong only to the campaign, never invented child ads.
    for (const [id, manual] of attribution.manualByCampaignId) {
      effectiveCampaignAttr.set(id, sumAttr(effectiveCampaignAttr.get(id) ?? emptyAttr(), manual));
    }
    // Explicit child assignments are added AFTER automatic rollups, so they cannot
    // leak to siblings or be counted twice in the campaign total.
    for (const [id, manual] of attribution.manualByAdSetId) {
      effectiveAdSetAttr.set(id, sumAttr(effectiveAdSetAttr.get(id) ?? emptyAttr(), manual));
    }
    for (const [id, manual] of attribution.manualByAdId) {
      effectiveAdAttr.set(id, sumAttr(effectiveAdAttr.get(id) ?? emptyAttr(), manual));
    }

    const pickAttr = (id: string) => {
      if (tab === 'campanhas') return effectiveCampaignAttr.get(id) ?? emptyAttr();
      if (tab === 'conjuntos') return effectiveAdSetAttr.get(id) ?? emptyAttr();
      return effectiveAdAttr.get(id) ?? emptyAttr();
    };

    return items.map(item => {
      const attr = pickAttr(item.id);
      return {
        ...item,
        ...campaignFinancials(item.spent, attr),
      };
    });
  };

  const rawDisplayData = mergeAttribution(
    activeTab === 'campanhas' ? campaigns : 
    activeTab === 'conjuntos' ? getFilteredAdSets() : 
    getFilteredAds(),
    activeTab
  );

  // Apply filters
  const filteredData = rawDisplayData.filter(item => {
    // Name filter
    if (filterName && !item.name.toLowerCase().includes(filterName.toLowerCase())) return false;
    // Status filter
    if (filterStatus === 'active' && !item.status) return false;
    if (filterStatus === 'paused' && item.status) return false;
    // Account filter (campaigns only)
    if (filterAccount !== 'any' && activeTab === 'campanhas' && 'accountId' in item && (item as Campaign).accountId !== filterAccount) return false;
    if (filterAccount !== 'any' && activeTab === 'conjuntos' && 'accountId' in item && (item as AdSet).accountId !== filterAccount) return false;
    return true;
  });

  // Apply pinning: pinned items first
  const sortedWithPins = [...filteredData].sort((a, b) => {
    const aPinned = pinnedIds.has(a.id);
    const bPinned = pinnedIds.has(b.id);
    if (aPinned && !bPinned) return -1;
    if (!aPinned && bPinned) return 1;
    return 0;
  });

  // Apply filter selected only
  const displayData = filterSelectedOnly && selectedItems.length > 0
    ? sortedWithPins.filter(item => selectedItems.includes(item.id))
    : sortedWithPins;

  // Get visible columns in correct order
  const visibleColumns = columnConfig.filter(c => c.visible);

  // Column data mapping for dynamic rendering
  const getColumnValue = (item: Campaign | AdSet | Ad, columnId: string, isSummary = false) => {
    switch (columnId) {
      case 'orcamento':
        if (activeTab === 'campanhas') {
          const campaign = item as Campaign;
          return campaign.budget ? (
            <div className="flex items-center justify-center gap-1" onClick={(e) => e.stopPropagation()}>
              <div>
                <span>{formatCurrency(campaign.budget)}</span>
                {campaign.budgetType && <span className="text-xs block">{campaign.budgetType === 'daily' ? 'Diário' : 'Total'}</span>}
              </div>
              <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => {
                if (selectedItems.length > 1 && selectedItems.includes(campaign.id)) {
                  setBulkEditingBudget({ ids: selectedItems, type: 'campaign' });
                } else {
                  setEditingCampaign(campaign);
                }
              }}>
                <Pencil className="w-3 h-3" />
              </Button>
            </div>
          ) : 'N/A';
        } else if (activeTab === 'conjuntos') {
          const adset = item as AdSet;
          return adset.budget ? (
            <div className="flex items-center justify-center gap-1" onClick={(e) => e.stopPropagation()}>
              <div>
                <span>{formatCurrency(adset.budget)}</span>
                {adset.budgetType && <span className="text-xs block">{adset.budgetType === 'daily' ? 'Diário' : 'Total'}</span>}
              </div>
              <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => {
                if (selectedItems.length > 1 && selectedItems.includes(adset.id)) {
                  setBulkEditingBudget({ ids: selectedItems, type: 'adset' });
                } else {
                  setEditingAdSet(adset);
                }
              }}>
                <Pencil className="w-3 h-3" />
              </Button>
            </div>
          ) : 'CBO';
        }
        return null;
      case 'gastos':
        return formatCurrency(item.spent);
      case 'impressoes':
        return formatNumber(item.impressions);
      case 'cpm':
        return item.cpm !== null ? formatCurrency(item.cpm) : 'N/A';
      case 'cliques':
        return formatNumber(item.clicks);
      case 'cpc':
        return item.cpc !== null ? formatCurrency(item.cpc) : 'N/A';
      case 'ctr':
        return formatPercent(item.ctr);
      case 'frequencia':
        return item.frequency !== null ? item.frequency.toFixed(2) : 'N/A';
      case 'hook':
      case 'playRateHook':
        return formatPercent(item.hookPlayRate);
      case 'holdRate':
        return formatPercent(item.holdRate);
      case 'cta':
        return formatNumber(item.ctaClicks);
      case 'visPag':
        return formatNumber(item.pageViews);
      case 'cpv':
        return item.cpv !== null ? formatCurrency(item.cpv) : 'N/A';
      case 'ic':
        return formatNumber(item.initiatedCheckout);
      case 'cpi':
        return item.costPerInitiatedCheckout !== null ? formatCurrency(item.costPerInitiatedCheckout) : 'N/A';
      case 'convCheck':
        return formatPercent(item.checkoutConversion);
      case 'vendas':
        return item.sales;
      case 'faturamento':
        return formatCurrency(item.revenue);
      case 'cpa':
        return item.cpa !== null ? formatCurrency(item.cpa) : 'N/A';
      case 'roas':
        return (
          <span className={cn(
            "font-medium",
            item.roas !== null && item.roas > 1 ? "text-success" : item.roas !== null && item.roas < 1 ? "text-[hsl(0,100%,60%)]" : ""
          )}>
            {item.roas !== null ? item.roas.toFixed(2) : 'N/A'}
          </span>
        );
      case 'lucro':
        return (
          <span className={cn(
            "font-medium", 
            item.profit > 0 ? "text-success" : item.profit < 0 ? "text-[hsl(0,100%,60%)]" : ""
          )}>
            {formatCurrency(item.profit)}
          </span>
        );
      case 'roi':
        return (
          <span className={cn(
            "font-medium", 
            item.roi !== null && item.roi > 1 ? "text-success" : item.roi !== null && item.roi < 1 ? "text-[hsl(0,100%,60%)]" : ""
          )}>
            {item.roi !== null ? item.roi.toFixed(2) : 'N/A'}
          </span>
        );
      case 'margem':
        return (
          <span className={cn(
            "font-medium", 
            item.margin !== null && item.margin > 0 ? "text-success" : item.margin !== null && item.margin < 0 ? "text-[hsl(0,100%,60%)]" : ""
          )}>
            {formatPercent(item.margin)}
          </span>
        );
      case 'vendasRecusadas':
        return <span className="text-[hsl(0,100%,60%)]">{item.declinedSales}</span>;
      case 'vendasReemb':
        return <span className="text-[hsl(0,100%,60%)]">{item.refundedSales}</span>;
      case 'con':
        // Taxa de conexão = Vis. de pág. / cliques (%)
        const conRate = item.clicks > 0 ? (item.pageViews / item.clicks) * 100 : null;
        return formatPercent(conRate);
      case 'icr':
        // Taxa de ICs = ICs / vis. de pág. (%)
        const icrRate = item.pageViews > 0 ? (item.initiatedCheckout / item.pageViews) * 100 : null;
        return formatPercent(icrRate);
      case 'vendasPendentes': {
        const todayStart = startOfDay(new Date()).toISOString();
        const itemId = (item as Campaign).id || '';
        const todayPending = sales.filter(s => s.status === 'pending' && s.created_at >= todayStart);
        const pendingForItem = todayPending.filter(s => (s as any).campaign_id === itemId);
        const pendingCount = isSummary ? todayPending.length : pendingForItem.length;
        return <span className="text-warning">{pendingCount}</span>;
      }
      case 'cpp': {
        const todayStart2 = startOfDay(new Date()).toISOString();
        const itemId2 = (item as Campaign).id || '';
        const todayPending2 = sales.filter(s => s.status === 'pending' && s.created_at >= todayStart2);
        const pendingForItem2 = isSummary
          ? todayPending2
          : todayPending2.filter(s => (s as any).campaign_id === itemId2);
        const pendingCount2 = pendingForItem2.length;
        return pendingCount2 > 0 ? formatCurrency(item.spent / pendingCount2) : 'N/A';
      }
      case 'conversao': {
        const rate = item.pageViews > 0 ? (item.sales / item.pageViews) * 100 : null;
        return formatPercent(rate);
      }
      case 'convCliques': {
        const rate = item.clicks > 0 ? (item.sales / item.clicks) * 100 : null;
        return formatPercent(rate);
      }
      case 'conversaoBody':
        return formatPercent(null);
      case 'vendasTotais':
        return item.sales + item.declinedSales + item.refundedSales;
      case 'cpt': {
        const totalCount = item.sales + item.declinedSales + item.refundedSales;
        return totalCount > 0 ? formatCurrency(item.spent / totalCount) : 'N/A';
      }
      default:
        return 'N/A';
    }
  };

  const getColumnLabel = (columnId: string) => {
    const col = ALL_COLUMNS.find(c => c.id === columnId);
    if (!col) return columnId.toUpperCase();
    // Extract short label from full label
    const label = col.label.split(' - ')[0].replace(/[\[\]]/g, '');
    return label.toUpperCase();
  };

  // Render Contas tab with active accounts
  const renderContasTable = () => {
    if (activeAccounts.length === 0) {
      return (
        <div className="flex flex-col items-center justify-center py-16">
          <Building2 className="w-12 h-12 text-muted-foreground mb-3" />
          <p className="text-muted-foreground">Nenhuma conta ativa encontrada</p>
        </div>
      );
    }

    // Use merged campaigns (real DB attribution) instead of Meta pixel data
    const mergedCampaigns = mergeAttribution(campaigns, 'campanhas') as typeof campaigns;

    // Helper to calculate metrics for a specific account
    const getAccountMetrics = (accountId: string) => {
      const acctCampaigns = mergedCampaigns.filter(c => c.accountId === accountId);
      const spent = acctCampaigns.reduce((sum, c) => sum + c.spent, 0);
      const sales = acctCampaigns.reduce((sum, c) => sum + c.sales, 0);
      const revenue = acctCampaigns.reduce((sum, c) => sum + c.revenue, 0);
      const profit = revenue - spent;
      const impressions = acctCampaigns.reduce((sum, c) => sum + c.impressions, 0);
      const clicks = acctCampaigns.reduce((sum, c) => sum + c.clicks, 0);
      const pageViews = acctCampaigns.reduce((sum, c) => sum + c.pageViews, 0);
      const ic = acctCampaigns.reduce((sum, c) => sum + c.initiatedCheckout, 0);
      const cpa = sales > 0 ? spent / sales : null;
      const roi = spent > 0 ? revenue / spent : null;
      const cpm = impressions > 0 ? (spent / impressions) * 1000 : null;
      const cpc = clicks > 0 ? spent / clicks : null;
      const ctr = impressions > 0 ? (clicks / impressions) * 100 : null;
      const freqCampaigns = acctCampaigns.filter(c => c.frequency !== null);
      const frequency = freqCampaigns.length > 0 
        ? freqCampaigns.reduce((sum, c) => sum + (c.frequency || 0), 0) / freqCampaigns.length 
        : null;
      const cpv = pageViews > 0 ? spent / pageViews : null;
      const cpi = ic > 0 ? spent / ic : null;
      const convCheck = ic > 0 ? (sales / ic) * 100 : null;
      const conRate = clicks > 0 ? (pageViews / clicks) * 100 : null;
      const icrRate = pageViews > 0 ? (ic / pageViews) * 100 : null;
      const margin = revenue > 0 ? ((revenue - spent) / revenue) * 100 : null;
      const roas = spent > 0 ? revenue / spent : null;
      return { spent, sales, revenue, profit, impressions, clicks, pageViews, ic, cpa, roi, cpm, cpc, ctr, frequency, cpv, cpi, convCheck, conRate, icrRate, margin, roas };
    };

    // Calculate totals from ALL merged campaigns for summary row
    const totalSpent = mergedCampaigns.reduce((sum, c) => sum + c.spent, 0);
    const totalSales = mergedCampaigns.reduce((sum, c) => sum + c.sales, 0);
    const totalRevenue = mergedCampaigns.reduce((sum, c) => sum + c.revenue, 0);
    const totalProfit = totalRevenue - totalSpent;
    const totalImpressions = mergedCampaigns.reduce((sum, c) => sum + c.impressions, 0);
    const totalClicks = mergedCampaigns.reduce((sum, c) => sum + c.clicks, 0);
    const totalPageViews = mergedCampaigns.reduce((sum, c) => sum + c.pageViews, 0);
    const totalIC = mergedCampaigns.reduce((sum, c) => sum + c.initiatedCheckout, 0);
    const avgCPA = totalSales > 0 ? totalSpent / totalSales : null;
    const avgROI = totalSpent > 0 ? totalRevenue / totalSpent : null;
    const avgCPM = totalImpressions > 0 ? (totalSpent / totalImpressions) * 1000 : null;
    const avgCPC = totalClicks > 0 ? totalSpent / totalClicks : null;
    const avgCTR = totalImpressions > 0 ? (totalClicks / totalImpressions) * 100 : null;
    const freqCount = mergedCampaigns.filter(c => c.frequency !== null).length;
    const avgFrequency = freqCount > 0
      ? mergedCampaigns.reduce((sum, c) => sum + (c.frequency || 0), 0) / freqCount
      : null;
    const avgCPV = totalPageViews > 0 ? totalSpent / totalPageViews : null;
    const avgCPI = totalIC > 0 ? totalSpent / totalIC : null;
    const convCheck = totalIC > 0 ? (totalSales / totalIC) * 100 : null;
    const conRate = totalClicks > 0 ? (totalPageViews / totalClicks) * 100 : null;
    const icrRate = totalPageViews > 0 ? (totalIC / totalPageViews) * 100 : null;
    const margin = totalRevenue > 0 ? ((totalRevenue - totalSpent) / totalRevenue) * 100 : null;
    const roas = totalSpent > 0 ? totalRevenue / totalSpent : null;

    return (
      <div className="w-full overflow-x-auto whitespace-nowrap" style={{ WebkitOverflowScrolling: 'touch' }}>
        <Table className="border-separate border-spacing-0">
          <TableHeader>
            <TableRow className="border-border hover:bg-transparent">
              <TableHead className="w-[48px] md:sticky md:left-0 bg-[#384157] md:z-20 border-r border-border"><Checkbox /></TableHead>
              <TableHead className="w-[60px] text-center font-semibold md:sticky md:left-[48px] bg-[#384157] md:z-20 border-r border-border">STATUS</TableHead>
              <TableHead className="font-semibold md:sticky md:left-[108px] bg-[#384157] md:z-20 min-w-[200px] border-r border-border md:shadow-[4px_0_6px_-2px_rgba(0,0,0,0.3)]">CONTA</TableHead>
              {visibleColumns.map((col, index) => (
                <TableHead 
                  key={col.id} 
                  className={cn(
                    "text-center font-semibold border-r border-border",
                    index === visibleColumns.length - 1 && "border-r-0"
                  )}
                >
                  <MetricTooltip metricId={col.id} label={getColumnLabel(col.id)} />
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {activeAccounts.map((account) => {
              const m = getAccountMetrics(account.account_id);
              return (
              <TableRow key={account.id} className="border-b border-border">
                <TableCell className="w-[48px] md:sticky md:left-0 bg-card md:z-10 border-r border-b border-border">
                  <Checkbox />
                </TableCell>
                <TableCell className="w-[60px] text-center md:sticky md:left-[48px] bg-card md:z-10 border-r border-b border-border">
                  <Switch checked={account.is_active} disabled />
                </TableCell>
                <TableCell className="font-medium md:sticky md:left-[108px] bg-card md:z-10 min-w-[200px] border-r border-b border-border md:shadow-[4px_0_6px_-2px_rgba(0,0,0,0.3)]">
                  {account.name}
                </TableCell>
                {visibleColumns.map((col, index) => {
                  const mockItem = {
                    spent: m.spent,
                    sales: m.sales,
                    revenue: m.revenue,
                    profit: m.profit,
                    impressions: m.impressions,
                    clicks: m.clicks,
                    pageViews: m.pageViews,
                    initiatedCheckout: m.ic,
                    cpa: m.cpa,
                    roi: m.roi,
                    cpm: m.cpm,
                    cpc: m.cpc,
                    ctr: m.ctr,
                    frequency: m.frequency,
                    cpv: m.cpv,
                    costPerInitiatedCheckout: m.cpi,
                    checkoutConversion: m.convCheck,
                    margin: m.margin,
                    roas: m.roas,
                    hookPlayRate: null,
                    holdRate: null,
                    ctaClicks: 0,
                    refundedSales: 0,
                    declinedSales: 0,
                    budget: null,
                    budgetType: null,
                  } as unknown as Campaign;

                  return (
                    <TableCell 
                      key={col.id} 
                      className={cn(
                        "text-center border-r border-border",
                        index === visibleColumns.length - 1 && "border-r-0"
                      )}
                    >
                      {getColumnValue(mockItem, col.id)}
                    </TableCell>
                  );
                })}
              </TableRow>
              );
            })}
            {/* Summary row */}
            <TableRow className="border-border font-semibold">
              <TableCell className="w-[48px] md:sticky md:left-0 bg-secondary md:z-10 border-r border-border" />
              <TableCell className="w-[60px] md:sticky md:left-[48px] bg-secondary md:z-10 border-r border-border" />
              <TableCell className="md:sticky md:left-[108px] bg-secondary md:z-10 min-w-[200px] border-r border-border md:shadow-[4px_0_6px_-2px_rgba(0,0,0,0.3)]">
                {activeAccounts.length} Conta{activeAccounts.length > 1 ? 's' : ''}
              </TableCell>
              {visibleColumns.map((col, index) => {
                const mockItem = {
                  spent: totalSpent,
                  sales: totalSales,
                  revenue: totalRevenue,
                  profit: totalProfit,
                  impressions: totalImpressions,
                  clicks: totalClicks,
                  pageViews: totalPageViews,
                  initiatedCheckout: totalIC,
                  cpa: avgCPA,
                  roi: avgROI,
                  cpm: avgCPM,
                  cpc: avgCPC,
                  ctr: avgCTR,
                  frequency: avgFrequency,
                  cpv: avgCPV,
                  costPerInitiatedCheckout: avgCPI,
                  checkoutConversion: convCheck,
                  margin: margin,
                  roas: roas,
                  hookPlayRate: null,
                  holdRate: null,
                  ctaClicks: 0,
                  refundedSales: 0,
                  declinedSales: 0,
                  budget: null,
                  budgetType: null,
                } as unknown as Campaign;

                  return (
                    <TableCell 
                      key={col.id} 
                      className={cn(
                        "text-center border-r border-b border-border bg-secondary",
                        index === visibleColumns.length - 1 && "border-r-0"
                      )}
                    >
                    {getColumnValue(mockItem, col.id, true)}
                  </TableCell>
                );
              })}
            </TableRow>
          </TableBody>
        </Table>
      </div>
    );
  };

  const renderTable = () => {
    if (activeTab === 'tesla') return <TeslaActions />;
    // Handle Contas tab separately
    if (activeTab === 'contas') {
      return renderContasTable();
    }

    if (currentLoading && displayData.length === 0) {
      return <div className="flex items-center justify-center py-16"><Loader2 className="w-8 h-8 animate-spin text-muted-foreground" /><span className="ml-3 text-muted-foreground">Carregando...</span></div>;
    }
    if (displayData.length === 0) {
      const tabError = activeTab === 'campanhas' ? loadErrors.campaigns : activeTab === 'conjuntos' ? loadErrors.adsets : activeTab === 'anuncios' ? loadErrors.ads : null;
      if (tabError) {
        return (
          <div className="flex flex-col items-center justify-center py-16 gap-3 text-center px-4">
            <LayoutGrid className="w-12 h-12 text-muted-foreground" />
            <p className="text-muted-foreground max-w-md">{tabError}</p>
            <Button variant="outline" size="sm" onClick={handleRefresh}>Tentar novamente</Button>
          </div>
        );
      }
      return (
        <div className="flex flex-col items-center justify-center py-16">
          <LayoutGrid className="w-12 h-12 text-muted-foreground mb-3" />
          <p className="text-muted-foreground">
            {activeTab === 'conjuntos' && selectedCampaignIds.length > 0 
              ? 'Nenhum conjunto encontrado para as campanhas selecionadas' 
              : activeTab === 'anuncios' && selectedAdSetIds.length > 0
              ? 'Nenhum anúncio encontrado para os conjuntos selecionados'
              : 'Nenhum item com gastos hoje'}
          </p>
        </div>
      );
    }

    return (
      <div className="w-full overflow-x-auto whitespace-nowrap" style={{ WebkitOverflowScrolling: 'touch' }}>
        <Table className="border-separate border-spacing-0">
          <TableHeader>
            <TableRow className="border-border hover:bg-transparent">
              <TableHead className="w-[48px] md:sticky md:left-0 bg-[#384157] md:z-20 border-r border-border">
                <Checkbox
                  checked={displayData.length > 0 && (
                    activeTab === 'campanhas' ? selectedCampaignIds.length === displayData.length :
                    activeTab === 'conjuntos' ? selectedAdSetIds.length === displayData.length :
                    selectedItems.length === displayData.length
                  )}
                  onCheckedChange={(checked) => {
                    if (activeTab === 'campanhas') {
                      setSelectedCampaignIds(checked ? displayData.map(item => item.id) : []);
                      setSelectedAdSetIds([]);
                    } else if (activeTab === 'conjuntos') {
                      setSelectedAdSetIds(checked ? displayData.map(item => item.id) : []);
                    } else {
                      setSelectedItems(checked ? displayData.map(item => item.id) : []);
                    }
                  }}
                />
              </TableHead>
              <TableHead className="w-[60px] text-center font-semibold md:sticky md:left-[48px] bg-[#384157] md:z-20 border-r-2 border-white/20">STATUS</TableHead>
              <TableHead className="font-semibold md:sticky md:left-[108px] bg-[#384157] md:z-20 min-w-[200px] border-r border-border md:shadow-[4px_0_6px_-2px_rgba(0,0,0,0.3)]">
                {activeTab === 'campanhas' ? 'CAMPANHA' : activeTab === 'conjuntos' ? 'CONJUNTO' : 'ANÚNCIO'}
              </TableHead>
              <TableHead className="w-[48px] text-center font-semibold border-r border-border"></TableHead>
              {visibleColumns.map((col, index) => (
                <TableHead 
                  key={col.id} 
                  className={cn(
                    "text-center font-semibold border-r border-border",
                    index === visibleColumns.length - 1 && "border-r-0"
                  )}
                >
                  <MetricTooltip metricId={col.id} label={getColumnLabel(col.id)} />
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {displayData.map((item) => {
              const isSelected = activeTab === 'campanhas' 
                ? selectedCampaignIds.includes(item.id)
                : activeTab === 'conjuntos'
                ? selectedAdSetIds.includes(item.id)
                : selectedItems.includes(item.id);
              
              return (
                <TableRow 
                  key={item.id} 
                  className={cn(
                    "border-b border-border cursor-pointer",
                    isSelected && "bg-primary/10"
                  )}
                  onClick={() => {
                    if (activeTab === 'campanhas') handleSelectCampaign(item.id);
                    else if (activeTab === 'conjuntos') handleSelectAdSet(item.id);
                  }}
                >
                  <TableCell className={cn("w-[48px] md:sticky md:left-0 md:z-10 border-r border-b border-border", isSelected ? "bg-row-selected" : "bg-card")}>
                    <Checkbox 
                      checked={isSelected} 
                      onCheckedChange={() => {
                        if (activeTab === 'campanhas') {
                          handleSelectCampaign(item.id);
                        } else if (activeTab === 'conjuntos') {
                          handleSelectAdSet(item.id);
                        } else {
                          setSelectedItems(prev => 
                            prev.includes(item.id) 
                              ? prev.filter(id => id !== item.id) 
                              : [...prev, item.id]
                          );
                        }
                      }}
                      onClick={(e) => e.stopPropagation()}
                    />
                  </TableCell>
                  <TableCell className={cn("w-[60px] text-center md:sticky md:left-[48px] md:z-10 border-r-2 border-white/20 border-b border-border", isSelected ? "bg-row-selected" : "bg-card")} onClick={(e) => e.stopPropagation()}>
                    {togglingIds.has(item.id) ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : (
                      <Switch checked={item.status} onCheckedChange={() => handleToggleStatus(item.id, item.status, activeTab === 'campanhas' ? 'campaign' : activeTab === 'conjuntos' ? 'adset' : 'ad')} />
                    )}
                  </TableCell>
                  <TableCell className={cn("font-medium md:sticky md:left-[108px] md:z-10 min-w-[200px] border-r border-b border-border md:shadow-[4px_0_6px_-2px_rgba(0,0,0,0.3)]", isSelected ? "bg-row-selected" : "bg-card")}>
                    <div className="flex items-center gap-2">
                      <span className="truncate max-w-[180px]">{item.name}</span>
                      {(activeTab === 'campanhas' || activeTab === 'conjuntos' || activeTab === 'anuncios') && (
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="h-6 w-6 flex-shrink-0"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (activeTab === 'campanhas') {
                              setEditingCampaignName(item as Campaign);
                            } else if (activeTab === 'conjuntos') {
                              setEditingAdSetName(item as AdSet);
                            } else {
                              setEditingAdName(item as Ad);
                            }
                          }}
                        >
                          <Edit3 className="w-3 h-3" />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="w-[48px] text-center border-r border-b border-border" onClick={(e) => e.stopPropagation()}>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-7 w-7">
                          <MoreVertical className="w-4 h-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="start" className="w-52">
                        {activeTab === 'campanhas' && (
                          <DropdownMenuItem className="gap-2" onClick={() => setSaleAssignment({ campaignId: item.id })}>
                            <Pencil className="w-4 h-4" /> Atribuir venda
                          </DropdownMenuItem>
                        )}
                        <DropdownMenuItem className="gap-2">
                          <BarChart3 className="w-4 h-4" /> Gráfico comparativo
                        </DropdownMenuItem>
                        <DropdownMenuItem className="gap-2" onClick={() => {
                          const type = activeTab === 'campanhas' ? 'campaign' : activeTab === 'conjuntos' ? 'adset' : 'ad';
                          setDuplicatingItem({ id: item.id, name: item.name, type });
                        }}>
                          <Copy className="w-4 h-4" /> Duplicar {activeTab === 'campanhas' ? 'campanha' : activeTab === 'conjuntos' ? 'conjunto' : 'anúncio'}
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem className="gap-2" onClick={() => handleToggleStatus(item.id, item.status, activeTab === 'campanhas' ? 'campaign' : activeTab === 'conjuntos' ? 'adset' : 'ad')}>
                          {item.status ? <PowerOff className="w-4 h-4" /> : <Power className="w-4 h-4" />}
                          {item.status ? 'Desativar' : 'Ativar'}
                        </DropdownMenuItem>
                        {(activeTab === 'campanhas' || activeTab === 'conjuntos') && (
                          <DropdownMenuItem className="gap-2" onClick={() => {
                            if (selectedItems.length > 1 && selectedItems.includes(item.id)) {
                              setBulkEditingBudget({ ids: selectedItems, type: activeTab === 'campanhas' ? 'campaign' : 'adset' });
                            } else if (activeTab === 'campanhas') {
                              setEditingCampaign(item as Campaign);
                            } else {
                              setEditingAdSet(item as AdSet);
                            }
                          }}>
                            <Pencil className="w-4 h-4" /> Alterar orçamento {selectedItems.length > 1 && selectedItems.includes(item.id) ? `(${selectedItems.length})` : ''}
                          </DropdownMenuItem>
                        )}
                        <DropdownMenuItem className="gap-2" onClick={() => {
                          setPinnedIds(prev => {
                            const next = new Set(prev);
                            if (next.has(item.id)) next.delete(item.id);
                            else next.add(item.id);
                            return next;
                          });
                          import('sonner').then(({ toast: t }) => {
                            t.success(pinnedIds.has(item.id) ? 'Item desafixado' : 'Item fixado', { style: { background: '#16a34a', color: '#ffffff', border: 'none' } });
                          });
                        }}>
                          <Pin className={cn("w-4 h-4", pinnedIds.has(item.id) && "text-primary")} /> {pinnedIds.has(item.id) ? 'Desafixar' : 'Fixar'}
                        </DropdownMenuItem>
                        <DropdownMenuItem className="gap-2" onClick={() => {
                          navigator.clipboard.writeText(item.id);
                          import('sonner').then(({ toast: t }) => {
                            t.success('ID copiado', { style: { background: '#16a34a', color: '#ffffff', border: 'none' } });
                          });
                        }}>
                          <Copy className="w-4 h-4" /> Copiar ID
                        </DropdownMenuItem>
                        <DropdownMenuItem className="gap-2" onClick={() => setFilterSelectedOnly(!filterSelectedOnly)}>
                          <Filter className="w-4 h-4" /> {filterSelectedOnly ? 'Mostrar todas' : 'Filtrar selecionadas'}
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem className="gap-2 text-destructive focus:text-destructive" onClick={() => {
                          const type = activeTab === 'campanhas' ? 'campaign' : activeTab === 'conjuntos' ? 'adset' : 'ad';
                          setDeletingItem({ id: item.id, name: item.name, type });
                        }}>
                          <Trash2 className="w-4 h-4" /> Excluir
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                  {visibleColumns.map((col, index) => (
                    <TableCell 
                      key={col.id} 
                      className={cn(
                        "text-center border-r border-b border-border",
                        index === visibleColumns.length - 1 && "border-r-0"
                      )}
                    >
                      {getColumnValue(item, col.id)}
                    </TableCell>
                  ))}
                </TableRow>
              );
            })}
            {/* Summary totals row */}
            {displayData.length > 0 && (() => {
              const totalSpent = displayData.reduce((sum, i) => sum + i.spent, 0);
              const totalSales = displayData.reduce((sum, i) => sum + i.sales, 0);
              const totalRevenue = displayData.reduce((sum, i) => sum + i.revenue, 0);
              const totalProfit = totalRevenue - totalSpent;
              const totalImpressions = displayData.reduce((sum, i) => sum + i.impressions, 0);
              const totalClicks = displayData.reduce((sum, i) => sum + i.clicks, 0);
              const totalPageViews = displayData.reduce((sum, i) => sum + i.pageViews, 0);
              const totalIC = displayData.reduce((sum, i) => sum + i.initiatedCheckout, 0);
              const totalCtaClicks = displayData.reduce((sum, i) => sum + i.ctaClicks, 0);
              const totalReach = displayData.reduce((sum, i) => sum + i.reach, 0);
              const avgCPA = totalSales > 0 ? totalSpent / totalSales : null;
              const avgROI = totalSpent > 0 ? totalRevenue / totalSpent : null;
              const avgCPM = totalImpressions > 0 ? (totalSpent / totalImpressions) * 1000 : null;
              const avgCPC = totalClicks > 0 ? totalSpent / totalClicks : null;
              const avgCTR = totalImpressions > 0 ? (totalClicks / totalImpressions) * 100 : null;
              const avgFreq = totalReach > 0 ? totalImpressions / totalReach : null;
              const avgCPV = totalPageViews > 0 ? totalSpent / totalPageViews : null;
              const avgCPI = totalIC > 0 ? totalSpent / totalIC : null;
              const convCheck = totalIC > 0 ? (totalSales / totalIC) * 100 : null;
              const margin = totalRevenue > 0 ? ((totalRevenue - totalSpent) / totalRevenue) * 100 : null;
              const roas = totalSpent > 0 ? totalRevenue / totalSpent : null;
              const totalBudget = displayData.reduce((sum, i) => sum + ((i as any).budget || 0), 0);
              const totalDeclined = displayData.reduce((sum, i) => sum + i.declinedSales, 0);
              const totalRefunded = displayData.reduce((sum, i) => sum + i.refundedSales, 0);

              const summaryItem = {
                spent: totalSpent, sales: totalSales, revenue: totalRevenue, profit: totalProfit,
                impressions: totalImpressions, clicks: totalClicks, pageViews: totalPageViews,
                initiatedCheckout: totalIC, cpa: avgCPA, roi: avgROI, cpm: avgCPM, cpc: avgCPC,
                ctr: avgCTR, frequency: avgFreq, cpv: avgCPV, costPerInitiatedCheckout: avgCPI,
                checkoutConversion: convCheck, margin, roas, hookPlayRate: null, holdRate: null,
                ctaClicks: totalCtaClicks, refundedSales: totalRefunded, declinedSales: totalDeclined,
                budget: totalBudget || null, budgetType: null as any, reach: totalReach,
              } as unknown as Campaign;

              const itemLabel = activeTab === 'campanhas' 
                ? `Total: ${displayData.length} CAMPANHA${displayData.length > 1 ? 'S' : ''}`
                : activeTab === 'conjuntos'
                ? `Total: ${displayData.length} CONJUNTO${displayData.length > 1 ? 'S' : ''}`
                : `Total: ${displayData.length} ANÚNCIO${displayData.length > 1 ? 'S' : ''}`;

              return (
                <TableRow className="border-b border-border font-semibold">
                  <TableCell className="w-[48px] md:sticky md:left-0 bg-secondary md:z-10 border-r border-border" />
                  <TableCell className="w-[60px] text-center md:sticky md:left-[48px] bg-secondary md:z-10 border-r-2 border-white/20" />
                  <TableCell className="font-semibold md:sticky md:left-[108px] bg-secondary md:z-10 min-w-[200px] border-r border-border md:shadow-[4px_0_6px_-2px_rgba(0,0,0,0.3)] text-xs">
                    {itemLabel}
                  </TableCell>
                  <TableCell className="w-[48px] bg-secondary border-r border-border" />
                  {visibleColumns.map((col, index) => (
                    <TableCell 
                      key={col.id} 
                       className={cn(
                        "text-center border-r border-border bg-secondary",
                        index === visibleColumns.length - 1 && "border-r-0"
                      )}
                    >
                      {getColumnValue(summaryItem, col.id, true)}
                    </TableCell>
                  ))}
                </TableRow>
              );
            })()}
          </TableBody>
        </Table>
      </div>
    );
  };

  const renderDialogs = () => (
    <>
      {saleAssignment && <AssignSaleDialog
        campaigns={campaigns}
        adSets={adSets}
        ads={ads}
        childrenLoading={isLoadingAdSets || isLoadingAds}
        childrenError={loadErrors.adsets || loadErrors.ads}
        initialCampaignId={saleAssignment.campaignId}
        startDate={periodRange.startDate}
        endDate={periodRange.endDate}
        onClose={() => setSaleAssignment(null)}
        onSaved={refreshAttribution}
      />}
      {editingCampaign && (
        <EditBudgetDialog
          open={!!editingCampaign}
          onOpenChange={(open) => !open && setEditingCampaign(null)}
          campaignName={editingCampaign.name}
          currentBudget={editingCampaign.budget}
          budgetType={editingCampaign.budgetType}
          onSave={(budget, type) => updateCampaignBudget(editingCampaign.id, budget, type)}
        />
      )}
      {editingAdSet && (
        <EditAdSetBudgetDialog
          open={!!editingAdSet}
          onOpenChange={(open) => !open && setEditingAdSet(null)}
          adSetName={editingAdSet.name}
          currentBudget={editingAdSet.budget}
          budgetType={editingAdSet.budgetType}
          onSave={(budget, type) => updateAdSetBudget(editingAdSet.id, budget, type)}
        />
      )}
      {editingCampaignName && (
        <EditCampaignNameDialog
          open={!!editingCampaignName}
          onOpenChange={(open) => !open && setEditingCampaignName(null)}
          currentName={editingCampaignName.name}
          onSave={(name) => updateCampaignName(editingCampaignName.id, name)}
        />
      )}
      {editingAdName && (
        <EditCampaignNameDialog
          open={!!editingAdName}
          onOpenChange={(open) => !open && setEditingAdName(null)}
          currentName={editingAdName.name}
          onSave={(name) => updateAdName(editingAdName.id, name)}
        />
      )}
      {editingAdSetName && (
        <EditCampaignNameDialog
          open={!!editingAdSetName}
          onOpenChange={(open) => !open && setEditingAdSetName(null)}
          currentName={editingAdSetName.name}
          onSave={(name) => updateAdSetName(editingAdSetName.id, name)}
        />
      )}
      <ColumnCustomizationDialog
        open={showColumnDialog}
        onOpenChange={setShowColumnDialog}
        columns={columnConfig}
        onSave={handleSaveColumns}
      />
      {duplicatingItem && (
        <DuplicateCampaignDialog
          open={!!duplicatingItem}
          onOpenChange={(open) => !open && setDuplicatingItem(null)}
          itemName={duplicatingItem.name}
          itemType={duplicatingItem.type === 'campaign' ? 'campanha' : duplicatingItem.type === 'adset' ? 'conjunto' : 'anúncio'}
          accounts={activeAccounts}
          currentAccountId={activeAccounts[0]?.account_id}
          onDuplicate={async (_targetAccountId, copies, statusOption, scheduledDate) => {
            return await duplicateItem(duplicatingItem.id, duplicatingItem.type, copies, statusOption, scheduledDate);
          }}
        />
      )}
      {deletingItem && (
        <Dialog open={!!deletingItem} onOpenChange={(open) => !open && setDeletingItem(null)}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Confirmar exclusão</DialogTitle>
              <DialogDescription>
                Tem certeza que deseja excluir "{deletingItem.name}"? Esta ação não pode ser desfeita.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDeletingItem(null)}>Cancelar</Button>
              <Button variant="destructive" onClick={async () => {
                await deleteItem(deletingItem.id, deletingItem.type);
                setDeletingItem(null);
              }}>
                Excluir
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
      {bulkEditingBudget && (
        <BulkBudgetDialog
          open={!!bulkEditingBudget}
          onOpenChange={(open) => !open && setBulkEditingBudget(null)}
          itemCount={bulkEditingBudget.ids.length}
          entityType={bulkEditingBudget.type}
          onSave={async (budget, budgetType) => {
            const results = await Promise.all(
              bulkEditingBudget.ids.map(id => 
                bulkEditingBudget.type === 'campaign' 
                  ? updateCampaignBudget(id, budget, budgetType)
                  : updateAdSetBudget(id, budget, budgetType)
              )
            );
            return results.every(r => r);
          }}
        />
      )}
    </>
  );

  const pageContent = (
      <div className="space-y-4">
        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as TabType)}>
          <TabsList className="bg-card border border-border h-auto p-0 w-full hidden md:grid grid-cols-5">
            <TabsTrigger value="contas" className="data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none py-3 gap-1 md:gap-2">
              <Building2 className="w-4 h-4" />
              <span className="hidden md:inline">Contas</span>
            </TabsTrigger>
            <TabsTrigger value="campanhas" className="data-[state=active]:bg-primary/10 data-[state=active]:text-primary data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none py-3 gap-1 md:gap-2">
              <Layers className="w-4 h-4" />
              <span className="hidden md:inline">Campanhas</span>
            </TabsTrigger>
            <TabsTrigger value="conjuntos" className="data-[state=active]:bg-primary/10 data-[state=active]:text-primary data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none py-3 gap-1 md:gap-2">
              <LayoutGrid className="w-4 h-4" />
              <span className="hidden md:inline">Conjuntos</span>
              {selectedCampaignIds.length > 0 && <Badge variant="secondary" className="ml-1 text-xs hidden md:inline-flex">Filtrado ({selectedCampaignIds.length})</Badge>}
            </TabsTrigger>
            <TabsTrigger value="anuncios" className="data-[state=active]:bg-primary/10 data-[state=active]:text-primary data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none py-3 gap-1 md:gap-2">
              <FileText className="w-4 h-4" />
              <span className="hidden md:inline">Anúncios</span>
              {selectedAdSetIds.length > 0 && <Badge variant="secondary" className="ml-1 text-xs hidden md:inline-flex">Filtrado ({selectedAdSetIds.length})</Badge>}
            </TabsTrigger>
            <TabsTrigger value="tesla" className="rounded-none py-3 gap-2 data-[state=active]:text-primary"><FileText className="w-4 h-4" /><span>Ações do Tesla</span></TabsTrigger>
          </TabsList>
        </Tabs>

        <Button variant="outline" className="md:hidden" onClick={() => setActiveTab('tesla')}><FileText className="mr-2 h-4 w-4" />Ações do Tesla</Button>

        {/* Mobile-only date/period filter bar */}
        <div className="flex md:hidden items-center gap-2 p-2 rounded-lg border border-border bg-card">
          <CalendarIcon className="w-4 h-4 text-muted-foreground shrink-0" />
          <Select value={filterPeriod} onValueChange={(val) => {
            setFilterPeriod(val);
            if (val !== 'custom') {
              setCustomDateFrom(undefined);
              setCustomDateTo(undefined);
            }
          }}>
            <SelectTrigger className="h-8 flex-1 border-0 bg-muted/50 text-xs">
              <SelectValue placeholder="Período" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="today">Hoje</SelectItem>
              <SelectItem value="yesterday">Ontem</SelectItem>
              <SelectItem value="last_7d">Últimos 7 dias</SelectItem>
              <SelectItem value="last_30d">Últimos 30 dias</SelectItem>
              <SelectItem value="this_month">Este mês</SelectItem>
              <SelectItem value="custom">Personalizado</SelectItem>
            </SelectContent>
          </Select>
          {filterPeriod === 'custom' && (
            <>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" size="sm" className={cn("h-8 text-[10px] px-2 min-w-0", !customDateFrom && "text-muted-foreground")}>
                    {customDateFrom ? format(customDateFrom, "dd/MM/yy", { locale: ptBR }) : 'De'}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar mode="single" selected={customDateFrom} onSelect={setCustomDateFrom} disabled={(date) => date > new Date()} initialFocus className="p-3 pointer-events-auto" locale={ptBR} />
                </PopoverContent>
              </Popover>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" size="sm" className={cn("h-8 text-[10px] px-2 min-w-0", !customDateTo && "text-muted-foreground")}>
                    {customDateTo ? format(customDateTo, "dd/MM/yy", { locale: ptBR }) : 'Até'}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="end">
                  <Calendar mode="single" selected={customDateTo} onSelect={setCustomDateTo} disabled={(date) => date > new Date() || (customDateFrom ? date < customDateFrom : false)} initialFocus className="p-3 pointer-events-auto" locale={ptBR} />
                </PopoverContent>
              </Popover>
            </>
          )}
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 shrink-0"
            onClick={handleRefresh}
            disabled={isLoading || isLoadingAdSets || isLoadingAds}
          >
            {(isLoading || isLoadingAdSets || isLoadingAds) ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
          </Button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1 md:gap-2 flex-wrap">
            <Button 
              variant="outline" 
              size="icon"
              className="h-8 w-8 md:h-9 md:w-9"
              onClick={() => setShowColumnDialog(true)}
              title="Configurar colunas"
            >
              <Settings className="w-4 h-4" />
            </Button>
            <Button 
              variant="outline" 
              size="icon" 
              className="h-8 w-8 md:h-9 md:w-9"
              onClick={() => setIsFullscreen(!isFullscreen)}
              title={isFullscreen ? 'Sair da tela cheia' : 'Tela cheia'}
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </Button>
            <Button 
              variant="outline" 
              size="icon" 
              className="h-8 w-8 md:h-9 md:w-9"
              onClick={() => setShowFilters(!showFilters)}
              title={showFilters ? 'Ocultar filtros' : 'Mostrar filtros'}
            >
              <Filter className="w-4 h-4" />
            </Button>
            {untrackedCount > 0 ? (
              <Badge className="bg-warning text-warning-foreground border-0 animate-pulse text-xs">
                ⚠ {untrackedCount} <span className="hidden md:inline">{untrackedCount === 1 ? 'Venda não trackeada' : 'Vendas não trackeadas'}</span>
              </Badge>
            ) : (
              <Badge className="bg-success text-success-foreground border-0 text-xs">
                ✓ <span className="hidden md:inline">Todas as vendas trackeadas</span>
              </Badge>
            )}
            {selectedCampaignIds.length > 0 && activeTab === 'conjuntos' && (
              <Badge variant="outline" className="gap-1 text-xs">
                {selectedCampaignIds.length} <span className="hidden md:inline">campanha{selectedCampaignIds.length > 1 ? 's' : ''} selecionada{selectedCampaignIds.length > 1 ? 's' : ''}</span>
                <button onClick={() => setSelectedCampaignIds([])} className="ml-1 hover:text-destructive">×</button>
              </Badge>
            )}
            {selectedAdSetIds.length > 0 && activeTab === 'anuncios' && (
              <Badge variant="outline" className="gap-1 text-xs">
                {selectedAdSetIds.length} <span className="hidden md:inline">conjunto{selectedAdSetIds.length > 1 ? 's' : ''} selecionado{selectedAdSetIds.length > 1 ? 's' : ''}</span>
                <button onClick={() => setSelectedAdSetIds([])} className="ml-1 hover:text-destructive">×</button>
              </Badge>
            )}
          </div>
          <div className="flex items-center gap-2 md:gap-4">
            {activeTab === 'campanhas' && <Button variant="outline" size="sm" className="h-8 md:h-9" disabled={!campaigns.length} onClick={() => setSaleAssignment({})}>
              <Pencil className="w-4 h-4 mr-2" />Atribuir venda
            </Button>}
            <span className="text-xs md:text-sm text-muted-foreground hidden md:inline">Atualizado há {getLastUpdatedText()}</span>
            <Button variant="default" size="sm" onClick={handleRefresh} disabled={isLoading || isLoadingAdSets || isLoadingAds} className="h-8 md:h-9">
              {(isLoading || isLoadingAdSets || isLoadingAds) ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
              <span className="hidden md:inline ml-2">Atualizar</span>
            </Button>
          </div>
        </div>

        {/* Filter panel */}
        {showFilters && (
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4 p-4 rounded-lg border border-border bg-card animate-fade-in">
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">
                {activeTab === 'campanhas' ? 'Nome da Campanha' : activeTab === 'conjuntos' ? 'Nome do Conjunto' : 'Nome do Anúncio'}
              </label>
              <Input 
                placeholder="Filtrar por nome" 
                value={filterName}
                onChange={(e) => setFilterName(e.target.value)}
                className="h-9"
              />
            </div>
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Status</label>
              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="any">Qualquer</SelectItem>
                  <SelectItem value="active">Ativo</SelectItem>
                  <SelectItem value="paused">Pausado</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Período de Visualização</label>
              <Select value={filterPeriod} onValueChange={(val) => {
                setFilterPeriod(val);
                if (val !== 'custom') {
                  setCustomDateFrom(undefined);
                  setCustomDateTo(undefined);
                }
              }}>
                <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="today">Hoje</SelectItem>
                  <SelectItem value="yesterday">Ontem</SelectItem>
                  <SelectItem value="last_7d">Últimos 7 dias</SelectItem>
                  <SelectItem value="last_30d">Últimos 30 dias</SelectItem>
                  <SelectItem value="this_month">Este mês</SelectItem>
                  <SelectItem value="custom">Personalizado</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {filterPeriod === 'custom' && (
              <>
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">De</label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button variant="outline" className={cn("h-9 w-full justify-start text-left font-normal text-sm", !customDateFrom && "text-muted-foreground")}>
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {customDateFrom ? format(customDateFrom, "dd 'de' MMM 'de' yyyy", { locale: ptBR }) : 'Selecionar'}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar mode="single" selected={customDateFrom} onSelect={setCustomDateFrom} disabled={(date) => date > new Date()} initialFocus className="p-3 pointer-events-auto" locale={ptBR} />
                    </PopoverContent>
                  </Popover>
                </div>
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">Até</label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button variant="outline" className={cn("h-9 w-full justify-start text-left font-normal text-sm", !customDateTo && "text-muted-foreground")}>
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {customDateTo ? format(customDateTo, "dd 'de' MMM 'de' yyyy", { locale: ptBR }) : 'Selecionar'}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar mode="single" selected={customDateTo} onSelect={setCustomDateTo} disabled={(date) => date > new Date() || (customDateFrom ? date < customDateFrom : false)} initialFocus className="p-3 pointer-events-auto" locale={ptBR} />
                    </PopoverContent>
                  </Popover>
                </div>
              </>
            )}
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Conta de Anúncio</label>
              <Select value={filterAccount} onValueChange={setFilterAccount}>
                <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="any">Qualquer</SelectItem>
                  {activeAccounts.map(acc => (
                    <SelectItem key={acc.id} value={acc.account_id}>{acc.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Produto</label>
              <Select defaultValue="any">
                <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="any">Qualquer</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        )}

        <div className="rounded-lg border border-border bg-card overflow-x-auto -webkit-overflow-scrolling-touch pb-16 md:pb-0">{renderTable()}</div>

        {/* Mobile bottom navigation bar - tab icons */}
        <div className="fixed bottom-0 left-0 right-0 z-40 flex md:hidden items-center justify-around bg-card border-t border-border py-2 px-1 shadow-lg">
          <button
            onClick={() => setActiveTab('contas')}
            className={cn('flex flex-col items-center gap-0.5 px-2 py-1 rounded-lg transition-colors', activeTab === 'contas' ? 'text-primary' : 'text-muted-foreground')}
          >
            <Building2 className="w-5 h-5" />
            <span className="text-[10px] font-medium">Contas</span>
          </button>
          <button
            onClick={() => setActiveTab('campanhas')}
            className={cn('flex flex-col items-center gap-0.5 px-2 py-1 rounded-lg transition-colors', activeTab === 'campanhas' ? 'text-primary' : 'text-muted-foreground')}
          >
            <Layers className="w-5 h-5" />
            <span className="text-[10px] font-medium">Campanhas</span>
          </button>
          <button
            onClick={() => setActiveTab('conjuntos')}
            className={cn('flex flex-col items-center gap-0.5 px-2 py-1 rounded-lg transition-colors', activeTab === 'conjuntos' ? 'text-primary' : 'text-muted-foreground')}
          >
            <LayoutGrid className="w-5 h-5" />
            <span className="text-[10px] font-medium">Conjuntos</span>
          </button>
          <button
            onClick={() => setActiveTab('anuncios')}
            className={cn('flex flex-col items-center gap-0.5 px-2 py-1 rounded-lg transition-colors', activeTab === 'anuncios' ? 'text-primary' : 'text-muted-foreground')}
          >
            <FileText className="w-5 h-5" />
            <span className="text-[10px] font-medium">Anúncios</span>
          </button>
        </div>
      </div>
  );

  if (isFullscreen) {
    return (
      <div className="h-screen bg-background overflow-y-auto p-6">
        {pageContent}
        {/* Dialogs rendered outside layout */}
        {renderDialogs()}
      </div>
    );
  }

  return (
    <MainLayout title="Campanhas">
      {pageContent}
      {renderDialogs()}
    </MainLayout>
  );

};

export default Campaigns;
