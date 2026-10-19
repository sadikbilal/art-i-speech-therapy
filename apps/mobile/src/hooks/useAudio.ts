import { useState, useCallback } from 'react';
import {
  AudioModule,
  RecordingPresets,
  setAudioModeAsync,
  useAudioRecorder,
  useAudioRecorderState,
} from 'expo-audio';

export type AudioStatus = 'idle' | 'recording' | 'processing' | 'done' | 'error';

export function useAudio() {
  const audioRecorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const recorderState = useAudioRecorderState(audioRecorder);
  const [status, setStatus] = useState<AudioStatus>('idle');
  const [uri, setUri] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const initialize = useCallback(async () => {
    const perm = await AudioModule.requestRecordingPermissionsAsync();
    if (!perm.granted) {
      setError('Mikrofon izni gerekli.');
      return false;
    }
    await setAudioModeAsync({ playsInSilentMode: true, allowsRecording: true });
    return true;
  }, []);

  const startRecording = useCallback(async () => {
    setError(null);
    const ok = await initialize();
    if (!ok) return;

    await audioRecorder.prepareToRecordAsync();
    audioRecorder.record();
    setStatus('recording');
    setUri(null);
  }, [audioRecorder, initialize]);

  const stopRecording = useCallback(async (): Promise<string | null> => {
    if (!recorderState.isRecording) return null;

    await audioRecorder.stop();
    const recordedUri = audioRecorder.uri;

    if (recordedUri) {
      setUri(recordedUri);
      setStatus('done');
      return recordedUri;
    } else {
      setError('Kayıt oluşturulamadı.');
      setStatus('error');
      return null;
    }
  }, [audioRecorder, recorderState.isRecording]);

  const reset = useCallback(() => {
    setStatus('idle');
    setUri(null);
    setError(null);
  }, []);

  return {
    status,
    uri,
    error,
    isRecording: recorderState.isRecording,
    startRecording,
    stopRecording,
    reset,
    setStatus,
  };
}
