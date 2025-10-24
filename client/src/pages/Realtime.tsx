import { useState } from 'react';
import { useSSE } from '@/hooks/useSSE';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { LogIn, LogOut, Circle, MapPin, Users, Pause, Play } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { cn } from '@/lib/utils';

export default function Realtime() {
  const [isPaused, setIsPaused] = useState(false);
  const { events, isConnected, error, clearEvents } = useSSE('/api/events/stream', !isPaused);

  // Filter only new event types
  const liveEvents = events.filter(e => e.type === 'new_event').map(e => e.data);

  // Mock occupancy data - in real implementation this would come from API
  const occupancyData = [
    { location: 'Portaria A', current: 45, capacity: 50 },
    { location: 'Portaria B', current: 28, capacity: 40 },
    { location: 'Refeitório', current: 234, capacity: 300 },
    { location: 'Biblioteca', current: 12, capacity: 80 },
    { location: 'Quadra', current: 67, capacity: 100 },
  ];

  const togglePause = () => {
    setIsPaused(!isPaused);
  };

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold mb-2" data-testid="text-realtime-title">
            Tempo Real
          </h1>
          <p className="text-muted-foreground">
            Acompanhe eventos de entrada e saída em tempo real
          </p>
        </div>
        
        <div className="flex items-center space-x-4">
          {/* Connection Status */}
          <div className="flex items-center space-x-2">
            <Circle 
              className={cn(
                "h-3 w-3",
                isConnected ? "text-green-500 fill-current animate-pulse" : "text-red-500 fill-current"
              )}
            />
            <span className="text-sm" data-testid="text-connection-status">
              {isConnected ? 'Conectado ao vivo' : error ? 'Erro na conexão' : 'Desconectado'}
            </span>
          </div>
          
          {/* Pause/Resume */}
          <Button 
            variant="outline" 
            size="sm" 
            onClick={togglePause}
            data-testid="button-toggle-pause"
          >
            {isPaused ? <Play className="h-4 w-4 mr-2" /> : <Pause className="h-4 w-4 mr-2" />}
            {isPaused ? 'Retomar' : 'Pausar'}
          </Button>
          
          {/* Clear Events */}
          <Button 
            variant="outline" 
            size="sm" 
            onClick={clearEvents}
            data-testid="button-clear-events"
          >
            Limpar
          </Button>
        </div>
      </div>

      {/* Error Message */}
      {error && !isConnected && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-700">
          <p className="font-medium">Problemas na conexão em tempo real</p>
          <p className="text-sm mt-1">{error}</p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Live Events Feed */}
        <Card className="lg:col-span-2" data-testid="card-live-events">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center space-x-2">
                <Circle className="h-4 w-4 text-green-500 fill-current animate-pulse" />
                <span>Feed ao Vivo</span>
              </CardTitle>
              <Badge variant="secondary" data-testid="badge-events-count">
                {liveEvents.length} eventos
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {!isConnected ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Circle className="h-12 w-12 mx-auto mb-2 opacity-50" />
                  <p>Conectando ao feed em tempo real...</p>
                </div>
              ) : liveEvents.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Users className="h-12 w-12 mx-auto mb-2 opacity-50" />
                  <p>Aguardando novos eventos...</p>
                </div>
              ) : (
                liveEvents.map((event: any, index) => (
                  <div
                    key={event.id || index}
                    className="flex items-center space-x-4 p-4 bg-card border border-border rounded-lg hover:bg-accent/50 transition-colors"
                    data-testid={`live-event-${index}`}
                  >
                    <Avatar className="w-12 h-12">
                      <AvatarImage src="" />
                      <AvatarFallback>
                        {event.student?.name?.split(' ').map((n: string) => n[0]).join('').slice(0, 2) || 'AL'}
                      </AvatarFallback>
                    </Avatar>
                    
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center space-x-2 mb-1">
                        <span className="font-medium" data-testid={`text-live-student-${index}`}>
                          {event.student?.name || 'Aluno'}
                        </span>
                        <Badge variant="outline" className="text-xs">
                          {event.student?.classroom || 'Turma'}
                        </Badge>
                      </div>
                      
                      <div className="flex items-center space-x-3 text-sm text-muted-foreground">
                        {event.type === 'entry' ? (
                          <div className="flex items-center space-x-1 text-chart-2">
                            <LogIn className="h-3 w-3" />
                            <span>Entrada</span>
                          </div>
                        ) : (
                          <div className="flex items-center space-x-1 text-chart-4">
                            <LogOut className="h-3 w-3" />
                            <span>Saída</span>
                          </div>
                        )}
                        
                        <div className="flex items-center space-x-1">
                          <MapPin className="h-3 w-3" />
                          <span>{event.device?.location || 'Local desconhecido'}</span>
                        </div>
                        
                        <Badge variant="secondary" className="text-xs">
                          {event.method || 'biometria'}
                        </Badge>
                      </div>
                    </div>
                    
                    <div className="text-right">
                      <div className="text-sm font-medium">
                        {event.timestamp ? new Date(event.timestamp).toLocaleTimeString('pt-BR', {
                          hour: '2-digit',
                          minute: '2-digit'
                        }) : '--:--'}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {event.relativeTime || 'agora'}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        {/* Occupancy by Area */}
        <Card data-testid="card-area-occupancy">
          <CardHeader>
            <CardTitle>Ocupação por Área</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {occupancyData.map((area, index) => {
                const percentage = (area.current / area.capacity) * 100;
                return (
                  <div key={area.location} data-testid={`occupancy-item-${index}`}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-medium">{area.location}</span>
                      <span className="text-sm text-muted-foreground">
                        {area.current}/{area.capacity}
                      </span>
                    </div>
                    <Progress value={percentage} className="h-2" />
                    <div className="text-xs text-muted-foreground mt-1">
                      {percentage.toFixed(0)}% ocupado
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Map Section (Optional) */}
      <Card data-testid="card-location-map">
        <CardHeader>
          <CardTitle>Mapa de Localização</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-64 bg-muted rounded-lg flex items-center justify-center">
            <div className="text-center text-muted-foreground">
              <MapPin className="h-12 w-12 mx-auto mb-2 opacity-50" />
              <p>Mapa de dispositivos em desenvolvimento</p>
              <p className="text-sm">Integração com Google Maps em breve</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
