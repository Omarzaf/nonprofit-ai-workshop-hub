"""Generate sentence-length, local Kokoro narration for the Fernway practice films."""

import argparse
import hashlib
import json
import os
from pathlib import Path


def spoken_text(line: str | list[str]) -> str:
    """Allow captions to retain the written form of a precisely spoken record ID."""
    return line if isinstance(line, str) else line[1]


def clip_path(directory: Path, line: str | list[str]) -> Path:
    """Include the voice and reading speed in the reusable clip's cache key."""
    fingerprint = "kokoro-v1.0/af_heart/1.0/en-us/" + spoken_text(line)
    key = hashlib.sha256(fingerprint.encode()).hexdigest()[:24]
    return directory / (key + ".wav")


def main() -> None:
    """Synthesize only the missing clips in the selected episodes."""
    import soundfile as sf
    from kokoro_onnx import Kokoro

    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--model", type=Path, required=True)
    parser.add_argument("--voices", type=Path, required=True)
    parser.add_argument("--cache", type=Path, required=True)
    parser.add_argument("episodes", nargs="*")
    args = parser.parse_args()
    episodes = json.loads(Path(__file__).with_name("lessons.json").read_text())
    args.cache.mkdir(parents=True, exist_ok=True)
    engine = Kokoro(str(args.model), str(args.voices))
    for identifier in args.episodes or episodes:
        for scene in episodes[identifier]["scenes"]:
            for line in scene["lines"]:
                target = clip_path(args.cache, line)
                if target.exists():
                    continue
                audio, rate = engine.create(
                    spoken_text(line), voice="af_heart", speed=1.0, lang="en-us"
                )
                temporary = target.with_suffix(f".{os.getpid()}.partial.wav")
                sf.write(temporary, audio, rate)
                temporary.replace(target)
        print(f"Narration ready: {identifier}", flush=True)


if __name__ == "__main__":
    main()
