import { useState, useEffect, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight, Expand, List, Zap, User, FlaskRound } from 'lucide-react';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import type { TooltipProps } from 'recharts';
import dayjs from 'dayjs';
import ExpandAnalytics from './ExpandAnalytics';

interface WeeklyTrendData {
  weekStart: string;
  subject: string;
  color: string;
  hours: number;
}

interface WeeklyBreakdownData {
  weekStart: string;
  subject: string;
  color: string;
  hours: number;
}


// Custom tooltip that renders via portal to body
const PortalTooltip = ({ active, payload, label, coordinate, chartId }: any) => {
  if (!active || !payload || !payload.length || !coordinate) return null;

  // Get the specific chart container position to calculate absolute screen coordinates
  const allChartWrappers = document.querySelectorAll('.recharts-wrapper');
  let chartWrapper = null;
  
  if (chartId === 'line') {
    chartWrapper = allChartWrappers[0]; // First chart is line chart
  } else if (chartId === 'bar') {
    chartWrapper = allChartWrappers[1]; // Second chart is bar chart
  }
  
  let screenX = coordinate.x;
  let screenY = coordinate.y;
  
  if (chartWrapper) {
    const rect = chartWrapper.getBoundingClientRect();
    screenX = rect.left + coordinate.x;
    screenY = rect.top + coordinate.y;
  }

  const tooltipContent = (
    <div 
      className="fixed bg-white border border-gray-300 rounded-[4px] p-[12px] px-[16px] shadow-lg pointer-events-none"
      style={{ 
        left: `${screenX - 340}px`,
        top: `${screenY - 20}px`,
        zIndex: 999999,
        transform: 'translateY(-50%)'
      }}
    >
      <p className="text-[12px] font-semibold mb-[4px] text-gray-700">{label}</p>
      {payload.map((entry: any, index: number) => (
        <p key={index} className="text-[12px] text-black">
          <span style={{ color: entry.color, marginRight: '8px', fontSize: '16px' }}>●</span>
          <span className="text-black">{entry.name}:</span>{' '}
          <span style={{ fontWeight: 'bold'}}>
            {entry.value} hrs
          </span>
        </p>
      ))}
    </div>
  );

  return createPortal(tooltipContent, document.body);
}

type Tab = 'profile' | 'analytics' | 'research' | 'tasks' | 'challenge';

const tabs: Array<{ id: Tab; label: string; icon: ReactNode }> = [
  { id: 'profile', label: 'Profile', icon: <User className="w-[24px] h-[24px]" /> },
  { id: 'analytics', label: 'Analytics', icon: <img src="/graph.png" alt="" className="w-[24px] h-[24px] object-contain" /> },
  { id: 'research', label: 'Research', icon: <FlaskRound className="w-[24px] h-[24px]" /> },
  { id: 'tasks', label: 'Task Master', icon: <List className="w-[24px] h-[24px]" /> },
  { id: 'challenge', label: '10K Challenge', icon: <Zap className="w-[24px] h-[24px]" /> },
];

