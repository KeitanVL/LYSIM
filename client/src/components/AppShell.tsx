import { useState } from 'react';
import { Link, useLocation } from 'wouter';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useAuth } from '@/hooks/useAuth';
import { useSSE } from '@/hooks/useSSE';
import { 
  Menu, 
  School, 
  BarChart3, 
  Radio, 
  UserCheck, 
  Users, 
  Tablet, 
  Settings, 
  Bell, 
  FileBarChart, 
  Cog, 
  History,
  Search,
  Circle,
  Smartphone
} from 'lucide-react';
import logoImage from "@assets/Design sem nome (3)_1756994155740.png";

interface AppShellProps {
  children: React.ReactNode;
}

const navigation = [
  { name: 'Dashboard', href: '/', icon: BarChart3 },
  { name: 'Tempo Real', href: '/realtime', icon: Radio },
  { name: 'Presenças', href: '/attendance', icon: UserCheck },
  { name: 'Alunos', href: '/alunos', icon: Users },
  { name: 'Regras', href: '/rules', icon: Settings },
  { name: 'Alertas', href: '/alerts', icon: Bell, badge: 3 },
  { name: 'Relatórios', href: '/reports', icon: FileBarChart },
  { name: 'Simulador', href: '/simulator', icon: Smartphone },
  { name: 'Configurações', href: '/settings', icon: Cog },
];

export function AppShell({ children }: AppShellProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [location] = useLocation();
  const { user } = useAuth();
  const { isConnected } = useSSE('/api/events/stream');

  const toggleSidebar = () => {
    setSidebarCollapsed(!sidebarCollapsed);
  };

  return (
    <div className="flex h-screen bg-background">
      {/* Sidebar */}
      <aside className={cn(
        "bg-sidebar border-r border-sidebar-border transition-all duration-300 flex flex-col min-h-screen",
        sidebarCollapsed ? "w-16" : "w-64"
      )}>
        {/* Logo */}
        <div className={cn("border-b border-sidebar-border/50 bg-white/5", sidebarCollapsed ? "p-3" : "p-4")}>
          <div className="flex items-center space-x-3">
            <div className={cn("flex items-center justify-center bg-white rounded-lg shadow-lg", sidebarCollapsed ? "w-10 h-10 p-2" : "w-12 h-12 p-2")}>
              <img 
                src={logoImage} 
                alt="Logo da Escola" 
                className="w-full h-full object-contain"
              />
            </div>
            {!sidebarCollapsed && (
              <div>
                <div className="font-semibold text-lg text-white" data-testid="text-app-title">
                  Escola Monitor
                </div>
                <div className="text-sm text-white/80">
                  Prof. Lysímaco F. Costa
                </div>
              </div>
            )}
          </div>
        </div>
        
        {/* Navigation */}
        <nav className="flex-1 p-4 space-y-2">
          {navigation.map((item) => {
            const Icon = item.icon;
            const isActive = location === item.href;
            
            return (
              <Link key={item.name} href={item.href}>
                <Button
                  variant={isActive ? "default" : "ghost"}
                  className={cn(
                    "w-full justify-start text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                    isActive && "bg-sidebar-primary hover:bg-sidebar-primary text-sidebar-primary-foreground",
                    sidebarCollapsed && "px-2"
                  )}
                  data-testid={`link-nav-${item.name.toLowerCase()}`}
                >
                  <div className="flex items-center justify-between w-full">
                    <div className="flex items-center space-x-3">
                      <Icon className="h-4 w-4 flex-shrink-0" />
                      {!sidebarCollapsed && <span>{item.name}</span>}
                    </div>
                    {item.badge && !sidebarCollapsed && (
                      <Badge 
                        variant="destructive" 
                        className="h-5 w-5 text-xs p-0 flex items-center justify-center ml-auto"
                      >
                        {item.badge}
                      </Badge>
                    )}
                    {item.badge && sidebarCollapsed && (
                      <div className="absolute top-1 right-1">
                        <div className="h-2 w-2 bg-red-500 rounded-full"></div>
                      </div>
                    )}
                  </div>
                </Button>
              </Link>
            );
          })}
        </nav>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col">
        {/* Topbar */}
        <header className="bg-card border-b border-border px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={toggleSidebar}
                data-testid="button-sidebar-toggle"
              >
                <Menu className="h-4 w-4" />
              </Button>
              
              <div className="flex items-center space-x-4">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                  <Input
                    placeholder="Busca global..."
                    className="pl-10 w-64"
                    data-testid="input-global-search"
                  />
                </div>
                
                
                <Select defaultValue="all">
                  <SelectTrigger className="w-40" data-testid="select-grade">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todas as Séries</SelectItem>
                    <SelectItem value="6">6º Ano</SelectItem>
                    <SelectItem value="7">7º Ano</SelectItem>
                    <SelectItem value="8">8º Ano</SelectItem>
                    <SelectItem value="9">9º Ano</SelectItem>
                    <SelectItem value="1m">1º Médio</SelectItem>
                    <SelectItem value="2m">2º Médio</SelectItem>
                    <SelectItem value="3m">3º Médio</SelectItem>
                  </SelectContent>
                </Select>
                
                <Input
                  type="date"
                  defaultValue={new Date().toISOString().split('T')[0]}
                  className="w-40"
                  data-testid="input-date-filter"
                />
              </div>
            </div>
            
            <div className="flex items-center space-x-4">
              {/* User Profile */}
              <div className="flex items-center space-x-3 px-4 py-2 bg-white border border-gray-200 rounded-lg shadow-sm">
                <Avatar className="h-10 w-10 border-2 border-primary/20">
                  <AvatarImage src={''} />
                  <AvatarFallback className="bg-primary/10 text-primary font-semibold" data-testid="text-user-initials">
                    {user?.firstName?.[0]}{user?.lastName?.[0]}
                  </AvatarFallback>
                </Avatar>
                <div className="text-sm">
                  <div className="font-semibold text-gray-900" data-testid="text-user-name">
                    {user?.firstName} {user?.lastName}
                  </div>
                  <div className="text-gray-500 text-xs flex items-center" data-testid="text-user-role">
                    <div className={cn(
                      "w-2 h-2 rounded-full mr-2",
                      user?.role === 'admin' ? 'bg-red-500' :
                      user?.role === 'diretor' ? 'bg-purple-500' :
                      user?.role === 'coordenador' ? 'bg-blue-500' :
                      user?.role === 'professor' ? 'bg-green-500' :
                      user?.role === 'secretario' ? 'bg-yellow-500' :
                      user?.role === 'porteiro' ? 'bg-orange-500' :
                      'bg-gray-500'
                    )}></div>
                    {user?.role === 'admin' ? 'Administrador do Sistema' : 
                     user?.role === 'diretor' ? 'Diretor da Escola' :
                     user?.role === 'coordenador' ? 'Coordenador Pedagógico' :
                     user?.role === 'professor' ? 'Professor' :
                     user?.role === 'secretario' ? 'Secretário Escolar' :
                     user?.role === 'porteiro' ? 'Porteiro/Segurança' :
                     'Responsável pelo Aluno'}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
