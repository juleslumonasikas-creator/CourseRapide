"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { Play, Square, Timer, Route, Gauge, Award, Share2, Rocket } from "lucide-react";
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
import type { RunSession } from "@/lib/types";
import type { PerformanceEncouragementOutput } from "@/ai/flows/performance-encouragement";
import { getEncouragementAction } from "@/app/actions";
import { useToast } from "@/hooks/use-toast";

export default function RunningTracker() {
  const [isRunning, setIsRunning] = useState(false);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [distance, setDistance] = useState(0);
  const [averageSpeed, setAverageSpeed] = useState(0);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const [pastRuns, setPastRuns] = useState<RunSession[]>([]);
  const [encouragement, setEncouragement] = useState<PerformanceEncouragementOutput | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isLoadingAi, setIsLoadingAi] = useState(false);
  const { toast } = useToast();

  const formatTime = (totalSeconds: number) => {
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  };

  const formatShortDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  };
  
  useEffect(() => {
    try {
      const savedRuns = localStorage.getItem("pastRuns");
      if (savedRuns) {
        setPastRuns(JSON.parse(savedRuns));
      }
    } catch (error) {
      console.error("Failed to load past runs from localStorage", error);
    }
  }, []);

  useEffect(() => {
    if (isRunning) {
      intervalRef.current = setInterval(() => {
        setElapsedTime((prevTime) => prevTime + 1);
        // Simulate distance gain (avg speed between ~2-6 m/s)
        setDistance((prevDist) => prevDist + (Math.random() * 4 + 2));
      }, 1000);
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    }
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [isRunning]);

  useEffect(() => {
    if (elapsedTime > 0) {
      setAverageSpeed(distance / elapsedTime);
    } else {
      setAverageSpeed(0);
    }
  }, [distance, elapsedTime]);

  const handleStartStop = useCallback(async () => {
    if (isRunning) {
      // Stopping the run
      setIsRunning(false);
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
        setIsDialogOpen(true);

        const updatedRuns = [currentRun, ...pastRuns];
        setPastRuns(updatedRuns);
        try {
          localStorage.setItem("pastRuns", JSON.stringify(updatedRuns));
        } catch (error) {
          console.error("Failed to save runs to localStorage", error);
          toast({
            variant: "destructive",
            title: "Save Error",
            description: "Could not save your run to this device."
          })
        }
      }
      // Reset for next run
      setElapsedTime(0);
      setDistance(0);
    } else {
      // Starting the run
      setIsRunning(true);
    }
  }, [isRunning, elapsedTime, distance, averageSpeed, pastRuns, toast]);

  const handleShare = () => {
    toast({
      title: "Shared!",
      description: "Your achievement has been shared with your friends.",
    });
  }

  return (
    <div className="w-full max-w-md mx-auto flex flex-col gap-8">
      <Card className="overflow-hidden shadow-lg transition-all duration-300">
        <CardHeader className="text-center bg-card">
          <CardTitle className="text-3xl font-bold text-primary">CourseRapide</CardTitle>
          <CardDescription>Your personal running companion</CardDescription>
        </CardHeader>
        <CardContent className="pt-6 flex flex-col items-center gap-6">
          <div className={`flex items-center justify-center text-7xl font-bold tabular-nums transition-colors duration-300 ${isRunning ? 'text-accent animate-pulse' : 'text-foreground'}`}>
            <Timer className="w-12 h-12 mr-4" />
            {formatTime(elapsedTime)}
          </div>
          <div className="grid grid-cols-2 gap-6 w-full text-center">
            <div className="flex flex-col items-center gap-1">
              <div className="flex items-center text-muted-foreground">
                <Route className="w-4 h-4 mr-2" /> Distance
              </div>
              <div className="text-3xl font-semibold">{distance.toFixed(0)}m</div>
            </div>
            <div className="flex flex-col items-center gap-1">
              <div className="flex items-center text-muted-foreground">
                <Gauge className="w-4 h-4 mr-2" /> Speed
              </div>
              <div className="text-3xl font-semibold">{averageSpeed.toFixed(2)}m/s</div>
            </div>
          </div>
        </CardContent>
        <CardFooter className="p-6">
          <Button
            onClick={handleStartStop}
            className={`w-full h-16 rounded-full text-2xl font-bold shadow-lg transition-all duration-300 transform hover:scale-105 ${
              isRunning ? 'bg-accent hover:bg-accent/90' : 'bg-primary hover:bg-primary/90'
            }`}
          >
            {isRunning ? <Square className="mr-2" /> : <Play className="mr-2" />}
            {isRunning ? "Stop" : "Start"}
          </Button>
        </CardFooter>
      </Card>
      
      {pastRuns.length > 0 && (
        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle>Run History</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Duration</TableHead>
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

      <AlertDialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              {encouragement?.suggestion ? <Award className="text-primary"/> : <Rocket className="text-accent" />}
              Great Run!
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
            <AlertDialogCancel>Close</AlertDialogCancel>
            {encouragement?.suggestion && (
                <AlertDialogAction onClick={handleShare} className="bg-primary hover:bg-primary/90">
                    <Share2 className="mr-2 h-4 w-4"/>
                    Share
                </AlertDialogAction>
            )}
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
