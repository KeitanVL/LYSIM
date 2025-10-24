import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  User, 
  Clock, 
  Calendar, 
  MapPin, 
  CheckCircle, 
  XCircle, 
  AlertTriangle, 
  Download,
  Search,
  Eye
} from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import type { Student, Event } from '@shared/schema';

export default function GuardianPortal() {
  const [selectedDateRange, setSelectedDateRange] = useState({
    from: new Date(new Date().setDate(new Date().getDate() - 30)), // Últimos 30 dias
    to: new Date()
  });

  // Buscar alunos do responsável logado
  const { data: myStudents = [], isLoading: loadingStudents } = useQuery({
    queryKey: ['/api/guardian/students'],
  });

  // Buscar eventos dos dependentes
  const { data: eventsData, isLoading: loadingEvents } = useQuery({
    queryKey: ['/api/guardian/events', selectedDateRange],
    queryFn: () => ({
      from: selectedDateRange.from.toISOString(),
      to: selectedDateRange.to.toISOString()
    })
  });

  const events = eventsData?.events || [];

  // Estatísticas dos dependentes
  const getStudentStats = (studentId: string) => {
    const studentEvents = events.filter((event: Event) => event.studentId === studentId);
    const entries = studentEvents.filter((event: Event) => event.type === 'entry');
    const exits = studentEvents.filter((event: Event) => event.type === 'exit');
    const today = new Date();
    const todayEvents = studentEvents.filter((event: Event) => 
      format(new Date(event.timestamp), 'yyyy-MM-dd') === format(today, 'yyyy-MM-dd')
    );
    const todayEntries = todayEvents.filter((event: Event) => event.type === 'entry');
    const todayExits = todayEvents.filter((event: Event) => event.type === 'exit');
    
    return {
      totalEntries: entries.length,
      totalExits: exits.length,
      todayEntries: todayEntries.length,
      todayExits: todayExits.length,
      isPresent: todayEntries.length > todayExits.length,
      lastEntry: entries[0]?.timestamp,
      lastExit: exits[0]?.timestamp
    };
  };

  const getStatusBadge = (isPresent: boolean, todayEntries: number, todayExits: number) => {
    if (todayEntries === 0) {
      return <Badge variant="secondary" className="bg-gray-100">Não chegou</Badge>;
    }
    if (isPresent) {
      return <Badge variant="default" className="bg-green-100 text-green-800">Na escola</Badge>;
    }
    return <Badge variant="outline" className="bg-blue-100 text-blue-800">Liberado</Badge>;
  };

  const getEventIcon = (type: string) => {
    return type === 'entry' ? (
      <CheckCircle className="h-4 w-4 text-green-600" />
    ) : (
      <XCircle className="h-4 w-4 text-blue-600" />
    );
  };

  const getEventColor = (type: string) => {
    return type === 'entry' ? 'text-green-600' : 'text-blue-600';
  };

  const formatDateTime = (timestamp: string) => {
    return format(new Date(timestamp), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR });
  };

  const exportReport = (studentId?: string) => {
    const reportData = studentId 
      ? events.filter((event: Event) => event.studentId === studentId)
      : events;
    
    // Simular download de CSV
    const csvContent = [
      ['Data', 'Horário', 'Aluno', 'Tipo', 'Local'].join(','),
      ...reportData.map((event: Event) => {
        const student = myStudents.find((s: Student) => s.id === event.studentId);
        return [
          format(new Date(event.timestamp), 'dd/MM/yyyy'),
          format(new Date(event.timestamp), 'HH:mm'),
          student?.name || 'Aluno não encontrado',
          event.type === 'entry' ? 'Entrada' : 'Saída',
          'Portaria Principal'
        ].join(',');
      })
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `relatorio_${studentId ? 'aluno' : 'geral'}_${format(new Date(), 'yyyy-MM-dd')}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (loadingStudents) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Carregando informações dos seus dependentes...</p>
        </div>
      </div>
    );
  }

  if (myStudents.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Card className="max-w-md mx-auto">
          <CardContent className="text-center py-8">
            <User className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h2 className="text-lg font-semibold text-gray-900 mb-2">
              Nenhum Dependente Vinculado
            </h2>
            <p className="text-gray-600">
              Você ainda não possui nenhum aluno vinculado à sua conta. 
              Entre em contato com a secretaria da escola para vincular seus dependentes.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Portal do Responsável
          </h1>
          <p className="text-gray-600">
            Acompanhe a presença e atividades dos seus dependentes na escola
          </p>
        </div>

        <Tabs defaultValue="overview" className="space-y-6">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="overview" data-testid="tab-overview">
              <Eye className="h-4 w-4 mr-2" />
              Visão Geral
            </TabsTrigger>
            <TabsTrigger value="events" data-testid="tab-events">
              <Clock className="h-4 w-4 mr-2" />
              Histórico
            </TabsTrigger>
            <TabsTrigger value="reports" data-testid="tab-reports">
              <Download className="h-4 w-4 mr-2" />
              Relatórios
            </TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-6">
            <div className="grid gap-6">
              {myStudents.map((student: Student) => {
                const stats = getStudentStats(student.id);
                
                return (
                  <Card key={student.id} data-testid={`card-student-${student.id}`}>
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-4">
                          {student.photoUrl ? (
                            <img 
                              src={student.photoUrl} 
                              alt={student.name}
                              className="w-12 h-12 rounded-full object-cover"
                            />
                          ) : (
                            <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                              <User className="h-6 w-6 text-blue-600" />
                            </div>
                          )}
                          <div>
                            <CardTitle className="text-xl">{student.name}</CardTitle>
                            <p className="text-sm text-gray-600">
                              {student.grade} • Turma {student.classroom} • RA: {student.ra}
                            </p>
                          </div>
                        </div>
                        {getStatusBadge(stats.isPresent, stats.todayEntries, stats.todayExits)}
                      </div>
                    </CardHeader>
                    
                    <CardContent>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <div className="text-center p-3 bg-green-50 rounded-lg">
                          <div className="text-2xl font-bold text-green-600">{stats.todayEntries}</div>
                          <div className="text-sm text-green-700">Entradas Hoje</div>
                        </div>
                        <div className="text-center p-3 bg-blue-50 rounded-lg">
                          <div className="text-2xl font-bold text-blue-600">{stats.todayExits}</div>
                          <div className="text-sm text-blue-700">Saídas Hoje</div>
                        </div>
                        <div className="text-center p-3 bg-gray-50 rounded-lg">
                          <div className="text-2xl font-bold text-gray-600">{stats.totalEntries}</div>
                          <div className="text-sm text-gray-700">Entradas (30d)</div>
                        </div>
                        <div className="text-center p-3 bg-gray-50 rounded-lg">
                          <div className="text-2xl font-bold text-gray-600">{stats.totalExits}</div>
                          <div className="text-sm text-gray-700">Saídas (30d)</div>
                        </div>
                      </div>
                      
                      {(stats.lastEntry || stats.lastExit) && (
                        <div className="mt-4 pt-4 border-t">
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                            {stats.lastEntry && (
                              <div className="flex items-center space-x-2 text-green-700">
                                <CheckCircle className="h-4 w-4" />
                                <span>Última entrada: {formatDateTime(stats.lastEntry)}</span>
                              </div>
                            )}
                            {stats.lastExit && (
                              <div className="flex items-center space-x-2 text-blue-700">
                                <XCircle className="h-4 w-4" />
                                <span>Última saída: {formatDateTime(stats.lastExit)}</span>
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </TabsContent>

          {/* Events History Tab */}
          <TabsContent value="events" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Clock className="h-5 w-5" />
                  <span>Histórico de Eventos</span>
                </CardTitle>
                <p className="text-sm text-gray-600">
                  Registros de entrada e saída dos seus dependentes
                </p>
              </CardHeader>
              
              <CardContent>
                {loadingEvents ? (
                  <div className="text-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
                    <p className="text-gray-600">Carregando histórico...</p>
                  </div>
                ) : events.length === 0 ? (
                  <div className="text-center py-8">
                    <Calendar className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-600">Nenhum evento encontrado no período selecionado</p>
                  </div>
                ) : (
                  <div className="border rounded-lg">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Data/Hora</TableHead>
                          <TableHead>Aluno</TableHead>
                          <TableHead>Evento</TableHead>
                          <TableHead>Local</TableHead>
                          <TableHead>Status</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {events.slice(0, 50).map((event: Event) => {
                          const student = myStudents.find((s: Student) => s.id === event.studentId);
                          
                          return (
                            <TableRow key={event.id} data-testid={`event-row-${event.id}`}>
                              <TableCell>
                                <div>
                                  <div className="font-medium">
                                    {format(new Date(event.timestamp), 'dd/MM/yyyy')}
                                  </div>
                                  <div className="text-sm text-gray-600">
                                    {format(new Date(event.timestamp), 'HH:mm')}
                                  </div>
                                </div>
                              </TableCell>
                              <TableCell>
                                <div className="flex items-center space-x-2">
                                  {student?.photoUrl ? (
                                    <img 
                                      src={student.photoUrl} 
                                      alt={student.name}
                                      className="w-8 h-8 rounded-full object-cover"
                                    />
                                  ) : (
                                    <div className="w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center">
                                      <User className="h-4 w-4 text-gray-600" />
                                    </div>
                                  )}
                                  <div>
                                    <div className="font-medium">{student?.name}</div>
                                    <div className="text-sm text-gray-600">
                                      {student?.grade} • {student?.classroom}
                                    </div>
                                  </div>
                                </div>
                              </TableCell>
                              <TableCell>
                                <div className={`flex items-center space-x-2 ${getEventColor(event.type)}`}>
                                  {getEventIcon(event.type)}
                                  <span className="font-medium">
                                    {event.type === 'entry' ? 'Entrada' : 'Saída'}
                                  </span>
                                </div>
                              </TableCell>
                              <TableCell>
                                <div className="flex items-center space-x-2 text-gray-600">
                                  <MapPin className="h-4 w-4" />
                                  <span>Portaria Principal</span>
                                </div>
                              </TableCell>
                              <TableCell>
                                <Badge variant={event.accepted ? "default" : "destructive"}>
                                  {event.accepted ? 'Confirmado' : 'Rejeitado'}
                                </Badge>
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Reports Tab */}
          <TabsContent value="reports" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Download className="h-5 w-5" />
                  <span>Relatórios</span>
                </CardTitle>
                <p className="text-sm text-gray-600">
                  Baixe relatórios detalhados da presença dos seus dependentes
                </p>
              </CardHeader>
              
              <CardContent className="space-y-6">
                <div className="grid gap-4">
                  <Button 
                    onClick={() => exportReport()} 
                    className="flex items-center space-x-2"
                    data-testid="button-export-all"
                  >
                    <Download className="h-4 w-4" />
                    <span>Relatório Geral (Todos os Dependentes)</span>
                  </Button>
                  
                  {myStudents.map((student: Student) => (
                    <Button
                      key={student.id}
                      variant="outline"
                      onClick={() => exportReport(student.id)}
                      className="flex items-center justify-between w-full"
                      data-testid={`button-export-student-${student.id}`}
                    >
                      <div className="flex items-center space-x-2">
                        <User className="h-4 w-4" />
                        <span>Relatório de {student.name}</span>
                      </div>
                      <Download className="h-4 w-4" />
                    </Button>
                  ))}
                </div>
                
                <div className="text-sm text-gray-600 p-4 bg-gray-50 rounded-lg">
                  <p className="font-medium mb-2">Informações dos Relatórios:</p>
                  <ul className="list-disc list-inside space-y-1">
                    <li>Período dos últimos 30 dias</li>
                    <li>Formato CSV compatível com Excel</li>
                    <li>Inclui data, hora, tipo de evento e local</li>
                    <li>Dados atualizados em tempo real</li>
                  </ul>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}