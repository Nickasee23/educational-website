import re, json, collections
lines=open('all.txt').read().replace('\f','\n<PB>\n').split('\n')
# map original line numbers (1-based in all.txt) -> index in this list: recompute by scanning
orig=open('all.txt').read().split('\n')
idx_of=[]; j=0
for i,l in enumerate(orig):
    idx_of.append(j); j+=1+2*l.count('\f')
numre=re.compile(r'^(\d+(?:\.\d+)*)\.?\s*(.*)$')
def split_line(l,bnd):
    k=bnd
    mm=re.search(r'─',l)
    if mm and 20<=mm.start()<=52 and l[:mm.start()].strip(): k=mm.start()
    elif len(l)>k and l[k-1]!=' ' and l[k]!=' ':
        jj=l.rfind(' ',0,k)
        if jj>k-6: k=jj
    if len(l)-len(l.lstrip())>=k-3: return '', l.strip()
    return l[:k].strip(), l[k:].strip()
def parse(a,b,series,chapter):
    seg=lines[idx_of[a-1]:idx_of[b-1]+1]
    # page boundary detection
    pages=[]; cur=[]
    for i,l in enumerate(seg):
        if l=='<PB>': pages.append(cur); cur=[]
        else: cur.append((i,l))
    pages.append(cur)
    rows=[]  # (i, left, right, sep)
    for pg in pages:
        cols=[m.start() for _,l in pg for m in [re.search(r'─',l)] if m and 25<=m.start()<=50]
        bnd=collections.Counter(cols).most_common(1)[0][0] if cols else 34
        for i,l in pg:
            s=l.strip()
            if not s or re.fullmatch(r'\d{1,3}',s): rows.append((i,'','',True)); continue
            if 'Неисправности и их признаки' in l or 'ГЛАВА' in l or 'ПРИ ВОЗНИКНОВЕНИИ' in l or re.match(r'^\s*СЕРИИ',l) or s=='Неисправности в цепях АЛС-АРС': rows.append((i,'','',True)); continue
            L,R=split_line(l,bnd); rows.append((i,L,R,False))
        rows.append((10**6,'','',True))
    # labels
    labels=[]; seen=set(); tops=[]
    for r,(i,L,R,sep) in enumerate(rows):
        if not L: continue
        m=numre.match(L); ok=False
        if m and len(m.group(1))<12 and (m.group(2)=='' or re.match(r'^[А-ЯЁA-Z«"(-]',m.group(2))):
            num=m.group(1); parent=num.rsplit('.',1)[0] if '.' in num else None
            if parent and parent in seen: ok=True
            elif parent is None and (not tops or 0<int(num)-max(tops)<=2): ok=True
            elif parent and not seen: ok=True
            elif parent and tops and parent.split('.')[0].isdigit() and int(parent.split('.')[0]) in (max(tops),max(tops)+1): ok=True
        if ok:
            labels.append({'num':num,'title':m.group(2),'r0':r,'r1':r}); seen.add(num); tops.append(int(num.split('.')[0]))
        elif labels:
            labels[-1]['title']+=' '+L; labels[-1]['r1']=r
    # blocks of right text
    blocks=[]; curb=None
    for r,(i,L,R,sep) in enumerate(rows):
        if R and not sep:
            if curb is None: curb={'r0':r,'r1':r,'parts':[]}; blocks.append(curb)
            curb['r1']=r
            if R.startswith('─') or not curb['parts']: curb['parts'].append(R.lstrip('─ ').strip())
            else: curb['parts'][-1]+=' '+R
        else:
            curb=None
    for lab in labels: lab['blocks']=[]; lab['amb']=False
    amb=0
    for bl in blocks:
        ov=[lab for lab in labels if not (lab['r1']<bl['r0'] or lab['r0']>bl['r1'])]
        if len(ov)==1: ov[0]['blocks'].append(bl)
        else:
            amb+=1
            # attach to nearest preceding label but mark ambiguous
            prev=[lab for lab in labels if lab['r0']<=bl['r1']]
            tgt = ov if ov else prev[-1:]
            for lab in tgt: lab['amb']=True
            if tgt: tgt[0]['blocks'].append(bl)
    out=[]
    for lab in labels:
        acts=[re.sub(r'\s+',' ',p).strip() for bl in lab['blocks'] for p in bl['parts'] if p.strip()]
        out.append({'num':lab['num'],'title':re.sub(r'\s+',' ',lab['title']).strip(),'actions':acts,'series':series,'chapter':chapter,'confident':not lab['amb']})
    return out
T=[]
T+=parse(699,1800,'81-717.5М/714.5М','Глава 2')
T+=parse(1853,1896,'81-717.5М/714.5М','Глава 2, п.10 (АЛС-АРС)')
T+=parse(1923,2846,'81-717.6/714.6','Глава 3')
T+=parse(2880,2940,'81-717.6/714.6','Глава 3, п.10 (АЛС-АРС)')
json.dump(T,open('rows2.json','w'),ensure_ascii=False,indent=1)
c=collections.Counter((t['chapter'][:7], t['confident'], bool(t['actions'])) for t in T); print(c)
