import React, { useState, useEffect, useMemo } from 'react';
import { 
  Play, 
  Pause, 
  Check, 
  Search, 
  Download, 
  Upload, 
  X, 
  ExternalLink, 
  Clock, 
  BarChart3, 
  PieChart as PieChartIcon,
  ChevronDown,
  LayoutDashboard
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  Legend 
} from 'recharts';
import editalRaw from './data/edital.json';
import { cn, formatTime } from './lib/utils';
import type { Subject, EditalData, StudyStats, BackupData } from './types';

const edital = editalRaw as EditalData;

const CHART_COLORS = ['#facd15', '#38bdf8', '#f87171', '#4ade80', '#8b5cf6', '#fb923c', '#94a3b8'];

export default function App() {
  const [stats, setStats] = useState<StudyStats>(() => {
    const saved = localStorage.getItem('bb_study_stats');
    return saved ? JSON.parse(saved) : {};
  });

  const [progress, setProgress] = useState<{ [key: string]: boolean }>(() => {
    const saved = localStorage.getItem('bb_study_progress');
    return saved ? JSON.parse(saved) : {};
  });

  const [search, setSearch] = useState('');
  const [timerMode, setTimerMode] = useState<'progressive' | 'pomodoro'>('progressive');
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [pomodoroDuration, setPomodoroDuration] = useState(25);
  const [activeSubject, setActiveSubject] = useState('Tecnologia da Informação');
  const [chartType, setChartType] = useState<'pie' | 'bar'>('pie');
  const [showToast, setShowToast] = useState(false);

  // Sync state to localStorage
  useEffect(() => {
    localStorage.setItem('bb_study_stats', JSON.stringify(stats));
  }, [stats]);

  useEffect(() => {
    localStorage.setItem('bb_study_progress', JSON.stringify(progress));
  }, [progress]);

  // Timer logic
  useEffect(() => {
    let interval: any;
    if (isTimerRunning) {
      interval = setInterval(() => {
        setSeconds((s) => {
          if (timerMode === 'pomodoro' && s <= 0) {
            setIsTimerRunning(false);
            setShowToast(true);
            return 0;
          }
          return timerMode === 'progressive' ? s + 1 : s - 1;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isTimerRunning, timerMode]);

  const handleStartTimer = () => {
    if (timerMode === 'pomodoro' && seconds === 0) {
      setSeconds(pomodoroDuration * 60);
    }
    setIsTimerRunning(true);
  };

  const handlePauseTimer = () => setIsTimerRunning(false);

  const handleFinishSession = () => {
    const hoursDecimal = timerMode === 'progressive' ? seconds / 3600 : Math.max(0, (pomodoroDuration * 60 - seconds) / 3600);
    if (hoursDecimal > 0.0001) {
      setStats(prev => ({
        ...prev,
        [activeSubject]: (prev[activeSubject] || 0) + hoursDecimal
      }));
    }
    setSeconds(0);
    setIsTimerRunning(false);
  };

  const toggleTimerMode = (mode: 'progressive' | 'pomodoro') => {
    setIsTimerRunning(false);
    setTimerMode(mode);
    setSeconds(0);
  };

  const toggleTopic = (topicId: string) => {
    setProgress(prev => ({ ...prev, [topicId]: !prev[topicId] }));
  };

  const handleExport = () => {
    const data: BackupData = {
      exportedAt: new Date().toISOString(),
      version: '1.0',
      stats,
      progress
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bb-tech-hub-backup-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = JSON.parse(event.target?.result as string) as BackupData;
        if (data.stats && data.progress) {
          setStats(data.stats);
          setProgress(data.progress);
        }
      } catch (err) {
        alert('Erro ao importar arquivo de backup.');
      }
    };
    reader.readAsText(file);
  };

  const filteredEdital = useMemo(() => {
    const term = search.toLowerCase();
    if (!term) return edital;

    const result: EditalData = {};
    Object.keys(edital).forEach(category => {
      const subjects = edital[category].filter(subject => {
        const titleMatch = subject.materia.toLowerCase().includes(term);
        const topicMatch = subject.topicos.some(t => t.titulo.toLowerCase().includes(term));
        return titleMatch || topicMatch;
      }).map(subject => ({
        ...subject,
        topicos: subject.materia.toLowerCase().includes(term) 
          ? subject.topicos 
          : subject.topicos.filter(t => t.titulo.toLowerCase().includes(term))
      }));

      if (subjects.length > 0) {
        result[category] = subjects;
      }
    });
    return result;
  }, [search]);

  const chartData = useMemo(() => {
    return (Object.entries(stats) as [string, number][]).map(([name, value]) => ({ 
      name, 
      value: Number(value.toFixed(2)) 
    }));
  }, [stats]);

  const allSubjects = useMemo(() => {
    const list: Subject[] = [];
    Object.values(edital).forEach(cat => list.push(...cat));
    return list;
  }, []);

  return (
    <div className="flex h-screen bg-[#121219] text-[#e2e8f0] overflow-hidden font-mono selection:bg-[#facd15]/30">
      {/* Sidebar */}
      <aside className="w-80 flex-shrink-0 bg-[#16161f] border-r border-[#2d2d3a] flex flex-col p-6 overflow-y-auto custom-scrollbar">
        <div className="mb-8 flex items-center gap-2">
          <div className="bg-[#facd15] p-1.5 rounded-lg">
            <LayoutDashboard size={20} className="text-black" />
          </div>
          <h2 className="font-sans font-extrabold text-2xl tracking-tighter text-white">
            BB<span className="text-[#facd15]">Tech</span> Hub
          </h2>
        </div>

        <div className="space-y-6">
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input 
              type="text" 
              placeholder="Filtrar matérias..."
              className="w-full bg-[#1c1c26] border border-[#2d2d3a] rounded-xl py-3 pl-10 pr-4 text-xs outline-none focus:border-[#facd15] transition-colors text-slate-300"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button 
              onClick={handleExport}
              className="flex items-center justify-center gap-2 px-3 py-3 bg-[#1c1c26] border border-[#2d2d3a] hover:bg-[#2d2d3a] rounded-xl text-[10px] font-bold uppercase tracking-wider transition-all"
            >
              <Download size={14} className="text-[#38bdf8]" /> Exportar
            </button>
            <label className="flex items-center justify-center gap-2 px-3 py-3 bg-[#1c1c26] border border-[#2d2d3a] hover:bg-[#2d2d3a] rounded-xl text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer">
              <Upload size={14} className="text-[#38bdf8]" /> Importar
              <input type="file" className="hidden" accept=".json" onChange={handleImport} />
            </label>
          </div>

          <section>
            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em] mb-4">Ferramentas Rápidas</p>
            <div className="grid grid-cols-3 gap-2">
              <a href="https://colab.research.google.com/" target="_blank" rel="noreferrer" title="Google Colab" className="aspect-square bg-[#1c1c26] border border-[#2d2d3a] rounded-xl flex items-center justify-center hover:border-[#facd15] transition-colors">
                <ExternalLink size={16} className="text-[#facd15]" />
              </a>
              <a href="https://vscode.dev/" target="_blank" rel="noreferrer" title="VS Code Web" className="aspect-square bg-[#1c1c26] border border-[#2d2d3a] rounded-xl flex items-center justify-center hover:border-[#facd15] transition-colors">
                <Clock size={16} className="text-[#38bdf8]" />
              </a>
              <a href="https://www.mycompiler.io/pt/new/php" target="_blank" rel="noreferrer" title="MyCompiler" className="aspect-square bg-[#1c1c26] border border-[#2d2d3a] rounded-xl flex items-center justify-center hover:border-[#facd15] transition-colors">
                <BarChart3 size={16} className="text-[#4ade80]" />
              </a>
            </div>
          </section>

          <nav className="space-y-4 pt-4 border-t border-[#2d2d3a]">
            {allSubjects.map(subject => {
              const total = subject.topicos.length;
              const completed = subject.topicos.filter(t => progress[t.id]).length;
              const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
              return (
                <div key={subject.materia} className="group">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-[11px] font-bold text-slate-400 group-hover:text-white transition-colors">{subject.materia}</span>
                    <span className="text-[10px] text-[#facd15] font-bold">{pct}%</span>
                  </div>
                  <div className="h-1.5 bg-[#121219] rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-[#facd15] transition-all duration-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </nav>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-12 overflow-y-auto bg-[#121219] custom-scrollbar">
        <header className="flex justify-between items-end mb-12">
          <div>
            <h1 className="text-4xl font-sans font-bold text-white tracking-tight">Painel do Agente</h1>
            <p className="text-sm text-slate-500 mt-2 font-medium">
              {new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
            </p>
          </div>
          <div className="flex gap-3">
            <a href="https://drive.google.com/drive/folders/1dBrFf-SHDyB3vzK5guUx3ekLprNhTTS9?usp=sharing" target="_blank" rel="noreferrer" className="flex items-center gap-2 px-5 py-2.5 bg-[#1c1c26] border border-[#2d2d3a] rounded-xl text-xs font-bold hover:bg-[#2d2d3a] transition-all">
              <Download size={16} className="text-[#facd15]" /> Drive
            </a>
            <a href="https://notebooklm.google.com/" target="_blank" rel="noreferrer" className="flex items-center gap-2 px-5 py-2.5 bg-[#1c1c26] border border-[#2d2d3a] rounded-xl text-xs font-bold hover:border-[#facd15] transition-all">
              <LayoutDashboard size={16} className="text-[#facd15]" /> NotebookLM
            </a>
          </div>
        </header>

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
          {/* Timer Card */}
          <section className="bg-[#1c1c26] border border-[#2d2d3a] rounded-[32px] p-10 flex flex-col items-center">
            <div className="w-full flex justify-center items-center gap-2 mb-10">
              <Clock size={18} className="text-[#facd15]" />
              <h3 className="text-[11px] font-extrabold text-slate-300 uppercase tracking-[0.25em]">Foco Atual</h3>
            </div>

            <div className="flex bg-[#121219] p-1.5 rounded-2xl border border-[#2d2d3a] mb-8">
              <button 
                onClick={() => toggleTimerMode('progressive')}
                className={cn(
                  "px-6 py-2.5 rounded-xl text-[10px] font-extrabold uppercase tracking-widest transition-all",
                  timerMode === 'progressive' ? "bg-[#facd15] text-black" : "text-slate-500 hover:text-slate-300"
                )}
              >
                Cronômetro
              </button>
              <button 
                onClick={() => toggleTimerMode('pomodoro')}
                className={cn(
                  "px-6 py-2.5 rounded-xl text-[10px] font-extrabold uppercase tracking-widest transition-all",
                  timerMode === 'pomodoro' ? "bg-[#2d2d3a] text-white" : "text-slate-500 hover:text-slate-300"
                )}
              >
                Pomodoro
              </button>
            </div>

            {timerMode === 'pomodoro' && (
              <div className="flex items-center gap-3 mb-8 bg-[#121219] px-4 py-2 rounded-xl border border-[#2d2d3a]">
                <span className="text-[10px] font-bold text-slate-500 uppercase">Min:</span>
                <input 
                  type="number" 
                  value={pomodoroDuration}
                  onChange={(e) => setPomodoroDuration(Number(e.target.value))}
                  className="w-12 bg-transparent text-[#facd15] text-center font-bold text-sm outline-none"
                  disabled={isTimerRunning}
                />
              </div>
            )}

            <div className="text-[84px] font-extrabold text-white tracking-[-4px] leading-none mb-12">
              {timerMode === 'pomodoro' && seconds === 0 && !isTimerRunning ? formatTime(pomodoroDuration * 60) : formatTime(seconds)}
            </div>

            <div className="w-full space-y-8">
              <div className="relative">
                <select 
                  value={activeSubject}
                  onChange={(e) => setActiveSubject(e.target.value)}
                  className="w-full bg-[#121219] border border-[#2d2d3a] rounded-2xl px-5 py-4 text-sm focus:border-[#facd15] outline-none appearance-none cursor-pointer text-slate-300"
                >
                  {allSubjects.map(s => (
                    <option key={s.materia} value={s.materia}>{s.materia}</option>
                  ))}
                </select>
                <ChevronDown size={16} className="absolute right-5 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" />
              </div>

              <div className="flex gap-4">
                {!isTimerRunning ? (
                  <button 
                    onClick={handleStartTimer}
                    className="flex-1 bg-[#facd15] hover:bg-[#fbdc40] text-black font-extrabold py-5 rounded-2xl text-[13px] uppercase tracking-wider transition-all active:scale-[0.97]"
                  >
                    Iniciar
                  </button>
                ) : (
                  <button 
                    onClick={handlePauseTimer}
                    className="flex-1 bg-[#2d2d3a] hover:bg-[#3d3d4d] text-white font-extrabold py-5 rounded-2xl text-[13px] uppercase tracking-wider transition-all active:scale-[0.97]"
                  >
                    Pausar
                  </button>
                )}
                <button 
                  onClick={handleFinishSession}
                  className="flex-1 bg-[#2d2d3a]/50 border border-[#2d2d3a] hover:bg-[#2d2d3a] text-rose-400 font-extrabold py-5 rounded-2xl text-[13px] uppercase tracking-wider transition-all active:scale-[0.97]"
                >
                  Salvar
                </button>
              </div>
            </div>
          </section>

          {/* Distribution Chart */}
          <section className="bg-[#1c1c26] border border-[#2d2d3a] rounded-[32px] p-10 flex flex-col">
            <div className="flex items-center gap-2 mb-10">
              <PieChartIcon size={18} className="text-[#facd15]" />
              <h3 className="text-[11px] font-extrabold text-slate-300 uppercase tracking-[0.25em]">Distribuição</h3>
            </div>
            
            <div className="flex-1 flex flex-col items-center justify-center">
              {chartData.length === 0 ? (
                <div className="text-center opacity-20">
                  <PieChartIcon size={64} className="mx-auto mb-4" />
                  <p className="text-xs">Sem dados</p>
                </div>
              ) : (
                <>
                  <ResponsiveContainer width="100%" height={280}>
                    <PieChart>
                      <Pie
                        data={chartData}
                        cx="50%"
                        cy="50%"
                        innerRadius={75}
                        outerRadius={105}
                        paddingAngle={5}
                        dataKey="value"
                      >
                        {chartData.map((_entry, index) => (
                          <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} stroke="none" />
                        ))}
                      </Pie>
                      <Tooltip 
                        contentStyle={{ backgroundColor: '#1c1c26', border: '1px solid #2d2d3a', borderRadius: '16px', fontSize: '11px', color: '#fff' }}
                        itemStyle={{ color: '#facd15' }}
                        formatter={(value: number) => [`${value.toFixed(1)}h`, 'Tempo']}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                  
                  <div className="mt-8 grid grid-cols-2 gap-x-8 gap-y-3 w-full max-w-xs">
                    {chartData.map((entry, index) => (
                      <div key={entry.name} className="flex items-center gap-2">
                        <div className="w-6 h-1.5 rounded-full" style={{ backgroundColor: CHART_COLORS[index % CHART_COLORS.length] }} />
                        <span className="text-[10px] text-slate-500 font-bold truncate max-w-[80px]">{entry.name}</span>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </section>

          {/* Bar Chart Card */}
          <section className="bg-[#1c1c26] border border-[#2d2d3a] rounded-[32px] p-10 flex flex-col">
            <div className="flex items-center gap-2 mb-10">
              <BarChart3 size={18} className="text-[#facd15]" />
              <h3 className="text-[11px] font-extrabold text-slate-300 uppercase tracking-[0.25em]">Horas por Matéria</h3>
            </div>

            <div className="flex-1">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 20 }}>
                  <XAxis 
                    dataKey="name" 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fill: '#475569', fontSize: 10, fontWeight: 700 }}
                    interval={0}
                    tickFormatter={(v) => v.substring(0, 3)}
                  />
                  <YAxis 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fill: '#475569', fontSize: 10, fontWeight: 700 }}
                  />
                  <Tooltip 
                    cursor={{ fill: '#ffffff05' }}
                    contentStyle={{ backgroundColor: '#1c1c26', border: '1px solid #2d2d3a', borderRadius: '16px', fontSize: '11px' }}
                    itemStyle={{ color: '#facd15' }}
                  />
                  <Bar dataKey="value" fill="#facd15" radius={[8, 8, 0, 0]} barSize={24} />
                </BarChart>
              </ResponsiveContainer>
              
              <div className="flex items-center justify-center gap-2 mt-4 text-[10px] font-bold text-slate-500">
                <div className="w-8 h-2 bg-[#facd15] rounded-full" />
                <span>Horas Líquidas</span>
              </div>
            </div>
          </section>
        </div>

        {/* Categories Section */}
        <div className="mt-12 space-y-12">
          {Object.keys(filteredEdital).map(category => (
            <div key={category}>
              <h4 className="text-[11px] font-extrabold text-slate-500 uppercase tracking-[0.4em] mb-8 flex items-center gap-4">
                {category}
                <div className="flex-1 h-px bg-[#2d2d3a]" />
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredEdital[category].map((subject: Subject) => (
                  <SubjectAccordion 
                    key={subject.materia} 
                    subject={subject} 
                    progress={progress} 
                    toggleTopic={toggleTopic}
                    isSearching={!!search}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      </main>

      {/* Toast */}
      <AnimatePresence>
        {showToast && (
          <motion.div 
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 50 }}
            className="fixed bottom-12 right-12 z-[100]"
          >
            <div className="bg-[#1c1c26] border-2 border-[#facd15] rounded-3xl p-6 shadow-2xl flex items-center gap-6 max-w-sm">
              <div className="text-4xl">🍅</div>
              <div>
                <h4 className="font-sans font-extrabold text-white text-lg uppercase tracking-tight">Fim do Ciclo</h4>
                <p className="text-xs text-slate-500 mt-1">Sessão concluída com sucesso. Descanse um pouco!</p>
              </div>
              <button onClick={() => setShowToast(false)} className="text-slate-500 hover:text-white">
                <X size={20} />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

interface SubjectAccordionProps {
  key?: string;
  subject: Subject;
  progress: { [key: string]: boolean };
  toggleTopic: (id: string) => void;
  isSearching: boolean;
}

function SubjectAccordion({ subject, progress, toggleTopic, isSearching }: SubjectAccordionProps) {
  const [isOpen, setIsOpen] = useState(false);
  
  useEffect(() => {
    if (isSearching) setIsOpen(true);
  }, [isSearching]);

  const totalTopics = subject.topicos.length;
  const completedTopics = subject.topicos.filter(t => progress[t.id]).length;
  const progressPct = totalTopics > 0 ? Math.round((completedTopics / totalTopics) * 100) : 0;

  return (
    <div className="bg-[#1c1c26] border border-[#2d2d3a] rounded-3xl overflow-hidden group hover:border-[#facd15]/50 transition-colors">
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between p-6 text-left"
      >
        <div className="flex-1 pr-4">
          <div className="flex justify-between items-center mb-3">
            <span className="text-xs font-bold text-white group-hover:text-[#facd15] transition-colors">{subject.materia}</span>
            <span className="text-[10px] font-extrabold text-[#facd15]">{progressPct}%</span>
          </div>
          <div className="h-1.5 bg-[#121219] rounded-full overflow-hidden">
            <motion.div 
              initial={false}
              animate={{ width: `${progressPct}%` }}
              className="h-full bg-[#facd15]"
            />
          </div>
        </div>
        <ChevronDown size={18} className={cn("text-slate-600 transition-transform duration-300", isOpen && "rotate-180")} />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div 
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="px-6 pb-6 pt-2 space-y-1">
              {subject.topicos.map(topic => (
                <div key={topic.id} className="flex items-center gap-4 p-3 hover:bg-[#121219] rounded-2xl group/item transition-colors">
                  <input 
                    type="checkbox" 
                    checked={!!progress[topic.id]}
                    onChange={() => toggleTopic(topic.id)}
                    className="w-4 h-4 rounded border-[#2d2d3a] bg-[#121219] text-[#facd15] focus:ring-0 cursor-pointer"
                  />
                  <div className="flex-1 flex items-center justify-between min-w-0">
                    <span className={cn(
                      "text-[10px] font-medium leading-relaxed",
                      progress[topic.id] ? "text-slate-600 line-through" : "text-slate-400 group-hover/item:text-slate-200"
                    )}>
                      {topic.titulo}
                    </span>
                    <a 
                      href={topic.link} 
                      target="_blank" 
                      rel="noreferrer" 
                      className="opacity-0 group-hover/item:opacity-100 p-2 text-[#38bdf8] hover:scale-110 transition-all flex-shrink-0"
                    >
                      <ExternalLink size={12} />
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

