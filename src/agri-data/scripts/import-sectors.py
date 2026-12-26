"""Import remaining atlas themes from retained official Ministry workbooks.
Requires xlrd==2.0.2 and openpyxl. Run from repository root.
"""
from pathlib import Path
import copy,datetime,json
import xlrd,openpyxl
from source_quality import apply_reconciliation_notes

base=Path("src/agri-data")
regions=json.loads((base/"data/regions.json").read_text(encoding="utf-8"))
codes={r["name"]:r["code"] for r in regions}
codes.update({"Общо за страната":"country","БЪЛГАРИЯ":"country"})
today=datetime.date.today().isoformat()
def num(v):
    if isinstance(v,(int,float)):return v
    if str(v).strip().lower() in ("с","c","-","","...","…"):return None
    raise ValueError(repr(v))
def indicator(id,name,unit,kind="total",source=None,factor=1,share=None,note=None,precision=None):
    value=dict(id=id,name=name,unit=unit,unitName=unit,kind=kind,sourceUnit=source or unit,factor=factor)
    if share:value["shareLabel"]=share
    if note:value["note"]=note
    if precision is not None:value["precision"]=precision
    return value
crop_indicators=[
    indicator("production","Производство","т",share="производството в България"),
    indicator("area","Реколтирана площ","дка",source="ха",factor=10,share="реколтираната площ в България"),
    indicator("yield","Среден добив","кг/дка","average",source="кг/ха",factor=.1)]
def source(name,file,url,date):
    return dict(name=name,file="sources/"+file,url=url,publishedAt=date,importedAt=today)
def dataset(year,sector,indicators,crops,src,method,itemlabel="Култура"):
    return dict(year=year,geoLevel="NUTS 2",boundaryVersion="BG NUTS 2, шест района (до 31.12.2026)",
                sector=sector,status="unstated",itemLabel=itemlabel,source=src,indicators=indicators,crops=crops,methodology=method)
def figures(sheet,start,col,namecol,span=10):
    rows={}
    for i in range(start,min(start+span,sheet.nrows)):
        name=str(sheet.cell_value(i,namecol)).strip()
        if name in codes:
            code=codes[name]
            assert code not in rows,(sheet.name,i,col)
            rows[code]=num(sheet.cell_value(i,col))
    assert set(rows)==set(codes.values()),(sheet.name,start,col,rows)
    return dict(country=rows.pop("country"),values=rows)
