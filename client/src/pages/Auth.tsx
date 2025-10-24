import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import logoImage from "@assets/Design sem nome (3)_1756994155740.png";
import { useAuth } from "@/hooks/useAuth";
import { useLocation } from "wouter";

export default function Auth() {
  const [, navigate] = useLocation();
  const { loginMutation } = useAuth();
  const [showPassword, setShowPassword] = useState(false);

  const [loginForm, setLoginForm] = useState({
    email: "",
    password: "",
  });

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await loginMutation.mutateAsync(loginForm);
      navigate("/");
    } catch (error) {
      // Error handling is done in the mutation
    }
  };

  return (
    <div className="min-h-screen flex">
      {/* Left Side - Hero */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-blue-50 via-white to-blue-100 dark:from-blue-950 dark:via-background dark:to-blue-900 flex-col justify-center items-center p-8 relative overflow-hidden">
        <div className="absolute inset-0 bg-grid-slate-200/50 dark:bg-grid-slate-700/25 [mask-image:linear-gradient(0deg,white,rgba(255,255,255,0.6))]" style={{backgroundSize: '30px 30px', backgroundImage: 'linear-gradient(to right, rgb(226 232 240 / 0.5) 1px, transparent 1px), linear-gradient(to bottom, rgb(226 232 240 / 0.5) 1px, transparent 1px)'}}></div>
        
        <div className="max-w-lg text-center relative z-10">
          <div className="w-48 h-48 flex items-center justify-center mx-auto mb-4">
            <img 
              src={logoImage} 
              alt="Colégio Estadual Prof. Lysímaco Ferreira da Costa" 
              className="w-full h-full object-contain drop-shadow-2xl animate-in fade-in zoom-in duration-700"
            />
          </div>
          <h1 className="text-4xl font-bold mb-2 bg-gradient-to-r from-blue-600 to-blue-800 dark:from-blue-400 dark:to-blue-600 bg-clip-text text-transparent">
            Escola Monitor
          </h1>
          <p className="text-base text-slate-600 dark:text-slate-400 mb-6 font-medium">
            Colégio Estadual Prof. Lysímaco Ferreira da Costa
          </p>
          <p className="text-lg text-slate-700 dark:text-slate-300 mb-8 leading-relaxed">
            Monitoramento inteligente para a segurança dos alunos e tranquilidade das famílias.
          </p>
          <div className="text-left space-y-3 bg-white/50 dark:bg-slate-900/50 backdrop-blur-sm p-5 rounded-2xl border border-blue-200 dark:border-blue-800">
            <div className="flex items-center text-sm text-slate-700 dark:text-slate-300">
              <div className="w-2 h-2 bg-gradient-to-r from-blue-500 to-blue-600 rounded-full mr-3 shadow-lg shadow-blue-500/50"></div>
              <span className="font-medium">Controle de presença em tempo real com notificação aos pais</span>
            </div>
            <div className="flex items-center text-sm text-slate-700 dark:text-slate-300">
              <div className="w-2 h-2 bg-gradient-to-r from-blue-500 to-blue-600 rounded-full mr-3 shadow-lg shadow-blue-500/50"></div>
              <span className="font-medium">Segurança reforçada com monitoramento de entrada e saída</span>
            </div>
            <div className="flex items-center text-sm text-slate-700 dark:text-slate-300">
              <div className="w-2 h-2 bg-gradient-to-r from-blue-500 to-blue-600 rounded-full mr-3 shadow-lg shadow-blue-500/50"></div>
              <span className="font-medium">Comunicação automática via WhatsApp com responsáveis</span>
            </div>
            <div className="flex items-center text-sm text-slate-700 dark:text-slate-300">
              <div className="w-2 h-2 bg-gradient-to-r from-blue-500 to-blue-600 rounded-full mr-3 shadow-lg shadow-blue-500/50"></div>
              <span className="font-medium">Prevenção de evasão escolar e acompanhamento familiar</span>
            </div>
          </div>
        </div>
      </div>

      {/* Right Side - Login Form */}
      <div className="flex-1 flex items-center justify-center p-8 bg-gradient-to-br from-slate-50 to-white dark:from-slate-950 dark:to-background">
        <div className="w-full max-w-md">
          {/* Mobile Logo */}
          <div className="lg:hidden text-center mb-6">
            <div className="w-24 h-24 flex items-center justify-center mx-auto mb-3">
              <img 
                src={logoImage} 
                alt="Colégio Estadual Prof. Lysímaco Ferreira da Costa" 
                className="w-full h-full object-contain drop-shadow-lg"
              />
            </div>
            <h2 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-blue-800 dark:from-blue-400 dark:to-blue-600 bg-clip-text text-transparent">
              Escola Monitor
            </h2>
            <p className="text-sm text-muted-foreground mt-1">Prof. Lysímaco Ferreira da Costa</p>
          </div>

          <Card className="border-0 shadow-2xl shadow-blue-500/10 dark:shadow-blue-900/20">
            <CardHeader className="space-y-2 pb-5">
              <CardTitle className="text-2xl font-bold text-center">Fazer Login</CardTitle>
              <CardDescription className="text-center">
                Entre com suas credenciais para acessar o sistema
              </CardDescription>
            </CardHeader>
            <CardContent className="pb-6">
              <form onSubmit={handleLogin} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="login-email" className="text-sm font-semibold">Email</Label>
                  <Input
                    id="login-email"
                    type="email"
                    placeholder="seu@email.com"
                    value={loginForm.email}
                    onChange={(e) => setLoginForm({...loginForm, email: e.target.value})}
                    required
                    className="h-11"
                    data-testid="input-login-email"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="login-password" className="text-sm font-semibold">Senha</Label>
                  <div className="relative">
                    <Input
                      id="login-password"
                      type={showPassword ? "text" : "password"}
                      placeholder="••••••••"
                      value={loginForm.password}
                      onChange={(e) => setLoginForm({...loginForm, password: e.target.value})}
                      required
                      className="h-11 pr-12"
                      data-testid="input-login-password"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="absolute right-0 top-0 h-full px-4 hover:bg-transparent"
                      onClick={() => setShowPassword(!showPassword)}
                      data-testid="button-toggle-password"
                    >
                      {showPassword ? (
                        <EyeOff className="h-5 w-5 text-slate-400" />
                      ) : (
                        <Eye className="h-5 w-5 text-slate-400" />
                      )}
                    </Button>
                  </div>
                </div>
                <Button 
                  type="submit" 
                  className="w-full h-11 font-semibold bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 shadow-lg shadow-blue-500/30 dark:shadow-blue-900/30 transition-all duration-200"
                  disabled={loginMutation.isPending}
                  data-testid="button-submit-login"
                >
                  {loginMutation.isPending ? (
                    <>
                      <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                      Entrando...
                    </>
                  ) : (
                    "Entrar"
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>

          <p className="text-center text-sm text-muted-foreground mt-4">
            Segurança e tranquilidade para alunos, pais e escola
          </p>
        </div>
      </div>
    </div>
  );
}
