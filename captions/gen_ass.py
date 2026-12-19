#!/usr/bin/env python3
"""Build one-word-at-a-time ASS captions from timeline.json."""
import json,os,sys,re
ROOT=os.path.dirname(os.path.abspath(__file__))
REPO=os.path.dirname(ROOT)
tl=json.load(open(os.path.join(REPO,'timeline.json')))
W,H=1080,1920
SIZE=150; Y=1490
WHITE='&H00FFFFFF&'; YELLOW='&H0000D4FF&'
def ts(t):
    t=max(0.0,t); h=int(t//3600); m=int((t%3600)//60); s=t%60
    return f'{h:d}:{m:02d}:{s:05.2f}'
words=[w for w in tl['words'] if w['text'].strip()]
# group into phrases: break at punctuation or a gap
phrases=[]; cur=[]
for i,w in enumerate(words):
    cur.append(i)
    brk = bool(re.search(r'[.,;:!?]"?$', w['text']))
    gap = (i+1<len(words)) and (words[i+1]['start']-w['end'])>0.30
    if brk or gap or i==len(words)-1:
        phrases.append(cur); cur=[]
yellow=set()
for ph in phrases:
    cand=[i for i in ph if words[i]['stress']]
    if not cand: continue
    best=max(cand,key=lambda i:len(words[i]['text']))
    yellow.add(best)
out=['[Script Info]','ScriptType: v4.00+',f'PlayResX: {W}',f'PlayResY: {H}','WrapStyle: 2','ScaledBorderAndShadow: yes','',
     '[V4+ Styles]',
     'Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding',
     f'Style: Cap,Anton,{SIZE},&H00FFFFFF,&H000000FF,&H00000000,&H00000000,0,0,0,0,100,100,1,0,1,7,0,5,40,40,0,1','',
     '[Events]','Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text']
for i,w in enumerate(words):
    s=w['start']; e=w['end']
    if i+1<len(words): e=min(e+0.06, words[i+1]['start']-0.01)
    e=max(e,s+0.10)
    col=YELLOW if i in yellow else WHITE
    txt=w['text'].replace('\n',' ')
    out.append(f'Dialogue: 0,{ts(s)},{ts(e)},Cap,,0,0,0,,{{\\an5\\pos({W//2},{Y})\\c{col}\\fscx108\\fscy108\\t(0,70,\\fscx100\\fscy100)}}{txt}')
open(os.path.join(REPO,'caps.ass'),'w').write('\n'.join(out)+'\n')
print('caps.ass words',len(words),'phrases',len(phrases),'yellow',len(yellow))
