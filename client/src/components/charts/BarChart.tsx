import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Bar } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend
);

interface BarChartProps {
  title: string;
  data: {
    labels: string[];
    values: number[];
  };
  showToggle?: boolean;
  onToggle?: (mode: 'top' | 'bottom') => void;
  currentMode?: 'top' | 'bottom';
  className?: string;
}

export function BarChart({ 
  title, 
  data, 
  showToggle = true, 
  onToggle, 
  currentMode = 'top',
  className 
}: BarChartProps) {
  const chartData = {
    labels: data.labels,
    datasets: [
      {
        label: 'Presença (%)',
        data: data.values,
        backgroundColor: (context: any) => {
          const ctx = context.chart.ctx;
          const gradient = ctx.createLinearGradient(0, 0, 0, 400);
          if (currentMode === 'top') {
            // Gradiente verde esmeralda vibrante
            gradient.addColorStop(0, '#10b981');
            gradient.addColorStop(0.5, '#14b8a6');
            gradient.addColorStop(1, '#06b6d4');
          } else {
            // Gradiente laranja/vermelho vibrante
            gradient.addColorStop(0, '#f59e0b');
            gradient.addColorStop(0.5, '#f97316');
            gradient.addColorStop(1, '#ef4444');
          }
          return gradient;
        },
        borderColor: 'transparent',
        borderWidth: 0,
        borderRadius: 10,
        borderSkipped: false,
        maxBarThickness: 40,
        hoverBackgroundColor: (context: any) => {
          const ctx = context.chart.ctx;
          const gradient = ctx.createLinearGradient(0, 0, 0, 400);
          if (currentMode === 'top') {
            gradient.addColorStop(0, '#059669');
            gradient.addColorStop(1, '#0891b2');
          } else {
            gradient.addColorStop(0, '#d97706');
            gradient.addColorStop(1, '#dc2626');
          }
          return gradient;
        },
        hoverBorderWidth: 0,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    animation: {
      duration: 2000,
      easing: 'easeInOutCubic' as const,
      delay: (context: any) => {
        let delay = 0;
        if (context.type === 'data' && context.mode === 'default') {
          delay = context.dataIndex * 100;
        }
        return delay;
      },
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
        padding: 14,
        borderColor: currentMode === 'top' ? 'rgba(16, 185, 129, 0.5)' : 'rgba(245, 158, 11, 0.5)',
        borderWidth: 2,
        cornerRadius: 12,
        displayColors: false,
        callbacks: {
          title: (context: any) => {
            const position = currentMode === 'top' ? 
              `🏆 #${context[0].dataIndex + 1} Melhor Turma` : 
              `⚠️ #${context[0].dataIndex + 1} Menor Presença`;
            return position;
          },
          label: (context: any) => {
            return `${context.label}: ${context.raw}% de presença`;
          },
        },
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        max: 100,
        grid: {
          color: 'rgba(148, 163, 184, 0.1)',
          drawBorder: false,
          lineWidth: 1,
        },
        ticks: {
          color: '#64748b',
          font: {
            size: 12,
            weight: 600,
          },
          padding: 8,
          callback: (value: any) => `${value}%`,
        },
        border: {
          display: false,
        },
      },
      x: {
        grid: {
          display: false,
        },
        ticks: {
          color: '#64748b',
          font: {
            size: 11,
            weight: 600,
          },
          maxRotation: 45,
          padding: 8,
        },
        border: {
          display: false,
        },
      },
    },
    interaction: {
      intersect: false,
      mode: 'index' as const,
    },
  };

  return (
    <Card className={className} data-testid="chart-bar-classroom-ranking">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>{title}</CardTitle>
          {showToggle && (
            <div className="flex space-x-2">
              <Button
                variant={currentMode === 'top' ? 'default' : 'outline'}
                size="sm"
                onClick={() => onToggle?.('top')}
                data-testid="button-chart-top-10"
                className={currentMode === 'top' ? 'bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 shadow-lg shadow-emerald-500/30' : ''}
              >
                🏆 Top 10
              </Button>
              <Button
                variant={currentMode === 'bottom' ? 'default' : 'outline'}
                size="sm"
                onClick={() => onToggle?.('bottom')}
                data-testid="button-chart-bottom-10"
                className={currentMode === 'bottom' ? 'bg-gradient-to-r from-amber-500 to-red-500 hover:from-amber-600 hover:to-red-600 shadow-lg shadow-amber-500/30' : ''}
              >
                ⚠️ Bottom 10
              </Button>
            </div>
          )}
        </div>
      </CardHeader>
      <CardContent>
        <div className="h-72">
          <Bar data={chartData} options={options} />
        </div>
      </CardContent>
    </Card>
  );
}
