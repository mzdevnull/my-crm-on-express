from pathlib import Path
import shutil
import subprocess
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = Path(__file__).resolve().parent
FFMPEG = Path('/tmp/crm-video-tools/node_modules/ffmpeg-static/ffmpeg')
WORK = Path('/tmp/crm-video-tools/render')
WORK.mkdir(parents=True, exist_ok=True)

def run(args):
    result = subprocess.run([str(x) for x in args], stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
    if result.returncode:
        print('\n'.join(result.stderr.splitlines()[-35:]))
        raise SystemExit(result.returncode)
FONT = '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
FONT_BOLD = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
VTT = WORK / 'captions.vtt'
shutil.copyfile(ROOT / 'captions.vtt', VTT)
ASS = WORK / 'captions.ass'
cues = [
    (4.50, 7.50, 'Create your NORTHSTAR workspace.'),
    (8.40, 10.80, 'Sign in to open your workspace.'),
    (11.30, 14.90, 'See clients, projects, and tasks at a glance.'),
    (15.90, 19.00, 'Create a project and set its status and due date.'),
    (19.30, 20.90, 'Open the project to review its details.'),
    (23.30, 25.00, 'Create a task and track its status and due date.'),
    (25.30, 27.00, 'Review task details from the task list.'),
    (27.80, 31.20, 'Add a client record and keep company details together.'),
    (37.50, 39.20, 'Create an invoice and review its due date.'),
    (39.50, 41.20, 'Record an expense with its category and date.'),
    (41.40, 42.70, 'Review expenses by category and date.'),
]
def stamp(sec):
    h=int(sec//3600); m=int(sec//60)%60; s=sec%60
    return f'{h:02d}:{m:02d}:{s:06.3f}'
def ass_stamp(sec):
    h=int(sec//3600); m=int(sec//60)%60; seconds=int(sec)%60; centis=int(round((sec-int(sec))*100))
    return f'{h}:{m:02d}:{seconds:02d}.{centis:02d}'
with (ROOT / 'captions.vtt').open('w', encoding='utf-8') as f:
    f.write('WEBVTT\n\n')
    for a,b,line in cues:
        f.write(f'{stamp(a)} --> {stamp(b)}\n{line}\n\n')
ASS = WORK / 'captions.ass'
with ASS.open('w', encoding='utf-8') as f:
    f.write('[Script Info]\nScriptType: v4.00+\nPlayResX: 1920\nPlayResY: 1080\nWrapStyle: 2\nScaledBorderAndShadow: yes\n\n')
    f.write('[V4+ Styles]\nFormat: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding\n')
    f.write('Style: Default,DejaVu Sans,29,&H00FFFFFF,&H000000FF,&H990B1020,&H990B1020,0,0,0,0,100,100,0,0,1,1.3,0.6,2,110,110,72,1\n\n[Events]\nFormat: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\n')
    for a,b,line in cues:
        f.write(f'Dialogue: 0,{ass_stamp(a)},{ass_stamp(b)},Default,,0,0,0,,{line}\n')

def make_card(path, lines):
    width, height = 1920, 1080
    top, bottom = (10,15,31), (16,24,43)
    image = Image.new('RGB', (width,height)); draw = ImageDraw.Draw(image)
    for y in range(height):
        blend=y/(height-1); col=tuple(round(top[i]*(1-blend)+bottom[i]*blend) for i in range(3))
        draw.line((0,y,width,y),fill=col)
    glow=Image.new('RGBA',(width,height),(0,0,0,0)); ImageDraw.Draw(glow).ellipse((570,170,1350,900),fill=(78,88,225,28))
    image=Image.alpha_composite(image.convert('RGBA'),glow.filter(ImageFilter.GaussianBlur(130))); draw=ImageDraw.Draw(image)
    bold=ImageFont.truetype(FONT_BOLD,76); regular=ImageFont.truetype(FONT,31); small=ImageFont.truetype(FONT_BOLD,18)
    icon=ImageFont.truetype(FONT_BOLD,50)
    draw.rounded_rectangle((920,268,1000,348),radius=20,fill=(91,100,235,255))
    bb=draw.textbbox((0,0),'N',font=icon); draw.text((960-(bb[2]-bb[0])/2,308-(bb[3]-bb[1])/2-bb[1]),'N',font=icon,fill='white')
    for text,y,font,color in [('NORTHSTAR',415,bold,(250,251,255,255)),(lines[0],530,regular,(198,205,221,255)),(lines[1],642,small,(144,154,177,255))]:
        box=draw.textbbox((0,0),text,font=font); draw.text(((width-(box[2]-box[0]))/2,y),text,font=font,fill=color)
    draw.rounded_rectangle((914,606,1006,609),radius=2,fill=(105,114,245,255)); image.convert('RGB').save(path,quality=95)

intro = WORK / 'intro.mp4'; outro = WORK / 'outro.mp4'
intro_png = WORK / 'intro.png'; outro_png = WORK / 'outro.png'
make_card(intro_png,['A clearer way to run your business','CLIENTS  ·  PROJECTS  ·  FINANCE'])
make_card(outro_png,['One workspace. A clearer day.','REACT  ·  TYPESCRIPT  ·  VITE  ·  THREE.JS  ·  NODE.JS  ·  EXPRESS  ·  TYPEORM  ·  SQLITE'])
for png,video in ((intro_png,intro),(outro_png,outro)):
    run([FFMPEG,'-y','-loop','1','-framerate','30','-i',png,'-t','2','-vf','fade=t=in:st=0:d=0.4,fade=t=out:st=1.6:d=0.4,format=yuv420p','-an','-c:v','libx264','-preset','medium','-crf','18','-pix_fmt','yuv420p',video])

# Keep the raw Playwright capture intact. Reorder only the presentation edit so it follows
# Registration → Login → Dashboard → Projects → Tasks → Clients → Finance.
source_duration = 41.72
source_path = WORK / 'reordered-demo.mp4'
assembly_filter = (
    '[0:v]trim=start=1:end=14.8,setpts=PTS-STARTPTS,fps=30[v0];'
    '[0:v]trim=start=19.7:end=25.5,setpts=PTS-STARTPTS,fps=30[v1];'
    '[0:v]trim=start=25.5:end=31.7,setpts=PTS-STARTPTS,fps=30[v2];'
    '[0:v]trim=start=14.8:end=19.7,setpts=PTS-STARTPTS,fps=30[v3];'
    '[0:v]trim=start=31.7:end=42.72,setpts=PTS-STARTPTS,fps=30[v4];'
    '[v0][v1][v2][v3][v4]concat=n=5:v=1:a=0,format=yuv420p[v]'
)
run([FFMPEG, '-y', '-i', ROOT / 'screen-recording.webm', '-filter_complex', assembly_filter,
     '-map', '[v]', '-an', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18',
     '-movflags', '+faststart', source_path])
final_duration = 2 + source_duration + 2 - 0.8
music_path = Path('/home/misha/Загрузки/LONOWN, Asenssia - addiction [mp3uk.net].mp3')
if not music_path.is_file():
    raise SystemExit(f'Missing user-provided track: {music_path}')
zoom = ("fps=30,scale=iw*1.012:ih*1.012,crop=1920:1080,setsar=1,"
        "format=yuv420p,fade=t=in:st=0:d=0.35,fade=t=out:st=41.37:d=0.35")
fc = (
    '[0:v]fps=30,format=yuv420p[v0];'
    f'[1:v]{zoom}[v1];'
    '[2:v]fps=30,format=yuv420p[v2];'
    '[v0][v1]xfade=transition=fade:duration=0.4:offset=1.6[v01];'
    '[v01][v2]xfade=transition=fade:duration=0.4:offset=42.92,'
    f"subtitles='{ASS}':fontsdir='/usr/share/fonts/truetype/dejavu',format=yuv420p[v];"
    f'[3:a]atrim=duration={final_duration},asetpts=PTS-STARTPTS,'
    'loudnorm=I=-23:TP=-2:LRA=9,volume=0.70,afade=t=in:st=0:d=1.2,'
    f'afade=t=out:st={final_duration-2.2}:d=2.2[a]'
)
run([FFMPEG, '-y', '-i', intro, '-i', source_path, '-i', outro,
     '-i', music_path, '-filter_complex', fc, '-map', '[v]', '-map', '[a]',
     '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-profile:v', 'high',
     '-pix_fmt', 'yuv420p', '-r', '30', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000',
     '-movflags', '+faststart', ROOT / 'demo.mp4'])
print(f'Rendered {ROOT / "demo.mp4"} ({final_duration:.2f}s), music only.')
