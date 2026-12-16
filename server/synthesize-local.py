"""Synthesize one UTF-8 narration line with a bounded CPU session."""
import io
import json
import sys
import wave
from pathlib import Path

import onnxruntime
from piper_tts import PiperVoice
from piper_tts.config import PiperConfig

model = Path(sys.argv[1])
config = PiperConfig.from_dict(json.loads(Path(str(model) + ".json").read_text(encoding="utf-8")))
options = onnxruntime.SessionOptions()
options.intra_op_num_threads = 2
options.inter_op_num_threads = 1
session = onnxruntime.InferenceSession(str(model), sess_options=options, providers=["CPUExecutionProvider"])
voice = PiperVoice(session=session, config=config)
text = sys.stdin.read().strip()
with io.BytesIO() as output:
    with wave.open(output, "wb") as audio:
        voice.synthesize_wav(text, audio)
    sys.stdout.buffer.write(output.getvalue())