export default function Analytics() {
  const [isOpen, setIsOpen] = useState(true);
  const [activeTab, setActiveTab] = useState<Tab>('analytics');
  const [isExpandedOpen, setIsExpandedOpen] = useState(false);
  const [trendData, setTrendData] = useState<WeeklyTrendData[]>([]);
  const [breakdownData, setBreakdownData] = useState<WeeklyBreakdownData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        setLoading(true);
        
        // Fetch extra weeks so the boundary week isn't truncated, then keep only the last 4 complete weeks
        const [trendRes, breakdownRes] = await Promise.all([
          fetch('/api/analytics/weekly-trend?weeks=8'),
          fetch('/api/analytics/weekly-breakdown?weeks=8')
        ]);

        if (trendRes.ok && breakdownRes.ok) {
          const trendJson = await trendRes.json();
          const breakdownJson = await breakdownRes.json();

          const recentWeeks = (items: Array<{ weekStart: string }>) =>
            Array.from(new Set(items.map((item) => item.weekStart)))
              .sort()
              .slice(-4);

          const trendWeeks = new Set(recentWeeks(trendJson.data || []));
          const breakdownWeeks = new Set(recentWeeks(breakdownJson.data || []));

          setTrendData((trendJson.data || []).filter((item: WeeklyTrendData) => trendWeeks.has(item.weekStart)));
          setBreakdownData((breakdownJson.data || []).filter((item: WeeklyBreakdownData) => breakdownWeeks.has(item.weekStart)));
        }
      } catch (error) {
        console.error('Failed to fetch analytics:', error);
      } finally {
        setLoading(false);
      }
    };

    if (isOpen) {
      fetchAnalytics();
    }
  }, [isOpen]);

  // Transform data for line chart (hours per subject over weeks)
  const lineChartData = () => {
    const weekMap = new Map<string, any>();
    
    trendData.forEach(item => {
      if (!weekMap.has(item.weekStart)) {
        weekMap.set(item.weekStart, { week: formatWeekLabel(item.weekStart) });
      }
      const week = weekMap.get(item.weekStart);
      week[item.subject] = item.hours;
    });

    return Array.from(weekMap.values());
  };

  // Transform data for stacked bar chart (hours per subject per week)
  const barChartData = () => {
    const weekMap = new Map<string, any>();
    
    breakdownData.forEach(item => {
      if (!weekMap.has(item.weekStart)) {
        weekMap.set(item.weekStart, { week: formatWeekLabel(item.weekStart) });
      }
      const week = weekMap.get(item.weekStart);
      week[item.subject] = item.hours;
    });

    return Array.from(weekMap.values());
  };

  // Get unique subjects for chart legends
  const uniqueSubjects = () => {
    const subjects = new Map<string, string>();
    [...trendData, ...breakdownData].forEach(item => {
      subjects.set(item.subject, item.color);
    });
    return Array.from(subjects.entries()).map(([name, color]) => ({ name, color }));
  };

  // Get subjects sorted by total hours (most hours first = bottom of stack)
  const sortedSubjectsForStack = () => {
    const subjectTotals = new Map<string, { total: number; color: string }>();
    
    breakdownData.forEach(item => {
      const existing = subjectTotals.get(item.subject) || { total: 0, color: item.color };
      existing.total += item.hours;
      subjectTotals.set(item.subject, existing);
    });

    return Array.from(subjectTotals.entries())
      .sort((a, b) => b[1].total - a[1].total) // Descending order (most hours first)
      .map(([name, data]) => ({ name, color: data.color }));
  };

  // Get subject color map for tooltip
  const getSubjectColorMap = () => {
    const colorMap = new Map<string, string>();
    [...trendData, ...breakdownData].forEach(item => {
      colorMap.set(item.subject, item.color);
    });
    return colorMap;
  };

  const formatWeekLabel = (dateStr: string) => {
    const date = dayjs(dateStr);
    return `${date.month() + 1}/${date.date()}`;
  };

  return (
    <>
      <div
        className={`fixed top-[36px] right-0 z-[9999] flex flex-row transition-transform duration-700 ease-in-out ${
          isOpen ? 'translate-x-0' : 'translate-x-[calc(100%-40px)]'
        }`}
      >
      {/* Tall vertical bar with chevron */}
      <div 
        className="mt-[84px] w-[40px] h-[calc(100vh-80px)] flex-shrink-0 bg-gray-200 hover:bg-gray-300 cursor-pointer flex items-center justify-center"
        onClick={() => setIsOpen(!isOpen)}
      >
        {isOpen ? (
          <ChevronRight className="w-[24px] h-[24px]" />
        ) : (
          <ChevronLeft className="w-[24px] h-[24px]" />
        )}
      </div>

      {/* Analytics panel */}
        <div
          // Raise 1200px for a wider gap beside the week grid, lower it for a narrower one
          className="w-[max(380px,calc(100vw-1200px))] h-[calc(100vh-40px)] flex-shrink-0 bg-gray-100 p-[20px] py-[15px] overflow-y-auto"
        >
          {/* Fixed height keeps the content below from shifting when switching tabs */}
          <div className="flex flex-row items-center gap-5 h-[44px] mt-[4px] mb-[10px]">
            {tabs.map(({ id, label, icon }) =>
              activeTab === id ? (
                <div key={id} className="flex flex-row items-center gap-2 whitespace-nowrap">
                  {icon}
                  <h2 className="text-[18px] font-bold">{label}</h2>
                </div>
              ) : (
                <button
                  key={id}
                  type="button"
                  className="group relative flex cursor-pointer"
                  onClick={() => setActiveTab(id)}
                >
                  <span className="opacity-50 group-hover:opacity-80">{icon}</span>
                  <span className="pointer-events-none absolute top-full left-1/2 -translate-x-1/2 mt-[6px] z-10 whitespace-nowrap rounded-[6px] bg-gray-800 px-[8px] py-[4px] text-[12px] text-white shadow-md opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity">
                    {label}
                  </span>
                </button>
              )
            )}
          </div>

          {activeTab === 'tasks' ? (
            <div className="text-center py-[40px] text-gray-600">
              <p className="font-semibold">Task Master</p>
              <p className="text-[14px]">Coming soon.</p>
            </div>
          ) : activeTab === 'challenge' ? (
            <div className="text-center py-[40px] text-gray-600">
              <p className="font-semibold">10K Challenge</p>
              <p className="text-[14px]">Coming soon.</p>
            </div>
          ) : activeTab === 'profile' ? (
            <div className="text-center py-[40px] text-gray-600">
              <p className="font-semibold">Profile</p>
              <p className="text-[14px]">Coming soon.</p>
            </div>
          ) : activeTab === 'research' ? (
            <div className="text-center py-[40px] text-gray-600">
              <p className="font-semibold">Research</p>
              <p className="text-[14px]">Coming soon.</p>
            </div>
          ) : loading ? (
            <div className="text-center py-[40px] text-gray-600">Loading analytics...</div>
          ) : (
            <>
              {/* Line Chart - Hours Trend Over Weeks */}
              <div className="bg-white p-[20px] py-[10px] rounded-[8px] mb-[10px] shadow-sm">
                <h3 className="text-[16px] font-semibold mb-[10px]">Hourly Trends</h3>
                <ResponsiveContainer width={310} height={200}>
                  <LineChart
                    data={lineChartData()}
                    margin={{ top: 5, right: 5, left: 5, bottom: 15 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis 
                      dataKey="week" 
                      style={{ fontSize: '12px' }} 
                      padding={{ left: 20, right: 20 }}
                      label={{ value: 'Week', position: 'insideBottom', offset: -6, style: { fontSize: '12px' } }}
                    />
                    <YAxis 
                      style={{ fontSize: '12px' }} 
                      label={{ value: 'Hours', angle: -90, position: 'insideLeft', style: { fontSize: '12px' } }}
                    />
                    <Tooltip content={(props: TooltipProps<number, string>) => <PortalTooltip {...props} subjectColors={getSubjectColorMap()} chartId="line" />} />
                    {uniqueSubjects().map((subject) => (
                      <Line
                        key={subject.name}
                        type="monotone"
                        dataKey={subject.name}
                        stroke={subject.color}
                        strokeWidth={2}
                        dot={{ fill: subject.color }}
                      />
                    ))}
                  </LineChart>
                </ResponsiveContainer>
              </div>

              {/* Stacked Bar Chart - Hours Breakdown per Week */}
              <div className="bg-white p-[20px] py-[10px] rounded-[8px] mb-[10px] shadow-sm">
                <h3 className="text-[16px] font-semibold mb-[10px]">Subject Prominence</h3>
                <ResponsiveContainer width={310} height={200}>
                  <BarChart data={barChartData()} margin={{ top: 5, right: 5, left: 5, bottom: 15 }}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis 
                      dataKey="week"
                      style={{ fontSize: '12px' }}
                      label={{ value: 'Week', position: 'insideBottom', offset: -6, style: { fontSize: '12px' } }}
                    />
                    <YAxis 
                      style={{ fontSize: '12px' }}
                      label={{ value: 'Hours', angle: -90, position: 'insideLeft', style: { fontSize: '12px' } }}
                    />
                    <Tooltip content={(props: TooltipProps<number, string>) => <PortalTooltip {...props} subjectColors={getSubjectColorMap()} chartId="bar" />} />
                    {sortedSubjectsForStack().map((subject) => (
                      <Bar
                        key={subject.name}
                        dataKey={subject.name}
                        stackId="a"
                        fill={subject.color}
                      />
                    ))}
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div 
                onClick={() => setIsExpandedOpen(true)}
                className="flex flex-row items-center justify-center border border-[2px] border-solid border-[#777777] p-[10px] text-center bg-white cursor-pointer mt-[12px] font-bold shadow-[5px_3px_3px_rgba(0,0,0,0.1)] rounded-[4px] hover:bg-gray-100"
              >
                <Expand className="w-[20px] h-[20px] mr-[8px]" />
                <p>Expand Analytics</p>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Expanded Analytics Modal */}
      <ExpandAnalytics isOpen={isExpandedOpen} onClose={() => setIsExpandedOpen(false)} />
    </>
  );
}