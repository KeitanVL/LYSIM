import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';
import { z } from 'zod';

const turmaSchema = z.object({
  name: z.string().min(1, 'Nome da turma é obrigatório'),
  grade: z.string().min(1, 'Série é obrigatória'),
  shift: z.string().min(1, 'Turno é obrigatório'),
  maxStudents: z.number().min(1, 'Capacidade deve ser maior que 0').max(50, 'Capacidade máxima de 50 alunos'),
  schoolId: z.string().min(1, 'Escola é obrigatória'),
});

type TurmaFormData = z.infer<typeof turmaSchema>;

interface TurmaModalProps {
  isOpen: boolean;
  onClose: () => void;
  editingTurma?: any;
  schools: any[];
}

export function TurmaModal({ isOpen, onClose, editingTurma, schools }: TurmaModalProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<TurmaFormData>({
    resolver: zodResolver(turmaSchema),
    defaultValues: {
      name: '',
      grade: '',
      shift: '',
      maxStudents: 30,
      schoolId: '',
    },
  });

  useEffect(() => {
    if (editingTurma) {
      form.reset({
        name: editingTurma.name,
        grade: editingTurma.grade,
        shift: editingTurma.shift,
        maxStudents: editingTurma.maxStudents,
        schoolId: editingTurma.schoolId,
      });
    } else {
      form.reset({
        name: '',
        grade: '',
        shift: '',
        maxStudents: 30,
        schoolId: schools[0]?.id || '',
      });
    }
  }, [editingTurma, form, schools]);

  const createTurmaMutation = useMutation({
    mutationFn: async (data: TurmaFormData) => {
      const response = await apiRequest('POST', '/api/classrooms', data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/classrooms'] });
      toast({ title: 'Turma criada com sucesso!' });
      onClose();
    },
    onError: () => {
      toast({ title: 'Erro ao criar turma', variant: 'destructive' });
    },
  });

  const updateTurmaMutation = useMutation({
    mutationFn: async (data: TurmaFormData) => {
      const response = await apiRequest('PUT', `/api/classrooms/${editingTurma.id}`, data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/classrooms'] });
      toast({ title: 'Turma atualizada com sucesso!' });
      onClose();
    },
    onError: () => {
      toast({ title: 'Erro ao atualizar turma', variant: 'destructive' });
    },
  });

  const onSubmit = (data: TurmaFormData) => {
    if (editingTurma) {
      updateTurmaMutation.mutate(data);
    } else {
      createTurmaMutation.mutate(data);
    }
  };

  const handleClose = () => {
    form.reset();
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>
            {editingTurma ? '✏️ Editar Turma' : '➕ Nova Turma'}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <Label htmlFor="name">Nome da Turma *</Label>
            <Input
              id="name"
              placeholder="Ex: 3ºA, 2ºB, 1º Ano A..."
              {...form.register('name')}
            />
            {form.formState.errors.name && (
              <p className="text-sm text-red-500">{form.formState.errors.name.message}</p>
            )}
          </div>

          <div>
            <Label htmlFor="grade">Série *</Label>
            <Select value={form.watch('grade')} onValueChange={(value) => form.setValue('grade', value)}>
              <SelectTrigger>
                <SelectValue placeholder="Selecione a série" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="1º Ano">1º Ano</SelectItem>
                <SelectItem value="2º Ano">2º Ano</SelectItem>
                <SelectItem value="3º Ano">3º Ano</SelectItem>
                <SelectItem value="4º Ano">4º Ano</SelectItem>
                <SelectItem value="5º Ano">5º Ano</SelectItem>
                <SelectItem value="6º Ano">6º Ano</SelectItem>
                <SelectItem value="7º Ano">7º Ano</SelectItem>
                <SelectItem value="8º Ano">8º Ano</SelectItem>
                <SelectItem value="9º Ano">9º Ano</SelectItem>
                <SelectItem value="1º Ensino Médio">1º Ensino Médio</SelectItem>
                <SelectItem value="2º Ensino Médio">2º Ensino Médio</SelectItem>
                <SelectItem value="3º Ensino Médio">3º Ensino Médio</SelectItem>
              </SelectContent>
            </Select>
            {form.formState.errors.grade && (
              <p className="text-sm text-red-500">{form.formState.errors.grade.message}</p>
            )}
          </div>

          <div>
            <Label htmlFor="shift">Turno *</Label>
            <Select value={form.watch('shift')} onValueChange={(value) => form.setValue('shift', value)}>
              <SelectTrigger>
                <SelectValue placeholder="Selecione o turno" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="manhã">🌅 Manhã</SelectItem>
                <SelectItem value="tarde">🌞 Tarde</SelectItem>
                <SelectItem value="noite">🌙 Noite</SelectItem>
              </SelectContent>
            </Select>
            {form.formState.errors.shift && (
              <p className="text-sm text-red-500">{form.formState.errors.shift.message}</p>
            )}
          </div>

          <div>
            <Label htmlFor="maxStudents">Capacidade Máxima *</Label>
            <Input
              id="maxStudents"
              type="number"
              min="1"
              max="50"
              placeholder="30"
              {...form.register('maxStudents', { valueAsNumber: true })}
            />
            {form.formState.errors.maxStudents && (
              <p className="text-sm text-red-500">{form.formState.errors.maxStudents.message}</p>
            )}
          </div>

          <div>
            <Label htmlFor="schoolId">Escola *</Label>
            <Select value={form.watch('schoolId')} onValueChange={(value) => form.setValue('schoolId', value)}>
              <SelectTrigger>
                <SelectValue placeholder="Selecione a escola" />
              </SelectTrigger>
              <SelectContent>
                {schools.map((school) => (
                  <SelectItem key={school.id} value={school.id}>
                    {school.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {form.formState.errors.schoolId && (
              <p className="text-sm text-red-500">{form.formState.errors.schoolId.message}</p>
            )}
          </div>

          <div className="flex gap-2 pt-4">
            <Button
              type="button"
              variant="outline"
              className="flex-1"
              onClick={handleClose}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              className="flex-1"
              disabled={createTurmaMutation.isPending || updateTurmaMutation.isPending}
            >
              {editingTurma ? 'Atualizar' : 'Criar'} Turma
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}