// components/VoiceInputModal.tsx
'use client';
import React, { useEffect, useRef, useState } from 'react';
import { Mic, X, AlertCircle, Check, Loader, Info } from 'lucide-react';
import { ReminderData } from '../types/reminder';

type Props = {
  isOpen: boolean;
  onClose: () => void;
  onReminderGenerated: (data: ReminderData) => void;
};

export default function VoiceInputModal({ isOpen, onClose, onReminderGenerated }: Props) {
  const [isRecording, setIsRecording] = useState(false);
  const [transcription, setTranscription] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [detectedFeatures, setDetectedFeatures] = useState<string[]>([]);
  const [showTips, setShowTips] = useState(true);
  const [error, setError] = useState('');
  const [parsedReminder, setParsedReminder] = useState<ReminderData | null>(null);
  const [editedReminder, setEditedReminder] = useState<ReminderData | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const silenceTimerRef = useRef<number | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    // cleanup on unmount
    return () => {
      if (silenceTimerRef.current) window.clearTimeout(silenceTimerRef.current);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(t => t.stop());
      }
    };
  }, []);

  const startRecording = async () => {
    setError('');
    setShowTips(false);

    // Prefer browser SpeechRecognition for instant transcription when available
    const SpeechRecognition = (window as any).webkitSpeechRecognition || (window as any).SpeechRecognition;
    if (SpeechRecognition) {
      try {
        const recog = new SpeechRecognition();
        recog.lang = 'en-US';
        recog.interimResults = true;
        recog.maxAlternatives = 1;

        let interim = '';
        setIsRecording(true);

        recog.onresult = (ev: any) => {
          let final = '';
          interim = '';
          for (let i = 0; i < ev.results.length; i++) {
            const r = ev.results[i];
            if (r.isFinal) final += r[0].transcript;
            else interim += r[0].transcript;
          }
          setTranscription((prev) => (final || interim).trim());
        };

        recog.onend = async () => {
          setIsRecording(false);
          // If we have some transcription, send to extraction
          const text = (transcription || '').trim();
          if (text) {
            await extractTextAndPopulate(text);
          } else if (interim) {
            await extractTextAndPopulate(interim.trim());
          }
        };

        recog.onerror = (ev: any) => {
          console.error('SpeechRecognition error', ev);
          setError('Voice recognition failed. Please try the fallback recording.');
          setIsRecording(false);
        };

        recog.start();
        // keep a ref to stop if needed
        (mediaRecorderRef as any).current = recog;
      } catch (err) {
        console.error('SpeechRecognition start error', err);
        setError('Failed to start speech recognition');
      }
      return;
    }

    // Fallback to MediaRecorder if SpeechRecognition not available
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) audioChunksRef.current.push(ev.data);
      };

      mediaRecorder.onstop = async () => {
        const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        await processAudio(blob);
        // stop tracks
        stream.getTracks().forEach(t => t.stop());
        streamRef.current = null;
      };

      mediaRecorder.start();
      setIsRecording(true);

      // auto-stop after brief silence/timeout (6s)
      silenceTimerRef.current = window.setTimeout(() => {
        stopRecording();
      }, 6000);
    } catch (err) {
      console.error(err);
      setError('Failed to access microphone. Please grant permission.');
    }
  };

  const stopRecording = () => {
    // Support both MediaRecorder and SpeechRecognition fallback
    const rec = mediaRecorderRef.current as any;
    if (rec && isRecording) {
      try {
        if (typeof rec.stop === 'function') rec.stop();
      } catch (e) {
        console.warn('stop error', e);
      }
      setIsRecording(false);
      if (silenceTimerRef.current) {
        window.clearTimeout(silenceTimerRef.current);
        silenceTimerRef.current = null;
      }
    }
  };

  const processAudio = async (audioBlob: Blob) => {
    setIsProcessing(true);
    setProgress(10);
    try {
      // Send to server transcribe route
      const fd = new FormData();
      fd.append('file', audioBlob);
      fd.append('language', 'en');
      const tResp = await fetch('/api/transcribe', { method: 'POST', body: fd });
      const tJson = await tResp.json();
      if (!tResp.ok) throw new Error(tJson.error?.message || JSON.stringify(tJson));

      setTranscription(tJson.text);
      setProgress(40);

      await extractTextAndPopulate(tJson.text);
    } catch (err: any) {
      console.error('processAudio error', err);
      setError(typeof err === 'string' ? err : err.message || 'Processing failed');
      setIsProcessing(false);
      setProgress(0);
    }
  };

  async function extractTextAndPopulate(text: string) {
    setIsProcessing(true);
    setProgress(50);
    try {
      const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
      const eResp = await fetch('/api/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, timezone }),
      });
      const eJson = await eResp.json();
      if (!eResp.ok) throw new Error(eJson.error?.message || JSON.stringify(eJson));

      const r = eJson.reminder;
      // Map AI reminder shape to ReminderData expected by the app
      const mapped: ReminderData = {
        title: r?.title || text.slice(0, 80),
        description: r?.description || '',
        due_date: r?.dueAt || r?.due_date || undefined,
        recurrence_rule: r?.rrule || r?.recurrence || undefined,
        location_name: r?.location?.name || undefined,
        location_lat: r?.location?.latitude || r?.location?.lat || undefined,
        location_lng: r?.location?.longitude || r?.location?.lng || undefined,
        location_radius: r?.location?.radiusMeters || undefined,
      };

      // detect features
      const features: string[] = [];
      if (r?.assignees?.length > 0) features.push('Team assignment');
      if (r?.dueAt || r?.dueDate) features.push('Deadline date');
      if (r?.escalation) features.push('Escalation rules');
      if (r?.assignees?.length > 1) features.push('Multiple stakeholders');
      if (r?.location) features.push('Location trigger');
      if (r?.rrule || r?.recurring) features.push('Recurring schedule');

      setDetectedFeatures(features);
      setProgress(100);
      setParsedReminder(mapped);
      setEditedReminder(mapped);
      setIsProcessing(false);
    } catch (err: any) {
      console.error('extract error', err);
      setError(err?.message || 'Failed to extract details');
      setIsProcessing(false);
    }
  }

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm">
      <div className="relative w-full max-w-2xl mx-4 bg-background border border-border rounded-lg shadow-lg">
        <div className="flex items-center justify-between p-6 border-b border-border">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-muted">
              <Mic className="w-5 h-5 text-foreground" />
            </div>
            <h2 className="text-xl font-semibold text-foreground">Voice Input</h2>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-muted transition-colors">
            <X className="w-5 h-5 text-muted-foreground" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {showTips && !isRecording && !isProcessing && (
            <div className="space-y-4">
              <div className="flex items-start gap-3 p-4 rounded-lg bg-muted/50 border border-border">
                <Info className="w-5 h-5 text-muted-foreground mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-sm text-foreground font-medium">
                    Tip: Speak naturally. Include dates, times, people, and any conditions or follow-up actions.
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                <p className="text-sm font-medium text-muted-foreground">Examples:</p>
                <div className="space-y-2">
                  {[
                    'Every Monday remind me to review weekly metrics',
                    'Remind John to send the report tomorrow by 5pm',
                    "When I'm near the grocery store, remind me to buy milk",
                  ].map((example, idx) => (
                    <div key={idx} className="flex items-start gap-2 p-3 rounded-lg border border-border bg-card">
                      <span className="text-muted-foreground text-sm">•</span>
                      <span className="text-sm text-card-foreground">{example}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {isRecording && (
            <div className="flex flex-col items-center justify-center py-12 space-y-6">
              <div className="relative">
                <div className="absolute inset-0 bg-primary/20 rounded-full animate-ping" />
                <div className="relative p-8 rounded-full bg-gradient-to-br from-muted to-background border-2 border-primary">
                  <Mic className="w-12 h-12 text-primary" />
                </div>
              </div>
              <div className="text-center space-y-2">
                <p className="text-lg font-medium text-foreground">Listening...</p>
                <p className="text-sm text-muted-foreground">Speak clearly. Recording will stop after silence.</p>
              </div>
              <button onClick={stopRecording} className="px-6 py-2 rounded-lg bg-destructive text-destructive-foreground hover:bg-destructive/90 transition-colors font-medium">
                Stop Recording
              </button>
            </div>
          )}

          {isProcessing && (
            <div className="space-y-6 py-8">
              {transcription && (
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-green-600 dark:text-green-500" />
                    <span className="text-sm font-medium text-foreground">Transcription Complete</span>
                  </div>
                  <div className="p-4 rounded-lg bg-muted/50 border border-border">
                    <p className="text-sm text-muted-foreground italic">"{transcription}"</p>
                  </div>
                </div>
              )}

              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <Loader className="w-4 h-4 text-primary animate-spin" />
                  <span className="text-sm font-medium text-foreground">AI Processing... Analyzing intent and extracting details</span>
                </div>

                <div className="space-y-2">
                  <div className="h-2 bg-muted rounded-full overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-primary to-primary/80 transition-all duration-300 ease-out" style={{ width: `${progress}%` }} />
                  </div>
                  <p className="text-xs text-muted-foreground text-right">{progress}%</p>
                </div>

                {detectedFeatures.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-sm font-medium text-foreground">Detected:</p>
                    <div className="space-y-2">
                      {detectedFeatures.map((feature, idx) => (
                        <div key={idx} className="flex items-center gap-2 text-sm text-muted-foreground">
                          <Check className="w-4 h-4 text-green-600 dark:text-green-500" />
                          <span>{feature}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {error && (
            <div className="flex items-start gap-3 p-4 rounded-lg bg-destructive/10 border border-destructive/20">
              <AlertCircle className="w-5 h-5 text-destructive flex-shrink-0 mt-0.5" />
              <p className="text-sm text-destructive">{error}</p>
            </div>
          )}

          {!isRecording && !isProcessing && showTips && !parsedReminder && (
            <div className="flex justify-center pt-4">
              <button onClick={startRecording} className="px-8 py-3 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition-colors font-medium shadow-sm">
                Start Recording
              </button>
            </div>
          )}

          {/* Review step after AI extraction */}
          {!isRecording && !isProcessing && parsedReminder && (
            <div className="space-y-4 pt-2">
              <h3 className="text-sm font-semibold text-foreground">AI summary of your reminder</h3>
              {transcription && (
                <div className="space-y-1">
                  <p className="text-xs font-medium text-muted-foreground">You said:</p>
                  <div className="rounded-md border border-border bg-muted/40 p-3 text-sm text-muted-foreground italic">
                    "{transcription}"
                  </div>
                </div>
              )}
              <div className="space-y-2 text-sm">
                <p className="font-medium text-muted-foreground">Review & edit:</p>
                <div className="rounded-md border border-border bg-card p-3 space-y-2 text-xs text-muted-foreground">
                  <label className="block text-xxs text-muted-foreground">Title</label>
                  <input
                    value={editedReminder?.title ?? ''}
                    onChange={(e) => setEditedReminder(prev => prev ? { ...prev, title: e.target.value } : null)}
                    className="w-full px-2 py-1 rounded-md border border-border bg-background text-sm"
                  />

                  <label className="block text-xxs text-muted-foreground">Description</label>
                  <textarea
                    value={editedReminder?.description ?? ''}
                    onChange={(e) => setEditedReminder(prev => prev ? { ...prev, description: e.target.value } : null)}
                    className="w-full px-2 py-1 rounded-md border border-border bg-background text-sm"
                  />

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-xxs text-muted-foreground">Due (ISO / friendly)</label>
                      <input
                        value={editedReminder?.due_date ?? ''}
                        onChange={(e) => setEditedReminder(prev => prev ? { ...prev, due_date: e.target.value } : null)}
                        className="w-full px-2 py-1 rounded-md border border-border bg-background text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xxs text-muted-foreground">Recurrence</label>
                      <input
                        value={editedReminder?.recurrence_rule ?? ''}
                        onChange={(e) => setEditedReminder(prev => prev ? { ...prev, recurrence_rule: e.target.value } : null)}
                        className="w-full px-2 py-1 rounded-md border border-border bg-background text-sm"
                      />
                    </div>
                  </div>

                  <label className="block text-xxs text-muted-foreground">Location (name)</label>
                  <input
                    value={editedReminder?.location_name ?? ''}
                    onChange={(e) => setEditedReminder(prev => prev ? { ...prev, location_name: e.target.value } : null)}
                    className="w-full px-2 py-1 rounded-md border border-border bg-background text-sm"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2 text-xs">
                <button
                  type="button"
                  className="rounded-md border border-border bg-card px-3 py-1.5 text-xs text-muted-foreground hover:bg-muted/70"
                  onClick={() => {
                    // reset to tips & allow re-record
                    setParsedReminder(null);
                    setEditedReminder(null);
                    setTranscription('');
                    setDetectedFeatures([]);
                    setProgress(0);
                    setShowTips(true);
                  }}
                >
                  Try again
                </button>
                <button
                  type="button"
                  className="rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground hover:bg-primary/90"
                  onClick={() => {
                    if (editedReminder) {
                      onReminderGenerated(editedReminder);
                    }
                  }}
                >
                  Looks good – continue
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}