def audit(data):
    notes=[]
    for crop in data["crops"]:
        for ind in data["indicators"]:
            if ind["id"] not in crop:continue
            f=crop[ind["id"]]
            assert set(f["values"])=={r["code"] for r in regions}
            vals=list(f["values"].values())
            if ind["kind"]=="total" and f["country"] is not None and None not in vals:
                delta=abs(sum(vals)-f["country"])*ind["factor"]
                # Count tables rounded to one decimal thousand can differ by a few hundred heads.
                tol=500 if ind["sourceUnit"]=="хил. бр." else 3
                if delta>tol:
                    notes.append(crop["crop"]+" · "+ind["name"]+": сборът по райони се различава от публикуваното общо. Запазени са стойностите от източника.")
    data["qualityNotes"]=notes
    apply_reconciliation_notes(data["_file"]+".json", data)
    (base/"data"/(data.pop("_file")+".json")).write_text(json.dumps(data,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")

# Field crops: four crop columns per panel, three panels for each year.
file="field-crops-history.xls"
s=xlrd.open_workbook(base/"sources"/file).sheet_by_name("Table2.2")
aliases={"Пшеница":"wheat","Ечемик":"barley","Царевица за зърно":"grain-maize","Ръж":"rye",
"Овес":"oats","Слънчоглед":"sunflower","Рапица":"rapeseed","Кориандър":"coriander",
"Тритикале":"triticale","Царевица за силаж и за зелено изхранване":"silage-maize","Люцерна":"alfalfa","Постоянни ливади за сено":"hay-meadows"}
years={}
for h in range(s.nrows):
    for col in (0,6,12):
        y=s.cell_value(h,col+1)
        if "Статистически" not in str(s.cell_value(h,col)) or not isinstance(y,(int,float)) or not 2019<=y<=2024:continue
        for offset in range(1,5):
            name=str(s.cell_value(h+1,col+offset)).strip()
            assert name in aliases,(h,col,name)
            crop=dict(id=aliases[name],crop=name,productionScope="По официалното изследване за добиви от полски култури.")
            for key,delta in [("area",6),("production",17),("yield",28)]:
                crop[key]=figures(s,h+delta+1,col+offset,col)
            years.setdefault(int(y),[]).append(crop)
for y,crops in years.items():
    d=dataset(y,"Полски култури",copy.deepcopy(crop_indicators),crops,source("МЗХ, Агростатистически справочник, Table2.2",file,
      "https://www.mzh.government.bg/media/filer_public/2026/07/01/02-agrostatistical_referencebook2000-2024_-_crops1.xls","2026-07-01"),
      "Реколтирани площи, производство и публикувани средни добиви. Непубликувани и конфиденциални стойности се показват отделно от нулите.")
    d["areaScope"]="Реколтирана площ. Преизчислена от хектари в декари."
    d["_file"]="field-crops-"+str(y);audit(d)
    print("field-crops",y,len(crops))

# Vineyards: production and yields are only supplied for wine grapes as a total and table grapes.
file="vine-history.xls"
s=xlrd.open_workbook(base/"sources"/file).sheet_by_name("Table5.4")
for col in range(0,s.ncols,6):
    y=int(s.cell_value(4,col+1))
    crops=[]
    for offset,id,name in [(3,"wine-grapes","Винени сортове — общо"),(4,"table-grapes","Десертни сортове")]:
        crop=dict(id=id,crop=name,productionScope="Производство на грозде. Количества вино не са включени.")
        for key,row in [("area",12),("production",23),("yield",34)]:crop[key]=figures(s,row,col+offset,col)
        crops.append(crop)
    d=dataset(y,"Лозарство",copy.deepcopy(crop_indicators),crops,source("МЗХ, Агростатистически справочник, Table5.4",file,
      "https://www.mzh.government.bg/media/filer_public/2026/04/21/05-agrostatistical_referencebook2000-2025_-_vine.xls","2026-04-21"),
      "Грозде от винени и десертни сортове. Винени сортове не означава произведено вино. За отделните червени и бели сортове справочникът не дава всички показатели, затова са представени общо.")
    d["areaScope"]="Реколтирани лозови площи."
    d["_file"]="vine-"+str(y);audit(d)
    print("vine",y)

# Livestock: historical rows are in thousands of heads, while the 2025 block is in heads.
file="livestock-history.xls"
s=xlrd.open_workbook(base/"sources"/file).sheet_by_name("Animals_2017_2025_NUTS2")
species=[(0,1,"cattle","Говеда"),(0,3,"dairy-cows","Млечни крави"),(0,4,"buffaloes","Биволи"),
         (7,8,"pigs","Свине"),(7,10,"sheep","Овце"),(7,12,"goats","Кози")]
for h in range(s.nrows):
    y=s.cell_value(h,0)
    if not isinstance(y,(float,int)) or not 2019<=y<=2025:continue
    y=int(y);crops=[]
    for namecol,col,id,name in species:
        crop=dict(id=id,crop=name,productionScope="Брой животни към 1 ноември "+str(y)+" г.")
        crop["animals"]=figures(s,h+1,col,namecol)
        crops.append(crop)
    multiplier=1 if y==2025 else 1000
    d=dataset(y,"Животновъдство",[indicator("animals","Брой животни","бр.",source="бр." if y==2025 else "хил. бр.",
      factor=multiplier,share="животните от избрания вид в България")],crops,
      source("МЗХ, Агростатистически справочник, 7.2",file,
      "https://www.mzh.government.bg/media/filer_public/2026/06/10/07-agrostatistical_referencebook2001-2025_-_livestock.xls","2026-06-10"),
      "Моментно състояние към 1 ноември. Млечните крави са част от говедата и не се събират с тях. За 2019–2024 г. стойностите са публикувани в хиляди броя, а за 2025 г. в брой. Преизчисляването запазва точността на публикуваните оценки.",
      "Вид животни")
    d["_file"]="livestock-"+str(y);audit(d)
    print("livestock",y,multiplier)

# Beekeeping: all three measures have independent published totals.
file="beekeeping-history.xls"
s=xlrd.open_workbook(base/"sources"/file).sheet_by_name("Table11.2")
for h in (4,28):
    for namecol,col in [(0,1),(0,4),(8,9),(8,12)]:
        y=s.cell_value(h,col)
        if not isinstance(y,(int,float)) or not 2019<=y<=2025:continue
        y=int(y)
        crop=dict(id="beekeeping",crop="Пчеларство",productionScope="Добит пчелен мед през "+str(y)+" г.")
        for key,offset in [("holdings",0),("colonies",1),("production",2)]:crop[key]=figures(s,h+5,col+offset,namecol)
        inds=[indicator("production","Добит мед","т",share="добития мед в България"),
              indicator("colonies","Пчелни семейства","бр.",share="пчелните семейства в България"),
              indicator("holdings","Стопанства","бр.",share="пчеларските стопанства в България")]
        d=dataset(y,"Пчеларство",inds,[crop],source("МЗХ, Агростатистически справочник, Table11.2",file,
        "https://www.mzh.government.bg/media/filer_public/2026/06/10/11-agrostatistical_referencebook2006-2025_-_beekeeping_and_honey_production.xls","2026-06-10"),
        "Брой стопанства, пчелни семейства и добит мед са отделни показатели. За меда се показва годишният добив; броят стопанства и семейства следва референтния момент на анкетата.","Тема")
        for ind in d["indicators"]:ind["note"]="Официални данни от анкетата „Пчеларство“ за избрания показател."
        d["_file"]="beekeeping-"+str(y);audit(d)
        print("beekeeping",y)

# IFS2023's general characteristics workbook also publishes comparable 2020 rows.
file="farm-structure-2023.xlsx"
book=openpyxl.load_workbook(base/"sources"/file,read_only=True,data_only=True)
sheet=list(book["Table_1.2."].values)
for y,col in [(2020,1),(2023,2)]:
    crop=dict(id="all-holdings",crop="Всички стопанства",productionScope="Стопанства над праговете на структурното изследване.")
    for key,start,column in [("holdings",5,col),("uaa",5,4+col),("average-uaa",19,col)]:
        records={}
        for row in sheet[start:start+7]:
            name=str(row[0]).strip()
            assert name in codes
            records[codes[name]]=row[column]
        crop[key]=dict(country=records.pop("country"),values=records)
    inds=[indicator("holdings","Брой стопанства","бр.",share="стопанствата в България",precision=2),
          indicator("uaa","Използвана земеделска площ","дка",source="ха",factor=10,share="използваната земеделска площ в България"),
          indicator("average-uaa","Средна площ на стопанство","дка","average",source="ха",factor=10)]
    for ind in inds:ind["note"]="IFS2023, таблица 1.2. ИЗП включва общата земя за паша според методологията. Средната площ е изчислена върху всички стопанства."
    d=dataset(y,"Структура на стопанствата",inds,[crop],
    source("МЗХ, IFS2023, Основни характеристики, таблица 1.2",file,
    "https://www.mzh.government.bg/media/filer_public/2025/12/11/bg_ifs2023_table_1_general_characteristics_bg_en.xlsx","2025-12-11"),
    "Данни за стопанства над праговете на IFS. Резултатите за 2023 г. са оценки от извадково изследване, поради което броят стопанства може да има дробна част. Разпределението е по местоположение на стопанствата. Средната ИЗП е публикуваната стойност, не средно аритметично от районите.","Обхват")
    d["_file"]="farm-structure-"+str(y);audit(d)
    print("farm-structure",y)

# Prefer the original bulletins where the later workbook has shifted totals.
import re
from pypdf import PdfReader
pdf_codes={r["name"]:r["code"] for r in regions}
pdf_codes["България"]="country"
def parse_pdf_metrics(text,ids):
    output={id:{} for id in ids}
    key=None
    for line in text.replace("\u00a0"," ").splitlines():
        stripped=line.strip()
        if stripped.startswith("Реколтирани площи"):key="area"
        elif stripped.startswith("Производство (тонове)"):key="production"
        elif stripped.startswith("Среден добив (кг/ха)"):key="yield"
        cols=re.split(r"\s{2,}",stripped)
        if key and cols[0] in pdf_codes and len(cols)>=len(ids)+1:
            for i,id in enumerate(ids):
                output[id].setdefault(key,{})[pdf_codes[cols[0]]]=num(int(cols[i+1].replace(" ","")) if cols[i+1] not in ("с","c","-") else cols[i+1])
    for id,metrics in output.items():
        assert set(metrics)=={"area","production","yield"},id
        for key,rows in metrics.items():
            assert set(rows)==set(pdf_codes.values()),(id,key)
            metrics[key]=dict(country=rows.pop("country"),values=rows)
    return output
original=PdfReader(base/"sources/agrostatistical-results-2019.pdf")
old=json.loads((base/"data/field-crops-2019.json").read_text(encoding="utf-8"))
metrics={}
for page,ids in [(8,["wheat","barley","rye","triticale","oats","grain-maize"]),
                 (9,["coriander","sunflower","rapeseed","silage-maize","alfalfa","hay-meadows"])]:
    metrics.update(parse_pdf_metrics(original.pages[page].extract_text(extraction_mode="layout").split("Таблица 2.3.")[1],ids))
for crop in old["crops"]:crop.update(metrics[crop["id"]])
old["source"]=source("МЗХ, Резултати 2019, таблица 2.3, PDF стр. 9–10","agrostatistical-results-2019.pdf",
"https://www.mzh.government.bg/media/filer_public/2022/10/25/agrostatistical_result_2019.pdf","2022-10-25")
old["_file"]="field-crops-2019";audit(old)

latest=PdfReader(base/"sources/field-crops-2025.pdf")
metrics={}
for page,ids in [(4,["wheat","barley","rye","triticale","oats","grain-maize"]),
                 (5,["rapeseed","sunflower","coriander","alfalfa","silage-maize","hay-meadows"])]:
    metrics.update(parse_pdf_metrics(latest.pages[page].extract_text(extraction_mode="layout"),ids))
d=json.loads((base/"data/field-crops-2024.json").read_text(encoding="utf-8"))
d["year"]=2025
for crop in d["crops"]:
    crop.update(metrics[crop["id"]])
    if crop["id"]=="silage-maize":crop["crop"]="Царевица за силаж, зелен фураж и енергийни цели"
d["source"]=source("МЗХ, бюлетин № 476, таблици 5–6, стр. 5–6","field-crops-2025.pdf",
"https://www.mzh.government.bg/media/filer_public/2026/07/02/ra476_publicationcrops2025.pdf","2026-07-02")
d["methodology"]+=" Изданието за 2025 г. включва енергийни цели в групата на царевицата за силаж и зелен фураж."
d["_file"]="field-crops-2025";audit(d)

# Vineyard bulletin distinguishes wine grapes from the total including table grapes.
d=json.loads((base/"data/vine-2025.json").read_text(encoding="utf-8"))
text=PdfReader(base/"sources/vine-2025.pdf").pages[1].extract_text(extraction_mode="layout").replace("\u00a0"," ")
for key,table,end,offsets in [("area","2","3",[0,3]),("production","3","4",[0,1]),("yield","4",None,[0,1])]:
    part=text.split("Таблица "+table)[1]
    if end:part=part.split("Таблица "+end)[0]
    rows={}
    for line in part.splitlines():
        cols=re.split(r"\s{2,}",line.strip())
        if cols[0] not in pdf_codes or len(cols)<max(offsets)+2:continue
        vals=cols[1:]
        if not all(re.fullmatch(r"[\d ]+",vals[i]) for i in offsets):continue
        rows[pdf_codes[cols[0]]]=[int(vals[i].replace(" ","")) for i in offsets]
    assert set(rows)==set(pdf_codes.values()),(key,rows.keys())
    for i,crop in enumerate(d["crops"]):crop[key]=dict(country=rows["country"][i],values={c:v[i] for c,v in rows.items() if c!="country"})
d["source"]=source("МЗХ, бюлетин № 470, таблици 2–4, стр. 2","vine-2025.pdf",
"https://www.mzh.government.bg/media/filer_public/2026/03/31/ra470-vinewine2025.pdf","2026-03-31")
d["_file"]="vine-2025";audit(d)
print("Original report cross-checks and latest 2025 bulletins imported")

# Audit correction: the original bulletin resolves the 2019 workbook typo.
d=json.loads((base/"data/beekeeping-2019.json").read_text(encoding="utf-8"))
text=PdfReader(base/"sources/beekeeping-2019.pdf").pages[0].extract_text(extraction_mode="layout").replace("\u00a0"," ").split("Таблица 2")[0]
rows={}
for line in text.splitlines():
    cols=re.split(r"\s{2,}",line.strip())
    if len(cols)>1 and cols[0] not in pdf_codes and cols[1] in pdf_codes:cols=cols[1:]
    if cols[0] in pdf_codes and len(cols)>=7:
        rows[pdf_codes[cols[0]]]=[int(cols[i].replace(" ","")) for i in (1,2,5)]
assert set(rows)==set(pdf_codes.values()),rows
for i,key in enumerate(("holdings","colonies","production")):
    d["crops"][0][key]=dict(country=rows["country"][i],values={c:v[i] for c,v in rows.items() if c!="country"})
d["source"]=source("МЗХ, бюлетин № 368, таблица 1, стр. 1","beekeeping-2019.pdf",
    "https://www.mzh.government.bg/media/filer_public/2020/05/29/ra368-publication-beeshoney2019.pdf","2020-05-29")
d["_file"]="beekeeping-2019";audit(d)
d["qualityNotes"].append("За 2019 г. е използван оригиналният бюлетин № 368: Югоизточен район има 168 601 пчелни семейства. По-късният справочник посочва 158 601. Датата на източника е датата на качване; бюлетинът е от февруари 2020 г.")
(base/"data/beekeeping-2019.json").write_text(json.dumps(d,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
