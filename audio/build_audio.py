#!/usr/bin/env python3
"""Build the full soundtrack: free Piper narrator voice, original SFX, CC0 music.
Writes out/audio.wav (30 s, -14 LUFS) and film/lines.json + film/words.json for the captions."""
import json, os, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
AUD = os.path.join(ROOT, 'audio'); TMP = os.path.join(AUD, 'tmp'); VDIR = os.path.join(AUD, 'voices')
os.makedirs(TMP, exist_ok=True); os.makedirs(os.path.join(ROOT, 'out'), exist_ok=True)
sys.path.insert(0, AUD)

SPK = {
    'narrator': {'voice': 'en_US-norman-medium', 'pitch': 1.0},   # public domain voice
}
SR_RAW = 22050
MAX_TEMPO = 1.45
OUT_SR = 48000


def run(cmd):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode != 0:
        print(' '.join(cmd)[:300]); print(r.stderr[-2000:]); raise SystemExit(1)
    return r


def dur_of(path):
    r = run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path])
    return float(r.stdout.strip())


def ensure_voice(voice):
    if not os.path.exists(os.path.join(VDIR, voice + '.onnx')):
        run([sys.executable, '-m', 'piper_tts.download_voices', voice, '--data-dir', VDIR])


def synth(line, idx):
    sp = SPK[line['speaker']]
    ensure_voice(sp['voice'])
    raw = os.path.join(TMP, f'line{idx:02d}_raw.wav')
    a = os.path.join(TMP, f'line{idx:02d}_a.wav')
    b = os.path.join(TMP, f'line{idx:02d}_b.wav')
    run([sys.executable, '-m', 'piper_tts', '-m', sp['voice'], '--data-dir', VDIR, '-f', raw, '--', line['text'].replace('...', ', ')])
    chain = []
    chain.append('silenceremove=start_periods=1:start_threshold=-45dB')
    chain.append('areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse')
    run(['ffmpeg', '-v', 'error', '-y', '-i', raw, '-af', ','.join(chain), '-ar', '44100', '-ac', '1', a])
    d0 = dur_of(a)
    slot = line['end'] - line['start']
    tempo = max(1.0, d0 / (slot - 0.06))
    note = ''
    if tempo > MAX_TEMPO:
        note = f' (capped at x{MAX_TEMPO}; line is {tempo:.2f}x too long)'
        tempo = MAX_TEMPO
    d1 = d0 / tempo
    ms = int(round(line['start'] * 1000))
    run(['ffmpeg', '-v', 'error', '-y', '-i', a, '-af', f'atempo={tempo:.4f},adelay={ms}:all=1', '-ar', str(OUT_SR), '-ac', '2', b])
    print(f"line {idx:02d} {line['speaker']:8s} {d0:.2f}s -> {d1:.2f}s in slot {slot:.2f}s (tempo x{tempo:.2f}){note}  | {line['text']}")
    return b, min(d1, slot)


