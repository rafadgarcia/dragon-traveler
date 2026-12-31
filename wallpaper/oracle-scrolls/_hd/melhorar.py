"""Melhora a nitidez dos vídeos do wallpaper com Real-ESRGAN (placa de vídeo).

Uso, dentro da pasta oracle-scrolls:
  python _hd/melhorar.py processar Loki/figure.mp4   um vídeo
  python _hd/melhorar.py processar                   todos os que faltam
  python _hd/melhorar.py aplicar                     guarda os originais em _hd/originais e troca
  python _hd/melhorar.py desfazer                    volta os originais

Cada vídeo tem a cor na metade de cima e a máscara na metade de baixo. Só a cor passa pela IA.
"""
import shutil, subprocess, sys, time
from pathlib import Path

HD = Path(__file__).resolve().parent
ROOT = HD.parent
OUT, ORIG, TMP = HD / "prontos", HD / "originais", HD / "tmp"
TELA_W, TELA_H = 1920, 1080


def run(*cmd):
    r = subprocess.run([str(c) for c in cmd], capture_output=True, text=True, errors="replace")
    if r.returncode:
        sys.exit(f"Falhou: {cmd[0]}\n{(r.stderr or r.stdout)[-2000:]}")
    return r.stdout


def info(f):
    w, h, n = run("ffprobe", "-v", "error", "-select_streams", "v", "-count_frames", "-show_entries",
                  "stream=width,height,nb_read_frames", "-of", "csv=p=0", f).strip().strip(",").split(",")[:3]
    return int(w), int(h), int(n)


def processar(rel):
    src, dst = ROOT / rel, OUT / rel
    if dst.exists():
        return print(f"{rel}: já pronto", flush=True)
    exe = next(HD.glob("realesrgan/**/realesrgan-ncnn-vulkan*"), None) or sys.exit("Real-ESRGAN não encontrado em _hd/realesrgan")
    t = time.time()
    w, h2, n = info(src)
    h = h2 // 2
    s = max(TELA_W / w, TELA_H / h)          # tamanho exato que a página usa em tela cheia
    ow, oh = round(w * s / 2) * 2, round(h * s / 2) * 2
    a, b = TMP / "entrada", TMP / "saida"
    shutil.rmtree(TMP, ignore_errors=True)
    a.mkdir(parents=True), b.mkdir()
    run("ffmpeg", "-v", "error", "-i", src, "-vf", f"crop=iw:{h}:0:0,scale=in_color_matrix=bt709:in_range=tv,format=rgb24",
        "-fps_mode", "passthrough", "-compression_level", "1", a / "%05d.png")
    run(exe, "-i", a, "-o", b, "-n", "realesr-animevideov3", "-s", "2", "-m", exe.parent / "models", "-f", "png")
    prontos = len(list(b.glob("*.png")))
    if prontos != n:
        sys.exit(f"{rel}: a IA gerou {prontos} de {n} quadros")
    dst.parent.mkdir(parents=True, exist_ok=True)
    parcial = dst.with_suffix(".parcial.mp4")
    run("ffmpeg", "-v", "error", "-y", "-framerate", "60", "-i", b / "%05d.png", "-i", src, "-filter_complex",
        f"[0:v]scale={ow}:{oh}:flags=lanczos:out_color_matrix=bt709:out_range=tv,format=yuv420p,setsar=1[c];"
        f"[1:v]crop=iw:{h}:0:{h},scale={ow}:{oh}:flags=bicubic,format=yuv420p,setsar=1,settb=1/60,setpts=N[m];"
        "[c]settb=1/60,setpts=N[c1];[c1][m]vstack=inputs=2:shortest=1[v]",
        "-map", "[v]", "-r", "60", "-c:v", "libx264", "-crf", "16", "-preset", "medium", "-colorspace", "bt709",
        "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv", "-movflags", "+faststart", parcial)
    r = info(parcial)
    if r != (ow, oh * 2, n):
        sys.exit(f"{rel}: resultado inesperado {r}, esperava {(ow, oh * 2, n)}")
    parcial.replace(dst)
    shutil.rmtree(TMP)
    print(f"{rel}: {n} quadros em {time.time() - t:.0f}s, {src.stat().st_size / 1e6:.1f} -> {dst.stat().st_size / 1e6:.1f} MB", flush=True)


def videos():
    return sorted(p.relative_to(ROOT) for p in ROOT.glob("*/*.mp4") if p.parent != HD)


def aplicar():
    faltam = [str(v) for v in videos() if not (OUT / v).exists()]
    if faltam:
        sys.exit("Ainda faltam: " + ", ".join(faltam))
    for rel in [*videos(), Path("index.html")]:
        novo = HD / "index.html" if rel.name == "index.html" else OUT / rel
        guardado = ORIG / rel
        if guardado.exists():
            continue
        guardado.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(ROOT / rel, guardado)
        shutil.copy2(novo, ROOT / rel)
    print("Aplicado. Originais em _hd/originais.")


def desfazer():
    for f in [p for p in ORIG.rglob("*") if p.is_file()]:
        shutil.copy2(f, ROOT / f.relative_to(ORIG))
        f.unlink()
    print("Originais de volta.")


if __name__ == "__main__":
    acao, *args = sys.argv[1:] or sys.exit(__doc__)
    if acao == "processar":
        for v in args or videos():
            processar(Path(v))
    elif acao == "aplicar":
        aplicar()
    elif acao == "desfazer":
        desfazer()
    else:
        sys.exit(__doc__)
