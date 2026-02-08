
import React, { useEffect, useState } from 'react';
import { ShieldCheck, Database, GitMerge, BrainCircuit, Binoculars, Scale } from 'lucide-react';

interface AgentPipelineProps {
  isProcessing: boolean;
  onComplete: () => void;
}

const steps = [
  { id: 1, name: 'Collecte Flash', icon: Database, description: "Scan sources rapide" },
  { id: 2, name: 'Filtrage', icon: ShieldCheck, description: "Tri pertinence" },
  { id: 3, name: 'Recoupement', icon: GitMerge, description: "Validation croisée" },
  { id: 4, name: 'Analyse', icon: BrainCircuit, description: "Traitement Géopo." },
  { id: 5, name: 'Prospective', icon: Binoculars, description: "Scénarios" },
  { id: 6, name: 'Finalisation', icon: Scale, description: "Mise en forme" },
];

const AgentPipeline: React.FC<AgentPipelineProps> = ({ isProcessing, onComplete }) => {
  const [currentStep, setCurrentStep] = useState(0);

  useEffect(() => {
    if (isProcessing) {
      setCurrentStep(0);
      // Vitesse augmentée : 150ms par étape au lieu de 400ms
      const interval = setInterval(() => {
        setCurrentStep((prev) => {
          if (prev >= steps.length - 1) {
            // On ne clear pas ici, on attend que isProcessing passe à false
            return steps.length - 1; 
          }
          return prev + 1;
        });
      }, 150);
      return () => clearInterval(interval);
    } else {
      // Dès que le traitement est fini, on force la complétion visuelle immédiate
      setCurrentStep(steps.length);
      onComplete();
    }
  }, [isProcessing, onComplete]);

  return (
    <div className="w-full bg-slate-900/50 border border-slate-700/50 rounded-[32px] p-6 mb-8 animate-in fade-in zoom-in duration-300">
      <h3 className="text-slate-500 text-[10px] font-black uppercase tracking-widest mb-6 flex items-center gap-2">
        <span className={`w-2 h-2 rounded-full ${isProcessing ? 'bg-amber-500 animate-pulse' : 'bg-emerald-500'}`}></span>
        {isProcessing ? 'SCAN EN COURS...' : 'SCAN TERMINÉ'}
      </h3>
      
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {steps.map((step, idx) => {
          const isActive = idx === currentStep && isProcessing;
          const isCompleted = idx <= currentStep; // Changé pour inclure l'étape courante comme complétée visuellement si on avance vite
          const Icon = step.icon;

          return (
            <div 
              key={step.id}
              className={`relative flex flex-col items-center p-5 rounded-2xl border transition-all duration-300 ${
                isActive 
                  ? 'bg-amber-500/10 border-amber-500 shadow-[0_0_20px_rgba(245,158,11,0.1)] scale-105 z-10' 
                  : isCompleted 
                    ? 'bg-white/5 border-white/10 opacity-100' 
                    : 'bg-transparent border-white/5 opacity-30'
              }`}
            >
              <div className={`p-2.5 rounded-xl mb-3 transition-colors duration-300 ${isActive ? 'bg-amber-500 text-slate-950' : isCompleted ? 'bg-slate-700 text-slate-300' : 'bg-slate-800 text-slate-600'}`}>
                <Icon size={18} />
              </div>
              <span className="text-[9px] font-black text-slate-300 uppercase text-center mb-1 tracking-tighter">{step.name}</span>
              
              {isActive && (
                <div className="absolute -top-1 -right-1">
                   <span className="flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500"></span>
                  </span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default AgentPipeline;
