import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Skeleton } from '@/components/ui/skeleton';
import { StudentDrawer } from '@/components/StudentDrawer';
import { Search, Filter, Download, X, LogIn, LogOut, Calendar } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import type { Event, Student } from '@shared/schema';

export default function Attendance() {
  const queryClient = useQueryClient();
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  
  // Filters state
  const [filters, setFilters] = useState({
    q: '',
    grade: '',
    classroom: '',
    method: '',
    deviceId: '',
    from: '',
    to: '',
    page: 1,
    pageSize: 20,
  });

  // Active filter chips
  const activeFilters = Object.entries(filters).filter(([key, value]) => 
    value && key !== 'page' && key !== 'pageSize'
  );

  // Fetch attendance events
  const { data: eventsData, isLoading } = useQuery({
    queryKey: ['/api/events', filters],
  });

  // Export mutation
  const exportMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch('/api/events/export?' + new URLSearchParams({
        ...filters,
        format: 'csv'
      }));
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `presencas-${new Date().toISOString().split('T')[0]}.csv`;
      a.click();
    },
  });

  const handleFilterChange = (key: string, value: string) => {
    setFilters(prev => ({
      ...prev,
      [key]: value,
      page: 1, // Reset to first page when filters change
    }));
  };

  const removeFilter = (key: string) => {
    setFilters(prev => ({
      ...prev,
      [key]: '',
      page: 1,
    }));
  };

  const handleStudentClick = async (studentId: string) => {
    // In real implementation, fetch student details
    console.log('Fetching student details:', studentId);
    // For now, create a mock student
    const mockStudent: Student = {
      id: studentId,
      name: 'Aluno Selecionado',
      ra: `RA${studentId.slice(-6)}`,
      grade: '3º Ano',
      classroom: 'A',
      photoUrl: null,
      guardianId: null,
      schoolId: 'school-1',
      isActive: true,
      tags: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    
    setSelectedStudent(mockStudent);
    setIsDrawerOpen(true);
  };

  const handlePageChange = (newPage: number) => {
    setFilters(prev => ({ ...prev, page: newPage }));
  };

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold mb-2" data-testid="text-attendance-title">
          Presenças
        </h1>
        <p className="text-muted-foreground">
          Histórico completo de entradas e saídas dos alunos
        </p>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Filter className="h-5 w-5" />
            <span>Filtros Avançados</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
              <Input
                placeholder="Nome ou RA..."
                value={filters.q}
                onChange={(e) => handleFilterChange('q', e.target.value)}
                className="pl-10"
                data-testid="input-search-student"
              />
            </div>

            <Select value={filters.grade} onValueChange={(value) => handleFilterChange('grade', value)}>
              <SelectTrigger data-testid="select-filter-grade">
                <SelectValue placeholder="Série" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas as séries</SelectItem>
                <SelectItem value="1">1º Ano</SelectItem>
                <SelectItem value="2">2º Ano</SelectItem>
                <SelectItem value="3">3º Ano</SelectItem>
              </SelectContent>
            </Select>

            <Select value={filters.method} onValueChange={(value) => handleFilterChange('method', value)}>
              <SelectTrigger data-testid="select-filter-method">
                <SelectValue placeholder="Método" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os métodos</SelectItem>
                <SelectItem value="biometry">Biometria</SelectItem>
                <SelectItem value="rfid">RFID</SelectItem>
                <SelectItem value="qr">QR Code</SelectItem>
              </SelectContent>
            </Select>

            <div className="flex space-x-2">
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

          <div className="flex justify-between items-center">
            <div className="text-sm text-muted-foreground">
              {eventsData ? `${eventsData.total} eventos encontrados` : 'Carregando...'}
            </div>
            
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => exportMutation.mutate()}
              disabled={exportMutation.isPending}
              data-testid="button-export-csv"
            >
              <Download className="h-4 w-4 mr-2" />
              {exportMutation.isPending ? 'Exportando...' : 'Exportar CSV'}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Events Table */}
      <Card data-testid="table-attendance-events">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Aluno</TableHead>
                <TableHead>Turma</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead>Método</TableHead>
                <TableHead>Dispositivo</TableHead>
                <TableHead>Horário</TableHead>
                <TableHead>Confiança</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 10 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                  </TableRow>
                ))
              ) : eventsData?.events.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                    <Calendar className="h-12 w-12 mx-auto mb-2 opacity-50" />
                    <p>Nenhum evento encontrado com os filtros aplicados</p>
                  </TableCell>
                </TableRow>
              ) : (
                eventsData?.events.map((event: Event, index) => (
                  <TableRow 
                    key={event.id}
                    className="cursor-pointer hover:bg-accent/50"
                    onClick={() => handleStudentClick(event.studentId)}
                    data-testid={`row-event-${index}`}
                  >
                    <TableCell className="font-medium">
                      Aluno {event.studentId.slice(-6)}
                    </TableCell>
                    <TableCell>3ºA</TableCell>
                    <TableCell>
                      <div className="flex items-center space-x-2">
                        {event.type === 'entry' ? (
                          <LogIn className="h-4 w-4 text-chart-2" />
                        ) : (
                          <LogOut className="h-4 w-4 text-chart-4" />
                        )}
                        <span className="capitalize">{event.type === 'entry' ? 'Entrada' : 'Saída'}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="capitalize">
                        {event.method}
                      </Badge>
                    </TableCell>
                    <TableCell>Dispositivo {event.deviceId.slice(-6)}</TableCell>
                    <TableCell>
                      {new Date(event.timestamp).toLocaleString('pt-BR')}
                    </TableCell>
                    <TableCell>
                      {event.confidenceScore ? (
                        <Badge 
                          variant={Number(event.confidenceScore) > 0.8 ? 'default' : 'secondary'}
                        >
                          {(Number(event.confidenceScore) * 100).toFixed(0)}%
                        </Badge>
                      ) : (
                        <span className="text-muted-foreground">N/A</span>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Pagination */}
      {eventsData && eventsData.total > filters.pageSize && (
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
              length: Math.min(5, Math.ceil(eventsData.total / filters.pageSize)) 
            }).map((_, i) => {
              const pageNum = filters.page - 2 + i;
              if (pageNum < 1 || pageNum > Math.ceil(eventsData.total / filters.pageSize)) return null;
              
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
            disabled={filters.page >= Math.ceil(eventsData.total / filters.pageSize)}
            data-testid="button-next-page"
          >
            Próximo
          </Button>
        </div>
      )}

      {/* Student Detail Drawer */}
      <StudentDrawer
        student={selectedStudent}
        isOpen={isDrawerOpen}
        onOpenChange={setIsDrawerOpen}
      />
    </div>
  );
}
