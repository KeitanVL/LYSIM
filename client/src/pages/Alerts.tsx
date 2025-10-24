import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { AlertTriangle, Bell, RefreshCw, Search, Filter, MessageCircle, CheckCircle2, X } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';
import type { Alert } from '@shared/schema';

export default function Alerts() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  // Filters state
  const [filters, setFilters] = useState({
    level: '',
    from: '',
    to: '',
    ruleId: '',
    page: 1,
    pageSize: 20,
  });

  // Fetch alerts
  const { data: alertsData, isLoading } = useQuery({
    queryKey: ['/api/alerts', filters],
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  // Retry alert mutation
  const retryMutation = useMutation({
    mutationFn: async (alertId: string) => {
      await apiRequest('POST', `/api/alerts/${alertId}/retry`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/alerts'] });
      toast({
        title: 'Alerta reenviado',
        description: 'Notificação foi enviada novamente',
      });
    },
    onError: () => {
      toast({
        title: 'Erro',
        description: 'Falha ao reenviar notificação',
        variant: 'destructive',
      });
    },
  });

  // Mark as analyzed mutation
  const analyzeMutation = useMutation({
    mutationFn: async (alertId: string) => {
      await apiRequest('PATCH', `/api/alerts/${alertId}`, {
        isAnalyzed: true,
        analyzedAt: new Date().toISOString()
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/alerts'] });
      toast({
        title: 'Alerta analisado',
        description: 'Marcado como analisado com sucesso',
      });
    },
  });

  const handleFilterChange = (key: string, value: string) => {
    setFilters(prev => ({
      ...prev,
      [key]: value,
      page: 1,
    }));
  };

  const removeFilter = (key: string) => {
    setFilters(prev => ({
      ...prev,
      [key]: '',
      page: 1,
    }));
  };

  const getLevelColor = (level: string) => {
    switch (level) {
      case 'critical':
        return 'text-red-500 bg-red-50 dark:bg-red-950';
      case 'warning':
        return 'text-yellow-600 bg-yellow-50 dark:bg-yellow-950';
      case 'info':
        return 'text-blue-500 bg-blue-50 dark:bg-blue-950';
      default:
        return 'text-gray-500 bg-gray-50 dark:bg-gray-950';
    }
  };

  const getLevelIcon = (level: string) => {
    switch (level) {
      case 'critical':
        return AlertTriangle;
      case 'warning':
        return AlertTriangle;
      case 'info':
        return Bell;
      default:
        return Bell;
    }
  };

  // Active filter chips
  const activeFilters = Object.entries(filters).filter(([key, value]) => 
    value && key !== 'page' && key !== 'pageSize'
  );

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold mb-2" data-testid="text-alerts-title">
            Alertas
          </h1>
          <p className="text-muted-foreground">
            Gerencie alertas críticos e notificações do sistema
          </p>
        </div>
        
        <div className="flex items-center space-x-2">
          <Badge variant="secondary" data-testid="badge-total-alerts">
            {alertsData?.total || 0} alertas
          </Badge>
          
          <Button 
            variant="outline" 
            size="sm"
            onClick={() => queryClient.invalidateQueries({ queryKey: ['/api/alerts'] })}
            data-testid="button-refresh-alerts"
          >
            <RefreshCw className="h-4 w-4 mr-2" />
            Atualizar
          </Button>
        </div>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Filter className="h-5 w-5" />
            <span>Filtros</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
            <Select value={filters.level} onValueChange={(value) => handleFilterChange('level', value)}>
              <SelectTrigger data-testid="select-filter-level">
                <SelectValue placeholder="Nível" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os níveis</SelectItem>
                <SelectItem value="info">Informativo</SelectItem>
                <SelectItem value="warning">Atenção</SelectItem>
                <SelectItem value="critical">Crítico</SelectItem>
              </SelectContent>
            </Select>

            <Input
              type="date"
              value={filters.from}
              onChange={(e) => handleFilterChange('from', e.target.value)}
              data-testid="input-filter-from"
            />

            <Input
              type="date"
              value={filters.to}
              onChange={(e) => handleFilterChange('to', e.target.value)}
              data-testid="input-filter-to"
            />

            <div className="text-sm text-muted-foreground flex items-center">
              {alertsData ? `${alertsData.total} encontrados` : 'Carregando...'}
            </div>
          </div>

          {/* Active Filter Chips */}
          {activeFilters.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {activeFilters.map(([key, value]) => (
                <Badge 
                  key={key} 
                  variant="secondary" 
                  className="flex items-center space-x-1"
                  data-testid={`chip-filter-${key}`}
                >
                  <span>{key}: {value}</span>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-4 w-4 p-0 hover:bg-transparent"
                    onClick={() => removeFilter(key)}
                  >
                    <X className="h-3 w-3" />
                  </Button>
                </Badge>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Alerts List */}
      {isLoading ? (
        <div className="space-y-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <Card key={i}>
              <CardContent className="p-6">
                <div className="flex items-start space-x-4">
                  <Skeleton className="w-12 h-12 rounded-lg" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-5 w-48" />
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-64" />
                  </div>
                  <Skeleton className="h-8 w-20" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : alertsData?.alerts.length === 0 ? (
        <Card>
          <CardContent className="text-center py-12">
            <Bell className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <h3 className="font-semibold text-lg mb-2">Nenhum alerta encontrado</h3>
            <p className="text-muted-foreground">
              {activeFilters.length > 0 
                ? 'Nenhum alerta corresponde aos filtros aplicados'
                : 'Todos os alertas foram analisados'}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {alertsData?.alerts.map((alert: Alert, index) => {
            const Icon = getLevelIcon(alert.level);
            
            return (
              <Card key={alert.id} data-testid={`card-alert-${index}`}>
                <CardContent className="p-6">
                  <div className="flex items-start space-x-4">
                    {/* Alert Icon */}
                    <div className={`p-3 rounded-lg ${getLevelColor(alert.level)}`}>
                      <Icon className="h-6 w-6" />
                    </div>
                    
                    {/* Alert Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center space-x-2 mb-2">
                        <Badge 
                          variant={alert.level === 'critical' ? 'destructive' : 'secondary'}
                          data-testid={`badge-alert-level-${index}`}
                        >
                          {alert.level === 'critical' ? 'Crítico' : 
                           alert.level === 'warning' ? 'Atenção' : 'Info'}
                        </Badge>
                        
                        {alert.isAnalyzed ? (
                          <Badge variant="outline" className="text-green-600">
                            <CheckCircle2 className="h-3 w-3 mr-1" />
                            Analisado
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="text-orange-600">
                            Pendente
                          </Badge>
                        )}
                        
                        <span className="text-xs text-muted-foreground">
                          {formatDistanceToNow(new Date(alert.createdAt), { 
                            addSuffix: true, 
                            locale: ptBR 
                          })}
                        </span>
                      </div>
                      
                      <h3 className="font-medium mb-2" data-testid={`text-alert-message-${index}`}>
                        {alert.message}
                      </h3>
                      
                      <div className="text-sm text-muted-foreground space-y-1">
                        {alert.studentId && (
                          <div>Aluno: {alert.studentId.slice(-6)}</div>
                        )}
                        {alert.eventId && (
                          <div>Evento: {alert.eventId.slice(-8)}</div>
                        )}
                        {alert.channels && alert.channels.length > 0 && (
                          <div className="flex items-center space-x-1">
                            <span>Canais:</span>
                            {alert.channels.map((channel, i) => (
                              <Badge key={i} variant="outline" className="text-xs">
                                {channel}
                              </Badge>
                            ))}
                          </div>
                        )}
                        {alert.deliveredAt && (
                          <div className="text-green-600">
                            Entregue em {new Date(alert.deliveredAt).toLocaleString('pt-BR')}
                          </div>
                        )}
                      </div>
                    </div>
                    
                    {/* Actions */}
                    <div className="flex flex-col space-y-2">
                      {!alert.isAnalyzed && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => analyzeMutation.mutate(alert.id)}
                          disabled={analyzeMutation.isPending}
                          data-testid={`button-analyze-alert-${index}`}
                        >
                          <CheckCircle2 className="h-4 w-4 mr-2" />
                          Analisar
                        </Button>
                      )}
                      
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => retryMutation.mutate(alert.id)}
                        disabled={retryMutation.isPending}
                        data-testid={`button-retry-alert-${index}`}
                      >
                        <RefreshCw className="h-4 w-4 mr-2" />
                        Reenviar
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {alertsData && alertsData.total > filters.pageSize && (
        <div className="flex justify-center space-x-2">
          <Button
            variant="outline"
            onClick={() => handleFilterChange('page', (filters.page - 1).toString())}
            disabled={filters.page <= 1}
            data-testid="button-prev-page"
          >
            Anterior
          </Button>
          
          <div className="flex items-center space-x-1">
            {Array.from({ 
              length: Math.min(5, Math.ceil(alertsData.total / filters.pageSize)) 
            }).map((_, i) => {
              const pageNum = filters.page - 2 + i;
              if (pageNum < 1 || pageNum > Math.ceil(alertsData.total / filters.pageSize)) return null;
              
              return (
                <Button
                  key={pageNum}
                  variant={pageNum === filters.page ? "default" : "outline"}
                  size="sm"
                  onClick={() => handleFilterChange('page', pageNum.toString())}
                  data-testid={`button-page-${pageNum}`}
                >
                  {pageNum}
                </Button>
              );
            })}
          </div>
          
          <Button
            variant="outline"
            onClick={() => handleFilterChange('page', (filters.page + 1).toString())}
            disabled={filters.page >= Math.ceil(alertsData.total / filters.pageSize)}
            data-testid="button-next-page"
          >
            Próximo
          </Button>
        </div>
      )}
    </div>
  );
}
