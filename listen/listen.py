"""Listen to a radio and print each call as a line of text.

  python listen.py recording.wav      a recording
  python listen.py --mic              whatever your computer can hear, live
  python listen.py --mic --device 2   a certain input (--devices lists them)

The speech model is downloaded once (about 480 MB). After that, everything stays on your computer.
"""
import argparse, pathlib, sys, tarfile, urllib.request
import numpy as np
import sherpa_onnx
from scipy.signal import butter, istft, resample_poly, sosfilt, stft

HERE = pathlib.Path.home() / ".cache" / "say-again"
SOURCE = "https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/"
RATE = 16000


def get(name, url):
    path = HERE / name
    if path.exists():
        return path
    HERE.mkdir(parents=True, exist_ok=True)
    print(f"Downloading {url.split('/')[-1]}, this happens once...", file=sys.stderr)
    part = HERE / "download.part"
    urllib.request.urlretrieve(url, part)
    if url.endswith(".tar.bz2"):
        with tarfile.open(part) as t:
            t.extractall(HERE, filter="data")
        part.unlink()
    else:
        part.rename(path)
    return path


def load():
    name = "sherpa-onnx-nemo-parakeet-tdt-0.6b-v2-int8"
    model = get(name, f"{SOURCE}{name}.tar.bz2")
    ears = sherpa_onnx.OfflineRecognizer.from_transducer(
        encoder=str(model / "encoder.int8.onnx"), decoder=str(model / "decoder.int8.onnx"), joiner=str(model / "joiner.int8.onnx"),
        tokens=str(model / "tokens.txt"), model_type="nemo_transducer", num_threads=2)
    c = sherpa_onnx.VadModelConfig()
    c.silero_vad.model = str(get("silero_vad.onnx", SOURCE + "silero_vad.onnx"))
    c.silero_vad.threshold = 0.3
    c.silero_vad.min_silence_duration = 0.6
    c.silero_vad.min_speech_duration = 0.12
    c.silero_vad.max_speech_duration = 25
    c.sample_rate = RATE
    return ears, sherpa_onnx.VoiceActivityDetector(c, buffer_size_in_seconds=60)


class Listener:
    def __init__(self, every=False):
        self.all = every
        self.ears, self.vad = load()
        self.band = butter(4, [200, 3600], "bandpass", fs=RATE, output="sos")  # radios only carry the middle
        self.state = np.zeros((self.band.shape[0], 2))
        self.raw = np.zeros(0, np.float32)  # the sound as it came in
        self.past = np.zeros(0, np.float32)  # recent sound, so the first word of a call isn't cut off
        self.start = 0  # where `past` begins
        self.fed = 0

    def feed(self, sound, last=False):
        self.raw = np.concatenate([self.raw, sound.astype(np.float32)])
        sound, self.state = sosfilt(self.band, sound, zi=self.state)
        self.past = np.concatenate([self.past, sound.astype(np.float32)])
        end = self.start + len(self.past)
        while self.fed + 512 <= end:
            i = self.fed - self.start
            self.vad.accept_waveform(self.past[i:i + 512])
            self.fed += 512
            self.write()
        if last:
            self.vad.flush()
            self.write()
        extra = len(self.past) - 40 * RATE
        if extra > 0 and not last:
            drop = min(extra, self.fed - self.start)
            self.past, self.raw, self.start = self.past[drop:], self.raw[drop:], self.start + drop

    def write(self):
        while not self.vad.empty():
            a = self.vad.front.start - self.start
            b = a + len(self.vad.front.samples)
            self.vad.pop()
            clip = slice(max(0, a - RATE * 35 // 100), max(0, b + RATE // 4))
            if not len(self.past[clip]):
                continue
            # Hear it three ways. Say Again keeps the one that makes sense.
            said = [self.words(self.raw[clip]), self.words(quiet(self.past[clip])), self.words(self.past[clip])]
            said = [t for t in dict.fromkeys(said) if any(ch.isalnum() for ch in t)]
            if said:
                print("\t".join(said) if self.all else said[0], flush=True)

    def words(self, clip):
        s = self.ears.create_stream()
        s.accept_waveform(RATE, np.pad(clip / (np.abs(clip).max() + 1e-6) * 0.8, 4000).astype(np.float32))
        self.ears.decode_stream(s)
        return s.result.text.strip()


def quiet(x):
    """Turn down the steady hiss."""
    _, _, z = stft(x, RATE, nperseg=512, noverlap=384)
    size = np.abs(z)
    hiss = np.percentile(size, 15, axis=1, keepdims=True) * 1.5
    return istft(z * np.maximum(1 - hiss / (size + 1e-9), 0.25), RATE, nperseg=512, noverlap=384)[1]


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("file", nargs="?")
    p.add_argument("--all", action="store_true", help="print every way it heard each call, for say-again --radio")
    p.add_argument("--mic", action="store_true")
    p.add_argument("--device", type=int)
    p.add_argument("--devices", action="store_true")
    a = p.parse_args()
    if a.devices:
        import sounddevice
        return print(sounddevice.query_devices())
    if a.mic:
        import sounddevice
        you = Listener(a.all)
        print("Listening. Press Ctrl C to stop.", file=sys.stderr)
        with sounddevice.InputStream(RATE, channels=1, dtype="float32", blocksize=1600, device=a.device) as mic:
            while True:
                you.feed(mic.read(1600)[0][:, 0])
    if not a.file:
        return p.print_help()
    import soundfile
    sound, rate = soundfile.read(a.file, dtype="float32", always_2d=True)
    sound = sound.mean(axis=1)
    if rate != RATE:
        sound = resample_poly(sound, RATE, rate)
    Listener(a.all).feed(sound, last=True)


if __name__ == "__main__":
    try:
        main()
    except (KeyboardInterrupt, BrokenPipeError):
        pass
