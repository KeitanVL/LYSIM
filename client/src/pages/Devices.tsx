import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { insertDeviceSchema } from '@shared/schema';
import { apiRequest } from '@/lib/queryClient';
import { Tablet, Plus, Circle, Copy, Clock, MapPin, Wifi, WifiOff } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import type { Device, InsertDevice } from '@shared/schema';
import { z } from 'zod';

const deviceFormSchema = insertDeviceSchema.omit({
  deviceToken: true,
  deviceSecret: true,
  status: true,
  lastSeenAt: true,
});

export default function Devices() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [installationData, setInstallationData] = useState<{
    device_id: string;
    device_token: string;
    installation_command: string;
  } | null>(null);

  // Form setup
  const form = useForm<z.infer<typeof deviceFormSchema>>({
    resolver: zodResolver(deviceFormSchema),
    defaultValues: {
      name: '',
      location: '',
      version: '',
      schoolId: '',
    },
  });

  // Fetch devices
  const { data: devices, isLoading } = useQuery({
    queryKey: ['/api/devices'],
    refetchInterval: 30000, // Refresh every 30 seconds for status updates
  });

  // Register device mutation
  const registerMutation = useMutation({
    mutationFn: async (data: z.infer<typeof deviceFormSchema>) => {
      const response = await apiRequest('POST', '/api/devices/register', data);
      return response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['/api/devices'] });
      setInstallationData(data);
      setIsFormOpen(false);
      form.reset();
      
      toast({
        title: 'Dispositivo registrado',
        description: 'Copie as credenciais de instalação',
      });
    },
    onError: () => {
      toast({
        title: 'Erro',
        description: 'Falha ao registrar dispositivo',
        variant: 'destructive',
      });
    },
  });

  const handleCreate = () => {
    form.reset();
    setIsFormOpen(true);
  };

  const onSubmit = (data: z.infer<typeof deviceFormSchema>) => {
    registerMutation.mutate(data);
  };

  const copyInstallationCommand = () => {
    if (installationData) {
      navigator.clipboard.writeText(installationData.installation_command);
      toast({
        title: 'Copiado!',
        description: 'Comando de instalação copiado para a área de transferência',
      });
    }
  };

  const getStatusColor = (status: string, lastSeenAt?: Date | null) => {
    if (status === 'online' && lastSeenAt) {
      const diffMs = Date.now() - new Date(lastSeenAt).getTime();
      const diffMinutes = diffMs / (1000 * 60);
      
      if (diffMinutes > 1.5) {
        return 'text-red-500'; // Offline
      }
      return 'text-green-500'; // Online
    }
    
    return 'text-gray-500'; // Unknown
  };

  const getStatusText = (status: string, lastSeenAt?: Date | null) => {
    if (status === 'online' && lastSeenAt) {
      const diffMs = Date.now() - new Date(lastSeenAt).getTime();
      const diffMinutes = diffMs / (1000 * 60);
      
      if (diffMinutes > 1.5) {
        return 'Offline';
      }
      return 'Online';
    }
    
    return 'Desconhecido';
  };

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold mb-2" data-testid="text-devices-title">
            Dispositivos
          </h1>
          <p className="text-muted-foreground">
            Gerencie terminais de identificação e monitoramento
          </p>
        </div>
        
        <Button onClick={handleCreate} data-testid="button-register-device">
          <Plus className="h-4 w-4 mr-2" />
          Registrar Dispositivo
        </Button>
      </div>

      {/* Devices Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <Card key={i}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <Skeleton className="h-5 w-32" />
                  <Skeleton className="h-6 w-16 rounded-full" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-4 w-20" />
                  <Skeleton className="h-4 w-28" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : devices?.length === 0 ? (
        <Card>
          <CardContent className="text-center py-12">
            <Tablet className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <h3 className="font-semibold text-lg mb-2">Nenhum dispositivo registrado</h3>
            <p className="text-muted-foreground mb-4">
              Registre dispositivos para começar o monitoramento
            </p>
            <Button onClick={handleCreate} data-testid="button-register-first-device">
              <Tablet className="h-4 w-4 mr-2" />
              Registrar Primeiro Dispositivo
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {devices?.map((device: Device, index) => (
            <Card key={device.id} className="hover:shadow-md transition-shadow">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center space-x-2">
                    <Tablet className="h-5 w-5" />
                    <span data-testid={`text-device-name-${index}`}>{device.name}</span>
                  </CardTitle>
                  
                  <Badge 
                    variant={getStatusText(device.status, device.lastSeenAt) === 'Online' ? 'default' : 'secondary'}
                    className="flex items-center space-x-1"
                    data-testid={`badge-device-status-${index}`}
                  >
                    {getStatusText(device.status, device.lastSeenAt) === 'Online' ? (
                      <Wifi className="h-3 w-3" />
                    ) : (
                      <WifiOff className="h-3 w-3" />
                    )}
                    <span>{getStatusText(device.status, device.lastSeenAt)}</span>
                  </Badge>
                </div>
              </CardHeader>
              
              <CardContent>
                <div className="space-y-3">
                  <div className="flex items-center space-x-2 text-sm">
                    <MapPin className="h-4 w-4 text-muted-foreground" />
                    <span data-testid={`text-device-location-${index}`}>
                      {device.location || 'Local não informado'}
                    </span>
                  </div>
                  
                  <div className="flex items-center space-x-2 text-sm">
                    <Clock className="h-4 w-4 text-muted-foreground" />
                    <span data-testid={`text-device-last-seen-${index}`}>
                      {device.lastSeenAt ? formatDistanceToNow(
                        new Date(device.lastSeenAt), 
                        { addSuffix: true, locale: ptBR }
                      ) : 'Nunca conectou'}
                    </span>
                  </div>
                  
                  {device.version && (
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">Versão:</span>
                      <Badge variant="outline" data-testid={`badge-device-version-${index}`}>
                        {device.version}
                      </Badge>
                    </div>
                  )}
                  
                  <div className="pt-2 border-t">
                    <div className="text-xs text-muted-foreground mb-1">Device ID:</div>
                    <div className="text-xs font-mono bg-muted p-2 rounded">
                      {device.id.slice(-12)}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Device Registration Form */}
      <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
        <DialogContent data-testid="dialog-device-form">
          <DialogHeader>
            <DialogTitle>Registrar Novo Dispositivo</DialogTitle>
          </DialogHeader>
          
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nome do Dispositivo</FormLabel>
                    <FormControl>
                      <Input 
                        {...field} 
                        placeholder="ex: Portaria Principal"
                        data-testid="input-device-name"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="location"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Localização</FormLabel>
                    <FormControl>
                      <Input 
                        {...field} 
                        placeholder="ex: Portaria A, Refeitório, Biblioteca"
                        data-testid="input-device-location"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="version"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Versão do Software (opcional)</FormLabel>
                    <FormControl>
                      <Input 
                        {...field} 
                        placeholder="ex: v1.2.3"
                        data-testid="input-device-version"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="flex justify-end space-x-2">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setIsFormOpen(false)}
                  data-testid="button-cancel-device"
                >
                  Cancelar
                </Button>
                <Button 
                  type="submit" 
                  disabled={registerMutation.isPending}
                  data-testid="button-register-device-submit"
                >
                  {registerMutation.isPending ? 'Registrando...' : 'Registrar'}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Installation Instructions Dialog */}
      {installationData && (
        <Dialog open={!!installationData} onOpenChange={() => setInstallationData(null)}>
          <DialogContent className="max-w-2xl" data-testid="dialog-installation-instructions">
            <DialogHeader>
              <DialogTitle>Credenciais de Instalação</DialogTitle>
            </DialogHeader>
            
            <div className="space-y-4">
              <div className="p-4 bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-800 rounded-lg">
                <div className="flex items-center space-x-2 text-green-800 dark:text-green-200 mb-2">
                  <Circle className="h-4 w-4 fill-current" />
                  <span className="font-medium">Dispositivo registrado com sucesso!</span>
                </div>
                <p className="text-sm text-green-700 dark:text-green-300">
                  Use as credenciais abaixo para configurar o terminal.
                </p>
              </div>
              
              <div>
                <label className="text-sm font-medium">Device ID:</label>
                <div className="flex items-center space-x-2 mt-1">
                  <Input 
                    value={installationData.device_id} 
                    readOnly 
                    className="font-mono text-sm"
                    data-testid="input-device-id"
                  />
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => navigator.clipboard.writeText(installationData.device_id)}
                  >
                    <Copy className="h-4 w-4" />
                  </Button>
                </div>
              </div>
              
              <div>
                <label className="text-sm font-medium">Device Token:</label>
                <div className="flex items-center space-x-2 mt-1">
                  <Input 
                    value={installationData.device_token} 
                    readOnly 
                    className="font-mono text-sm"
                    data-testid="input-device-token"
                  />
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => navigator.clipboard.writeText(installationData.device_token)}
                  >
                    <Copy className="h-4 w-4" />
                  </Button>
                </div>
              </div>
              
              <div>
                <label className="text-sm font-medium">Comando de Instalação:</label>
                <div className="mt-1">
                  <Textarea 
                    value={installationData.installation_command}
                    readOnly 
                    className="font-mono text-sm resize-none"
                    rows={3}
                    data-testid="textarea-installation-command"
                  />
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="mt-2"
                    onClick={copyInstallationCommand}
                    data-testid="button-copy-installation"
                  >
                    <Copy className="h-4 w-4 mr-2" />
                    Copiar Comando Completo
                  </Button>
                </div>
              </div>
              
              <div className="p-4 bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 rounded-lg">
                <h4 className="font-medium text-blue-800 dark:text-blue-200 mb-2">
                  Instruções de Instalação:
                </h4>
                <ol className="text-sm text-blue-700 dark:text-blue-300 space-y-1">
                  <li>1. Acesse o terminal/kiosk</li>
                  <li>2. Cole e execute o comando acima</li>
                  <li>3. Verifique se o status muda para "Online"</li>
                  <li>4. Configure o envio de heartbeat a cada 30s</li>
                </ol>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Device Registration Form */}
      <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
        <DialogContent data-testid="dialog-device-register">
          <DialogHeader>
            <DialogTitle>Registrar Novo Dispositivo</DialogTitle>
          </DialogHeader>
          
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nome do Dispositivo</FormLabel>
                    <FormControl>
                      <Input 
                        {...field} 
                        placeholder="ex: Portaria Principal, Terminal Refeitório"
                        data-testid="input-new-device-name"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="location"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Localização Física</FormLabel>
                    <FormControl>
                      <Input 
                        {...field} 
                        placeholder="ex: Portaria A, Biblioteca, Quadra de Esportes"
                        data-testid="input-new-device-location"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="version"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Versão do Software (opcional)</FormLabel>
                    <FormControl>
                      <Input 
                        {...field} 
                        placeholder="ex: v1.2.3"
                        data-testid="input-new-device-version"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="flex justify-end space-x-2">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setIsFormOpen(false)}
                  data-testid="button-cancel-device-register"
                >
                  Cancelar
                </Button>
                <Button 
                  type="submit" 
                  disabled={registerMutation.isPending}
                  data-testid="button-submit-device-register"
                >
                  {registerMutation.isPending ? 'Registrando...' : 'Registrar'}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
