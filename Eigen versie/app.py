import os
import tempfile
from flask import Flask, request, jsonify
import whisper
import yt_dlp

app = Flask(__name__)
model = whisper.load_model("base")  # You can use 'small', 'medium', 'large' for more accuracy

def download_audio(url, out_dir):
    ydl_opts = {
        'format': 'bestaudio/best',
        'outtmpl': os.path.join(out_dir, '%(id)s.%(ext)s'),
        'noplaylist': True,
        'quiet': True,
        'no_warnings': True,
        'extractaudio': True,
        'audioformat': 'mp3',
        'postprocessors': [{
            'key': 'FFmpegExtractAudio',
            'preferredcodec': 'mp3',
            'preferredquality': '192',
        }],
    }
    with yt_dlp.YoutubeDL(ydl_opts) as ydl:
        info = ydl.extract_info(url, download=True)
        filename = ydl.prepare_filename(info)
        audio_path = os.path.splitext(filename)[0] + '.mp3'
        return audio_path

@app.route('/api/transcribe', methods=['POST'])
def transcribe():
    data = request.get_json()
    url = data.get('url')
    if not url:
        return jsonify({'error': 'No URL provided'}), 400
    with tempfile.TemporaryDirectory() as tmpdir:
        try:
            audio_path = download_audio(url, tmpdir)
            result = model.transcribe(audio_path)
            return jsonify({'text': result['text']})
        except Exception as e:
            return jsonify({'error': str(e)}), 500

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)
