import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Skeleton } from '@/components/ui/skeleton';
import { Search, Filter, Download, History, User, Calendar, X } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import type { AuditLog } from '@shared/schema';

export default function Audit() {
  // Filters state
  const [filters, setFilters] = useState({
    userId: '',
    action: '',
    from: '',
    to: '',
    page: 1,
    pageSize: 20,
  });

  // Fetch audit logs
  const { data: auditData, isLoading } = useQuery({
    queryKey: ['/api/audit-logs', filters],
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

  const handlePageChange = (newPage: number) => {
    setFilters(prev => ({ ...prev, page: newPage }));
  };

  const handleExport = () => {
    const params = new URLSearchParams({
      ...filters,
      format: 'csv'
    });
    
    const url = `/api/audit-logs/export?${params}`;
    const a = document.createElement('a');
    a.href = url;
    a.download = `audit-logs-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  };

  const getActionColor = (action: string) => {
    switch (action.toLowerCase()) {
      case 'create':
        return 'text-green-600 bg-green-50 dark:bg-green-950';
      case 'update':
        return 'text-blue-600 bg-blue-50 dark:bg-blue-950';
      case 'delete':
        return 'text-red-600 bg-red-50 dark:bg-red-950';
      case 'login':
        return 'text-purple-600 bg-purple-50 dark:bg-purple-950';
      case 'logout':
        return 'text-gray-600 bg-gray-50 dark:bg-gray-950';
      default:
        return 'text-orange-600 bg-orange-50 dark:bg-orange-950';
    }
  };

  const getResourceIcon = (resource: string) => {
    switch (resource.toLowerCase()) {
      case 'user':
        return User;
      case 'student':
        return User;
      case 'device':
        return History;
      default:
        return History;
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
          <h1 className="text-2xl font-bold mb-2" data-testid="text-audit-title">
            Auditoria
          </h1>
          <p className="text-muted-foreground">
            Histórico completo de ações realizadas no sistema
          </p>
        </div>
        
        <Button 
          variant="outline" 
          onClick={handleExport}
          data-testid="button-export-audit"
        >
          <Download className="h-4 w-4 mr-2" />
          Exportar CSV
        </Button>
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
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
              <Input
                placeholder="Buscar ação..."
                value={filters.action}
                onChange={(e) => handleFilterChange('action', e.target.value)}
                className="pl-10"
                data-testid="input-search-action"
              />
            </div>

            <Input
              placeholder="ID do usuário..."
              value={filters.userId}
              onChange={(e) => handleFilterChange('userId', e.target.value)}
              data-testid="input-filter-user"
            />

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
          </div>

          {/* Active Filter Chips */}
          {activeFilters.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-4">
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

          <div className="text-sm text-muted-foreground">
            {auditData ? `${auditData.total} registros encontrados` : 'Carregando...'}
          </div>
        </CardContent>
      </Card>

      {/* Audit Logs Table */}
      <Card data-testid="table-audit-logs">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Usuário</TableHead>
                <TableHead>Ação</TableHead>
                <TableHead>Recurso</TableHead>
                <TableHead>Detalhes</TableHead>
                <TableHead>IP</TableHead>
                <TableHead>Data/Hora</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 10 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-28" /></TableCell>
                  </TableRow>
                ))
              ) : auditData?.logs.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                    <History className="h-12 w-12 mx-auto mb-2 opacity-50" />
                    <p>Nenhum registro de auditoria encontrado</p>
                  </TableCell>
                </TableRow>
              ) : (
                auditData?.logs.map((log: AuditLog, index) => {
                  const ResourceIcon = getResourceIcon(log.resource);
                  
                  return (
                    <TableRow 
                      key={log.id}
                      className="hover:bg-accent/50"
                      data-testid={`row-audit-${index}`}
                    >
                      <TableCell className="font-medium">
                        <div className="flex items-center space-x-2">
                          <User className="h-4 w-4 text-muted-foreground" />
                          <span data-testid={`text-audit-user-${index}`}>
                            {log.userId.slice(-8)}
                          </span>
                        </div>
                      </TableCell>
                      
                      <TableCell>
                        <Badge 
                          variant="outline" 
                          className={getActionColor(log.action)}
                          data-testid={`badge-audit-action-${index}`}
                        >
                          {log.action}
                        </Badge>
                      </TableCell>
                      
                      <TableCell>
                        <div className="flex items-center space-x-2">
                          <ResourceIcon className="h-4 w-4 text-muted-foreground" />
                          <span className="capitalize" data-testid={`text-audit-resource-${index}`}>
                            {log.resource}
                          </span>
                          {log.resourceId && (
                            <Badge variant="secondary" className="text-xs">
                              {log.resourceId.slice(-6)}
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                      
                      <TableCell>
                        <div className="max-w-xs truncate" data-testid={`text-audit-details-${index}`}>
                          {log.details ? (
                            <div className="text-sm text-muted-foreground">
                              {typeof log.details === 'object' 
                                ? `${(log.details as any).method || ''} ${(log.details as any).url || ''}`.trim()
                                : log.details.toString()
                              }
                            </div>
                          ) : (
                            <span className="text-muted-foreground">-</span>
                          )}
                        </div>
                      </TableCell>
                      
                      <TableCell>
                        <div className="flex items-center space-x-1">
                          <span className="text-sm font-mono" data-testid={`text-audit-ip-${index}`}>
                            {log.ipAddress || '-'}
                          </span>
                        </div>
                      </TableCell>
                      
                      <TableCell>
                        <div className="text-sm">
                          <div data-testid={`text-audit-date-${index}`}>
                            {new Date(log.createdAt).toLocaleDateString('pt-BR')}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {new Date(log.createdAt).toLocaleTimeString('pt-BR')}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {formatDistanceToNow(new Date(log.createdAt), { 
                              addSuffix: true, 
                              locale: ptBR 
                            })}
                          </div>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Pagination */}
      {auditData && auditData.total > filters.pageSize && (
        <div className="flex justify-center space-x-2">
          <Button
            variant="outline"
            onClick={() => handlePageChange(filters.page - 1)}
            disabled={filters.page <= 1}
            data-testid="button-prev-page"
          >
            Anterior
          </Button>
          
          <div className="flex items-center space-x-1">
            {Array.from({ 
              length: Math.min(5, Math.ceil(auditData.total / filters.pageSize)) 
            }).map((_, i) => {
              const pageNum = filters.page - 2 + i;
              if (pageNum < 1 || pageNum > Math.ceil(auditData.total / filters.pageSize)) return null;
              
              return (
                <Button
                  key={pageNum}
                  variant={pageNum === filters.page ? "default" : "outline"}
                  size="sm"
                  onClick={() => handlePageChange(pageNum)}
                  data-testid={`button-page-${pageNum}`}
                >
                  {pageNum}
                </Button>
              );
            })}
          </div>
          
          <Button
            variant="outline"
            onClick={() => handlePageChange(filters.page + 1)}
            disabled={filters.page >= Math.ceil(auditData.total / filters.pageSize)}
            data-testid="button-next-page"
          >
            Próximo
          </Button>
        </div>
      )}
    </div>
  );
}
