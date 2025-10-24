import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Doughnut } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend,
} from 'chart.js';

ChartJS.register(ArcElement, Tooltip, Legend);

interface DonutChartProps {
  title: string;
  data: {
    labels: string[];
    values: number[];
    colors: string[];
    percentages?: number[];
  };
  onPeriodChange?: (period: string) => void;
  className?: string;
}

export function DonutChart({ title, data, onPeriodChange, className }: DonutChartProps) {
  const total = data.values.reduce((sum, value) => sum + value, 0);
  
  const hasData = total > 0;
  const displayData = hasData ? data : {
    labels: ['Biometria', 'RFID', 'QR Code'],
    values: [45, 35, 20],
    colors: ['#1e3a8a', '#991b1b', '#059669']
  };
  const displayTotal = hasData ? total : 100;
  
  // Cores modernas com gradientes vibrantes
  const modernColors = [
    '#3b82f6', // Azul vibrante (RFID)
    '#8b5cf6', // Roxo moderno (Biometria)
    '#10b981', // Verde esmeralda (QR Code)
  ];

  const hoverColors = [
    '#2563eb', // Azul escuro
    '#7c3aed', // Roxo escuro
    '#059669', // Verde escuro
  ];
  
  const chartData = {
    labels: displayData.labels,
    datasets: [
      {
        data: displayData.values,
        backgroundColor: modernColors,
        borderWidth: 0,
        borderColor: 'transparent',
        cutout: '75%',
        hoverBackgroundColor: hoverColors,
        hoverBorderWidth: 0,
        hoverOffset: 15,
        spacing: 2,
        borderRadius: 8,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    animation: {
      animateRotate: true,
      animateScale: true,
      duration: 2000,
      easing: 'easeInOutCubic' as const,
    },
    plugins: {
      legend: {
        display: false,
      },
      tooltip: {
        enabled: true,
        backgroundColor: 'rgba(15, 23, 42, 0.95)',
        titleColor: '#ffffff',
        bodyColor: '#e2e8f0',
        titleFont: {
          size: 14,
          weight: 'bold' as const,
        },
        bodyFont: {
          size: 13,
        },
        padding: 12,
        borderColor: 'rgba(148, 163, 184, 0.3)',
        borderWidth: 1,
        cornerRadius: 12,
        displayColors: true,
        boxWidth: 12,
        boxHeight: 12,
        boxPadding: 6,
        callbacks: {
          label: (context: any) => {
            const percentage = ((context.raw / displayTotal) * 100).toFixed(1);
            return ` ${context.label}: ${context.raw} usos (${percentage}%)`;
          },
        },
      },
    },
  };

  return (
    <Card className={className} data-testid="chart-donut-identification-methods">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>{title}</CardTitle>
          <Select defaultValue="today" onValueChange={onPeriodChange}>
            <SelectTrigger className="w-32" data-testid="select-chart-period">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="today">Hoje</SelectItem>
              <SelectItem value="week">Esta semana</SelectItem>
              <SelectItem value="month">Este mês</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </CardHeader>
      <CardContent>
        <div className="h-72 flex items-center justify-center relative">
          <div className="w-64 h-64 relative">
            <Doughnut data={chartData} options={options} />
            {/* Centro do donut com total - animado */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="text-center bg-gradient-to-br from-primary/5 to-secondary/5 rounded-full w-32 h-32 flex flex-col items-center justify-center shadow-lg">
                <div className="text-4xl font-bold bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent animate-pulse">
                  {displayTotal}
                </div>
                <div className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  {hasData ? 'total hoje' : 'exemplo'}
                </div>
              </div>
            </div>
          </div>
        </div>
        
        <div className="mt-6 space-y-3">
          {displayData.labels.map((label, index) => {
            const value = displayData.values[index];
            const percentage = data.percentages && data.percentages[index] ? 
              data.percentages[index].toFixed(1) : 
              (displayTotal > 0 ? ((value / displayTotal) * 100).toFixed(1) : '0');
            return (
              <div 
                key={label} 
                className="group flex items-center justify-between p-4 rounded-xl bg-gradient-to-r from-slate-50 to-slate-100 hover:from-slate-100 hover:to-slate-200 transition-all duration-300 hover:shadow-md hover:scale-[1.02] cursor-pointer border border-slate-200/50" 
                data-testid={`chart-legend-${label.toLowerCase()}`}
              >
                <div className="flex items-center gap-3">
                  <div 
                    className="w-5 h-5 rounded-lg shadow-lg group-hover:scale-110 transition-transform duration-300"
                    style={{ 
                      backgroundColor: modernColors[index],
                      boxShadow: `0 4px 12px ${modernColors[index]}40`
                    }}
                  />
                  <span className="font-semibold text-slate-700 group-hover:text-slate-900 transition-colors">
                    {label}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-medium text-slate-600 group-hover:text-slate-700">
                    {value} usos
                  </span>
                  <span 
                    className="text-xl font-bold group-hover:scale-110 transition-transform duration-300" 
                    style={{ color: modernColors[index] }}
                  >
                    {percentage}%
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
