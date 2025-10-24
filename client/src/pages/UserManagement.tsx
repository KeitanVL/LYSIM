import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';
import { Plus, Edit, Trash2, UserPlus, X } from 'lucide-react';
import { User as UserType } from '@shared/schema';

const roleLabels = {
  admin: 'Administrador',
  diretor: 'Diretor',
  coordenador: 'Coordenador', 
  professor: 'Professor',
  secretario: 'Secretário',
  porteiro: 'Porteiro/Segurança',
  responsavel: 'Responsável'
};

const roleColors = {
  admin: 'bg-red-100 text-red-800',
  diretor: 'bg-purple-100 text-purple-800',
  coordenador: 'bg-blue-100 text-blue-800', 
  professor: 'bg-green-100 text-green-800',
  secretario: 'bg-yellow-100 text-yellow-800',
  porteiro: 'bg-orange-100 text-orange-800',
  responsavel: 'bg-gray-100 text-gray-800'
};

export default function UserManagement() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserType | null>(null);
  const [currentRole, setCurrentRole] = useState('professor');
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Form state
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    firstName: '',
    lastName: '',
    role: 'professor' as UserType['role'],
    phone: '',
    cpf: '',
    matricula: '', 
    department: '',
    materia: '',
    linkedStudentId: '',
    isActive: true
  });

  // Fetch users
  const { data: users = [] } = useQuery({
    queryKey: ['/api/users']
  });

  // Fetch students for linking
  const { data: studentsData } = useQuery({
    queryKey: ['/api/students'],
    enabled: currentRole === 'responsavel'
  });
  const students = studentsData?.students || [];

  // Mutations
  const createUserMutation = useMutation({
    mutationFn: async (userData: any) => {
      const response = await apiRequest('POST', '/api/users', userData);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/users'] });
      closeDialog();
      toast({ title: 'Sucesso', description: 'Usuário criado com sucesso!' });
    },
    onError: (error: any) => {
      toast({ title: 'Erro', description: error.message, variant: 'destructive' });
    },
  });

  const updateUserMutation = useMutation({
    mutationFn: async (userData: any) => {
      const { id, ...data } = userData;
      const response = await apiRequest('PUT', `/api/users/${id}`, data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/users'] });
      closeDialog();
      toast({ title: 'Sucesso', description: 'Usuário atualizado com sucesso!' });
    },
    onError: (error: any) => {
      toast({ title: 'Erro', description: error.message, variant: 'destructive' });
    },
  });

  const deleteUserMutation = useMutation({
    mutationFn: async (userId: string) => {
      await apiRequest('DELETE', `/api/users/${userId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/users'] });
      toast({ title: 'Sucesso', description: 'Usuário removido com sucesso!' });
    },
  });

  const openNewUserDialog = () => {
    setEditingUser(null);
    setFormData({
      email: '',
      password: '',
      firstName: '',
      lastName: '',
      role: 'professor',
      phone: '',
      cpf: '',
      matricula: '',
      department: '',
      materia: '',
      linkedStudentId: '',
      isActive: true
    });
    setCurrentRole('professor');
    setDialogOpen(true);
  };

  const openEditDialog = (user: UserType) => {
    setEditingUser(user);
    setFormData({
      email: user.email || '',
      password: '',
      firstName: user.firstName || '',
      lastName: user.lastName || '',
      role: user.role,
      phone: (user as any).phone || '',
      cpf: (user as any).cpf || '',
      matricula: (user as any).matricula || '',
      department: (user as any).department || '',
      materia: (user as any).materia || '',
      linkedStudentId: '',
      isActive: true
    });
    setCurrentRole(user.role);
    setDialogOpen(true);
  };

  const closeDialog = () => {
    setDialogOpen(false);
    setEditingUser(null);
    setCurrentRole('professor');
  };

  const handleRoleChange = (newRole: string) => {
    setCurrentRole(newRole);
    setFormData(prev => ({ ...prev, role: newRole as UserType['role'] }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (editingUser) {
      updateUserMutation.mutate({ id: editingUser.id, ...formData });
    } else {
      createUserMutation.mutate(formData);
    }
  };

  const handleDelete = (userId: string) => {
    if (confirm('Tem certeza que deseja remover este usuário?')) {
      deleteUserMutation.mutate(userId);
    }
  };

  // Render conditional fields based on role
  const renderRoleSpecificFields = () => {
    switch (currentRole) {
      case 'responsavel':
        return (
          <div className="p-6 bg-yellow-50 border-2 border-yellow-300 rounded-xl">
            <h3 className="font-bold text-xl mb-4 text-yellow-800 flex items-center">
              👨‍👩‍👧‍👦 CAMPOS PARA RESPONSÁVEL
            </h3>
            <div className="space-y-4">
              <div>
                <Label className="text-base font-semibold">Aluno Vinculado *</Label>
                <select 
                  value={formData.linkedStudentId}
                  onChange={(e) => setFormData(prev => ({ ...prev, linkedStudentId: e.target.value }))}
                  className="w-full mt-2 p-3 border-2 border-yellow-300 rounded-lg focus:border-yellow-500 focus:outline-none text-base"
                  required
                >
                  <option value="">🎓 Selecione o aluno para vincular...</option>
                  {students.map((student: any) => (
                    <option key={student.id} value={student.id}>
                      {student.name} - RA: {student.ra}
                    </option>
                  ))}
                </select>
                <p className="text-sm text-yellow-700 mt-1">
                  Este responsável será vinculado ao aluno selecionado
                </p>
              </div>
            </div>
          </div>
        );

      case 'professor':
        return (
          <div className="p-6 bg-green-50 border-2 border-green-300 rounded-xl">
            <h3 className="font-bold text-xl mb-4 text-green-800 flex items-center">
              👨‍🏫 CAMPOS PARA PROFESSOR
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label className="text-base font-semibold">Matéria *</Label>
                <Input
                  value={formData.materia}
                  onChange={(e) => setFormData(prev => ({ ...prev, materia: e.target.value }))}
                  placeholder="Ex: Matemática, História, Física..."
                  className="mt-2 p-3 border-2 border-green-300 focus:border-green-500 text-base"
                  required
                />
              </div>
              <div>
                <Label className="text-base font-semibold">Departamento</Label>
                <Input
                  value={formData.department}
                  onChange={(e) => setFormData(prev => ({ ...prev, department: e.target.value }))}
                  placeholder="Ex: Ciências Exatas, Humanas..."
                  className="mt-2 p-3 border-2 border-green-300 focus:border-green-500 text-base"
                />
              </div>
            </div>
          </div>
        );

      case 'secretario':
      case 'porteiro':
      case 'coordenador':
        return (
          <div className="p-6 bg-blue-50 border-2 border-blue-300 rounded-xl">
            <h3 className="font-bold text-xl mb-4 text-blue-800 flex items-center">
              🏢 CAMPOS PARA {roleLabels[currentRole as keyof typeof roleLabels].toUpperCase()}
            </h3>
            <div>
              <Label className="text-base font-semibold">Departamento/Setor</Label>
              <Input
                value={formData.department}
                onChange={(e) => setFormData(prev => ({ ...prev, department: e.target.value }))}
                placeholder="Ex: Secretaria, Portaria, Coordenação..."
                className="mt-2 p-3 border-2 border-blue-300 focus:border-blue-500 text-base"
              />
            </div>
          </div>
        );

      case 'diretor':
        return (
          <div className="p-6 bg-purple-50 border-2 border-purple-300 rounded-xl">
            <h3 className="font-bold text-xl mb-4 text-purple-800 flex items-center">
              🎓 CAMPOS PARA DIRETOR
            </h3>
            <div>
              <Label className="text-base font-semibold">Experiência</Label>
              <Input
                value={formData.department}
                onChange={(e) => setFormData(prev => ({ ...prev, department: e.target.value }))}
                placeholder="Ex: 15 anos de experiência em gestão escolar"
                className="mt-2 p-3 border-2 border-purple-300 focus:border-purple-500 text-base"
              />
            </div>
          </div>
        );

      case 'admin':
        return (
          <div className="p-6 bg-red-50 border-2 border-red-300 rounded-xl">
            <h3 className="font-bold text-xl mb-4 text-red-800 flex items-center">
              ⚡ CAMPOS PARA ADMINISTRADOR
            </h3>
            <div>
              <Label className="text-base font-semibold">Nível de Acesso</Label>
              <select 
                value={formData.department || ''}
                onChange={(e) => setFormData(prev => ({ ...prev, department: e.target.value }))}
                className="w-full mt-2 p-3 border-2 border-red-300 rounded-lg focus:border-red-500 focus:outline-none text-base"
              >
                <option value="">Selecione o nível de acesso</option>
                <option value="super">Super Administrador</option>
                <option value="sistema">Administrador do Sistema</option>
                <option value="escolar">Administrador Escolar</option>
              </select>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Gestão de Usuários</h1>
          <p className="text-gray-600 mt-1">Gerencie professores, funcionários e responsáveis do sistema</p>
        </div>
        
        <Button 
          onClick={openNewUserDialog}
          className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 text-base font-semibold"
        >
          <UserPlus className="h-5 w-5 mr-2" />
          Novo Usuário
        </Button>
      </div>

      {/* Users Grid */}
      <div className="grid gap-4">
        {users.map((user: UserType) => (
          <Card key={user.id} className="border-2 hover:border-blue-300 transition-colors">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-blue-400 to-blue-600 rounded-full flex items-center justify-center text-white font-bold text-lg">
                    {user.firstName?.[0]}{user.lastName?.[0]}
                  </div>
                  <div>
                    <div className="font-semibold text-lg text-gray-900">
                      {user.firstName} {user.lastName}
                    </div>
                    <div className="text-gray-600">{user.email}</div>
                    <Badge className={`${roleColors[user.role]} font-medium`}>
                      {roleLabels[user.role]}
                    </Badge>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <Button 
                    size="sm" 
                    variant="outline" 
                    onClick={() => openEditDialog(user)}
                    className="border-blue-300 text-blue-700 hover:bg-blue-50"
                  >
                    <Edit className="h-4 w-4 mr-1" />
                    Editar
                  </Button>
                  <Button 
                    size="sm" 
                    variant="outline" 
                    onClick={() => handleDelete(user.id)}
                    className="border-red-300 text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="h-4 w-4 mr-1" />
                    Excluir
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
        
        {users.length === 0 && (
          <Card className="border-2 border-dashed border-gray-300">
            <CardContent className="p-12 text-center">
              <UserPlus className="h-12 w-12 mx-auto text-gray-400 mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">Nenhum usuário cadastrado</h3>
              <p className="text-gray-600 mb-4">Comece criando seu primeiro usuário do sistema</p>
              <Button onClick={openNewUserDialog} className="bg-blue-600 hover:bg-blue-700">
                Criar Primeiro Usuário
              </Button>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Modal Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[95vh] overflow-y-auto">
          <DialogHeader className="border-b pb-4">
            <DialogTitle className="text-2xl font-bold text-gray-900">
              {editingUser ? '✏️ Editar Usuário' : '➕ Novo Usuário'}
            </DialogTitle>
          </DialogHeader>
          
          <form onSubmit={handleSubmit} className="space-y-6 pt-4">
            {/* Basic Info */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label className="text-base font-semibold">Nome *</Label>
                <Input
                  value={formData.firstName}
                  onChange={(e) => setFormData(prev => ({ ...prev, firstName: e.target.value }))}
                  placeholder="Digite o nome"
                  className="mt-2 p-3 text-base"
                  required
                />
              </div>
              <div>
                <Label className="text-base font-semibold">Sobrenome *</Label>
                <Input
                  value={formData.lastName}
                  onChange={(e) => setFormData(prev => ({ ...prev, lastName: e.target.value }))}
                  placeholder="Digite o sobrenome"
                  className="mt-2 p-3 text-base"
                  required
                />
              </div>
            </div>

            <div>
              <Label className="text-base font-semibold">E-mail *</Label>
              <Input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                placeholder="usuario@email.com"
                className="mt-2 p-3 text-base"
                required
              />
            </div>

            {!editingUser && (
              <div>
                <Label className="text-base font-semibold">Senha *</Label>
                <Input
                  type="password"
                  value={formData.password}
                  onChange={(e) => setFormData(prev => ({ ...prev, password: e.target.value }))}
                  placeholder="Digite uma senha segura"
                  className="mt-2 p-3 text-base"
                  required
                />
              </div>
            )}

            {/* Role Selection */}
            <div>
              <Label className="text-base font-semibold">Perfil de Acesso *</Label>
              <select 
                value={currentRole}
                onChange={(e) => handleRoleChange(e.target.value)}
                className="w-full mt-2 p-3 border-2 border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none text-base bg-white"
                required
              >
                {Object.entries(roleLabels).map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            </div>

            <div>
              <Label className="text-base font-semibold">Telefone</Label>
              <Input
                value={formData.phone}
                onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                placeholder="(11) 99999-9999"
                className="mt-2 p-3 text-base"
              />
            </div>

            {/* CPF and Matricula for non-responsavel roles */}
            {currentRole !== 'responsavel' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label className="text-base font-semibold">CPF</Label>
                  <Input
                    value={formData.cpf}
                    onChange={(e) => setFormData(prev => ({ ...prev, cpf: e.target.value }))}
                    placeholder="000.000.000-00"
                    className="mt-2 p-3 text-base"
                  />
                </div>
                <div>
                  <Label className="text-base font-semibold">Matrícula</Label>
                  <Input
                    value={formData.matricula}
                    onChange={(e) => setFormData(prev => ({ ...prev, matricula: e.target.value }))}
                    placeholder="Ex: PROF001, FUNC123"
                    className="mt-2 p-3 text-base"
                  />
                </div>
              </div>
            )}

            {/* Role-specific fields */}
            {renderRoleSpecificFields()}

            {/* Action Buttons */}
            <div className="flex justify-end gap-4 pt-6 border-t">
              <Button 
                type="button" 
                variant="outline" 
                onClick={closeDialog}
                className="px-6 py-3 text-base"
              >
                Cancelar
              </Button>
              <Button 
                type="submit" 
                disabled={createUserMutation.isPending || updateUserMutation.isPending}
                className="bg-blue-600 hover:bg-blue-700 px-6 py-3 text-base font-semibold"
              >
                {editingUser ? 'Atualizar Usuário' : 'Criar Usuário'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}