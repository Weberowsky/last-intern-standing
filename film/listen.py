# Reads the finished soundtrack back and prints what it hears and when: python film/listen.py [file]
import sys; from faster_whisper import WhisperModel
m=WhisperModel('small',local_files_only=True,device='cpu',compute_type='int8',cpu_threads=8)
for s in m.transcribe(sys.argv[1] if len(sys.argv)>1 else 'film/out/sound.wav',language='en',vad_filter=False,condition_on_previous_text=False)[0]: print(f'{s.start:6.2f} {s.end:6.2f} {s.text}',flush=True)
