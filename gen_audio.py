# Generates three 12-second original synthesized sample tracks (no third-party audio).
import wave, struct, math, os
os.makedirs('public/audio', exist_ok=True)
sets = [[220,277.18,329.63],[196,246.94,293.66],[261.63,329.63,392]]
for n, ch in enumerate(sets, 1):
    w = wave.open(f'public/audio/sample{n}.wav','wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(22050)
    fr = bytearray()
    for k in range(22050*12):
        t = k/22050; s = int(t*2)
        note = ch[s%3]*(2 if s%6>=3 else 1)
        env = math.exp(-((t*2)%1)*2.5)
        v = 0.3*env*(math.sin(2*math.pi*note*t)+0.3*math.sin(4*math.pi*note*t))
        fr += struct.pack('<h', int(v*32767))
    w.writeframes(bytes(fr)); w.close()
