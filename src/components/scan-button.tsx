"use client";

import { ScanLine } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

type Detector = { detect(source: HTMLVideoElement): Promise<{ rawValue: string }[]> };
type DetectorClass = new (options: { formats: string[] }) => Detector;

export function ScanButton({ onScan, label = "Scan", className }: { onScan: (value: string) => void; label?: string; className?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button type="button" variant="outline" className={cn("h-13", className)} onClick={() => setOpen(true)}>
        <ScanLine data-icon="inline-start" />
        {label}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{label}</DialogTitle>
            <DialogDescription>Hold the customer’s phone in front of the camera.</DialogDescription>
          </DialogHeader>
          {open && (
            <Camera
              onScan={(value) => {
                setOpen(false);
                onScan(value);
              }}
            />
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

function Camera({ onScan }: { onScan: (value: string) => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const handler = useRef(onScan);
  const [problem, setProblem] = useState("");

  useEffect(() => {
    handler.current = onScan;
  });

  useEffect(() => {
    let stream: MediaStream | undefined;
    let timer = 0;
    let stopped = false;
    async function start() {
      const Barcode = (window as { BarcodeDetector?: DetectorClass }).BarcodeDetector;
      if (!Barcode) return setProblem("This browser can’t scan codes. Type the code or email instead.");
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
        if (stopped || !video.current) return stream.getTracks().forEach((t) => t.stop());
        video.current.srcObject = stream;
        await video.current.play();
        const detector = new Barcode({ formats: ["qr_code"] });
        timer = window.setInterval(async () => {
          const [hit] = await detector.detect(video.current!).catch(() => []);
          if (hit && !stopped) {
            stopped = true;
            handler.current(hit.rawValue);
          }
        }, 250);
      } catch {
        if (!stopped) setProblem("The camera isn’t available. Allow it in the browser, or type the code instead.");
      }
    }
    void start();
    return () => {
      stopped = true;
      clearInterval(timer);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  if (problem) return <p className="rounded-2xl bg-muted p-5">{problem}</p>;
  return <video ref={video} muted playsInline className="aspect-square w-full rounded-2xl bg-muted object-cover" />;
}
