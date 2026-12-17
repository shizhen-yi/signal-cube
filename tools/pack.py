"""Build local captures.js from a pair of headerless RGB565-LE captures and renderer traces."""
from pathlib import Path
from argparse import ArgumentParser
import csv, gzip, base64, io, hashlib, json
parser = ArgumentParser(description=__doc__)
parser.add_argument("input",type=Path,help="directory holding pilot.raw, pilot.csv, cat.raw, cat.csv")
parser.add_argument("output",type=Path,help="target captures.js")
args=parser.parse_args()
def pack(name, seconds):
    frames = args.input/(name+".raw")
    rows=list(csv.DictReader((args.input/(name+".csv")).read_text().splitlines()))
    if len(rows)!=seconds*25 or frames.stat().st_size!=seconds*25*240*240*2:
        raise ValueError("Expected 240 x 240 x 2 bytes at 25 fps for the entire recording")
    trace=[]
    for i,r in enumerate(rows):
        if int(r["ms"])!=(i+1)*40: raise ValueError("Unexpected frame clock")
        trace.append([int(r["clip"]),int(r["shot"]),int(r["faces"]),int(r["x1"])-int(r["x0"]) if int(r["faces"]) else None,float(r["distance"])])
    parts=[]; sha=hashlib.sha256()
    with frames.open("rb") as stream:
        for _ in range(seconds):
            chunk=stream.read(240*240*2*25)
            sha.update(chunk)
            buf=io.BytesIO()
            with gzip.GzipFile(fileobj=buf, mode="wb", mtime=0, compresslevel=5) as f: f.write(chunk)
            parts.append(base64.b64encode(buf.getvalue()).decode("ascii"))
    return dict(sha256=sha.hexdigest(),trace=trace,parts=parts)
data=dict(pilot=pack("pilot",64),cat=pack("cat",32))
args.output.write_text("globalThis.captures="+json.dumps(data,separators=(",",":"))+";\n")
