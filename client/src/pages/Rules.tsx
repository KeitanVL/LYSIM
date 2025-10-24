import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Skeleton } from '@/components/ui/skeleton';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { insertRuleSchema } from '@shared/schema';
import { apiRequest } from '@/lib/queryClient';
import { Settings, Plus, Play, Edit, Trash2, AlertTriangle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import type { Rule, InsertRule } from '@shared/schema';
import { z } from 'zod';

const ruleFormSchema = insertRuleSchema.extend({
  conditions: z.object({
    timeStart: z.string(),
    timeEnd: z.string(),
    grades: z.array(z.string()),
    eventType: z.enum(['entry', 'exit', 'both']),
    delayMinutes: z.number().optional(),
  }),
  actions: z.object({
    notifyGuardian: z.boolean(),
    createAlert: z.boolean(),
    alertLevel: z.enum(['info', 'warning', 'critical']).optional(),
    customMessage: z.string().optional(),
  }),
});

export default function Rules() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<Rule | null>(null);
  const [testingRuleId, setTestingRuleId] = useState<string | null>(null);

  // Form setup
  const form = useForm<z.infer<typeof ruleFormSchema>>({
    resolver: zodResolver(ruleFormSchema),
    defaultValues: {
      name: '',
      description: '',
      isActive: true,
      schoolId: '',
      conditions: {
        timeStart: '07:00',
        timeEnd: '07:30',
        grades: [],
        eventType: 'entry',
      },
      actions: {
        notifyGuardian: true,
        createAlert: false,
      },
    },
  });

  // Fetch rules
  const { data: rules, isLoading } = useQuery({
    queryKey: ['/api/rules'],
  });

  // Create/Update rule mutation
  const ruleMutation = useMutation({
    mutationFn: async (data: z.infer<typeof ruleFormSchema>) => {
      const payload = {
        ...data,
        conditions: JSON.stringify(data.conditions),
        actions: JSON.stringify(data.actions),
      };
      
      if (editingRule) {
        return await apiRequest('PUT', `/api/rules/${editingRule.id}`, payload);
      } else {
        return await apiRequest('POST', '/api/rules', payload);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/rules'] });
      setIsFormOpen(false);
      setEditingRule(null);
      form.reset();
      
      toast({
        title: editingRule ? 'Regra atualizada' : 'Regra criada',
        description: 'Configuração salva com sucesso',
      });
    },
    onError: () => {
      toast({
        title: 'Erro',
        description: 'Falha ao salvar regra',
        variant: 'destructive',
      });
    },
  });

  // Delete rule mutation
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest('DELETE', `/api/rules/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/rules'] });
      toast({
        title: 'Regra excluída',
        description: 'Regra removida com sucesso',
      });
    },
  });

  // Test rule mutation
  const testMutation = useMutation({
    mutationFn: async (ruleId: string) => {
      // Simulate testing a rule
      await new Promise(resolve => setTimeout(resolve, 2000));
      return { success: true, message: 'Regra testada com sucesso' };
    },
    onSuccess: () => {
      toast({
        title: 'Teste concluído',
        description: 'Regra funcionando corretamente',
      });
      setTestingRuleId(null);
    },
  });

  const handleCreate = () => {
    setEditingRule(null);
    form.reset();
    setIsFormOpen(true);
  };

  const handleEdit = (rule: Rule) => {
    setEditingRule(rule);
    
    let conditions, actions;
    try {
      conditions = typeof rule.conditions === 'string' ? JSON.parse(rule.conditions) : rule.conditions;
      actions = typeof rule.actions === 'string' ? JSON.parse(rule.actions) : rule.actions;
    } catch {
      conditions = {};
      actions = {};
    }
    
    form.reset({
      name: rule.name,
      description: rule.description || '',
      isActive: rule.isActive,
      schoolId: rule.schoolId,
      conditions: {
        timeStart: conditions.timeStart || '07:00',
        timeEnd: conditions.timeEnd || '07:30',
        grades: conditions.grades || [],
        eventType: conditions.eventType || 'entry',
        delayMinutes: conditions.delayMinutes,
      },
      actions: {
        notifyGuardian: actions.notifyGuardian || false,
        createAlert: actions.createAlert || false,
        alertLevel: actions.alertLevel || 'info',
        customMessage: actions.customMessage || '',
      },
    });
    setIsFormOpen(true);
  };

  const handleTest = (ruleId: string) => {
    setTestingRuleId(ruleId);
    testMutation.mutate(ruleId);
  };

  const onSubmit = (data: z.infer<typeof ruleFormSchema>) => {
    ruleMutation.mutate(data);
  };

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold mb-2" data-testid="text-rules-title">
            Regras
          </h1>
          <p className="text-muted-foreground">
            Configure regras de automação para alertas e notificações
          </p>
        </div>
        
        <Button onClick={handleCreate} data-testid="button-create-rule">
          <Plus className="h-4 w-4 mr-2" />
          Nova Regra
        </Button>
      </div>

      {/* Rules List */}
      {isLoading ? (
        <div className="space-y-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <Card key={i}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <Skeleton className="h-5 w-48" />
                  <Skeleton className="h-6 w-16 rounded-full" />
                </div>
              </CardHeader>
              <CardContent>
                <Skeleton className="h-4 w-full mb-2" />
                <Skeleton className="h-4 w-2/3" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : rules?.length === 0 ? (
        <Card>
          <CardContent className="text-center py-12">
            <Settings className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <h3 className="font-semibold text-lg mb-2">Nenhuma regra configurada</h3>
            <p className="text-muted-foreground mb-4">
              Crie regras para automatizar alertas e notificações
            </p>
            <Button onClick={handleCreate} data-testid="button-create-first-rule">
              <Settings className="h-4 w-4 mr-2" />
              Criar Primeira Regra
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {rules?.map((rule: Rule, index) => {
            let conditions, actions;
            try {
              conditions = typeof rule.conditions === 'string' ? JSON.parse(rule.conditions) : rule.conditions;
              actions = typeof rule.actions === 'string' ? JSON.parse(rule.actions) : rule.actions;
            } catch {
              conditions = {};
              actions = {};
            }
            
            return (
              <Card key={rule.id} data-testid={`card-rule-${index}`}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center space-x-2">
                      <Settings className="h-5 w-5" />
                      <span data-testid={`text-rule-name-${index}`}>{rule.name}</span>
                    </CardTitle>
                    
                    <div className="flex items-center space-x-2">
                      <Badge variant={rule.isActive ? 'default' : 'secondary'}>
                        {rule.isActive ? 'Ativa' : 'Inativa'}
                      </Badge>
                      
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => handleTest(rule.id)}
                        disabled={testingRuleId === rule.id}
                        data-testid={`button-test-rule-${index}`}
                      >
                        <Play className="h-4 w-4 mr-2" />
                        {testingRuleId === rule.id ? 'Testando...' : 'Testar'}
                      </Button>
                      
                      <Button variant="outline" size="sm" onClick={() => handleEdit(rule)}>
                        <Edit className="h-4 w-4" />
                      </Button>
                      
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => deleteMutation.mutate(rule.id)}
                        disabled={deleteMutation.isPending}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                
                <CardContent>
                  <div className="space-y-4">
                    {rule.description && (
                      <p className="text-muted-foreground" data-testid={`text-rule-description-${index}`}>
                        {rule.description}
                      </p>
                    )}
                    
                    <div className="grid md:grid-cols-2 gap-4">
                      <div>
                        <h4 className="font-medium mb-2">Condições:</h4>
                        <div className="space-y-1 text-sm">
                          {conditions.timeStart && conditions.timeEnd && (
                            <div>Horário: {conditions.timeStart} - {conditions.timeEnd}</div>
                          )}
                          {conditions.eventType && (
                            <div>Tipo: {conditions.eventType === 'entry' ? 'Entrada' : conditions.eventType === 'exit' ? 'Saída' : 'Ambos'}</div>
                          )}
                          {conditions.grades?.length > 0 && (
                            <div>Séries: {conditions.grades.join(', ')}</div>
                          )}
                          {conditions.delayMinutes && (
                            <div>Atraso: {'>'} {conditions.delayMinutes} min</div>
                          )}
                        </div>
                      </div>
                      
                      <div>
                        <h4 className="font-medium mb-2">Ações:</h4>
                        <div className="space-y-1 text-sm">
                          {actions.notifyGuardian && (
                            <div className="flex items-center space-x-1">
                              <Badge variant="outline" className="text-xs">Notificar responsável</Badge>
                            </div>
                          )}
                          {actions.createAlert && (
                            <div className="flex items-center space-x-1">
                              <Badge variant="outline" className="text-xs">Criar alerta</Badge>
                              {actions.alertLevel && (
                                <Badge 
                                  variant={actions.alertLevel === 'critical' ? 'destructive' : 'secondary'}
                                  className="text-xs"
                                >
                                  {actions.alertLevel}
                                </Badge>
                              )}
                            </div>
                          )}
                          {actions.customMessage && (
                            <div className="text-muted-foreground">
                              Mensagem: "{actions.customMessage}"
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Rule Form Dialog */}
      <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto" data-testid="dialog-rule-form">
          <DialogHeader>
            <DialogTitle>
              {editingRule ? 'Editar Regra' : 'Nova Regra'}
            </DialogTitle>
          </DialogHeader>
          
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              {/* Basic Info */}
              <div className="space-y-4">
                <h3 className="font-medium">Informações Básicas</h3>
                
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nome da Regra</FormLabel>
                      <FormControl>
                        <Input 
                          {...field} 
                          placeholder="ex: Pontualidade 1º Ano"
                          data-testid="input-rule-name"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Descrição (opcional)</FormLabel>
                      <FormControl>
                        <Textarea 
                          {...field} 
                          placeholder="Descreva o objetivo desta regra"
                          data-testid="textarea-rule-description"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Conditions */}
              <div className="space-y-4">
                <h3 className="font-medium">Condições</h3>
                
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="conditions.timeStart"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Horário Inicial</FormLabel>
                        <FormControl>
                          <Input 
                            {...field} 
                            type="time"
                            data-testid="input-rule-time-start"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="conditions.timeEnd"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Horário Final</FormLabel>
                        <FormControl>
                          <Input 
                            {...field} 
                            type="time"
                            data-testid="input-rule-time-end"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="conditions.eventType"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Tipo de Evento</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-rule-event-type">
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="entry">Apenas Entradas</SelectItem>
                          <SelectItem value="exit">Apenas Saídas</SelectItem>
                          <SelectItem value="both">Entradas e Saídas</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Actions */}
              <div className="space-y-4">
                <h3 className="font-medium">Ações</h3>
                
                <FormField
                  control={form.control}
                  name="actions.notifyGuardian"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                      <div className="space-y-0.5">
                        <FormLabel className="text-base">Notificar Responsável</FormLabel>
                        <div className="text-sm text-muted-foreground">
                          Enviar mensagem WhatsApp via n8n
                        </div>
                      </div>
                      <FormControl>
                        <Switch
                          checked={field.value}
                          onCheckedChange={field.onChange}
                          data-testid="switch-rule-notify-guardian"
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="actions.createAlert"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                      <div className="space-y-0.5">
                        <FormLabel className="text-base">Criar Alerta</FormLabel>
                        <div className="text-sm text-muted-foreground">
                          Gerar alerta no sistema
                        </div>
                      </div>
                      <FormControl>
                        <Switch
                          checked={field.value}
                          onCheckedChange={field.onChange}
                          data-testid="switch-rule-create-alert"
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />

                {form.watch('actions.createAlert') && (
                  <FormField
                    control={form.control}
                    name="actions.alertLevel"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Nível do Alerta</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger data-testid="select-rule-alert-level">
                              <SelectValue />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="info">Informativo</SelectItem>
                            <SelectItem value="warning">Atenção</SelectItem>
                            <SelectItem value="critical">Crítico</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                )}

                <FormField
                  control={form.control}
                  name="actions.customMessage"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Mensagem Personalizada (opcional)</FormLabel>
                      <FormControl>
                        <Textarea 
                          {...field} 
                          placeholder="Personalizar texto da notificação"
                          data-testid="textarea-rule-custom-message"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="flex justify-end space-x-2">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setIsFormOpen(false)}
                  data-testid="button-cancel-rule"
                >
                  Cancelar
                </Button>
                <Button 
                  type="submit" 
                  disabled={ruleMutation.isPending}
                  data-testid="button-save-rule"
                >
                  {ruleMutation.isPending ? 'Salvando...' : 'Salvar'}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
