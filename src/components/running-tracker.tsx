"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { Play, Square, Timer, Route, Gauge, Award, Share2, Rocket, Pause as PauseIcon, Move, ShieldAlert, BrainCircuit, Compass } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { 
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogClose
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import type { RunSession } from "@/lib/types";
import type { PerformanceEncouragementOutput } from "@/ai/flows/performance-encouragement";
import type { DangerAdvisorOutput } from "@/ai/flows/danger-advisor";
import { getEncouragementAction, getDangerAdviceAction } from "@/app/actions";
import { useToast } from "@/hooks/use-toast";

export default function RunningTracker() {
  const [isRunning, setIsRunning] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [isAutoPaused, setIsAutoPaused] = useState(false);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [distance, setDistance] = useState(0);
  const [averageSpeed, setAverageSpeed] = useState(0);
  const [direction, setDirection] = useState("N");
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const inactivityTimerRef = useRef<NodeJS.Timeout | null>(null);
  const [pastRuns, setPastRuns] = useState<RunSession[]>([]);
  const [encouragement, setEncouragement] = useState<PerformanceEncouragementOutput | null>(null);
  const [isEncouragementDialogOpen, setIsEncouragementDialogOpen] = useState(false);
  const [isLoadingAi, setIsLoadingAi] = useState(false);
  const [isDangerReportOpen, setIsDangerReportOpen] = useState(false);
  const [dangerDescription, setDangerDescription] = useState("");
  const [dangerAdvice, setDangerAdvice] = useState<DangerAdvisorOutput | null>(null);
  const [isAdviceDialogOpen, setIsAdviceDialogOpen] = useState(false);
  const { toast } = useToast();

  const formatTime = (totalSeconds: number) => {
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  };

  const formatShortDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('fr-FR', { month: 'short', day: 'numeric' });
  };
  
  useEffect(() => {
    try {
      const savedRuns = localStorage.getItem("pastRuns");
      if (savedRuns) {
        setPastRuns(JSON.parse(savedRuns));
      }
    } catch (error) {
      console.error("Échec du chargement des courses passées depuis localStorage", error);
    }
  }, []);

  useEffect(() => {
    toast({
      title: "Prêt à courir ?",
      description: "Cliquez sur Démarrer pour commencer votre course.",
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);


  const resetInactivityTimer = useCallback(() => {
    if (inactivityTimerRef.current) {
        clearTimeout(inactivityTimerRef.current);
    }
    if (isRunning && !isPaused) {
        setIsAutoPaused(false);
        inactivityTimerRef.current = setTimeout(() => {
            setIsAutoPaused(true);
        }, 5000); // 5 secondes d'inactivité
    }
  }, [isRunning, isPaused]);

  useEffect(() => {
    if (isRunning) {
      resetInactivityTimer();
      intervalRef.current = setInterval(() => {
        setElapsedTime((prevTime) => {
          const newTime = prevTime + 1;
          if (!isPaused && !isAutoPaused) {
            // Simuler la vitesse de course stable (entre 3.5 et 4.5 m/s)
            const speed = 3.5 + Math.random();
            setDistance((prevDist) => prevDist + speed);
            resetInactivityTimer();
            
            // Simuler le changement de direction toutes les 5 secondes
            if (newTime > 0 && newTime % 5 === 0) {
              const directions = ["N", "NE", "E", "SE", "S", "SO", "O", "NO"];
              const newDirection = directions[Math.floor(Math.random() * directions.length)];
              setDirection(newDirection);
            }
          }
          return newTime;
        });
      }, 1000);
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
      if (inactivityTimerRef.current) {
        clearTimeout(inactivityTimerRef.current);
      }
    }
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
      if (inactivityTimerRef.current) {
        clearTimeout(inactivityTimerRef.current);
      }
    };
  }, [isRunning, isPaused, isAutoPaused, resetInactivityTimer]);

  useEffect(() => {
    if (elapsedTime > 0 && inMotion) {
      setAverageSpeed(distance / elapsedTime);
    } else if (!inMotion && averageSpeed !== 0 && elapsedTime > 0) {
      // Ne rien faire pour garder la dernière vitesse moyenne
    }
    else {
      setAverageSpeed(0);
    }
  }, [distance, elapsedTime]);

  const handleStart = () => {
      setIsRunning(true);
      setIsPaused(false);
      setIsAutoPaused(false);
  }

  const handlePauseResume = () => {
      setIsPaused(!isPaused);
      if(!isPaused) { // If we are pausing
        if (inactivityTimerRef.current) clearTimeout(inactivityTimerRef.current);
      } else { // If we are resuming
        resetInactivityTimer();
      }
  }

  const handleStop = useCallback(async () => {
    setIsRunning(false);
    setIsPaused(false);
    setIsAutoPaused(false);
    if (elapsedTime > 0 && distance > 0) {
      setIsLoadingAi(true);
      const currentRun: RunSession = {
        date: new Date().toISOString(),
        duration: elapsedTime,
        distance: distance,
        averageSpeed: averageSpeed,
      };
      
      const aiInput = { ...currentRun, pastPerformances: pastRuns };
      const result = await getEncouragementAction(aiInput);
      
      setIsLoadingAi(false);
      setEncouragement(result);
      setIsEncouragementDialogOpen(true);

      const updatedRuns = [currentRun, ...pastRuns];
      setPastRuns(updatedRuns);
      try {
        localStorage.setItem("pastRuns", JSON.stringify(updatedRuns));
      } catch (error) {
        console.error("Échec de la sauvegarde des courses sur localStorage", error);
        toast({
          variant: "destructive",
          title: "Erreur de sauvegarde",
          description: "Impossible d'enregistrer votre course sur cet appareil."
        })
      }
    }
    // Réinitialisation pour la prochaine course
    setElapsedTime(0);
    setDistance(0);
  }, [elapsedTime, distance, averageSpeed, pastRuns, toast]);
  
  const handleDangerReport = async () => {
    if(!dangerDescription) return;
    setIsLoadingAi(true);
    setIsDangerReportOpen(false);

    const result = await getDangerAdviceAction({ dangerDescription });
    setDangerAdvice(result);
    setIsLoadingAi(false);
    setIsAdviceDialogOpen(true);
    toast({
        title: "Conseil de sécurité reçu",
        description: result.advice,
    });
    setDangerDescription("");
  }


  const handleShare = () => {
    toast({
      title: "Partagé !",
      description: "Votre exploit a été partagé avec vos amis.",
    });
  }
  
  const inMotion = isRunning && !isPaused && !isAutoPaused;
  const pausedStateText = isPaused ? 'En pause' : (isAutoPaused ? 'Inactif' : 'En mouvement');

  return (
    <div className="w-full max-w-md mx-auto flex flex-col gap-8">
      <Card className="overflow-hidden shadow-lg transition-all duration-300">
        <CardHeader className="text-center bg-card relative">
          <CardTitle className="text-3xl font-bold text-primary">CourseRapide</CardTitle>
          <CardDescription>Votre compagnon de course personnel</CardDescription>
          {isRunning && (
            <div className={`absolute top-4 right-4 flex items-center gap-2 text-xs px-2 py-1 rounded-full ${inMotion ? 'bg-green-100 text-green-800' : 'bg-amber-100 text-amber-800'}`}>
              {inMotion ? <Move className="w-3 h-3"/> : <PauseIcon className="w-3 h-3"/>}
              {pausedStateText}
            </div>
          )}
        </CardHeader>
        <CardContent className="pt-6 flex flex-col items-center gap-6">
          <div className={`flex items-center justify-center text-7xl font-bold tabular-nums transition-colors duration-300 ${inMotion ? 'text-accent animate-pulse' : 'text-foreground'}`}>
            <Timer className="w-12 h-12 mr-4" />
            {formatTime(elapsedTime)}
          </div>
          <div className="grid grid-cols-3 gap-4 w-full text-center">
            <div className="flex flex-col items-center gap-1">
              <div className="flex items-center text-muted-foreground">
                <Route className="w-4 h-4 mr-2" /> Distance
              </div>
              <div className="text-3xl font-semibold">{distance.toFixed(0)}m</div>
            </div>
            <div className="flex flex-col items-center gap-1">
              <div className="flex items-center text-muted-foreground">
                <Gauge className="w-4 h-4 mr-2" /> Vitesse
              </div>
              <div className="text-3xl font-semibold">{averageSpeed.toFixed(2)}m/s</div>
            </div>
            <div className="flex flex-col items-center gap-1">
              <div className="flex items-center text-muted-foreground">
                <Compass className="w-4 h-4 mr-2" /> Direction
              </div>
              <div className="text-3xl font-semibold">{isRunning ? direction : '-'}</div>
            </div>
          </div>
        </CardContent>
        <CardFooter className="p-6 flex flex-col gap-4">
          {!isRunning ? (
            <Button
              onClick={handleStart}
              className="w-full h-16 rounded-full text-2xl font-bold shadow-lg transition-all duration-300 transform hover:scale-105 bg-primary hover:bg-primary/90"
            >
              <Play className="mr-2" />
              Démarrer
            </Button>
          ) : (
            <>
              <div className="flex gap-4 w-full">
                <Button
                    onClick={handlePauseResume}
                    variant="outline"
                    className="w-full h-16 rounded-full text-xl font-bold shadow-lg transition-all duration-300"
                >
                    <PauseIcon className="mr-2" />
                    {isPaused ? 'Reprendre' : 'Pause'}
                </Button>
                <Button
                    onClick={handleStop}
                    className="w-full h-16 rounded-full text-xl font-bold shadow-lg transition-all duration-300 bg-destructive hover:bg-destructive/90"
                >
                    <Square className="mr-2" />
                    Arrêter
                </Button>
              </div>
               <Button onClick={() => setIsDangerReportOpen(true)} variant="secondary" className="w-full">
                <ShieldAlert className="mr-2 h-4 w-4"/>
                Signaler un danger
               </Button>
            </>
          )}
        </CardFooter>
      </Card>
      
      {pastRuns.length > 0 && (
        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle>Historique des courses</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Durée</TableHead>
                  <TableHead className="text-right">Distance</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pastRuns.slice(0, 5).map((run, index) => (
                  <TableRow key={index}>
                    <TableCell>{formatShortDate(run.date)}</TableCell>
                    <TableCell>{formatTime(run.duration)}</TableCell>
                    <TableCell className="text-right">{run.distance.toFixed(0)}m</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      <AlertDialog open={isEncouragementDialogOpen} onOpenChange={setIsEncouragementDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              {encouragement?.suggestion ? <Award className="text-primary"/> : <Rocket className="text-accent" />}
              Belle course !
            </AlertDialogTitle>
            <AlertDialogDescription>
              {encouragement?.encouragement}
            </AlertDialogDescription>
            {encouragement?.suggestion && (
                <p className="text-sm text-accent-foreground/80 bg-accent/20 p-3 rounded-md mt-2">
                  {encouragement.suggestion}
                </p>
            )}
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Fermer</AlertDialogCancel>
            {encouragement?.suggestion && (
                <AlertDialogAction onClick={handleShare} className="bg-primary hover:bg-primary/90">
                    <Share2 className="mr-2 h-4 w-4"/>
                    Partager
                </AlertDialogAction>
            )}
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog open={isDangerReportOpen} onOpenChange={setIsDangerReportOpen}>
        <DialogContent>
            <DialogHeader>
                <DialogTitle className="flex items-center gap-2"><ShieldAlert/>Signaler un danger</DialogTitle>
                <DialogDescription>
                Décrivez le danger que vous avez rencontré. L'IA vous donnera des conseils pour l'éviter à l'avenir.
                </DialogDescription>
            </DialogHeader>
            <Textarea 
                placeholder="Ex: Un chien non tenu en laisse, une chaussée glissante..."
                value={dangerDescription}
                onChange={(e) => setDangerDescription(e.target.value)}
            />
            <DialogFooter>
                <DialogClose asChild>
                    <Button variant="ghost">Annuler</Button>
                </DialogClose>
                <Button onClick={handleDangerReport} disabled={isLoadingAi || !dangerDescription}>
                    {isLoadingAi ? "Analyse..." : "Obtenir des conseils"}
                </Button>
            </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={isAdviceDialogOpen} onOpenChange={setIsAdviceDialogOpen}>
        <AlertDialogContent>
            <AlertDialogHeader>
                <AlertDialogTitle className="flex items-center gap-2">
                    <BrainCircuit className="text-primary" />
                    Conseil de sécurité de l'IA
                </AlertDialogTitle>
                <AlertDialogDescription>
                    {dangerAdvice?.advice}
                </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
                <AlertDialogAction>Compris</AlertDialogAction>
            </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

    </div>
  );
}
