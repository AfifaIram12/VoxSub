import math
import struct
import wave

def create_sine_wav(filename="sample_audio.wav", duration=3.0, sample_rate=16000, freq=440.0):
    """Creates a short, standard 16kHz mono PCM WAV file."""
    num_samples = int(duration * sample_rate)
    with wave.open(filename, "w") as wav_file:
        wav_file.setnchannels(1)  # Mono
        wav_file.setsampwidth(2)  # 16-bit PCM
        wav_file.setframerate(sample_rate)
        
        for i in range(num_samples):
            # 440 Hz sine tone with gentle decay
            val = int(16000 * math.sin(2 * math.pi * freq * (i / sample_rate)) * math.exp(-i / (num_samples * 0.8)))
            data = struct.pack('<h', max(-32768, min(32767, val)))
            wav_file.writeframes(data)
    print(f"Created valid WAV file: {filename} ({duration}s, {sample_rate}Hz)")

def create_corrupt_file(filename="corrupt_audio.wav"):
    """Creates a corrupt file with invalid header and random junk bytes."""
    with open(filename, "wb") as f:
        f.write(b"RIFF\x00\x00\x00\x00NOT_A_VALID_WAVE_HEADER_CORRUPTED_STREAM_XYZ123")
    print(f"Created corrupt file: {filename}")

if __name__ == "__main__":
    create_sine_wav()
    create_corrupt_file()
