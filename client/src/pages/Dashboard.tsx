import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { KPICard } from '@/components/KPICard';
import { AreaChart } from '@/components/charts/AreaChart';
import { BarChart } from '@/components/charts/BarChart';
import { DonutChart } from '@/components/charts/DonutChart';
import { StudentDrawer } from '@/components/StudentDrawer';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { useSSE } from '@/hooks/useSSE';
import { Users, LogIn, LogOut, AlertTriangle } from 'lucide-react';
import logoImage from "@assets/Design sem nome (3)_1756994155740.png";
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import type { Student, Event } from '@shared/schema';

export default function Dashboard() {
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [rankingMode, setRankingMode] = useState<'top' | 'bottom'>('top');
  const [chartPeriod, setChartPeriod] = useState('today');

  // Fetch KPIs
  const { data: kpis, isLoading: kpisLoading } = useQuery({
    queryKey: ['/api/kpis'],
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  // Fetch recent events
  const { data: recentEventsData, isLoading: eventsLoading } = useQuery({
    queryKey: ['/api/events', { pageSize: 20 }],
  });

  // Fetch method stats for donut chart
  const { data: methodStats } = useQuery({
    queryKey: ['/api/stats/methods'],
  });

  // Fetch classroom stats for bar chart
  const { data: classroomStats } = useQuery({
    queryKey: ['/api/stats/classrooms'],
  });
  
  // Fetch hourly stats for area chart
  const { data: hourlyStats } = useQuery({
    queryKey: ['/api/stats/hourly'],
  });
  
  // Fetch attendance trends
  const { data: attendanceTrends } = useQuery({
    queryKey: ['/api/stats/attendance-trends', { days: chartPeriod === 'week' ? 7 : 30 }],
  });

  // Real-time events via SSE
  const { events: liveEvents, isConnected } = useSSE('/api/events/stream');

  // Handle student detail view
  const handleStudentClick = async (eventData: any) => {
    if (eventData.student) {
      // In a real implementation, fetch full student data
      const mockStudent: Student = {
        id: eventData.student.id,
        name: eventData.student.name,
        ra: `RA${eventData.student.id.slice(-6)}`,
        grade: eventData.student.grade,
        classroom: eventData.student.classroom,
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
    }
  };

  // Prepare chart data
  const areaChartData = {
    labels: hourlyStats ? hourlyStats.map((stat: any) => stat.hour) : 
      ['07:00', '08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00'],
    entries: hourlyStats ? hourlyStats.map((stat: any) => stat.entries) : 
      [245, 189, 45, 23, 15, 89, 234, 67, 34, 78, 123],
    exits: hourlyStats ? hourlyStats.map((stat: any) => stat.exits) : 
      [12, 45, 23, 67, 134, 298, 45, 89, 156, 203, 234],
    average: hourlyStats ? hourlyStats.map((stat: any) => Math.round((stat.entries + stat.exits) / 2)) : 
      [180, 150, 40, 50, 80, 200, 180, 90, 100, 140, 180],
  };

  const donutChartData = {
    labels: methodStats && methodStats.length > 0 ? 
      methodStats.map((stat: any) => {
        const methodNames: { [key: string]: string } = {
          'biometry': 'Biometria',
          'rfid': 'RFID',
          'qr': 'QR Code'
        };
        return methodNames[stat.method] || stat.method;
      }) : ['Biometria', 'RFID', 'QR Code'],
    values: methodStats && methodStats.length > 0 ? 
      methodStats.map((stat: any) => stat.count) : [45, 35, 20],
    colors: ['hsl(var(--chart-1))', 'hsl(var(--chart-2))', 'hsl(var(--chart-3))'],
    percentages: methodStats && methodStats.length > 0 ? 
      methodStats.map((stat: any) => stat.percentage) : [45.0, 35.0, 20.0],
  };

  const barChartData = {
    labels: classroomStats && classroomStats.length > 0 ? 
      classroomStats.slice(0, 10).map((stat: any) => stat.classroom) : 
      ['3ºA', '2ºB', '1ºC', '3ºB', '2ºA'],
    values: classroomStats && classroomStats.length > 0 ? 
      classroomStats.slice(0, 10).map((stat: any) => stat.percentage) : 
      [98, 96, 94, 92, 90],
  };

  // Get recent events (combine fetched + live events)
  const allRecentEvents = [
    ...(liveEvents.filter(e => e.type === 'new_event').map(e => e.data) || []),
    ...(recentEventsData?.events || [])
  ].slice(0, 20);

  if (kpisLoading) {
    return (
      <div className="p-6 space-y-6">
        <div>
          <Skeleton className="h-8 w-64 mb-2" />
          <Skeleton className="h-4 w-96" />
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {Array.from({ length: 4 }).map((_, i) => (
            <Card key={i}>
              <CardContent className="p-6">
                <Skeleton className="h-12 w-12 rounded-lg mb-4" />
                <Skeleton className="h-4 w-24 mb-2" />
                <Skeleton className="h-8 w-16 mb-2" />
                <Skeleton className="h-4 w-20" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-primary/5 via-background to-secondary/5 rounded-xl p-8 mb-6 border">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-6">
            <div className="w-16 h-16 flex-shrink-0">
              <img 
                src={logoImage} 
                alt="Logo da Escola" 
                className="w-full h-full object-contain drop-shadow-lg"
              />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-primary mb-1" data-testid="text-dashboard-title">
                Dashboard Executivo
              </h1>
              <p className="text-lg text-muted-foreground mb-2">
                Colégio Estadual Prof. Lysímaco Ferreira da Costa
              </p>
              <p className="text-sm text-muted-foreground">
                Monitoramento em tempo real • {new Date().toLocaleDateString('pt-BR', { 
                  weekday: 'long', 
                  year: 'numeric', 
                  month: 'long', 
                  day: 'numeric' 
                })}
              </p>
            </div>
          </div>
          <div className={`px-4 py-2 rounded-full border-2 ${isConnected ? 'bg-green-50 border-green-200 text-green-700' : 'bg-red-50 border-red-200 text-red-700'}`}>
            <div className="flex items-center space-x-2">
              <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-500' : 'bg-red-500'} animate-pulse`}></div>
              <span className="text-sm font-medium">
                {isConnected ? 'Sistema Online' : 'Sistema Offline'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* KPI Cards - Primeira linha */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
        <div className="bg-gradient-to-br from-green-50 to-emerald-100 border border-green-200 rounded-xl p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 bg-green-500/10 rounded-xl">
              <Users className="h-6 w-6 text-green-600" />
            </div>
            <span className="text-xs font-medium text-green-600 bg-green-100 px-2 py-1 rounded-full">
              ONLINE
            </span>
          </div>
          <div>
            <div className="text-2xl font-bold text-green-700 mb-1">
              {kpis?.presentesNow || 0}
            </div>
            <div className="text-sm text-green-600/80 mb-2">
              Alunos Presentes Agora
            </div>
            <div className="flex items-center text-xs text-green-600">
              <span className="flex items-center">
                <span className="w-1 h-1 bg-green-500 rounded-full mr-2"></span>
                +5.2% vs ontem
              </span>
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-blue-50 to-primary/10 border border-primary/20 rounded-xl p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 bg-primary/10 rounded-xl">
              <LogIn className="h-6 w-6 text-primary" />
            </div>
            <span className="text-xs font-medium text-primary bg-primary/10 px-2 py-1 rounded-full">
              HOJE
            </span>
          </div>
          <div>
            <div className="text-2xl font-bold text-primary mb-1">
              {kpis?.entradasHoje || 0}
            </div>
            <div className="text-sm text-primary/80 mb-2">
              Entradas Registradas
            </div>
            <div className="flex items-center text-xs text-primary/70">
              <span className="flex items-center">
                <span className="w-1 h-1 bg-primary rounded-full mr-2"></span>
                +12.1% vs média
              </span>
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-orange-50 to-orange-100 border border-orange-200 rounded-xl p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 bg-orange-500/10 rounded-xl">
              <LogOut className="h-6 w-6 text-orange-600" />
            </div>
            <span className="text-xs font-medium text-orange-600 bg-orange-100 px-2 py-1 rounded-full">
              HOJE
            </span>
          </div>
          <div>
            <div className="text-2xl font-bold text-orange-700 mb-1">
              {kpis?.saidasHoje || 0}
            </div>
            <div className="text-sm text-orange-600/80 mb-2">
              Saídas Registradas
            </div>
            <div className="flex items-center text-xs text-orange-600">
              <span className="flex items-center">
                <span className="w-1 h-1 bg-orange-500 rounded-full mr-2"></span>
                -2.1% vs ontem
              </span>
            </div>
          </div>
        </div>

        <div className={`bg-gradient-to-br rounded-xl p-6 shadow-sm ${
          (kpis?.alertasCriticos || 0) > 0 
            ? 'from-red-50 to-red-100 border border-red-200' 
            : 'from-slate-50 to-slate-100 border border-slate-200'
        }`}>
          <div className="flex items-center justify-between mb-4">
            <div className={`p-3 rounded-xl ${
              (kpis?.alertasCriticos || 0) > 0 
                ? 'bg-red-500/10' 
                : 'bg-slate-500/10'
            }`}>
              <AlertTriangle className={`h-6 w-6 ${
                (kpis?.alertasCriticos || 0) > 0 
                  ? 'text-red-600' 
                  : 'text-slate-600'
              }`} />
            </div>
            <span className={`text-xs font-medium px-2 py-1 rounded-full ${
              (kpis?.alertasCriticos || 0) > 0 
                ? 'text-red-600 bg-red-100' 
                : 'text-slate-600 bg-slate-100'
            }`}>
              {(kpis?.alertasCriticos || 0) > 0 ? 'ATIVO' : 'OK'}
            </span>
          </div>
          <div>
            <div className={`text-2xl font-bold mb-1 ${
              (kpis?.alertasCriticos || 0) > 0 
                ? 'text-red-700' 
                : 'text-slate-700'
            }`}>
              {kpis?.alertasCriticos || 0}
            </div>
            <div className={`text-sm mb-2 ${
              (kpis?.alertasCriticos || 0) > 0 
                ? 'text-red-600/80' 
                : 'text-slate-600/80'
            }`}>
              Alertas Críticos
            </div>
            <div className={`flex items-center text-xs ${
              (kpis?.alertasCriticos || 0) > 0 
                ? 'text-red-600' 
                : 'text-slate-600'
            }`}>
              <span className="flex items-center">
                <span className={`w-1 h-1 rounded-full mr-2 ${
                  (kpis?.alertasCriticos || 0) > 0 
                    ? 'bg-red-500' 
                    : 'bg-slate-500'
                }`}></span>
                {(kpis?.alertasCriticos || 0) > 0 ? 'Requer atenção' : 'Tudo normal'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* KPI Cards - Segunda linha */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-gradient-to-br from-purple-50 to-purple-100 border border-purple-200 rounded-xl p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 bg-purple-500/10 rounded-xl">
              <Users className="h-6 w-6 text-purple-600" />
            </div>
            <span className="text-xs font-medium text-purple-600 bg-purple-100 px-2 py-1 rounded-full">
              TOTAL
            </span>
          </div>
          <div>
            <div className="text-2xl font-bold text-purple-700 mb-1">
              {methodStats?.reduce((acc: number, stat: any) => acc + stat.count, 0) || 0}
            </div>
            <div className="text-sm text-purple-600/80 mb-2">
              Identificações Ativas
            </div>
            <div className="flex items-center text-xs text-purple-600">
              <span className="flex items-center">
                <span className="w-1 h-1 bg-purple-500 rounded-full mr-2"></span>
                RFID: {methodStats?.find((s: any) => s.method === 'rfid')?.count || 0} | Bio: {methodStats?.find((s: any) => s.method === 'biometry')?.count || 0}
              </span>
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-teal-50 to-teal-100 border border-teal-200 rounded-xl p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 bg-teal-500/10 rounded-xl">
              <Users className="h-6 w-6 text-teal-600" />
            </div>
            <span className="text-xs font-medium text-teal-600 bg-teal-100 px-2 py-1 rounded-full">
              ESTUDANTES
            </span>
          </div>
          <div>
            <div className="text-2xl font-bold text-teal-700 mb-1">
              20
            </div>
            <div className="text-sm text-teal-600/80 mb-2">
              Alunos Cadastrados
            </div>
            <div className="flex items-center text-xs text-teal-600">
              <span className="flex items-center">
                <span className="w-1 h-1 bg-teal-500 rounded-full mr-2"></span>
                6 turmas ativas
              </span>
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-indigo-50 to-indigo-100 border border-indigo-200 rounded-xl p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 bg-indigo-500/10 rounded-xl">
              <Users className="h-6 w-6 text-indigo-600" />
            </div>
            <span className="text-xs font-medium text-indigo-600 bg-indigo-100 px-2 py-1 rounded-full">
              RESPONSÁVEIS
            </span>
          </div>
          <div>
            <div className="text-2xl font-bold text-indigo-700 mb-1">
              12
            </div>
            <div className="text-sm text-indigo-600/80 mb-2">
              Responsáveis Ativos
            </div>
            <div className="flex items-center text-xs text-indigo-600">
              <span className="flex items-center">
                <span className="w-1 h-1 bg-indigo-500 rounded-full mr-2"></span>
                100% vinculados
              </span>
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-amber-50 to-amber-100 border border-amber-200 rounded-xl p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 bg-amber-500/10 rounded-xl">
              <Users className="h-6 w-6 text-amber-600" />
            </div>
            <span className="text-xs font-medium text-amber-600 bg-amber-100 px-2 py-1 rounded-full">
              DISPOSITIVOS
            </span>
          </div>
          <div>
            <div className="text-2xl font-bold text-amber-700 mb-1">
              6
            </div>
            <div className="text-sm text-amber-600/80 mb-2">
              Terminais Online
            </div>
            <div className="flex items-center text-xs text-amber-600">
              <span className="flex items-center">
                <span className="w-1 h-1 bg-amber-500 rounded-full mr-2"></span>
                100% operacionais
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <Card className="border-0 shadow-lg bg-gradient-to-br from-white to-slate-50">
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center space-x-2 text-primary">
              <div className="w-2 h-2 bg-primary rounded-full"></div>
              <span>Movimentação por Hora (Hoje)</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="pb-6">
            <AreaChart
              title=""
              data={areaChartData}
            />
          </CardContent>
        </Card>
        
        <Card className="border-0 shadow-lg bg-gradient-to-br from-white to-slate-50">
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center space-x-2 text-primary">
              <div className="w-2 h-2 bg-secondary rounded-full"></div>
              <span>Métodos de Identificação</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="pb-6">
            <DonutChart
              title=""
              data={donutChartData}
              onPeriodChange={setChartPeriod}
            />
          </CardContent>
        </Card>
      </div>

      {/* Bar Chart and Recent Events */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2 border-0 shadow-lg bg-gradient-to-br from-white to-slate-50">
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center space-x-2 text-primary">
              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
              <span>Ranking de Presença por Turma</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="pb-6">
            <BarChart
              title=""
              data={barChartData}
              currentMode={rankingMode}
              onToggle={setRankingMode}
            />
          </CardContent>
        </Card>
        
        {/* Recent Events */}
        <Card className="border-0 shadow-lg bg-gradient-to-br from-white to-slate-50" data-testid="card-recent-events">
          <CardHeader className="pb-4">
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center space-x-2 text-primary">
                <div className="w-2 h-2 bg-orange-500 rounded-full"></div>
                <span>Últimos Eventos</span>
              </CardTitle>
              <Button variant="link" size="sm" className="text-primary hover:text-secondary" data-testid="button-view-all-events">
                Ver todos
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {eventsLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="flex items-center space-x-3">
                    <Skeleton className="w-8 h-8 rounded-full" />
                    <div className="flex-1 space-y-1">
                      <Skeleton className="h-4 w-24" />
                      <Skeleton className="h-3 w-16" />
                    </div>
                    <Skeleton className="h-4 w-12" />
                  </div>
                ))
              ) : allRecentEvents.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Users className="h-12 w-12 mx-auto mb-2 opacity-50" />
                  <p>Nenhum evento recente</p>
                </div>
              ) : (
                allRecentEvents.map((event: any, index) => (
                  <div
                    key={event.id || index}
                    className="flex items-center space-x-3 p-2 rounded-lg hover:bg-accent cursor-pointer transition-colors"
                    onClick={() => handleStudentClick(event)}
                    data-testid={`event-item-${index}`}
                  >
                    <Avatar className="w-8 h-8">
                      <AvatarImage src="" />
                      <AvatarFallback className="text-xs">
                        {event.student?.name?.split(' ').map((n: string) => n[0]).join('').slice(0, 2) || 'AL'}
                      </AvatarFallback>
                    </Avatar>
                    
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium truncate" data-testid={`text-event-student-${index}`}>
                        {event.student?.name || 'Aluno'}
                      </div>
                      <div className="text-xs text-muted-foreground" data-testid={`text-event-classroom-${index}`}>
                        {event.student?.classroom || 'Turma'}
                      </div>
                    </div>
                    
                    <div className="text-right">
                      <div className="flex items-center space-x-1">
                        {event.type === 'entry' ? (
                          <LogIn className="h-3 w-3 text-chart-2" />
                        ) : (
                          <LogOut className="h-3 w-3 text-chart-4" />
                        )}
                        <span className="text-xs text-muted-foreground">
                          {event.device?.location || 'Local'}
                        </span>
                      </div>
                      <div className="text-xs text-muted-foreground" data-testid={`text-event-time-${index}`}>
                        {event.timestamp ? formatDistanceToNow(new Date(event.timestamp), { 
                          addSuffix: true, 
                          locale: ptBR 
                        }) : 'agora'}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Student Detail Drawer */}
      <StudentDrawer
        student={selectedStudent}
        isOpen={isDrawerOpen}
        onOpenChange={setIsDrawerOpen}
      />
    </div>
  );
}
