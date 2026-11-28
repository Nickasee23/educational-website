# «Материал рядом с вопросом» для 20 билетов: к каждому вопросу подбирается раздел лекции.
# 1) если у вопроса есть документ и пункт в источнике — фрагмент этого пункта; 2) иначе — лучший заголовок по совпадению слов
# среди технических конспектов. Результат — body.material {doc_id, title, anchor, excerpt, auto:true}. Эталон владельца не трогаем.
import json, re, glob, os
C='/workspace/site-project/content/metro/documents/'
prod={d['code']:d['id'] for d in json.load(open('/tmp/prod_docs.json'))}
docs={}
for f in glob.glob(C+'*/document.json'):
    d=json.load(open(f)); k=os.path.dirname(f)
    if d['code'] in prod and os.path.exists(k+'/lecture.md'): docs[prod[d['code']]]={'code':d['code'],'md':open(k+'/lecture.md').read()}
def slug(t,used):
    b=re.sub(r'[*_`]','',t.lower()); b=re.sub(r'[^\w]+','-',b).strip('-')[:60] or 'h'
    n=used.get(b,0); used[b]=n+1
    return f'{b}-{n}' if n else b
def sections(md):
    used={}; out=[]; lines=md.split('\n'); cur=None
    for i,l in enumerate(lines):
        m=re.match(r'^(#{1,4})\s+(.*)',l)
        if m:
            sid=slug(m.group(2),used)
            if 2<=len(m.group(1))<=3:
                cur={'title':re.sub(r'[*_`]','',m.group(2)).strip(),'anchor':sid,'start':i,'text':[]}; out.append(cur); continue
        if cur is not None: cur['text'].append(l)
    for s in out: s['body']='\n'.join(s['text']).strip()
    return out
SEC={k:sections(v['md']) for k,v in docs.items()}
STOP=set('и в во на по с со к о об от для при как что это его ее их из у а но или не же ли то назначение устройство работа порядок действия машиниста мет пособ тех литература п пп глава гл'.split())
def toks(s): return [w for w in re.findall(r'[а-яёa-z0-9]+',s.lower().replace('ё','е')) if len(w)>2 and w not in STOP]
def stem(w): return w[:6]
TECH=[prod.get(c) for c in ['Ответы к билетам','Конспект Пневматика','Конспект Электрика','Конспект Механика','Конспект АРС-АЛС','Метод. Пневмо 5М','Метод. Аппараты 5М','Метод. Схемы 5М','Электро 5М 2017','Конспект 81-717.6','Метод. 81-717.6','Отличия 81-717.6','БУПТ','БУ ЦИК','Конспект пневмо (печать)'] if prod.get(c) in SEC]
def excerpt(text,n=700):
    t=re.sub(r'\n{3,}','\n\n',text).strip()
    if len(t)<=n: return t
    cut=t[:n]; j=max(cut.rfind('\n'),cut.rfind('. '))
    return (cut[:j+1] if j>200 else cut).strip()+' …'
def clause_match(doc_id, src):
    if doc_id not in SEC or not src: return None
    src=src.replace('О.П.','').replace(' ',' ')
    cm=re.search(r'п\.?\s*(\d+(?:\.\d+)*)',src)
    gm=re.search(r'(?:Глава|гл\.)\s*(\d+)',src,re.I)
    secs=SEC[doc_id]
    if cm:
        first=cm.group(1)
        for s in secs:
            if re.match(rf'^{re.escape(first)}[.\s]',s['title']): return s, s['body']
        for s in secs:
            m=re.search(rf'(^|\n)\**{re.escape(first)}\.?\**\s', s['body'])
            if m: return s, s['body'][m.start():]
    if gm:
        for s in secs:
            if re.match(rf'^(глава|гл\.)\s*{gm.group(1)}\b',s['title'],re.I): return s, s['body']
    return None
def best(qtext, pool):
    qt=set(stem(w) for w in toks(qtext))
    if not qt: return None
    bestv=None
    for d in pool:
        for s in SEC[d]:
            ht=set(stem(w) for w in toks(s['title']))
            bt=set(stem(w) for w in toks(s['body'][:600]))
            sc=len(qt&ht)*3+len(qt&bt)*0.5
            if ht and len(qt&ht)>=max(1,min(2,len(qt)//2)) and (bestv is None or sc>bestv[0]): bestv=(sc,d,s)
    return bestv
res=[]; stats={'clause':0,'kw':0,'none':0}
for q in json.load(open('/tmp/ticket_q.json')):
    b=json.loads(q['body']); text=re.sub(r'\s*\([^)]*\)\s*\.?$','',b.get('text',''))
    m=None
    if q['document_id']:
        cm=clause_match(q['document_id'], q['source_ref'])
        if cm: m={'doc_id':q['document_id'],'title':cm[0]['title'],'anchor':cm[0]['anchor'],'excerpt':excerpt(cm[1]),'how':'clause'}
        else:
            bv=best(text,[q['document_id']] if q['document_id'] in SEC else [])
            if bv and bv[0]>=4: m={'doc_id':bv[1],'title':bv[2]['title'],'anchor':bv[2]['anchor'],'excerpt':excerpt(bv[2]['body']),'how':'kw'}
    else:
        bv=best(text,TECH)
        if bv and bv[0]>=4: m={'doc_id':bv[1],'title':bv[2]['title'],'anchor':bv[2]['anchor'],'excerpt':excerpt(bv[2]['body']),'how':'kw'}
    if m:
        stats[m['how']]+=1; m['doc_code']=docs[m['doc_id']]['code']; m['auto']=True
        if '013' in b.get('text',''): m['note']='«0-13» из диктовки — это кран машиниста усл. № 013 (на промежуточных вагонах — кран № 013-1); название сверено с конспектом пневматики.'
        res.append({'id':q['id'],'material':m})
    else: stats['none']+=1
json.dump(res,open('/workspace/site-project/content/metro/ticket_material.json','w'),ensure_ascii=False,indent=1)
print(stats)
for r in res[:200:12]:
    q=[x for x in json.load(open('/tmp/ticket_q.json')) if x['id']==r['id']][0]
    print(json.loads(q['body'])['text'][:70],'=>',r['material']['doc_code'],'|',r['material']['title'][:60],'|',r['material']['how'])
