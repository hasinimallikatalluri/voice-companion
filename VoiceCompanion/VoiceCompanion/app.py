from pathlib import Path
import re
from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

app = FastAPI(title='Voice Companion')

class Command(BaseModel):
    text: str = Field(min_length=1, max_length=500)

@app.get('/api/health')
def health():
    return {'status': 'ok', 'mode': 'key-free'}

@app.post('/api/command')
def command(body: Command):
    text = body.text.strip().lower()
    patterns = {
        'emergency': r'\b(sos|emergency|help me)\b|మદદ|సహాయం|मदद|बचाओ',
        'reminder': r'\b(remind|reminder)\b|గుర్తు|याद',
        'call': r'\b(call|phone)\b|కాల్|फोन|कॉल',
        'share': r'\b(share|send)\b|పంపు|भेज',
        'messages': r'\b(messages|message)\b|సందేశ|संदेश',
    }
    if re.search(patterns['emergency'], text):
        return {'intent': 'emergency', 'reply': 'Do you need emergency assistance? Please confirm or cancel.'}
    if re.search(r'\b(great|wonderful|fantastic|perfect)\b.*\b(problem|broken|failed|disaster)\b', text):
        return {'intent': 'clarify', 'reply': 'That might be sarcasm. Are you upset, or do you need help with something?'}
    for intent, pattern in patterns.items():
        if re.search(pattern, text):
            return {'intent': intent, 'reply': {'call':'Choose the person you want to call.', 'share':'Choose a file to share.', 'reminder':'Confirm the reminder details and time.', 'messages':'Here are the sample messages.'}[intent]}
    return {'intent':'clarify','reply':'I am not sure what you mean. Try call, share, reminder, messages or emergency.'}

app.mount('/', StaticFiles(directory=Path(__file__).parent / 'static', html=True), name='static')