def main():
    script = json.load(open(os.path.join(ROOT, 'film', 'script.json')))
    DUR = script['duration']
    lines = script['lines']
    # 1) voice
    inputs = []; used = []
    for i, ln in enumerate(lines):
        b, used_d = synth(ln, i)
        inputs.append(b); used.append(used_d)
    # 2) original SFX
    import sfx
    cues = [
        ('bell1',  'bell',   0.12,  dict(dur=1.3),                0.42),
        ('rumA',   'rumble', 0.05,  dict(dur=2.5, f0=48, mod=7),  0.20),
        ('whoosh1','whoosh', 2.55,  dict(dur=0.7, seed=51),       0.34),
        ('pop1',   'pop',    5.00,  dict(),                       0.32),
        ('pop2',   'pop',    7.60,  dict(f=220),                  0.28),
        ('pop3',   'pop',    10.20, dict(f=150),                  0.34),
        ('eng',    'rumble', 10.30, dict(dur=2.7, f0=42, mod=9),  0.44),
        ('gear1',  'gear',   13.10, dict(dur=2.3),                0.26),
        ('rumB',   'rumble', 13.10, dict(dur=2.4, f0=50, mod=8),  0.18),
        ('whoosh2','whoosh', 15.55, dict(dur=0.6, seed=52),       0.30),
        ('pop4',   'pop',    15.60, dict(f=140),                  0.34),
        ('hiss1',  'hiss',   18.35, dict(dur=0.9, seed=41),       0.46),
        ('hiss2',  'hiss',   19.50, dict(dur=0.8, seed=42),       0.34),
        ('pop5',   'pop',    21.20, dict(f=200),                  0.32),
        ('pop6',   'pop',    23.80, dict(f=120),                  0.28),
        ('bell2',  'bell',   26.25, dict(dur=1.2, f=1240),        0.34),
        ('rumC',   'rumble', 26.20, dict(dur=2.0, f0=46, mod=7),  0.22),
        ('chime',  'chime',  28.30, dict(dur=1.6),                0.42),
    ]
    sfx_files = []
    for i, (name, fn, at, kw, gain) in enumerate(cues):
        w = os.path.join(TMP, f'sfx_{i:02d}_{name}.wav')
        getattr(sfx, fn)(w, **kw)
        w2 = os.path.join(TMP, f'sfx_{i:02d}_d.wav')
        ms = int(round(at * 1000))
        run(['ffmpeg', '-v', 'error', '-y', '-i', w, '-af', f'volume={gain},adelay={ms}:all=1', '-ar', str(OUT_SR), '-ac', '2', w2])
        sfx_files.append(w2)
    # 3) music (CC0, OpenGameArt "Emotional Piano" by Centurion_of_war)
    music = os.path.join(AUD, 'music', 'emotional_piano.ogg')
    if not os.path.exists(music):
        raise SystemExit('missing audio/music/emotional_piano.ogg - run scripts/get_audio_assets.sh')
    midx = len(inputs) + len(sfx_files)
    allin = inputs + sfx_files
    cmd = ['ffmpeg', '-v', 'error', '-y']
    for f in allin: cmd += ['-i', f]
    cmd += ['-i', music]
    fc = [f'[{midx}:a]atempo=0.92,afade=t=in:st=0:d=0.8,afade=t=out:st=26.8:d=3.2,volume=0.17,atrim=0:{DUR},apad=whole_dur={DUR},aresample={OUT_SR}[mus]']
    fc.append(''.join(f'[{i}:a]' for i in range(len(allin))) + f'amix=inputs={len(allin)}:normalize=0:dropout_transition=0[fx]')
    fc.append('[fx][mus]amix=inputs=2:normalize=0:dropout_transition=0,loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000[out]')
    out = os.path.join(ROOT, 'out', 'audio.wav')
    cmd += ['-filter_complex', ';'.join(fc), '-map', '[out]', '-t', str(DUR), '-ar', str(OUT_SR), '-ac', '2', '-c:a', 'pcm_s16le', out]
    run(cmd)
    print('wrote', out, f'{dur_of(out):.2f}s')
    # 4) caption timing: split each line's measured length across its words
    lines_json = []; words_json = []
    for ln, used_d in zip(lines, used):
        ws = ln['text'].split()
        weights = [max(1, len(''.join(ch for ch in w if ch.isalnum()))) + 1 for w in ws]
        tot = sum(weights); t = ln['start']; outl = []
        for w, wt in zip(ws, weights):
            d = used_d * wt / tot
            outl.append({'w': w, 'start': round(t, 3), 'end': round(t + d, 3)}); t += d
        lines_json.append({'id': ln['id'], 'start': ln['start'], 'end': ln['end'], 'speaker': ln['speaker'], 'text': ln['text'], 'words': outl})
        for w in outl: words_json.append({'w': w['w'], 'start': w['start'], 'end': w['end'], 'line': ln['id']})
    json.dump(lines_json, open(os.path.join(ROOT, 'film', 'lines.json'), 'w'), indent=1)
    json.dump(words_json, open(os.path.join(ROOT, 'film', 'words.json'), 'w'), indent=1)
    print('words:', len(words_json))


if __name__ == '__main__':
    main()
